import pytest

from app.services.face_geometry import Point, estimate_face_shape, measure_face


def sample_points():
    return {
        "top_forehead": Point(0.50, 0.10),
        "chin": Point(0.50, 0.90),
        "forehead_left": Point(0.32, 0.25),
        "forehead_right": Point(0.68, 0.25),
        "cheek_left": Point(0.25, 0.48),
        "cheek_right": Point(0.75, 0.48),
        "jaw_left": Point(0.31, 0.72),
        "jaw_right": Point(0.69, 0.72),
    }


def test_measure_face_returns_expected_ratios():
    measurements = measure_face(sample_points())
    assert measurements.face_length == pytest.approx(0.8)
    assert measurements.length_to_width == pytest.approx(1.6)


def test_estimate_is_labelled_as_broad_estimate():
    measurements = measure_face(sample_points())
    shape, confidence, explanation = estimate_face_shape(measurements)
    assert shape.endswith("-like")
    assert 0 <= confidence <= 1
    assert explanation


def test_missing_landmarks_raise_clear_error():
    with pytest.raises(ValueError, match="Missing facial landmarks"):
        measure_face({"chin": Point(0.5, 0.9)})
