"""Replicate image-editing adapter.

Configure a model version whose input accepts an image and an edit prompt.
Input field names are configurable because Replicate models have different
schemas. Portraits are sent as data URIs and are not stored by this service.
The external provider's own retention and processing terms still apply.
"""
from __future__ import annotations

import asyncio
import base64
import os
import time
from typing import Any

import httpx

from app.schemas import AnalysisResponse, TryOnResponse
from app.services.ai_provider import AIProviderNotConfigured, HairlabAIProvider

REPLICATE_API = "https://api.replicate.com/v1"
STYLE_PROMPTS = {
    "textured-afro": "a well-shaped natural textured afro, realistic individual coils, natural hairline",
    "low-taper": "a precise low taper fade with a natural, clean hairline and textured length retained on top",
    "two-strand-twists": "neat, realistic two-strand twists with natural strand definition and believable scalp parts",
    "knotless-braids": "neat medium knotless braids with realistic braid tension, clean parts and natural edges",
    "layered-bob": "a realistic layered bob haircut with natural movement and face-framing layers",
    "waves-taper": "short defined 360 waves with a clean low taper and realistic wave pattern",
    "locs": "natural-looking medium-length locs with realistic texture, weight and individual loc definition",
}


def build_edit_prompt(hairstyle_id: str) -> str:
    style = STYLE_PROMPTS.get(hairstyle_id)
    if not style:
        raise ValueError("Unknown hairstyle. Select a style from the HAIRLAB catalogue.")
    return (
        "Perform a photorealistic hairstyle-only edit of the supplied portrait. "
        f"Create: {style}. "
        "Preserve the exact person's identity and facial geometry: do not alter face shape, "
        "skin tone, eyes, eyebrows, nose, lips, ears, expression, age appearance or facial hair. "
        "Keep clothing, pose, body, background, lighting, camera angle and framing unchanged. "
        "Do not beautify, retouch, slim, age, de-age or otherwise modify the person. "
        "Change only the scalp hair and hairstyle, with physically plausible hairline, "
        "hair texture, shadows and strand detail. Keep the result natural and photographic."
    )


class ReplicateTryOnProvider(HairlabAIProvider):
    def __init__(self, token: str, version: str):
        self.token = token
        self.version = version
        self.image_field = os.getenv("REPLICATE_IMAGE_INPUT_FIELD", "image")
        self.prompt_field = os.getenv("REPLICATE_PROMPT_INPUT_FIELD", "prompt")
        self.timeout_seconds = float(os.getenv("REPLICATE_TIMEOUT_SECONDS", "150"))
        self.poll_seconds = float(os.getenv("REPLICATE_POLL_SECONDS", "2"))

    async def analyze(self, image_bytes: bytes) -> AnalysisResponse:
        raise AIProviderNotConfigured(
            "Image analysis provider is not configured. Face landmarks are handled locally."
        )

    async def try_on(self, image_bytes: bytes, hairstyle_id: str) -> TryOnResponse:
        prompt = build_edit_prompt(hairstyle_id)
        data_uri = "data:image/jpeg;base64," + base64.b64encode(image_bytes).decode("ascii")
        payload = {"version": self.version, "input": {self.image_field: data_uri, self.prompt_field: prompt}}
        headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json",
            "Prefer": "wait=5",
        }
        deadline = time.monotonic() + self.timeout_seconds
        async with httpx.AsyncClient(timeout=httpx.Timeout(30.0, connect=10.0)) as client:
            response = await client.post(f"{REPLICATE_API}/predictions", json=payload, headers=headers)
            response.raise_for_status()
            prediction: dict[str, Any] = response.json()
            while prediction.get("status") not in ("succeeded", "failed", "canceled"):
                if time.monotonic() >= deadline:
                    raise TimeoutError("Hairstyle preview took too long. Please try again.")
                poll_url = prediction.get("urls", {}).get("get")
                if not poll_url or not poll_url.startswith(REPLICATE_API + "/"):
                    raise RuntimeError("The image provider returned an invalid prediction status URL.")
                await asyncio.sleep(self.poll_seconds)
                poll_response = await client.get(poll_url, headers={"Authorization": f"Bearer {self.token}"})
                poll_response.raise_for_status()
                prediction = poll_response.json()

        if prediction.get("status") != "succeeded":
            raise RuntimeError("The image provider could not complete this hairstyle preview.")
        output = prediction.get("output")
        result_url = output[0] if isinstance(output, list) and output else output
        if not isinstance(result_url, str) or not result_url.startswith("https://"):
            raise RuntimeError("The image provider returned an invalid preview URL.")
        return TryOnResponse(
            status="completed",
            notice="Preview generated. AI edits can still introduce differences; compare it with your original photo before deciding.",
            hairstyle_id=hairstyle_id,
            result_image_url=result_url,
        )


def get_configured_try_on_provider() -> HairlabAIProvider:
    token = os.getenv("REPLICATE_API_TOKEN")
    version = os.getenv("REPLICATE_MODEL_VERSION")
    if not token or not version:
        raise AIProviderNotConfigured(
            "Set REPLICATE_API_TOKEN and REPLICATE_MODEL_VERSION to enable virtual try-on."
        )
    return ReplicateTryOnProvider(token, version)
