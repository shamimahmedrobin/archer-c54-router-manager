# Protocol discovery — Archer C54

TP-Link publishes **no official local API** for the Archer C54. Management is
offered through the Tether app and the web page at `http://192.168.0.1`
(or `tplinkwifi.net`). This app therefore has to learn the web-management
protocol from the owner's own unit — carefully, read-only first.

> Nothing in this repo assumes an endpoint, login flow, token scheme or
> payload shape from other Archer models. Similar-looking firmware can
> differ, and guessing can lock the owner out or corrupt settings.

## Ground rules

- Work only on Shamim's own router, on his LAN, with his permission.
- **Read-only first.** No write request is sent until the corresponding read
  is understood and the safety policy allows that capability.
- Captures (HAR/pcap/screenshots with tokens) stay **out of git** — see
  `.gitignore`. Commit only redacted notes: request paths, field names,
  shapes, with passwords/tokens/MACs of real devices removed.
- One admin session at a time is typical for this class of firmware: expect
  the app login to log the browser out and vice versa. Always log out.
- Record model, hardware version and exact firmware build for every finding.
  A firmware update invalidates assumptions until re-verified.

## Checklist

### Phase 0 — Identify the unit
- [ ] Hardware version from the label; firmware version/build from the web UI.
- [ ] Operation mode (Router / AP / Range Extender) and LAN host address.
- [ ] `ArcherC54Client.probe()` from the phone: management page reachable?

### Phase 1 — Observe the web UI (browser, owner's PC)
- [ ] Log in with DevTools → Network open. Note the login request shape:
      method, path, how the password is transformed (if at all), what
      session artifact comes back (cookie/token), and its lifetime.
- [ ] For each screen (status, clients, wireless, guest, QoS, parental,
      DHCP, NAT, DDNS, IPv6, IPTV, WPS, LED, system): record the read
      request(s) and response field names. Redact values.
- [ ] Note error shapes: wrong password, session expired, another session
      active, validation failure.
- [ ] Note logout request and idle timeout behaviour.

### Phase 2 — Reproduce reads in the adapter
- [ ] Implement login + logout in `ArcherC54Client` exactly as observed.
- [ ] Implement reads one capability at a time; map responses to domain
      types; add fixture-based tests with redacted payloads.
- [ ] Mark a capability verified only after its read matches the web UI on
      the real unit. Update `docs/FEATURES.md` status.

### Phase 3 — Writes, safest first
Order: guest network toggle → device block/unblock → QoS → DHCP reservation
→ parental → Wi-Fi settings → port forwarding → DDNS → IPv6 → IP-MAC binding
→ WAN/DNS → IPTV/VLAN → reboot. (WPS/LED whenever their existence is
confirmed.)
- [ ] For each: observe the web UI's write request while changing a harmless
      value and changing it back.
- [ ] Implement with confirmation + snapshot + re-read verification.
- [ ] Test the failure path (e.g. invalid value) before trusting success.

### Phase 4 — Hardening
- [ ] Session expiry mid-flow, router rebooting, phone leaving the LAN.
- [ ] Firmware-update detection: if version changes, drop back to read-only
      until capabilities are re-verified.

## What "verified" means

A capability is verified when, on the owner's unit with the recorded
firmware: the read matches the official UI, the write (if any) produces the
intended change and only that change, the change survives a re-read, and the
error cases behave as documented here. Only then is its id added to
`verifiedCapabilities` and its feature status updated.
