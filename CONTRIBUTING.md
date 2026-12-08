# Contributing to Nephele

Thanks for helping. This is a small student-built project, so the process is light.

## Setup

See [Run it locally](README.md#run-it-locally). You need Python 3.10+, Node 22.12+ and provider keys (OpenAI, AssemblyAI, Deepgram) for a live voice call. Tests and the build need no keys.

## Before you open a pull request

```sh
cd frontend && npm ci && npm run lint && npm run build && npm test
cd ../backend && pip install -r requirements.txt && python -m unittest discover -s tests -v
```

CI runs the same checks.

## Guidelines

- Branch from `main` and keep each pull request to one change.
- Use short commit messages in the form `type(scope): summary`, for example `fix(backend): cancel TTS while awaiting the stream`.
- Add or update a test when you change behavior.
- Never commit secrets. `.env` files are ignored; put new variables in the matching `.env.example`.
- Provider keys never go in a `VITE_` variable. Those are public.

## Reporting bugs and ideas

Open an issue with the template. For security problems, follow [SECURITY.md](SECURITY.md) instead.
