"""Explainable face-proportion estimates from normalized facial landmarks.

This module does not detect faces. A vetted landmark detector must provide
normalized points (0..1) before these calculations can be used with portraits.
The resulting shape is a styling aid, never a definitive classification.
"""
from dataclasses import dataclass
from math import hypot


@dataclass(frozen=True)
class Point:
    x: float
    y: float


@dataclass(frozen=True)
class FaceMeasurements:
    face_length: float
    forehead_width: float
    cheekbone_width: float
    jaw_width: float
    length_to_width: float
    jaw_to_cheek: float
    forehead_to_cheek: float


def _distance(a: Point, b: Point) -> float:
    return hypot(a.x - b.x, a.y - b.y)


def measure_face(points: dict[str, Point]) -> FaceMeasurements:
    required = {
        "top_forehead", "chin", "forehead_left", "forehead_right",
        "cheek_left", "cheek_right", "jaw_left", "jaw_right",
    }
    missing = required - points.keys()
    if missing:
        raise ValueError(f"Missing facial landmarks: {', '.join(sorted(missing))}")

    face_length = _distance(points["top_forehead"], points["chin"])
    forehead = _distance(points["forehead_left"], points["forehead_right"])
    cheeks = _distance(points["cheek_left"], points["cheek_right"])
    jaw = _distance(points["jaw_left"], points["jaw_right"])

    if min(face_length, forehead, cheeks, jaw) <= 0:
        raise ValueError("Facial landmarks must produce positive measurements.")

    return FaceMeasurements(
        face_length=face_length,
        forehead_width=forehead,
        cheekbone_width=cheeks,
        jaw_width=jaw,
        length_to_width=face_length / cheeks,
        jaw_to_cheek=jaw / cheeks,
        forehead_to_cheek=forehead / cheeks,
    )


def estimate_face_shape(m: FaceMeasurements) -> tuple[str, float, str]:
    """Return a broad estimate, confidence and an explanation.

    Thresholds are intentionally conservative and should be calibrated using
    a representative, consented validation set before production use.
    """
    ratio = m.length_to_width
    jaw = m.jaw_to_cheek
    forehead = m.forehead_to_cheek

    if ratio >= 1.48 and jaw <= 0.88:
        return ("oval-like", 0.55, "The measured face length is notably greater than cheek width.")
    if ratio >= 1.55 and jaw > 0.90 and forehead > 0.90:
        return ("oblong-like", 0.50, "The measured face is long with relatively similar upper and lower widths.")
    if 0.92 <= ratio <= 1.08 and abs(forehead - jaw) <= 0.10:
        return ("round-or-square-like", 0.40, "The measured length and width are similar; jaw definition needs visual confirmation.")
    if m.cheekbone_width > m.forehead_width * 1.12 and m.cheekbone_width > m.jaw_width * 1.12:
        return ("diamond-like", 0.45, "Cheek width is greater than the measured forehead and jaw widths.")
    if jaw >= 0.94 and forehead >= 0.94:
        return ("square-or-heart-like", 0.35, "Upper and lower face widths are relatively broad; more landmarks are needed.")
    return ("undetermined", 0.20, "The proportions do not strongly match a broad shape pattern.")
