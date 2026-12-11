from __future__ import annotations

import os
from typing import Annotated

import httpx

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app.schemas import (
    AnalysisResponse,
    FaceEstimate,
    HealthResponse,
    RecommendationRequest,
    RecommendationResponse,
    StyleRecommendation,
    TryOnResponse,
)
from app.services.ai_provider import AIProviderNotConfigured, get_ai_provider
from app.services.face_geometry import estimate_face_shape, measure_face
from app.services.image_validation import validate_image
from app.services.landmark_detector import (
    FaceNotFoundError,
    LandmarkDetectorUnavailable,
    extract_face_landmarks,
)
from app.services.recommendations import recommend_styles

app = FastAPI(
    title="HAIRLAB API",
    version="0.3.0",
    description="Privacy-conscious API for face-proportion estimates and hairstyle recommendations.",
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:8081").split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    return HealthResponse(status="ok", service="hairlab-api", version="0.3.0")


def _rank_styles(audience: str, preferred_length: str | None, maintenance: str | None, goals: str, limit: int = 5) -> list[StyleRecommendation]:
    items = recommend_styles(
        audience=audience,
        preferred_length=preferred_length,
        maintenance=maintenance,
        goals=[goal.strip() for goal in goals.split(",") if goal.strip()],
        limit=limit,
    )
    return [StyleRecommendation(**item) for item in items]


@app.post("/v1/recommendations", response_model=RecommendationResponse)
async def get_recommendations(payload: RecommendationRequest) -> RecommendationResponse:
    return RecommendationResponse(
        status="ok",
        notice="Preference-based suggestions. Face shape is not used to exclude styles.",
        recommendations=_rank_styles(
            payload.audience,
            payload.preferred_length,
            payload.maintenance,
            ",".join(payload.goals),
            payload.limit,
        ),
    )


@app.post("/v1/analyze", response_model=AnalysisResponse)
async def analyze_photo(
    photo: Annotated[UploadFile, File(description="A clear, front-facing portrait photo.")],
    processing_consent: Annotated[bool, Form()],
    audience: Annotated[str, Form(pattern="^(all|men|women)$")] = "all",
    preferred_length: Annotated[str | None, Form()] = None,
    maintenance: Annotated[str | None, Form()] = None,
    goals: Annotated[str, Form()] = "",
) -> AnalysisResponse:
    if not processing_consent:
        raise HTTPException(status_code=400, detail={
            "code": "PROCESSING_CONSENT_REQUIRED",
            "message": "Explicit consent is required before photo analysis.",
        })

    if preferred_length not in (None, "short", "medium", "long"):
        raise HTTPException(status_code=422, detail={"code": "INVALID_LENGTH", "message": "Choose short, medium or long hair length."})
    if maintenance not in (None, "low", "medium", "high"):
        raise HTTPException(status_code=422, detail={"code": "INVALID_MAINTENANCE", "message": "Choose low, medium or high maintenance."})

    max_bytes = int(os.getenv("MAX_UPLOAD_BYTES", str(10 * 1024 * 1024)))
    image_bytes = await photo.read(max_bytes + 1)
    if len(image_bytes) > max_bytes:
        raise HTTPException(status_code=413, detail={
            "code": "IMAGE_TOO_LARGE",
            "message": f"Photo must be {max_bytes // (1024 * 1024)} MB or smaller.",
        })

    try:
        validate_image(image_bytes)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail={"code": "INVALID_IMAGE", "message": str(exc)}) from exc

    try:
        points = extract_face_landmarks(image_bytes)
        measurements = measure_face(points)
        shape, confidence, explanation = estimate_face_shape(measurements)
    except FaceNotFoundError as exc:
        raise HTTPException(status_code=422, detail={"code": "FACE_NOT_FOUND", "message": str(exc)}) from exc
    except LandmarkDetectorUnavailable as exc:
        raise HTTPException(status_code=503, detail={"code": "LANDMARKS_UNAVAILABLE", "message": str(exc)}) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail={"code": "FACE_MEASUREMENT_FAILED", "message": str(exc)}) from exc

    return AnalysisResponse(
        status="ok",
        notice="Face proportions are approximate style guidance, not a definitive classification. Visible hair texture and length are not inferred by this detector.",
        estimates=FaceEstimate(
            face_shape=shape,
            confidence=confidence,
            explanation=explanation,
        ),
        recommendations=_rank_styles(audience, preferred_length, maintenance, goals),
    )


@app.post("/v1/try-on", response_model=TryOnResponse)
async def try_on_photo(
    photo: Annotated[UploadFile, File(description="The user's portrait photo.")],
    hairstyle_id: Annotated[str, Form(min_length=1, max_length=100)],
    processing_consent: Annotated[bool, Form()],
) -> TryOnResponse:
    if not processing_consent:
        raise HTTPException(status_code=400, detail={
            "code": "PROCESSING_CONSENT_REQUIRED",
            "message": "Explicit consent is required before image transformation.",
        })

    max_bytes = int(os.getenv("MAX_UPLOAD_BYTES", str(10 * 1024 * 1024)))
    image_bytes = await photo.read(max_bytes + 1)
    if len(image_bytes) > max_bytes:
        raise HTTPException(status_code=413, detail={
            "code": "IMAGE_TOO_LARGE",
            "message": f"Photo must be {max_bytes // (1024 * 1024)} MB or smaller.",
        })

    try:
        validate_image(image_bytes)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail={"code": "INVALID_IMAGE", "message": str(exc)}) from exc

    try:
        return await get_ai_provider().try_on(image_bytes, hairstyle_id)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail={
            "code": "UNKNOWN_HAIRSTYLE",
            "message": str(exc),
        }) from exc
    except AIProviderNotConfigured as exc:
        raise HTTPException(status_code=503, detail={
            "code": "AI_PROVIDER_NOT_CONFIGURED",
            "message": str(exc),
        }) from exc
    except TimeoutError as exc:
        raise HTTPException(status_code=504, detail={
            "code": "TRYON_TIMEOUT",
            "message": str(exc),
        }) from exc
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail={
            "code": "IMAGE_PROVIDER_ERROR",
            "message": "The image service could not complete this preview. Please try again.",
        }) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail={
            "code": "TRYON_FAILED",
            "message": str(exc),
        }) from exc
