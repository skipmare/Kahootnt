# Kahootn't

[![CI](https://github.com/skipmare/Kahootnt/actions/workflows/ci.yml/badge.svg)](https://github.com/skipmare/Kahootnt/actions/workflows/ci.yml)

A full-stack multiplayer quiz platform where people can create quizzes, invite
collaborators, host timed sessions, join with a game code, and compete on a live
leaderboard.

| Home and quiz discovery | Account and game experience |
| --- | --- |
| ![Kahootn't home page](ppdb_2/testPPDB/src/assets/kahootnt_page1.webp) | ![Kahootn't application page](ppdb_2/testPPDB/src/assets/kahootnt_page2.webp) |

## Features

- Quiz creation, editing, browsing, favorites, and collaborator roles
- Host and player flows connected by a shareable game code and QR code
- Timed questions, scoring, intermediate rankings, and a final podium
- Accounts, profile settings, statistics, friends, and email verification
- Responsive React interface backed by a Flask/PostgreSQL API
- Nginx, Gunicorn, and systemd deployment templates

## Architecture

```text
ppdb_2/testPPDB/    React 19 + Vite frontend
src/app.py          Flask API, SQLAlchemy models, and game-session logic
src/config.py       Environment-backed application configuration
src/wsgi.py         Gunicorn/Flask entry point and database CLI command
sql/schema.sql      PostgreSQL schema reference
nginx/              Redacted reverse-proxy template
service/            Example systemd service
```

During development, Vite serves the frontend on port `5173` and proxies `/api`
requests to Flask on port `5000`.

## Local Development

Requirements:

- Python 3.10 or newer
- Node.js 20 or newer and npm
- PostgreSQL

### 1. Configure the backend

```bash
git clone https://github.com/skipmare/Kahootnt.git
cd Kahootnt
cp .env.example .env
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

Create the PostgreSQL database/user described in `.env`, or set a complete
`DATABASE_URL`. The example uses `postgresql://app:app@localhost:5432/library`
for local development only.

Initialize the tables and start the API:

```bash
cd src
flask --app wsgi init-db
flask --app wsgi run --debug
```

On Windows PowerShell, activate the environment with
`.venv\\Scripts\\Activate.ps1` from the repository root.

### 2. Start the frontend

In a second terminal:

```bash
cd ppdb_2/testPPDB
npm ci
npm run dev
```

Open `http://localhost:5173`.

### 3. Enable email flows

Account verification, password recovery, and collaboration invitations need an
SMTP account. Set `MAIL_USERNAME`, `MAIL_PASSWORD`, and
`MAIL_DEFAULT_SENDER` in `.env`, then set `MAIL_SUPPRESS_SEND=false`. Never
commit real credentials. `PUBLIC_BASE_URL` controls the links placed in those
messages.

## Useful Commands

```bash
# Frontend production build
cd ppdb_2/testPPDB && npm run build

# Frontend lint report
cd ppdb_2/testPPDB && npm run lint

# Backend syntax check
python -m compileall -q src

# Production-style backend process (run from src/)
gunicorn --workers 3 --bind 127.0.0.1:5000 wsgi:app
```

## API Areas

The Flask application groups endpoints around these workflows:

- Accounts, sessions, verification, profiles, and settings
- Quiz/question/answer creation and collaboration
- Quiz discovery, favorites, friends, and statistics
- Live instances, player joins, answer selection, and leaderboard state

The frontend calls the API through same-origin `/api/...` paths, which work with
both the Vite development proxy and the included Nginx deployment pattern.

## Deployment Notes

`nginx/webapp` and `service/webapp.service` are deliberately redacted templates.
Replace every angle-bracket placeholder, keep secrets in the service manager's
environment, build the frontend with `npm run build`, and point Nginx at the
resulting `dist/` directory. Run the Flask application through Gunicorn rather
than the development server.

## Security Scope

This is an educational project and should be reviewed before an internet-facing
production deployment. At minimum, add hardened session handling, CSRF
protection, rate limiting, strict CORS origins, production secret management,
and end-to-end authorization tests.
