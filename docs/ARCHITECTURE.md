# Architecture

Local-first, Android-first. The phone is the only computer involved; there is
no backend, no account, and no cloud copy of router data or credentials.

## Layers

```text
┌──────────────────────────────────────────────────────────────┐
│ UI (App.tsx, src/ui)                                         │
│ 6 tabs: Dashboard · Devices · Wi-Fi · Controls · Advanced ·  │
│ Activity/Settings. Dark theme, demo banner until verified.   │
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
│   ├─ MockRouterClient — in-memory demo data (today)          │
│   └─ ArcherC54Client — real adapter, safe stub (today)       │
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

1. **One `RouterClient` contract, two implementations.** Screens never know
   whether data is demo or real; swapping the mock for the verified adapter
   must not change the UI. Demo data is always labelled in the UI.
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
