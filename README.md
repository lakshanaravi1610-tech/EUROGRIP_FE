
# Eurogrip Connect: frontend

Installable web app (PWA) for Eurogrip Connect. React + Vite, plain JavaScript. English, Hindi and Tamil, light and dark themes, offline queueing of sales and orders.

It needs the API in [EUROGRIP_BE](https://github.com/lakshanaravi1610-tech/EUROGRIP_BE).

## Requirements

- Node.js 20.19+ or 22.12+

## Run locally

Start the backend first, then:

```powershell
npm install
npm run dev
```

Open http://localhost:5173. The dev server forwards `/api` to http://localhost:8080; set `BACKEND_URL` if the backend is elsewhere.

## Test and build

```powershell
npm test
npm run build
npm run preview
```

The service worker only exists in the built app.

## Deploying

Build with `npm run build` and publish `dist`. On Vercel, `vercel.json` forwards `/api` to the backend and serves `index.html` for page links; change the address there if the backend moves. Any host must:

- Forward `/api/*` to the backend, so the app and the API share one address. `BACKEND_URL` applies only to `npm run dev` and `npm run preview`.
- Answer other unknown paths with `index.html`, so links such as `/signup?ref=…` work.
- Use HTTPS. Sign-in uses a session cookie and CSRF tokens.
- Not cache `index.html`, `service-worker.js` or `offline-core.js` for long periods.

## Working on the app

- Translations are in `src/i18n/messages_{en,hi,ta}.properties`. Add new keys to all three (a test checks this).
- Pages and the roles that may open them are listed in `src/routes.js`. The server enforces roles independently.
- Offline storage and sync live in `public/offline-core.js`, shared by the app and the service worker.
