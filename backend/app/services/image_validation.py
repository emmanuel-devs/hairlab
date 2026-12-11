from io import BytesIO

from PIL import Image, UnidentifiedImageError


ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}


def validate_image(image_bytes: bytes) -> None:
    if not image_bytes:
        raise ValueError("The uploaded photo is empty.")

    try:
        with Image.open(BytesIO(image_bytes)) as image:
            if image.format not in ALLOWED_FORMATS:
                raise ValueError("Use a JPEG, PNG or WEBP image.")
            image.verify()
    except (UnidentifiedImageError, OSError) as exc:
        raise ValueError("The uploaded file is not a valid image.") from exc
