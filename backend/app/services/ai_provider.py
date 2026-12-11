from app.schemas import AnalysisResponse, TryOnResponse


class AIProviderNotConfigured(RuntimeError):
    """Raised when a production AI provider is not configured."""


class HairlabAIProvider:
    async def analyze(self, image_bytes: bytes) -> AnalysisResponse:
        raise NotImplementedError

    async def try_on(self, image_bytes: bytes, hairstyle_id: str) -> TryOnResponse:
        raise NotImplementedError


class UnconfiguredAIProvider(HairlabAIProvider):
    async def analyze(self, image_bytes: bytes) -> AnalysisResponse:
        raise AIProviderNotConfigured("No image analysis provider is configured.")

    async def try_on(self, image_bytes: bytes, hairstyle_id: str) -> TryOnResponse:
        raise AIProviderNotConfigured("Virtual try-on provider is not configured.")


def get_ai_provider() -> HairlabAIProvider:
    """Select a configured provider without coupling route handlers to a vendor."""
    import os

    if os.getenv("HAIRLAB_TRYON_PROVIDER", "none").lower() == "replicate":
        from app.services.replicate_provider import get_configured_try_on_provider
        return get_configured_try_on_provider()
    return UnconfiguredAIProvider()
