"""MediaPipe Face Mesh adapter for portrait landmark extraction.

Landmarks are geometric points only. They are not used to identify a person.
The selected indices are approximations for broad proportions and need
validation against a diverse, consented dataset before production use.
"""
from io import BytesIO

import numpy as np
from PIL import Image

from app.services.face_geometry import Point


class FaceNotFoundError(ValueError):
    pass


class LandmarkDetectorUnavailable(RuntimeError):
    pass


# MediaPipe Face Mesh landmark indices.
LANDMARK_INDEX = {
    "top_forehead": 10,
    "chin": 152,
    "forehead_left": 103,
    "forehead_right": 332,
    "cheek_left": 234,
    "cheek_right": 454,
    "jaw_left": 172,
    "jaw_right": 397,
}


def extract_face_landmarks(image_bytes: bytes) -> dict[str, Point]:
    try:
        import mediapipe as mp
    except ImportError as exc:
        raise LandmarkDetectorUnavailable(
            "MediaPipe is not installed. Install backend requirements to enable face landmarks."
        ) from exc

    try:
        with Image.open(BytesIO(image_bytes)) as source:
            rgb = np.asarray(source.convert("RGB"))
    except Exception as exc:
        raise ValueError("Unable to decode portrait image.") from exc

    # FaceMesh is instantiated per request. This avoids shared mutable detector
    # state across concurrent API requests; deployments should benchmark load.
    try:
        with mp.solutions.face_mesh.FaceMesh(
            static_image_mode=True,
            max_num_faces=1,
            refine_landmarks=False,
            min_detection_confidence=0.55,
        ) as detector:
            result = detector.process(rgb)
    except AttributeError as exc:
        raise LandmarkDetectorUnavailable(
            "This MediaPipe installation does not expose the Face Mesh API expected by HAIRLAB."
        ) from exc

    if not result.multi_face_landmarks:
        raise FaceNotFoundError(
            "We couldn't find a clear, front-facing face. Try another photo with your full face visible."
        )

    landmarks = result.multi_face_landmarks[0].landmark
    points: dict[str, Point] = {}
    for name, index in LANDMARK_INDEX.items():
        landmark = landmarks[index]
        points[name] = Point(float(landmark.x), float(landmark.y))
    return points
