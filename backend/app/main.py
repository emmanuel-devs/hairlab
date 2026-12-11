from __future__ import annotations

import os
from typing import Annotated

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app.schemas import AnalysisResponse, HealthResponse, TryOnResponse
from app.services.ai_provider import AIProviderNotConfigured, get_ai_provider
from app.services.image_validation import validate_image

app = FastAPI(
    title="HAIRLAB API",
    version="0.1.0",
    description="Privacy-conscious API foundation for hairstyle analysis and virtual try-on.",
)

# Restrict this list to the production app origins before deployment.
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
    return HealthResponse(status="ok", service="hairlab-api", version="0.1.0")


@app.post("/v1/analyze", response_model=AnalysisResponse)
async def analyze_photo(
    photo: Annotated[UploadFile, File(description="A clear portrait photo.")],
    processing_consent: Annotated[bool, Form()],
) -> AnalysisResponse:
    if not processing_consent:
        raise HTTPException(status_code= consent_status_code(), detail={
            "code": "PROCESSING_CONSENT_REQUIRED",
            "message": "Explicit consent is required before photo analysis.",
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
        raise HTTPException(status_code=400, detail={
            "code": "INVALID_IMAGE",
            "message": str(exc),
        }) from exc

    try:
        provider = get_ai_provider()
        return await provider.analyze(image_bytes)
    except AIProviderNotConfigured as exc:
        raise HTTPException(status_code=503, detail={
            "code": "AI_PROVIDER_NOT_CONFIGURED",
            "message": "Photo analysis is not enabled yet. No photo was stored.",
        }) from exc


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
        raise HTTPException(status_code=400, detail={
            "code": "INVALID_IMAGE",
            "message": str(exc),
        }) from exc

    try:
        provider = get_ai_provider()
        return await provider.try_on(image_bytes, hairstyle_id)
    except AIProviderNotConfigured as exc:
        raise HTTPException(status_code=503, detail={
            "code": "AI_PROVIDER_NOT_CONFIGURED",
            "message": "Virtual try-on is not enabled yet. No photo was stored.",
        }) from exc


def consent_status_code() -> int:
    return 400
