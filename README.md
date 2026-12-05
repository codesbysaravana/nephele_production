<p align="center">
  <img src="docs/assets/landing-desktop.png" alt="Nephele landing page with the robot mascot and a Start a conversation button" width="100%">
</p>

<h1 align="center">Nephele</h1>

<p align="center">
  A real-time voice assistant for college placement prep.<br>
  Talk through interviews and resumes; she answers out loud, and you can interrupt her.
</p>

<p align="center">
  <a href="https://nephele-production.vercel.app/">Live app</a> &nbsp;|&nbsp;
  <a href="#how-it-works">How it works</a> &nbsp;|&nbsp;
  <a href="#what-i-built">What I built</a> &nbsp;|&nbsp;
  <a href="#run-it-locally">Run it locally</a> &nbsp;|&nbsp;
  <a href="#known-issues">Known issues</a>
</p>

<p align="center">
  <img alt="Python FastAPI" src="https://img.shields.io/badge/FastAPI-Python-009688?style=flat-square&logo=fastapi">
  <img alt="React 19 + Vite" src="https://img.shields.io/badge/React%2019-Vite-61DAFB?style=flat-square&logo=react">
  <img alt="AssemblyAI" src="https://img.shields.io/badge/STT-AssemblyAI-1f6feb?style=flat-square">
  <img alt="GPT-4o-mini" src="https://img.shields.io/badge/LLM-GPT--4o--mini-412991?style=flat-square">
  <img alt="Deepgram Aura" src="https://img.shields.io/badge/TTS-Deepgram%20Aura-13ef93?style=flat-square">
</p>

Nephele is a voice assistant built for students at my college. You open the page, press **Start a conversation**, and talk. Speech is transcribed as you speak, the answer streams back from the language model, and each sentence is turned into audio as soon as it is complete, so she starts talking before the full reply exists.

Joshua and I co-led the project with the rest of the Cloud PeP student team.

## Status

- **Live:** frontend on Vercel at [nephele-production.vercel.app](https://nephele-production.vercel.app/), backend on Railway.
- **Open endpoint.** The voice WebSocket has an origin check but no sign-in and no usage quota, and it calls paid providers. See [Known issues](#known-issues).
- Deployment details and the history of the October 2026 provider and host change are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

<table>
  <tr>
    <td width="68%"><img src="docs/assets/landing-desktop.png" alt="Desktop view"></td>
    <td width="32%"><img src="docs/assets/landing-mobile.png" alt="Mobile view"></td>
  </tr>
</table>

## What I built

My part of the voice pipeline, in `backend/routes/voice_routes.py` and `frontend/src/components/VoiceOverlay.tsx`:

- **Streaming speech-to-text and text-to-speech** over a single WebSocket, with a defined message protocol (`ready`, `user_text`, `text`, `interrupted`, `audio_complete`, `error`, `close`).
- **Barge-in.** Speaking while Nephele talks interrupts the current reply and stops playback.
- **A fix for a TTS cancellation race.** Cancel checks never ran while the TTS stream was awaiting the network, so an interrupted reply could keep going. The cancellation now happens while the request is awaited.
- **The October 2026 move** from Deepgram to AssemblyAI for speech-to-text, and from Render to Railway for the backend.
- Reliability fixes on the frontend: the mic starts only when you press the button, a hosted page never silently falls back to `localhost`, and ending the call stops all mic tracks.

## How it works

```mermaid
sequenceDiagram
    participant Student
    participant Browser
    participant FastAPI
    participant AssemblyAI
    participant GPT4o as GPT-4o-mini
    participant TTS as Deepgram Aura

    Student->>Browser: Speaks into mic
    loop PCM chunks (16 kHz)
        Browser->>FastAPI: WebSocket audio bytes
        FastAPI->>AssemblyAI: Forward audio
    end
    AssemblyAI-->>FastAPI: Final transcript (end of turn)
    FastAPI->>GPT4o: Transcript + bounded history
    loop Token streaming
        GPT4o-->>FastAPI: Tokens
        Note over FastAPI: Buffer to a sentence boundary
        FastAPI->>TTS: One sentence
        TTS-->>FastAPI: PCM audio (24 kHz)
        FastAPI-->>Browser: Audio bytes over WebSocket
    end
    Browser-->>Student: Nephele speaks
```

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, TypeScript, PCM capture and playback in the browser |
| Backend | FastAPI, one WebSocket at `/ws/voice` |
| Speech-to-text | AssemblyAI Universal-Streaming |
| Language model | OpenAI GPT-4o-mini, streaming, with a `close_connection` tool |
| Text-to-speech | Deepgram Aura, one request per sentence |

Conversation history lives in memory for the length of the connection and is bounded. Nothing is written to a database. Calls stop after 15 minutes.

<details>
<summary><b>Repository structure</b></summary>

```
nephele_production/
├── backend/
│   ├── main.py              # FastAPI app, CORS, health check
│   ├── routes/voice_routes.py   # /ws/voice: STT -> LLM -> TTS
│   └── tests/test_voice.py
├── frontend/
│   └── src/
│       ├── App.tsx
│       ├── config.ts        # backend URL handling
│       └── components/VoiceOverlay.tsx
└── docs/
    ├── DEPLOYMENT.md
    └── assets/
```
</details>

## Run it locally

You need Python 3.10+, Node 22.12+, and keys for OpenAI, AssemblyAI and Deepgram.

```sh
python3 -m venv .venv && . .venv/bin/activate
pip install -r backend/requirements.txt
cp backend/.env.example backend/.env   # add your three keys; never commit it
cd backend && uvicorn main:app --port 8000
```

In a second terminal:

```sh
cd frontend
npm ci
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`, press **Start a conversation** and allow the microphone. `GET /health` works without keys and reports `voice_configured: false` until all three are set.

## Testing

```sh
cd frontend && npm ci && npm run build && npm run lint && npm test && npm audit
cd ../backend && python -m unittest discover -s tests -v
```

The tests cover URL validation, PCM sample rates, missing keys, origin checks, cancellation while awaiting speech, provider failures and history limits. Mocked browser tests cover desktop and mobile layouts, mic capture, reconnect and denied permission. None of them place a real call to the providers, so a live voice call, Railway cold starts and provider behavior are not covered by tests.

## Known issues

1. **No authentication or quota on `/ws/voice`.** The origin check is not access control. Anyone who can reach the endpoint can spend provider credits.
2. The first request after the Railway service sleeps can time out. Retry once.
3. `backend/seed_db.py` is a legacy script for a module that no longer exists. It is unused and should not be run.
4. Voice quality and latency depend on the network and the three providers. I have not published latency numbers because I have not measured them.

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Saravana Priyan C.
