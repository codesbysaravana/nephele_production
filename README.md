<p align="center">
  <img src="docs/assets/banner.svg" alt="Nephele, a real-time voice companion for college placement prep" width="100%">
</p>

<p align="center">
  <a href="https://nephele-production.vercel.app/"><b>Live app</b></a> &nbsp;·&nbsp;
  <a href="#how-it-works">How it works</a> &nbsp;·&nbsp;
  <a href="#architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#run-it-locally">Run locally</a> &nbsp;·&nbsp;
  <a href="docs/DEPLOYMENT.md">Deploy</a> &nbsp;·&nbsp;
  <a href="#known-issues">Known issues</a>
</p>

<p align="center">
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-Python-009688?style=for-the-badge&logo=fastapi&logoColor=white">
  <img alt="React 19 and Vite" src="https://img.shields.io/badge/React%2019-Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black">
  <img alt="AssemblyAI" src="https://img.shields.io/badge/STT-AssemblyAI-1f6feb?style=for-the-badge">
  <img alt="GPT-4o-mini" src="https://img.shields.io/badge/LLM-GPT--4o--mini-412991?style=for-the-badge&logo=openai&logoColor=white">
  <img alt="Deepgram Aura" src="https://img.shields.io/badge/TTS-Deepgram%20Aura-13ef93?style=for-the-badge&logoColor=black">
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-ff6b4a?style=for-the-badge">
</p>

<p align="center">
  <img src="docs/assets/landing-desktop.png" alt="Nephele landing page: A little clarity. A lot more confidence." width="100%">
</p>

**Nephele** is a voice assistant for students preparing for campus placements. Open the page, press **Start talking**, and speak. Your words are transcribed as you say them, the answer streams back from the language model, and each sentence is turned into audio the moment it is complete, so she starts talking before the full reply exists. Interrupt her mid-sentence and she stops.

Built by students of the Cloud PeP programme and used weekly by 30+ of them. Co-led by Saravana and Joshua.

## Highlights

| | |
|---|---|
| **Streaming everywhere** | Speech-to-text, the LLM and text-to-speech all stream over one WebSocket. |
| **Barge-in** | Speak while she talks and playback stops right away. |
| **Press to talk** | The microphone starts only when you press the button. Nothing is recorded before that. |
| **Calm by design** | Short, warm answers aimed at interviews, resumes and what comes next. |
| **Stateless** | History lives in memory for the length of the call. Nothing is written to a database. |

## A look inside

<table>
  <tr>
    <td width="33%"><img src="docs/assets/state-ready.png" alt="Ready state with the coral orb"></td>
    <td width="33%"><img src="docs/assets/state-listening.png" alt="Listening state"></td>
    <td width="33%"><img src="docs/assets/state-speaking.png" alt="Speaking state with the waveform orb"></td>
  </tr>
  <tr>
    <td align="center"><b>Ready</b><br>A quiet room.</td>
    <td align="center"><b>Listening</b><br>Streaming transcription.</td>
    <td align="center"><b>Speaking</b><br>Interrupt any time.</td>
  </tr>
</table>

<table>
  <tr>
    <td width="70%"><img src="docs/assets/how-it-works.png" alt="How it works: you speak, Nephele listens, she answers out loud"></td>
    <td width="30%"><img src="docs/assets/landing-mobile.png" alt="Mobile layout of the landing page"></td>
  </tr>
</table>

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

## Architecture

<p align="center">
  <img src="docs/assets/architecture.svg" alt="Architecture: browser on Vercel, Caddy edge, FastAPI voice backend on AWS Lightsail, and three provider APIs" width="100%">
</p>

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, TypeScript. PCM capture and playback in the browser. Hosted on Vercel. |
| Backend | FastAPI with a single WebSocket at `/ws/voice`. Hosted on AWS Lightsail (Mumbai) behind Caddy with automatic HTTPS. |
| Speech-to-text | AssemblyAI Universal-Streaming |
| Language model | OpenAI GPT-4o-mini, streaming, with a `close_connection` tool |
| Text-to-speech | Deepgram Aura, one request per sentence |

**Message protocol** on `/ws/voice`: `ready`, `user_text`, `text`, `interrupted`, `audio_complete`, `error`, `close`.

<details>
<summary><b>Repository structure</b></summary>

```
nephele_production/
├── backend/
│   ├── main.py                  # FastAPI app, CORS, health check
│   ├── routes/voice_routes.py   # /ws/voice: STT -> LLM -> TTS
│   └── tests/
├── frontend/
│   └── src/
│       ├── App.tsx
│       ├── config.ts            # backend URL handling
│       └── components/VoiceOverlay.tsx
└── docs/
    ├── DEPLOYMENT.md
    └── assets/
```
</details>

## What I built

My part of the voice pipeline lives in `backend/routes/voice_routes.py` and `frontend/src/components/VoiceOverlay.tsx`:

- **Streaming speech-to-text and text-to-speech** over a single WebSocket with a defined message protocol.
- **Barge-in.** Speaking while Nephele talks interrupts the current reply and stops playback.
- **A fix for a TTS cancellation race.** Cancel checks never ran while the TTS stream was awaiting the network, so an interrupted reply could keep going. Cancellation now happens while the request is awaited.
- **The October 2026 provider move** from Deepgram to AssemblyAI for speech-to-text, after Deepgram's streaming endpoint stopped returning transcripts from hosting-provider networks.
- **Hosting moves:** Render, then Railway, then AWS Lightsail (December 2026). See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
- Frontend reliability fixes: the mic starts only on a button press, a hosted page never silently falls back to `localhost`, and ending the call stops all mic tracks.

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

Open `http://localhost:5173`, press **Start talking** and allow the microphone. `GET /health` works without keys and reports `voice_configured: false` until all keys are set.

## Testing

```sh
cd frontend && npm ci && npm run build && npm run lint && npm test
cd ../backend && python -m unittest discover -s tests -v
```

Tests cover URL validation, PCM sample rates, missing keys, origin checks, cancellation while awaiting speech, provider failures and history limits. None of them place a real call to the providers, so a live voice call and provider behavior are not covered.

## Known issues

1. `backend/seed_db.py` is a legacy script for a module that no longer exists. Do not run it.
2. Voice quality and latency depend on the network and the three providers. No latency numbers are published because none have been measured.

## Author

**Saravana Priyan**, [@codesbysaravana](https://github.com/codesbysaravana) · [c.saravanapriyan@gmail.com](mailto:c.saravanapriyan@gmail.com)

Co-led with Joshua and the Cloud PeP student team.

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Saravana Priyan.
