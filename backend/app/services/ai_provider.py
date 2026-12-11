from abc import ABC, abstractmethod

from app.schemas import AnalysisResponse, TryOnResponse


class AIProviderNotConfigured(RuntimeError):
    """Raised until a production image AI provider is configured."""


class HairlabAIProvider(ABC):
    @abstractmethod
    async def analyze(self, image_bytes: bytes) -> AnalysisResponse:
        """Return explainable, confidence-scored hairstyle guidance."""

    @abstractmethod
    async def try_on(self, image_bytes: bytes, hairstyle_id: str) -> TryOnResponse:
        """Return a hairstyle transformation that preserves user identity."""


class UnconfiguredAIProvider(HairlabAIProvider):
    async def analyze(self, image_bytes: bytes) -> AnalysisResponse:
        raise AIProviderNotConfigured

    async def try_on(self, image_bytes: bytes, hairstyle_id: str) -> TryOnResponse:
        raise AIProviderNotConfigured


def get_ai_provider() -> HairlabAIProvider:
    # Provider selection stays behind this factory so we can evaluate vendors
    # without coupling the app to one image-generation API.
    return UnconfiguredAIProvider()
