from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["service"] == "hairlab-api"


def test_analysis_requires_consent():
    response = client.post(
        "/v1/analyze",
        data={"processing_consent": "false"},
        files={"photo": ("portrait.jpg", b"not-an-image", "image/jpeg")},
    )
    assert response.status_code == 400
    assert response.json()["detail"]["code"] == "PROCESSING_CONSENT_REQUIRED"


def test_analysis_rejects_invalid_image():
    response = client.post(
        "/v1/analyze",
        data={"processing_consent": "true"},
        files={"photo": ("portrait.jpg", b"not-an-image", "image/jpeg")},
    )
    assert response.status_code == 400
    assert response.json()["detail"]["code"] == "INVALID_IMAGE"
