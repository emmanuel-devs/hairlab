import pytest

from app.services.replicate_provider import build_edit_prompt


@pytest.mark.parametrize(
    "style_id",
    [
        "textured-afro",
        "low-taper",
        "two-strand-twists",
        "knotless-braids",
        "layered-bob",
        "waves-taper",
        "locs",
    ],
)
def test_prompt_preserves_identity_and_targets_style(style_id):
    prompt = build_edit_prompt(style_id)
    assert "Preserve the exact person's identity" in prompt
    assert "Change only the scalp hair" in prompt
    assert "photorealistic" in prompt


def test_unknown_style_is_rejected():
    with pytest.raises(ValueError, match="Unknown hairstyle"):
        build_edit_prompt("not-a-real-style")
