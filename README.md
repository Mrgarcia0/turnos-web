# Turnos Web

[![CI](https://github.com/Mrgarcia0/turnos-web/actions/workflows/ci.yml/badge.svg)](https://github.com/Mrgarcia0/turnos-web/actions/workflows/ci.yml)

The web frontend for [Turnos API](https://github.com/Mrgarcia0/turnos-api): the place where a small business runs its walk-in queues, and the place where its customers take a ticket by scanning a QR code.

A customer points their phone at the QR code taped to the counter, types a name, and gets a ticket — no account, no app. From that moment the page shows how many people are ahead and updates by itself, so they can wait sitting down instead of standing in line.

## Live demo

- **App:** https://turnos-web-257g.onrender.com
- **API docs:** https://turnos-api-toxt.onrender.com/docs

Hosted on Render's free plan: the API sleeps after 15 minutes of inactivity, so the first request can take up to a minute.

## The problem

Small businesses manage walk-in lines with paper or by shouting a name, and the customer has no way to know how many people are ahead or how long the wait is. **Turnos Web** puts that queue in the customer's pocket: the business prints one QR code per queue, the customer scans it and follows their turn from the phone, and the business calls the next person from a panel built for one hand and a small screen.

## Features

- **Landing page** — explains the product in three steps and routes visitors to sign-up, sign-in, or their queues when a session is already open.
- **Business account** — register and log in; the session is kept with its JWT and closes itself when the token expires.
- **My queues** — create, list with live waiting counts, pause/resume, and open the queue panel.
- **QR code per queue** — generated on demand with the queue's public link, ready to print on paper or download as a PNG. Printing hides everything else on the page, so only the QR code reaches the paper.
- **Queue panel** — the big "call next" button, the ticket currently being served with **Served** / **No-show**, and the waiting list with how long each person has been waiting.
- **Public ticket page** — big turn number, the line the customer reads ("Te faltan 2 personas", "¡Es tu turno!"), a vibration when the turn is called, and the turn number in the browser tab so a glance is enough.
- **Take-a-ticket page** — works without an account, tells the customer if the queue is paused, and shows the ticket they already hold instead of the form.
- **Mobile-first** — every button is finger-sized and the layouts are designed at 360 px first.

## Screenshots

| Landing                                  | Taking a ticket                                  | Customer's turn                          |
| ---------------------------------------- | ------------------------------------------------ | ---------------------------------------- |
| ![Landing](docs/screenshots/landing.png) | ![Take ticket](docs/screenshots/take-ticket.jpg) | ![My turn](docs/screenshots/my-turn.jpg) |

| My queues                                 | Queue panel                          | QR code                        |
| ----------------------------------------- | ------------------------------------ | ------------------------------ |
| ![My queues](docs/screenshots/queues.png) | ![Panel](docs/screenshots/panel.png) | ![QR](docs/screenshots/qr.png) |

## Stack

| Layer        | Technology                                                      |
| ------------ | --------------------------------------------------------------- |
| Runtime      | Node.js 26                                                      |
| Language     | TypeScript 6.0 (strict)                                         |
| UI           | React 19.3                                                      |
| Build        | Vite 8.4                                                        |
| Routing      | React Router 8.5                                                |
| Server state | TanStack Query 5.108                                            |
| API contract | `openapi-fetch` 0.17 + `openapi-typescript` 7.13                |
| Styling      | Tailwind CSS 4.3                                                |
| QR codes     | `qrcode` 1.5                                                    |
| Testing      | Vitest 5.1 + Testing Library 16.3 + `user-event` 14.6 + MSW 3.0 |
| Tooling      | ESLint 10 · Prettier 3.10                                       |

## Technical decisions

**Types generated from the API's OpenAPI document.** Nothing about the API contract is hand-written. `npm run api:types` downloads the document from `http://localhost:3000/docs/json` and writes `src/lib/api/schema.d.ts`, which `openapi-fetch` turns into a client where `api.GET('/queues')` knows the query parameters, the response body and the error shapes. A field renamed in the API breaks the build here instead of failing in the browser, and the generated file is excluded from Prettier and ESLint because it is not code anyone edits.

**Polling with TanStack Query instead of a hand-rolled `setInterval`.** The two screens that must stay fresh — the customer's ticket page and the queue panel — use `refetchInterval`, so the refetch is owned by the cache and not by a timer inside a component. That gives three things for free: the request stops when the tab is unfocused and the component unmounts, the data stays in a shared cache keyed by queue and status (`['queues', queueId, 'tickets', status]`), and a mutation only has to invalidate that key to refresh every screen watching it. Calling the next ticket invalidates the tickets of the queue, so the waiting list shortens and the called ticket appears without any manual plumbing.

**MSW in the test suite.** The tests never talk to a real API. `src/test/setup.ts` starts the MSW server before any test module imports the client — `openapi-fetch` captures `globalThis.fetch` when it is instantiated, so the interceptor has to exist first. The handlers keep small in-memory stores (`queues`, `panelTickets`, `publicTickets`), which means a test can create a queue and then read it back, or seed the tickets of a panel the way the database would have them, and assert on the real user flow: type a name, press a button, land on the ticket page. `onUnhandledFrame: 'error'` makes an unmocked request fail loudly instead of silently hitting the network.

**The ticket is kept in `localStorage`, not in the URL.** A customer who takes a ticket gets `turnos.tickets` filled with `{ [queueId]: { ticketId, number } }`. Opening the same QR code again — after a reload, or the next day when the browser reopens the page — shows "Ya tienes el turno 7" with a link to it, instead of a blank form that would only produce a duplicate. The map is keyed by queue, so the same phone can hold a ticket in the barbershop and another in the clinic, and the status is re-checked against the API rather than trusted, so a finished ticket puts the form back.

**The QR library is loaded on demand.** `qrcode` ships a Node build that the browser never needs, so `QueueQrDialog` reaches for it with a dynamic `await import('qrcode')` inside an effect instead of a top-level import. The dependency stays out of the initial bundle and is only downloaded by the business side, the moment an employee opens the QR dialog — a code path a customer's phone never takes.

## Getting started

**Requirements**

- Node.js 26+ and npm 11+
- A running instance of [Turnos API](https://github.com/Mrgarcia0/turnos-api) (see its README for the PostgreSQL setup)

**1. Start the API** — in the `turnos-api` folder:

```bash
npm ci
cp .env.example .env           # bash;  Copy-Item .env.example .env  in PowerShell
docker compose up -d db
npm run db:generate
npx prisma migrate deploy
npm run dev
```

**2. Start the frontend** — in this folder:

```bash
npm ci
cp .env.example .env           # bash;  Copy-Item .env.example .env  in PowerShell
npm run dev
```

The web app is served at `http://localhost:5173` and talks to the API at `http://localhost:3000` (the default in `.env.example`). Both origins must agree: if you change `PORT` in the API, update `VITE_API_URL` here, and keep `http://localhost:5173` in the API's `CORS_ORIGIN`.

**3. Try the whole flow.** Open `http://localhost:5173`, create an account, create a queue, and press **Ver QR**. Open the QR's link in a private window (or scan it with a phone, see below) and take a ticket. Back in the panel, press **Llamar siguiente** and watch the customer's page change.

**Environment variables**

| Variable              | Description                                                                                         | Default                 |
| --------------------- | --------------------------------------------------------------------------------------------------- | ----------------------- |
| `VITE_API_URL`        | Base URL of Turnos API.                                                                             | `http://localhost:3000` |
| `VITE_PUBLIC_APP_URL` | Public base URL used to build the QR links. Falls back to the current origin when unset (optional). | —                       |

Both are inlined by Vite at build time, so restart the dev server after changing them.

## Testing it from your phone on the same Wi-Fi

This is how you check the real thing: scan a queue's QR code with a phone and watch the ticket page update.

1. **Get the PC's IP.** In PowerShell run `ipconfig` and find the `IPv4 Address` of your Wi-Fi or Ethernet adapter (for example `192.168.1.10`).

2. **Point the frontend at that IP.** In this project's `.env` put the IP in both variables:

   ```dotenv
   VITE_API_URL=http://192.168.1.10:3000
   VITE_PUBLIC_APP_URL=http://192.168.1.10:5173
   ```

   `VITE_API_URL` makes the phone call the API on that IP, and `VITE_PUBLIC_APP_URL` makes the QR code point at the frontend on that IP.

3. **Allow that origin in the API.** In the `.env` of **turnos-api** add the frontend origin to `CORS_ORIGIN` (for example `CORS_ORIGIN=http://192.168.1.10:5173`) and restart the API.

4. **Let Node through the Windows firewall.** The first time you start the server on the network, Windows asks for permission: accept it for _Private networks_. If the dialog does not appear, add the rules by hand in _Windows Defender Firewall → Allow an app_, or from PowerShell **as administrator**:

   ```powershell
   New-NetFirewallRule -DisplayName "turnos-api (Node)" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow
   New-NetFirewallRule -DisplayName "turnos-web (Vite)" -Direction Inbound -Protocol TCP -LocalPort 5173 -Action Allow
   ```

5. **Start in LAN mode.** In turnos-web run `npm run dev:lan` (and the API with `npm run dev`). Vite also prints a `Network:` address such as `http://192.168.1.10:5173`.

6. **On the phone**, connected to the same Wi-Fi, open that `Network` address or scan a queue's QR code. If the QR still points at `localhost`, check that `VITE_PUBLIC_APP_URL` uses the IP and restart the dev server (Vite reads the environment when it starts).

> Tip: with `npm run dev:lan` on Windows, the first run may be blocked by Windows Firewall; if the page loads on the PC but not on the phone, revisit steps 3 and 4.

## Scripts

| Script              | What it does                                                      |
| ------------------- | ----------------------------------------------------------------- |
| `npm run dev`       | Start Vite in development mode.                                   |
| `npm run dev:lan`   | Start Vite exposed to the local network (`vite --host`).          |
| `npm run build`     | Type-check and produce the production bundle.                     |
| `npm run preview`   | Serve the built bundle.                                           |
| `npm run typecheck` | Type-check with `tsc -b`.                                         |
| `npm run lint`      | Run ESLint.                                                       |
| `npm run format`    | Format with Prettier.                                             |
| `npm test`          | Run the Vitest suite once.                                        |
| `npm run api:types` | Regenerate `src/lib/api/schema.d.ts` from the API's `/docs/json`. |

## Project structure

```
src/
  features/
    auth/         # register, login, session provider, route guard
    business/     # shell for the authenticated area (header + logout)
    home/         # landing page and 404
    queues/       # queue list, queue panel, QR dialog and the query hooks
    tickets/      # the pages the customer sees: take a ticket, my turn
  lib/
    api/          # generated schema, typed client, error mapping
    router.tsx    # route table
    session.ts    # business session in localStorage
    useDocumentTitle.ts
  test/           # MSW handlers and the render helper for tests
.github/workflows/ci.yml
.env.example
```

Tests live next to the feature they cover (`HomePage.test.tsx`, `panel.test.tsx`, `tickets.test.tsx`); the shared test scaffolding — MSW handlers, the server and `renderApp` — lives in `src/test/`.

## Roadmap

- **WebSockets** — push position changes and the "it's your turn" moment instead of polling every few seconds.
- **Refresh tokens** — a short-lived access token plus a rotating refresh token, so a session survives the 1 h expiry without logging in again.
- **Wait-time estimation** — average service time per queue, to turn "Te faltan 3 personas" into "unos 15 minutos".
- **Deploy it** — publish the app and the API so a queue's QR code can point at a real URL.

## Related

- [turnos-api](https://github.com/Mrgarcia0/turnos-api) — the REST API behind this frontend.
