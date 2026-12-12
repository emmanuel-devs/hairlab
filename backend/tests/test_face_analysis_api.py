from io import BytesIO

from fastapi.testclient import TestClient
from PIL import Image

from app.main import app
from app.services.face_geometry import Point
from app.services.landmark_detector import FaceNotFoundError

client = TestClient(app)


def jpeg_bytes():
    image = Image.new("RGB", (320, 400), color=(180, 140, 120))
    buffer = BytesIO()
    image.save(buffer, format="JPEG")
    return buffer.getvalue()


def sample_landmarks():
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


def test_analyze_requires_consent():
    response = client.post(
        "/v1/analyze",
        data={"processing_consent": "false"},
        files={"photo": ("portrait.jpg", jpeg_bytes(), "image/jpeg")},
    )
    assert response.status_code == 400
    assert response.json()["detail"]["code"] == "PROCESSING_CONSENT_REQUIRED"


def test_analyze_returns_face_estimate_and_ranked_styles(monkeypatch):
    # main.py imports the detector function directly; patch the route module's
    # binding so this unit test does not run inference on a synthetic blank image.
    monkeypatch.setattr("app.main.extract_face_landmarks", lambda _image: sample_landmarks())
    response = client.post(
        "/v1/analyze",
        data={
            "processing_consent": "true",
            "audience": "men",
            "preferred_length": "short",
            "maintenance": "high",
            "goals": "waves",
        },
        files={"photo": ("portrait.jpg", jpeg_bytes(), "image/jpeg")},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["estimates"]["face_shape"]
    assert 0 <= payload["estimates"]["confidence"] <= 1
    assert payload["recommendations"][0]["name"] == "Waves + Taper"


def test_analyze_returns_clear_error_when_no_face(monkeypatch):
    def no_face(_image):
        raise FaceNotFoundError("No face found.")

    monkeypatch.setattr("app.main.extract_face_landmarks", no_face)
    response = client.post(
        "/v1/analyze",
        data={"processing_consent": "true"},
        files={"photo": ("portrait.jpg", jpeg_bytes(), "image/jpeg")},
    )
    assert response.status_code == 422
    assert response.json()["detail"]["code"] == "FACE_NOT_FOUND"
