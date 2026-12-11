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



def test_recommendations_respect_requested_limit():
    response = client.post(
        "/v1/recommendations",
        json={
            "audience": "all",
            "preferred_length": "medium",
            "maintenance": "medium",
            "goals": ["natural"],
            "limit": 3,
        },
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert len(payload["recommendations"]) == 3
    assert all(
        {"hairstyle_id", "name", "reason", "maintenance"} <= set(item)
        for item in payload["recommendations"]
    )


def test_recommendations_filter_by_audience():
    response = client.post(
        "/v1/recommendations",
        json={"audience": "women", "limit": 10},
    )
    assert response.status_code == 200
    names = {item["name"] for item in response.json()["recommendations"]}
    assert "Knotless Braids" in names
    assert "Layered Bob" in names
    assert "Low Taper Fade" not in names
