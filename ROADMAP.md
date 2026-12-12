# Roadmap

Scope is fixed: **all 26 features** ([docs/FEATURES.md](docs/FEATURES.md)).
The order below is about safety and verification, not about cutting scope.

## Milestone 0 — Scaffold ✅
- Expo SDK 58 / React Native / TypeScript app shell, 6 tabs, dark theme.
- Domain model, 26-feature catalog, `RouterClient` contract.
- Safety policy, secure credentials, biometric gate, local notifications.
- Vitest suites: catalog completeness, safety policy, versioning.

## Milestone 0.5 — Real connection UI + automatic APK releases ✅
- No fictional data: real setup flow (router host, secure password save,
  unauthenticated LAN probe) and honest empty states everywhere else.
- GitHub Actions (`.github/workflows/android.yml`) builds the Android APK
  on every push to `main` and publishes a GitHub Release with a new
  automatic version (`versionName = <major.minor>.<run number>`,
  `versionCode = 1000 + run number`) plus a SHA256 checksum.
- Signing currently uses the default debug keystore; add a release
  keystore via Actions secrets before any public distribution.

## Milestone 1 — Protocol discovery, read-only
- Complete Phase 0–2 of [docs/PROTOCOL_DISCOVERY.md](docs/PROTOCOL_DISCOVERY.md)
  on the owner's unit: identify hardware/firmware, observe login + reads,
  implement login/logout and read capabilities one by one.
- Dashboard (2) and connected devices (3) start showing real data as each
  capability is verified; empty states retire per verified capability.
- Local storage (expo-sqlite): device identities (4), join/leave history and
  unknown-device alerts (5), outage log (23).

## Milestone 2 — Safe writes
- Guest network (8), block/unblock (12), QoS (13), DHCP reservation (15),
  parental controls (14) — each with confirmation, snapshot where required,
  re-read verification and change log (24).
- Schedules (9) as app-driven automation; QR sharing for guest Wi-Fi.
- Speed/ping tests with history (22).

## Milestone 3 — Advanced writes
- Main Wi-Fi settings (7), port forwarding/UPnP/DMZ (18), DDNS (19),
  IPv6 (20), IP-MAC binding (16), WPS/LED if the firmware exposes them
  (10, 11).
- WAN/DNS (17) and IPTV/VLAN (21) last, behind the strongest warnings.

## Milestone 4 — Automation & remote
- Automation rules (25) with honest "app must be running" semantics, or a
  small always-on home agent if Shamim wants true 24/7 rules.
- Multi-router profiles + VPN/Tailscale remote access (26).
- Firmware-change detection that drops back to read-only until re-verified.

## Ongoing
- Keep tests green (`npm test`, `npm run typecheck`) on every change.
- Update feature status in the catalog + docs/FEATURES.md as each capability
  is verified; never claim a capability the firmware has not shown.
