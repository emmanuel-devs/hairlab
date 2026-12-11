# HAIRLAB API

FastAPI foundation for photo analysis and virtual hairstyle try-on.

## Run locally

```bash
cd backend
python -m venv .venv
# Activate the environment, then:
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Health check: `http://localhost:8000/health`  
Interactive API docs: `http://localhost:8000/docs`

## Current behaviour

- Validates image format and upload size.
- Requires explicit processing consent on both image endpoints.
- Processes uploads in memory; this scaffold does not persist user photos.
- Exposes stable analysis and try-on response contracts.
- Returns a clear 503 response until a production AI provider is configured.

## Before production

- Select and evaluate an image AI provider for identity preservation across skin tones, face shapes, hair textures and lengths.
- Implement provider timeouts, retries, rate limits, quotas and request tracing without logging image contents.
- Restrict CORS to production app origins.
- Add authenticated accounts, user-controlled retention and deletion workflows.
- Add a separate opt-in before any photo can be used for model improvement.
- Review provider retention, regional processing, security and contractual terms.


## Face landmarks and recommendations

The `/v1/analyze` endpoint now uses the MediaPipe Face Mesh API to locate
facial landmarks, measure broad face proportions and return a cautious
face-shape estimate together with preference-ranked hairstyles.

Use Python 3.11 for the initial MediaPipe environment while compatibility is
validated:

```bash
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pytest
uvicorn app.main:app --reload --host 0.0.0.0
```

The mobile app calls `/v1/analyze` after the user enables photo-processing
consent. Configure `EXPO_PUBLIC_HAIRLAB_API_URL` in the Expo environment.
For a physical phone, use the development computer's LAN IP address rather
than `localhost`.

Important limitations:
- The landmark indices and face-shape thresholds are initial heuristics and
  need calibration with representative, consented portraits.
- A face-proportion estimate is not a definitive face-shape label.
- Hair texture and hair length are not inferred by this landmark detector.
- Recommendations use user-entered preferences; face shape does not exclude
  any style.
- Real generative hairstyle try-on is still not connected.


## Virtual hairstyle try-on provider

The API includes an optional Replicate adapter. It is deliberately disabled by
default. To enable it, choose and test a Replicate image-editing model that
accepts a portrait image and a natural-language edit prompt, then configure
these variables in the backend environment:

```env
HAIRLAB_TRYON_PROVIDER=replicate
REPLICATE_API_TOKEN=your_server_side_token
REPLICATE_MODEL_VERSION=your_model_version_hash
REPLICATE_IMAGE_INPUT_FIELD=image
REPLICATE_PROMPT_INPUT_FIELD=prompt
```

The input-field names must match the selected model's published input schema.
Never put the Replicate token in the mobile app or an Expo public variable.
The API sends the image to Replicate as a request data URI and returns the
provider's output URL. The provider's own retention and processing terms apply;
HAIRLAB's in-memory handling does not mean the third-party provider does not
process or retain the image.

The mobile Try-on screen offers a "Try this hairstyle" action on recommendation
cards. It requires a selected portrait and explicit photo-processing consent.
Generated previews can contain identity or hair-detail errors and should be
treated as visual references, not guaranteed salon outcomes.

### Selecting a model before production

Do not enable a model just because it accepts image prompts. Evaluate it on a
consented test set across skin tones, face shapes, hair textures, hairlines,
lengths and protective styles. Check identity preservation, output quality,
latency, cost, provider retention and commercial terms. The adapter is generic
because Replicate model input schemas differ; verify the model's input fields
and output format before enabling it.
