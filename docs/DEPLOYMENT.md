# Deployment

## Railway and Vercel setup

There are no checked-in `railway.json` or `vercel.json` files. Verify the
following **before merging**:

| Service | Required setting |
| --- | --- |
| Railway | Start `uvicorn main:app --host 0.0.0.0 --port $PORT` |
| Railway | `OPENAI_API_KEY`, `ASSEMBLYAI_API_KEY` and `DEEPGRAM_API_KEY` set privately |
| Railway | `ALLOWED_ORIGINS` contains the exact Vercel/custom frontend origin(s), comma-separated, without trailing slashes |
| Railway | Health path `/health`; WebSocket connections supported |
| Vercel | Root directory `frontend`; build `npm run build`; output `dist`; Node 22.12+ |
| Vercel | Public build variable `VITE_WS_URL=https://YOUR-BACKEND.up.railway.app` |

`VITE_WS_URL` is an origin (optionally a base path), **not** `/ws/voice`. HTTP(S)
origins are converted to WS(S). A hosted frontend will not silently connect to
`localhost`. HTTPS pages reject an insecure backend. Vite substitutes variables at
build time, so changing this value requires a rebuild. Never put provider secrets
in a `VITE_` variable. Both preview and production frontend origins must be allowed
explicitly on the backend if you want voice to work on both.

**Verification boundary:** a clean install, production frontend build, lint, unit
regressions, mocked browser voice flows and local keyless backend startup can be
tested without credentials. They do not prove a paid AssemblyAI/Deepgram/OpenAI voice call,
Railway cold-start behavior, or current deployed dashboard values. A first request
to a sleeping service may time out; retry once it is awake.


---

## What changed in October 2026

**Speech-to-text moved from Deepgram to AssemblyAI, and the backend moved from
Render to Railway.** Around October 16, Deepgram's streaming endpoint stopped
returning transcripts for traffic sent from Render's and Railway's networks:
speech-start events still arrived, but no transcription results ever came back,
while the identical audio, key and parameters transcribed normally from other
networks. Text-to-speech over Deepgram's HTTPS API is unaffected, so Nephele's
voice output still uses Deepgram Aura.

The current production setup:

- **Frontend:** Vercel, unchanged. It only needs `VITE_WS_URL` pointing at the
  Railway backend origin (a rebuild is required after changing it).
- **Backend:** Railway, running the same FastAPI app from this repository.
- **STT:** AssemblyAI Universal-Streaming (`ASSEMBLYAI_API_KEY`).
- **LLM:** OpenAI GPT-4o-mini (`OPENAI_API_KEY`), unchanged.
- **TTS:** Deepgram Aura Asteria (`DEEPGRAM_API_KEY`), unchanged.

The WebSocket protocol between the frontend and backend (`/ws/voice`) is
unchanged, so no frontend code change was needed for the switch.
