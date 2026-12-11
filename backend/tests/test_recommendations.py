from app.services.recommendations import recommend_styles


def test_recommendations_respect_audience():
    results = recommend_styles(audience="women", limit=10)
    names = {item["name"] for item in results}
    assert "Knotless Braids" in names
    assert "Low Taper Fade" not in names


def test_recommendations_prioritize_matching_preferences():
    results = recommend_styles(
        audience="all",
        preferred_length="short",
        maintenance="high",
        goals=["waves"],
    )
    assert results[0]["name"] == "Waves + Taper"


def test_limit_is_bounded():
    assert len(recommend_styles(limit=100)) <= 10
