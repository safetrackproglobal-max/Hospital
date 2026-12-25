# SafeTrack Hospital (frontend)

The web app for **hospital.safetrackproglobal.com**. It uses the SafeTrack backend (`/api/hosp/*` and `/api/hospital/<id>/*`).

## Run locally

```
npm install
npm start          # http://localhost:3001
```

`REACT_APP_API_URL` (optional) points at the backend; default is the production API. Nothing secret belongs in this repo:
every `REACT_APP_*` value ends up in the public browser bundle.

## Security notes

- Hospital accounts are separate from SafeTrack HSE accounts. Every user signs in with a password and an authenticator code.
- The sign-in token is kept in `sessionStorage` (this tab only). Sessions end after 15 minutes without activity and after 8 hours.
- `vercel.json` sets a strict Content-Security-Policy, HSTS, no framing and no referrer.
