from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_recommendation_endpoint_returns_preference_matched_styles():
    response = client.post(
        "/v1/recommendations",
        json={
            "audience": "men",
            "preferred_length": "short",
            "maintenance": "high",
            "goals": ["waves"],
            "limit": 5,
        },
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["recommendations"][0]["name"] == "Waves + Taper"


def test_recommendation_endpoint_rejects_invalid_audience():
    response = client.post("/v1/recommendations", json={"audience": "other"})
    assert response.status_code == 422


def test_recommendation_endpoint_has_no_face_shape_exclusion():
    response = client.post(
        "/v1/recommendations",
        json={"audience": "all", "limit": 10},
    )
    assert response.status_code == 200
    assert "face shape is not used to exclude styles" in response.json()["notice"].lower()
