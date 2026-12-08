# Security policy

## Reporting a vulnerability

Please do not open a public issue for a security problem. Use GitHub's private reporting instead: **Security tab, then "Report a vulnerability"** on this repository. If that is not available, email c.saravanapriyan@gmail.com with the details and steps to reproduce.

You can expect a first reply within a few days. This is a student project maintained in spare time, so fixes may take longer than at a company, but reports are taken seriously.

## Scope

- The voice backend (`backend/`) and the web frontend (`frontend/`).
- Provider API keys live only in the backend environment and must never appear in the repository, the frontend bundle or logs. If you find one, report it right away.

## Supported versions

Only the current `main` branch is supported.
