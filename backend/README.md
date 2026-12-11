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
