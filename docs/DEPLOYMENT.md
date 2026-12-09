# Deployment

Nephele has two parts: a static frontend on **Vercel** and a FastAPI voice backend on an **AWS Lightsail** instance (Mumbai). The browser talks to the backend over a secure WebSocket at `/ws/voice`.

| Part | Where | Notes |
|---|---|---|
| Frontend | Vercel | Root directory `frontend`, build `npm run build`, output `dist`, Node 22.12+ |
| Backend | AWS Lightsail, `ap-south-1`, Ubuntu 24.04, 1 GB plan | FastAPI under systemd, behind Caddy |
| HTTPS | Caddy | Automatic Let's Encrypt certificate for the backend hostname |

Cost: the 1 GB Lightsail plan is a flat monthly price with a static IP included.

## Backend on Lightsail

1. **Create the instance.** Lightsail, Linux/Unix, Ubuntu 24.04, region Mumbai, the 1 GB plan. Add a 1 GB swap file.
2. **Attach a static IP** (free while attached). Open ports **22, 80 and 443** in the instance firewall.
3. **Pick a hostname** that points to the static IP, for example your own domain, or a wildcard DNS name such as `<ip-with-dashes>.sslip.io`. Caddy needs a real hostname to issue a certificate.
4. **Install the app.**
   ```sh
   sudo apt update && sudo apt install -y python3-venv git caddy
   git clone https://github.com/codesbysaravana/nephele_production.git
   cd nephele_production
   python3 -m venv .venv && . .venv/bin/activate
   pip install -r backend/requirements.txt
   ```
5. **Add secrets** in a root-owned file, for example `/etc/nephele/.env` with mode `640`:
   ```sh
   OPENAI_API_KEY=...
   ASSEMBLYAI_API_KEY=...
   DEEPGRAM_API_KEY=...
   ALLOWED_ORIGINS=https://YOUR-FRONTEND-ORIGIN
   PORT=8000
   ```
   `ALLOWED_ORIGINS` is a comma-separated list of exact frontend origins with no trailing slash. Never commit this file.
6. **Run it as a service.** `/etc/systemd/system/nephele.service`:
   ```ini
   [Unit]
   Description=Nephele voice backend
   After=network.target

   [Service]
   WorkingDirectory=/home/ubuntu/nephele_production/backend
   EnvironmentFile=/etc/nephele/.env
   ExecStart=/home/ubuntu/nephele_production/.venv/bin/uvicorn main:app --host 127.0.0.1 --port 8000
   Restart=always
   User=ubuntu

   [Install]
   WantedBy=multi-user.target
   ```
   ```sh
   sudo systemctl daemon-reload && sudo systemctl enable --now nephele
   ```
7. **Put Caddy in front.** `/etc/caddy/Caddyfile`:
   ```
   YOUR-HOSTNAME {
       reverse_proxy 127.0.0.1:8000
   }
   ```
   ```sh
   sudo systemctl reload caddy
   ```
   Caddy proxies WebSocket upgrades without extra configuration.
8. **Check it.**
   ```sh
   curl https://YOUR-HOSTNAME/health
   # {"status":"ok","voice_configured":true}
   ```
   `voice_configured` is `true` only when all provider keys are set.

To update: `git pull`, `pip install -r backend/requirements.txt`, `sudo systemctl restart nephele`.

## Frontend on Vercel

Set the public build variable for **Production**:

```
VITE_WS_URL=https://YOUR-HOSTNAME
# Optional preferred backend. Used only while its /health answers within 2 seconds;
# otherwise VITE_WS_URL is used and woken in the background.
# VITE_WS_PRIMARY_URL=https://YOUR-PRIMARY-HOST
```

- It is an origin, not `/ws/voice`. HTTP(S) origins are converted to WS(S).
- An HTTPS page rejects an insecure backend, and a hosted build never falls back to `localhost`.
- Vite substitutes variables at build time, so **changing it needs a redeploy**.
- Preview deployments need the variable set for Preview too, and their origins added to `ALLOWED_ORIGINS`.
- Never put provider keys in a `VITE_` variable. They are public.

## Verifying

Without paid calls you can check `/health`, and that a WebSocket from an allowed origin receives `ready` while one from another origin is rejected with 403. A real voice call also exercises AssemblyAI, OpenAI and Deepgram, so try one in the browser after each deploy.

## History

- **Render, then Railway (October 2026).** Around October 16, Deepgram's streaming speech-to-text stopped returning transcripts for traffic from Render's and Railway's networks, while the same audio and key worked from other networks. Speech-to-text moved to AssemblyAI and the backend moved to Railway. Text-to-speech stays on Deepgram Aura, whose HTTPS API was unaffected.
- **Lightsail (December 2026).** The Railway trial ended, so the backend moved to a Lightsail instance with a static IP and Caddy HTTPS. The `/ws/voice` protocol did not change.
