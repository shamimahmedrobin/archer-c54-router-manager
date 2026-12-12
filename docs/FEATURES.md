# Feature scope — all 26 features

Agreed scope chosen by Shamim on 2026-12-12: **all 26 features**, not an MVP subset.
Source of truth in code: `src/features/featureCatalog.ts` (tests enforce exactly 26 unique features).

**Source** = where the capability comes from: `router` (C54 firmware), `app` (implemented in this app),
`verify` (believed to exist, must be confirmed on the real firmware).
**Status** = `app-ready` (app-side part built and usable today), `protocol-verify` (designed,
waiting on read-only protocol verification), `planned` (designed, not built yet).
The app contains no fictional data; unbuilt/unverified features show honest empty states. No router write is enabled until its
capability is verified — see [PROTOCOL_DISCOVERY.md](PROTOCOL_DISCOVERY.md) and [SECURITY.md](SECURITY.md).

| # | Feature | Category | Source | Risk | Status | Notes |
|---|---------|----------|--------|------|--------|-------|
| 1 | Secure login, router detection, PIN/biometric lock (`secure-login`) | Dashboard & Devices | app | medium | app-ready | Host probe + password saved only in expo-secure-store; actual login waits on protocol verification. |
| 2 | Live dashboard: internet state, WAN IP, connection type, firmware (`live-dashboard`) | Dashboard & Devices | router | low | protocol-verify | Read-only; first capability to verify during protocol discovery. |
| 3 | Connected devices: name, IP, MAC, band/LAN, connected time (`connected-devices`) | Dashboard & Devices | router | low | protocol-verify | Read-only device list from the firmware. |
| 4 | Device identity: custom name, icon, owner/group (`device-identity`) | Dashboard & Devices | app | low | planned | Stored locally on the phone, keyed by MAC; needs the verified device list first. |
| 5 | New/unknown device alerts and join/leave history (`device-alerts-history`) | Dashboard & Devices | app | low | planned | Needs periodic polling; reliable only while the app or a home agent runs. |
| 6 | Router reboot with confirmation (`reboot`) | Dashboard & Devices | router | destructive | protocol-verify | Always requires explicit confirmation; expect a temporary outage. |
| 7 | Main Wi-Fi settings for 2.4 GHz and 5 GHz (`main-wifi-settings`) | Wi-Fi | router | high | protocol-verify | Changing SSID/password disconnects clients; snapshot + confirm required. |
| 8 | Guest network controls, password and QR sharing (`guest-network`) | Wi-Fi | router | medium | protocol-verify | QR code is generated in-app from the guest credentials the user enters. |
| 9 | Wi-Fi/device schedules (`schedules`) | Wi-Fi | app | medium | planned | App-driven unless the firmware exposes its own schedule. |
| 10 | WPS status/control (`wps-control`) | Wi-Fi | verify | high | protocol-verify | Only if the firmware exposes it; disabling WPS is the safer default. |
| 11 | LED control/schedule (`led-control`) | Wi-Fi | verify | low | protocol-verify | Firmware-dependent; may not exist on the C54. |
| 12 | Device internet block/unblock through Access Control (`access-control`) | Device Controls | router | medium | protocol-verify | Whitelist/blacklist semantics must be confirmed before enabling. |
| 13 | QoS priority by device (`qos-priority`) | Device Controls | router | medium | protocol-verify | QoS by Device is an advertised C54 feature. |
| 14 | Parental controls: time limits, bedtime, URL filtering (`parental-controls`) | Device Controls | router | medium | protocol-verify | URL filtering + time controls are advertised C54 features. |
| 15 | DHCP reservation / static IP (`dhcp-reservation`) | Device Controls | router | medium | protocol-verify | Address reservation is an advertised C54 feature. |
| 16 | IP-MAC binding (`ip-mac-binding`) | Device Controls | router | high | protocol-verify | Wrong bindings can lock devices out; snapshot + confirm required. |
| 17 | WAN and DNS settings (`wan-dns-settings`) | Advanced Network | router | destructive | protocol-verify | Read-only first; a wrong PPPoE/DNS change kills internet access. |
| 18 | Port forwarding/triggering, UPnP and DMZ status/control (`port-forwarding`) | Advanced Network | router | high | protocol-verify | DMZ/UPnP changes widen exposure; warnings required in UI. |
| 19 | DDNS status/settings (`ddns`) | Advanced Network | router | medium | protocol-verify | NO-IP / DynDNS on the C54. |
| 20 | IPv6 status/settings (`ipv6`) | Advanced Network | router | high | protocol-verify | Status first; settings only after verification. |
| 21 | IPTV/VLAN and IGMP settings (`iptv-vlan`) | Advanced Network | router | destructive | protocol-verify | Wrong VLAN tags can break the WAN; last write feature to enable. |
| 22 | Speed and ping tests with history (`speed-ping-tests`) | Smart Features | app | low | planned | Measured from the phone, clearly labelled as such. |
| 23 | Internet outage log (`outage-log`) | Smart Features | app | low | planned | Built from polling history; gaps when the app is closed are shown honestly. |
| 24 | Backup snapshots and change log (`backup-change-log`) | Smart Features | app | low | planned | Snapshot types + safety hooks exist; snapshots need verified reads, restore needs verified writes. |
| 25 | Automation rules (`automation-rules`) | Smart Features | app | high | planned | Runs only while the app/home agent is alive; never silently. |
| 26 | Remote access through private VPN and multi-router profiles (`remote-access-multi-router`) | Smart Features | app | high | planned | Tailscale/VPN only. The admin UI is never exposed to the internet. |

## Explicitly out of scope

- Per-device live bandwidth, browsing history, VPN server, USB sharing, mesh —
  the C54 hardware/firmware does not reliably expose these.
- OpenWrt on Archer C54 v1 — not viable; never flash another model's firmware.
