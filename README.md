# Archer C54 Router Manager

নিজের TP-Link Archer C54 রাউটার পরিচালনার জন্য একটি লোকাল-ফার্স্ট Android অ্যাপ —
ড্যাশবোর্ড, কানেক্টেড ডিভাইস, Wi-Fi/Guest নেটওয়ার্ক, ব্লক, QoS, প্যারেন্টাল কন্ট্রোল,
অ্যালার্ট, ইতিহাস, অটোমেশনসহ মোট ২৬টি ফিচার।

An advanced, local-first Android app (Expo / React Native / TypeScript) to
manage a TP-Link Archer C54 home router — all 26 agreed features, from live
dashboard and device control to automation and VPN-based remote access.

> **Current state: scaffold + demo data.** TP-Link publishes no official
> local API for the Archer C54, so the real protocol must be discovered and
> verified read-only against the owner's actual firmware before any router
> write is enabled. Until then the UI runs on a clearly labelled mock client
> and `ArcherC54Client` refuses writes. See
> [docs/PROTOCOL_DISCOVERY.md](docs/PROTOCOL_DISCOVERY.md).

## Features

All 26 features, with capability source, risk and status:
[docs/FEATURES.md](docs/FEATURES.md). In code they live in
`src/features/featureCatalog.ts`, and tests enforce the catalog stays at
exactly 26 unique features.

## How it works

```text
Phone app ──(home LAN / VPN only)──▶ 192.168.0.1 (Archer C54)
   │                                     ▲
   ├─ MockRouterClient (demo data)       │ verified web-management
   └─ ArcherC54Client (safe stub) ───────┘ protocol, capability by capability
```

- The app never runs on the router; it talks to it over the LAN.
- Router admin password lives only in the device secure store
  (`expo-secure-store`), behind a biometric/PIN gate. It is never committed,
  logged, or sent to any cloud service.
- Writes are gated by a safety policy: read-only by default, explicit
  confirmation for medium risk and above, a settings snapshot before
  high-risk/destructive changes, and a change log for everything.
- Remote access goes through a private VPN/Tailscale-style network. The
  router admin interface is **never** exposed directly to the internet.

Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) ·
[docs/SECURITY.md](docs/SECURITY.md) · [ROADMAP.md](ROADMAP.md)

## Run it

```bash
npm install
npm test          # vitest: catalog, safety policy, mock client
npm run typecheck # tsc --noEmit
npm start         # Expo dev server; open on Android (Expo Go / dev build)
```

Copy `.env.example` to `.env` for local settings (router LAN host, client
selection). No secrets belong in `.env` — the router password is entered in
the app only.

## Project layout

```text
App.tsx                     Dark dashboard shell, 6 tabs, demo data
src/domain/types.ts         Domain model (devices, Wi-Fi, rules, snapshots…)
src/features/featureCatalog.ts  The 26 features: source, risk, status
src/router/RouterClient.ts  Backend contract for every feature group
src/router/MockRouterClient.ts  In-memory demo backend
src/router/ArcherC54Client.ts   Real adapter: safe stub + unauthenticated probe
src/router/safety.ts        Read-only default, confirmation, snapshot policy
src/services/               Secure credentials, biometric gate, notifications
src/ui/components.tsx       Theme + shared UI pieces
tests/                      Vitest suites
docs/                       Features, architecture, protocol discovery, security
```

## Disclaimer

Unofficial personal project. Not affiliated with or endorsed by TP-Link.
"Archer" and "TP-Link" are trademarks of their owner. Use on your own router
only, at your own risk; wrong network settings can disconnect your home —
which is exactly why writes stay disabled until verified.
