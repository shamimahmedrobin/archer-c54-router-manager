# Architecture

Local-first, Android-first. The phone is the only computer involved; there is
no backend, no account, and no cloud copy of router data or credentials.

## Layers

```text
┌──────────────────────────────────────────────────────────────┐
│ UI (App.tsx, src/ui)                                         │
│ 6 tabs: Dashboard · Devices · Wi-Fi · Controls · Advanced ·  │
│ Activity. Dark theme; real setup flow + empty states.        │
├──────────────────────────────────────────────────────────────┤
│ Feature catalog (src/features/featureCatalog.ts)             │
│ The 26 agreed features with source, risk and status.         │
├──────────────────────────────────────────────────────────────┤
│ Domain (src/domain/types.ts)                                 │
│ App-side model: devices, Wi-Fi, guest, QoS, parental, DHCP,  │
│ NAT, DDNS, IPv6, IPTV, snapshots, change log, automation.    │
│ Deliberately NOT a mirror of any undocumented payload.       │
├──────────────────────────────────────────────────────────────┤
│ RouterClient contract (src/router/RouterClient.ts)           │
│ Reads + safety-gated writes for every feature group.         │
│   └─ ArcherC54Client — real adapter, safe stub + LAN probe   │
├──────────────────────────────────────────────────────────────┤
│ Safety policy (src/router/safety.ts)                         │
│ Read-only default → per-capability verification →            │
│ confirmation → snapshot → change log.                        │
├──────────────────────────────────────────────────────────────┤
│ Device services (src/services)                               │
│ expo-secure-store credentials · biometric gate ·             │
│ local notifications · (planned) expo-sqlite history          │
└──────────────────────────────────────────────────────────────┘
```

## Key decisions

1. **One `RouterClient` contract, one real implementation.** There is no
   fictional data and no fake backend: screens show only observed facts (probe
   result, saved-password state) and honest empty states until a verified
   session exists. Implementing verified reads later must not change the
   screens' contract.
2. **Capability-by-capability enablement.** Each feature id doubles as a
   capability id. A write is allowed only when that capability is in the
   client's `verifiedCapabilities` set — verification is per feature, per
   firmware, never blanket.
3. **Domain types are ours.** The adapter translates verified router
   responses into domain types; undocumented payload shapes never leak into
   the UI or storage.
4. **App-side features stay app-side.** Device identity, alerts, history,
   outage log, speed tests, snapshots/change log and automation are computed
   and stored on the phone (SQLite planned). Their limits are stated honestly
   in the UI (e.g. polling gaps while the app is closed).
5. **No server, no cloud.** Remote access (feature 26) means reaching the
   home LAN through a private VPN/Tailscale and then talking to the router
   exactly as if at home. Multi-router = multiple `RouterProfile`s, each with
   its own secure-store password entry.
6. **Versioned protocol adapters.** Firmware updates may change undocumented
   endpoints, so the real adapter will key behaviour off detected
   model/hardware/firmware and re-verify capabilities when they change.

## Data flow for a write (once verified)

```text
User taps "Block device"
  → confirmation dialog (exact change spelled out)
  → safety.evaluateWrite(mode, capability, risk, confirmed, snapshot?)
  → snapshot of readable settings (high/destructive risk)
  → adapter performs the verified request
  → adapter re-reads state and verifies the change took effect
  → change-log entry (operation, risk, summary, snapshot id, verified?)
```

## Stack

Expo SDK 58 · React Native 0.88.2 (SDK-bundled) · React 19.3 · TypeScript
(strict) · Vitest for unit tests. Android is the primary target; iOS is kept
compiling but secondary.

## Builds & versioning

`.github/workflows/android.yml` builds the Android APK on every push to
`main` (and on manual dispatch): tests + typecheck, `expo prebuild`, Gradle
`assembleRelease`, then a GitHub Release with the APK and its SHA256
checksum. Versions are automatic and always increase per run —
`versionCode = 1000 + github.run_number`,
`versionName = <major.minor from package.json>.<github.run_number>`
(`scripts/version.cjs`, consumed by `app.config.js` via
`APP_VERSION_NAME`/`APP_VERSION_CODE`). No version-bump commit is made, so
CI cannot trigger itself. Local builds default to package.json's version
with versionCode 1. CI signing currently uses the default debug keystore;
a release keystore secret is required before public distribution.
