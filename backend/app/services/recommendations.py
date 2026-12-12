"""Preference-aware hairstyle ranking with transparent, editable reasons.

This is a starter rules engine, not a claim that one face shape has only
one suitable hairstyle. User preference and practical constraints dominate.
"""
from dataclasses import dataclass


@dataclass(frozen=True)
class Style:
    id: str
    name: str
    audiences: tuple[str, ...]
    lengths: tuple[str, ...]
    maintenance: str
    tags: tuple[str, ...]
    note: str


CATALOGUE = (
    Style("textured-afro", "Textured Afro", ("men", "women"), ("short", "medium", "long"), "medium", ("natural", "volume", "shape"), "Can be shaped to the volume and silhouette you prefer."),
    Style("low-taper", "Low Taper Fade", ("men",), ("short", "medium"), "medium", ("clean", "taper", "low-maintenance"), "Keeps the sides neat while retaining length on top."),
    Style("two-strand-twists", "Two-Strand Twists", ("men", "women"), ("short", "medium", "long"), "low", ("natural", "protective", "texture"), "A flexible option for showcasing natural texture."),
    Style("knotless-braids", "Knotless Braids", ("women",), ("medium", "long"), "medium", ("braids", "protective", "low-manipulation"), "A protective option; braid tension and scalp comfort matter."),
    Style("layered-bob", "Layered Bob", ("women",), ("short", "medium"), "medium", ("bob", "layers", "movement"), "Layers can be adjusted to the length and movement you want."),
    Style("waves-taper", "Waves + Taper", ("men",), ("short",), "high", ("waves", "defined", "taper"), "Requires a consistent grooming and wave-maintenance routine."),
    Style("locs", "Locs", ("men", "women"), ("medium", "long"), "medium", ("locs", "natural", "long-term"), "A longer-term style journey that benefits from a considered care routine."),
)


def recommend_styles(
    *,
    audience: str = "all",
    preferred_length: str | None = None,
    maintenance: str | None = None,
    goals: list[str] | None = None,
    limit: int = 5,
) -> list[dict[str, str]]:
    audience = audience.lower()
    goals = [goal.lower() for goal in (goals or [])]
    ranked: list[tuple[int, Style, list[str]]] = []

    for style in CATALOGUE:
        score = 0
        reasons: list[str] = []
        # "all" is a user filter, not a catalogue audience tag: men/women
        # filters must not leak styles intended exclusively for another group.
        if audience != "all" and audience not in style.audiences:
            continue
        score += 2
        reasons.append("available in your selected style range")
        if preferred_length and preferred_length.lower() in style.lengths:
            score += 3
            reasons.append(f"works with your selected {preferred_length.lower()} length")
        if maintenance and maintenance.lower() == style.maintenance:
            score += 2
            reasons.append(f"matches your {maintenance.lower()}-maintenance preference")
        matched = set(goals).intersection(style.tags)
        if matched:
            score += 2 * len(matched)
            reasons.append("matches your goals: " + ", ".join(sorted(matched)))
        ranked.append((score, style, reasons))

    ranked.sort(key=lambda item: (-item[0], item[1].name))
    return [
        {
            "hairstyle_id": style.id,
            "name": style.name,
            "reason": "; ".join(reasons) if reasons else style.note,
            "maintenance": style.maintenance,
        }
        for _, style, reasons in ranked[:max(1, min(limit, 10))]
    ]
