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



## Deploy to Render

The repository includes a root-level `render.yaml` Blueprint. In Render,
choose **New → Blueprint**, connect `emmanuel-devs/hairlab`, and select the
repository. Render will read the Blueprint and create the `hairlab-api`
Python web service.

The Blueprint:
- Uses Python 3.11.11 for the MediaPipe dependency.
- Builds from the `backend` directory.
- Starts FastAPI with Uvicorn on Render's assigned `$PORT`.
- Uses `/health` as its health-check endpoint.
- Prompts you to enter `REPLICATE_API_TOKEN` as a secret environment value.

After the first deploy, open the service's **Environment** page and confirm
`HAIRLAB_TRYON_PROVIDER=replicate` and the Replicate token are present. Do not
put the token in GitHub, the mobile app, or an `EXPO_PUBLIC_*` variable.
Redeploy after adding or changing secrets.

Test the deployment at `https://YOUR-SERVICE.onrender.com/health` and
`https://YOUR-SERVICE.onrender.com/docs`. The service URL is assigned by
Render and must be copied from the Render dashboard; do not guess it.

The free Render web-service plan is intended for initial integration testing.
It can spin down after inactivity, so the first request after idle may be slow.
For a production mobile app, choose an always-on paid instance after measuring
latency and traffic.

## Virtual hairstyle try-on provider

The initial adapter uses Replicate's official
`flux-kontext-apps/change-haircut` model. It accepts an input image, haircut,
hair color, gender, aspect ratio and output format. HAIRLAB currently maps its
catalogue styles to approximate model haircut labels; exact styles such as a
specific taper design or braid pattern must be evaluated before being promised
as exact matches.

The model is listed at approximately USD $0.04 per generated output at the
time this integration was prepared. Confirm current pricing in Replicate
before launch. Provider processing and retention terms apply to portraits
sent for generation.

The provider is enabled by the Render Blueprint, but will not work until you
supply a valid `REPLICATE_API_TOKEN`. The token belongs only in Render's
backend environment settings.
