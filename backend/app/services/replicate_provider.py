"""Replicate official hairstyle-editing model adapter.

Uses flux-kontext-apps/change-haircut, an official model designed for hair
changes. The model accepts a source image and a haircut preset, not a free-form
prompt. Presets are mapped to the closest supported model choices; the model
may not reproduce barber-level details such as a precise low taper. Portraits
are resized/compressed to a small data URL to avoid requiring a separately
hosted user photo. The external provider still processes the image.
"""
from __future__ import annotations

import asyncio
import base64
import io
import logging
import os
import time
from typing import Any

import httpx
from PIL import Image, ImageOps

from app.schemas import AnalysisResponse, TryOnResponse
from app.services.ai_provider import AIProviderNotConfigured, HairlabAIProvider

logger = logging.getLogger(__name__)

REPLICATE_API = "https://api.replicate.com/v1"
MODEL = "flux-kontext-apps/change-haircut"

# These are natural-language preset values sent to the model. Validate output
# quality for each one in the provider's playground before production rollout.
STYLE_PRESETS = {
    "textured-afro": "Curly",
    "low-taper": "Fade",
    "two-strand-twists": "Twist Out",
    "knotless-braids": "Box Braids",
    "layered-bob": "Layered Bob",
    "waves-taper": "Wavy",
    "locs": "Dreadlocks",
}


def build_edit_prompt(hairstyle_id: str) -> str:
    """Kept as a semantic QA description and for unit tests."""
    style = STYLE_PRESETS.get(hairstyle_id)
    if not style:
        raise ValueError("Unknown hairstyle. Select a style from the HAIRLAB catalogue.")
    return (
        f"Change only the scalp hair to {style}. Preserve the exact person's identity, "
        "face shape, skin tone, eyes, eyebrows, nose, lips, ears, expression, "
        "facial hair, clothing, pose, body, background, lighting and framing. "
        "Create a photorealistic result."
    )


def _prepare_data_uri(image_bytes: bytes) -> str:
    """Return a JPEG data URI under Replicate's documented 256 KB data-URL limit."""
    try:
        with Image.open(io.BytesIO(image_bytes)) as source:
            image = ImageOps.exif_transpose(source).convert("RGB")
            image.thumbnail((1024, 1024))
            for quality in (88, 82, 76, 70, 64, 58):
                output = io.BytesIO()
                image.save(output, format="JPEG", quality=quality, optimize=True)
                encoded = output.getvalue()
                if len(encoded) <= 240 * 1024:
                    return "data:image/jpeg;base64," + base64.b64encode(encoded).decode("ascii")
    except Exception as exc:
        raise ValueError("Could not prepare this portrait for virtual try-on.") from exc
    raise ValueError("This portrait could not be compressed enough. Choose a smaller photo.")


def _raise_for_provider_status(response: httpx.Response, stage: str) -> None:
    """Log useful upstream diagnostics without logging credentials or image data."""
    try:
        response.raise_for_status()
    except httpx.HTTPStatusError:
        provider_message = None
        try:
            payload = response.json()
            if isinstance(payload, dict):
                candidate = payload.get("detail") or payload.get("error") or payload.get("title")
                if isinstance(candidate, str):
                    provider_message = candidate[:300]
        except ValueError:
            pass
        logger.error(
            "Replicate %s request failed: HTTP %s; provider_message=%s",
            stage,
            response.status_code,
            provider_message or "not supplied",
        )
        raise


class ReplicateTryOnProvider(HairlabAIProvider):
    def __init__(self, token: str):
        # Normalize pasted secrets; never log the token itself.
        self.token = token.strip()
        if token != self.token:
            logger.warning("Whitespace around REPLICATE_API_TOKEN was removed.")
        logger.info(
            "Replicate credential loaded: present=%s, expected_prefix=%s, length=%s",
            bool(self.token),
            self.token.startswith("r8_"),
            len(self.token),
        )
        self.timeout_seconds = float(os.getenv("REPLICATE_TIMEOUT_SECONDS", "150"))
        self.poll_seconds = float(os.getenv("REPLICATE_POLL_SECONDS", "2"))
        self.gender = os.getenv("REPLICATE_DEFAULT_GENDER", "none")
        if self.gender not in {"none", "male", "female"}:
            raise ValueError("REPLICATE_DEFAULT_GENDER must be none, male or female.")

    async def analyze(self, image_bytes: bytes) -> AnalysisResponse:
        raise AIProviderNotConfigured(
            "Image analysis provider is not configured. Face landmarks are handled locally."
        )

    async def try_on(self, image_bytes: bytes, hairstyle_id: str) -> TryOnResponse:
        haircut = STYLE_PRESETS.get(hairstyle_id)
        if not haircut:
            raise ValueError("Unknown hairstyle. Select a style from the HAIRLAB catalogue.")

        data_uri = _prepare_data_uri(image_bytes)
        payload = {
            "input": {
                "input_image": data_uri,
                "haircut": haircut,
                "hair_color": "No change",
                "gender": self.gender,
                "aspect_ratio": "match_input_image",
                "output_format": "png",
                "safety_tolerance": 1,
            }
        }
        headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json",
            "Prefer": "wait=5",
        }
        deadline = time.monotonic() + self.timeout_seconds
        async with httpx.AsyncClient(timeout=httpx.Timeout(35.0, connect=10.0)) as client:
            response = await client.post(
                f"{REPLICATE_API}/models/{MODEL}/predictions",
                json=payload,
                headers=headers,
            )
            _raise_for_provider_status(response, "prediction creation")
            prediction: dict[str, Any] = response.json()

            while prediction.get("status") not in ("succeeded", "failed", "canceled"):
                if time.monotonic() >= deadline:
                    raise TimeoutError("Hairstyle preview took too long. Please try again.")
                poll_url = prediction.get("urls", {}).get("get")
                if not poll_url or not poll_url.startswith(REPLICATE_API + "/predictions/"):
                    raise RuntimeError("The image provider returned an invalid prediction status URL.")
                await asyncio.sleep(self.poll_seconds)
                poll_response = await client.get(
                    poll_url,
                    headers={"Authorization": f"Bearer {self.token}"},
                )
                _raise_for_provider_status(poll_response, "prediction polling")
                prediction = poll_response.json()

        if prediction.get("status") != "succeeded":
            provider_error = prediction.get("error")
            if isinstance(provider_error, str):
                logger.error("Replicate prediction failed: %s", provider_error[:300])
            raise RuntimeError("The image provider could not complete this hairstyle preview.")
        output = prediction.get("output")
        result_url = output[0] if isinstance(output, list) and output else output
        if not isinstance(result_url, str) or not result_url.startswith("https://"):
            raise RuntimeError("The image provider returned an invalid preview URL.")

        return TryOnResponse(
            status="completed",
            notice=(
                "Preview generated. AI edits may change details beyond the hairstyle. "
                "Compare the original and preview before making a styling decision."
            ),
            hairstyle_id=hairstyle_id,
            result_image_url=result_url,
        )


def get_configured_try_on_provider() -> HairlabAIProvider:
    token = os.getenv("REPLICATE_API_TOKEN", "").strip()
    if not token:
        raise AIProviderNotConfigured(
            "Set REPLICATE_API_TOKEN in the backend deployment secrets to enable virtual try-on."
        )
    return ReplicateTryOnProvider(token)
