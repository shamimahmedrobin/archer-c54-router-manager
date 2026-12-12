# Security model

This app holds the keys to the home network. The rules below are not
aspirations; the scaffold already enforces the ones marked **[enforced]**.

## Credentials

- The router admin password is stored only in the device secure store
  (Android Keystore / iOS Keychain via `expo-secure-store`,
  `WHEN_UNLOCKED_THIS_DEVICE_ONLY`). **[enforced: src/services/credentials.ts]**
- It is never committed to git, written to `.env`, logged, sent to analytics,
  or transmitted anywhere except to the router itself on the LAN/VPN.
- Opening the app and confirming sensitive changes can require biometrics or
  the device credential (`expo-local-authentication`); if biometrics are
  unavailable the app falls back to its PIN flow, never to "no lock".
- Wi-Fi/guest passwords are shown only when the user explicitly reveals them
  after authentication. The app contains no fictional data and invents no
  router values.

## Network exposure

- The app talks to the router only over the home LAN or a private VPN
  (Tailscale-style). The router admin interface must **never** be port-
  forwarded or otherwise exposed to the internet. **[policy]**
- Android cleartext traffic is enabled (`android:usesCleartextTraffic`,
  set by `plugins/withCleartextTraffic.js` during prebuild) for one
  reason: the C54 management page is plain HTTP on the LAN, and the probe
  (later, the verified protocol) cannot reach it otherwise. The app only
  ever speaks HTTP to the user-entered LAN/VPN router host — never to an
  internet address — and it sends no credentials at all until the login
  protocol is verified. **[enforced: app.config.js + ArcherC54Client]**
- Remote access (feature 26) reuses the same LAN path through the VPN; there
  is no cloud relay and no third-party account.
- Port forwarding / UPnP / DMZ controls (feature 18) widen exposure, so the
  UI must warn plainly before enabling them.

## Write safety **[enforced: src/router/safety.ts]**

1. **Read-only by default.** Until the protocol is verified, the real client
   refuses every write.
2. **Per-capability verification.** A feature's write unlocks only after that
   capability is verified on the actual firmware
   (see [PROTOCOL_DISCOVERY.md](PROTOCOL_DISCOVERY.md)).
3. **Confirmation.** Medium-risk and above changes need explicit confirmation
   naming the exact change.
4. **Snapshot first.** High-risk/destructive changes (Wi-Fi settings, IP-MAC
   binding, WAN/DNS, IPTV/VLAN, reboot…) require a settings snapshot taken
   immediately before.
5. **Verify after change.** Re-read state and confirm the intended change —
   and only that change — took effect.
6. **Change log.** Every write records operation, risk, summary, snapshot id
   and verification result.

## Data on the phone

- Device identities, history, outage/speed logs and snapshots are local
  (SQLite planned). They contain MAC/IP addresses of the household's devices,
  so they are treated as private: no cloud sync, no sharing except explicit
  user export.
- Notifications are local only; no push token leaves the phone.
- Protocol-discovery captures may contain session tokens: they are gitignored
  and must be redacted before any note is committed.

## Honest limits

- The C54 management page is plain HTTP on the LAN in typical setups; anyone
  already on the LAN could observe traffic. A strong Wi-Fi password, guest
  isolation and disabling WPS matter more than anything this app can add.
- MAC-based controls (block, binding, parental) can be bypassed by MAC
  randomisation; they are household management tools, not a security
  boundary against a determined attacker.
- Automation and alerts only run while the app (or a future home agent) is
  alive; the UI must say so instead of implying 24/7 coverage.

## Build signing

CI APKs are currently signed with the default debug keystore Expo/Gradle
generates, because no release keystore secret exists yet. That is fine for
personal installation and in-place updates while the key is unchanged.
Before public distribution: create a release keystore, store it (base64)
plus its passwords as GitHub Actions secrets, wire the signing config in
the workflow, and note that switching keys forces an uninstall/reinstall
for existing installs. Never commit a keystore or its passwords to git.
