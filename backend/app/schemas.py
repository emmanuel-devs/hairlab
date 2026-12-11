from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str


class FaceEstimate(BaseModel):
    # These are deliberately estimates, not biometric identity claims.
    face_shape: str | None = None
    visible_hair_length: str | None = None
    visible_hair_texture: str | None = None
    confidence: float = Field(default=0.0, ge=0.0, le=1.0)


class StyleRecommendation(BaseModel):
    hairstyle_id: str
    name: str
    reason: str
    maintenance: str | None = None


class AnalysisResponse(BaseModel):
    status: str
    notice: str
    estimates: FaceEstimate
    recommendations: list[StyleRecommendation] = Field(default_factory=list)


class TryOnResponse(BaseModel):
    status: str
    notice: str
    hairstyle_id: str
    result_image_url: str | None = None


class RecommendationRequest(BaseModel):
    audience: str = Field(default="all", pattern="^(all|men|women)$")
    preferred_length: str | None = Field(default=None, pattern="^(short|medium|long)$")
    maintenance: str | None = Field(default=None, pattern="^(low|medium|high)$")
    goals: list[str] = Field(default_factory=list, max_length=8)
    limit: int = Field(default=5, ge=1, le=10)


class RecommendationResponse(BaseModel):
    status: str
    notice: str
    recommendations: list[StyleRecommendation]
