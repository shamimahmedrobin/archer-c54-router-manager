# Archer C54 Router Manager

নিজের TP-Link Archer C54 রাউটার পরিচালনার জন্য একটি লোকাল-ফার্স্ট Android অ্যাপ —
ড্যাশবোর্ড, কানেক্টেড ডিভাইস, Wi-Fi/Guest নেটওয়ার্ক, ব্লক, QoS, প্যারেন্টাল কন্ট্রোল,
অ্যালার্ট, ইতিহাস, অটোমেশনসহ মোট ২৬টি ফিচার।

An advanced, local-first Android app (Expo / React Native / TypeScript) to
manage a TP-Link Archer C54 home router — all 26 agreed features, from live
dashboard and device control to automation and VPN-based remote access.

> **Current state: real connection setup, protocol not verified yet.**
> There is no fictional data anywhere in this app. TP-Link publishes no official
> local API for the Archer C54, so the real protocol must be discovered and
> verified read-only against the owner's actual firmware before login or any
> router write is enabled. Today the app can check whether the router page
> answers on your LAN and save the admin password in the phone's secure
> store; every other screen shows an honest empty state. See
> [docs/PROTOCOL_DISCOVERY.md](docs/PROTOCOL_DISCOVERY.md).

## Features

All 26 features, with capability source, risk and status:
[docs/FEATURES.md](docs/FEATURES.md). In code they live in
`src/features/featureCatalog.ts`, and tests enforce the catalog stays at
exactly 26 unique features.

## How it works

```text
Phone app ──(home LAN / VPN only)──▶ 192.168.0.1 (Archer C54)
   │
   └─ ArcherC54Client ── unauthenticated reachability probe today;
                         verified web-management protocol later,
                         capability by capability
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

## Download the Android app (APK)

Every update pushed to `main` automatically builds a new Android APK on
GitHub Actions and publishes it as a GitHub Release with a new version:

- **Releases:** https://github.com/shamimahmedrobin/archer-c54-router-manager/releases
  — download `ArcherC54Manager-v<version>.apk` from the latest release
  (a `.sha256` checksum file sits next to it).
- **Actions artifacts:** the same APK is attached to each
  [Android APK workflow run](https://github.com/shamimahmedrobin/archer-c54-router-manager/actions/workflows/android.yml).

Version rule (automatic, no manual bump): `versionCode = 1000 + run number`,
`versionName = <major.minor from package.json>.<run number>` — e.g. run 1
publishes **v0.1.1** (code 1001), run 2 publishes **v0.1.2**, and so on.
The version is shown in the app header and Activity tab.

> **Signing note:** CI currently signs with the default debug keystore that
> Expo/Gradle generates, because no release keystore secret is configured
> yet. That installs fine for personal use and updates keep working while
> the key stays the same. Before public distribution, add a real release
> keystore via GitHub Actions secrets; changing the signing key later means
> uninstalling the old app before installing the newly signed one.

## Run it locally

```bash
npm install
npm test          # vitest: catalog, safety policy, versioning
npm run typecheck # tsc --noEmit
npm start         # Expo dev server; open on Android (Expo Go / dev build)
```

Copy `.env.example` to `.env` for local settings (default router LAN host,
optional version overrides). No secrets belong in `.env` — the router
password is entered in the app only.

## Project layout

```text
App.tsx                     Real connection setup + honest empty states, 6 tabs
src/domain/types.ts         Domain model (devices, Wi-Fi, rules, snapshots…)
src/features/featureCatalog.ts  The 26 features: source, risk, status
src/router/RouterClient.ts  Backend contract for every feature group
src/router/ArcherC54Client.ts   Real adapter: safe stub + unauthenticated LAN probe
src/version.ts                  Build version shown in the UI
scripts/version.cjs             Auto-version rule shared by app config + CI
app.config.js                   Dynamic Expo config (version env, cleartext LAN)
.github/workflows/android.yml   Builds + releases a new APK version per update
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
