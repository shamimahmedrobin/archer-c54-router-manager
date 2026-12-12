import type {
  CapabilitySource,
  ImplementationStatus,
  RiskLevel,
} from '../domain/types';

export type FeatureCategory =
  | 'Dashboard & Devices'
  | 'Wi-Fi'
  | 'Device Controls'
  | 'Advanced Network'
  | 'Smart Features';

export interface Feature {
  /** Stable slug; never reuse an id for a different feature. */
  id: string;
  /** Position in the agreed 26-feature scope (1–26). */
  number: number;
  title: string;
  category: FeatureCategory;
  source: CapabilitySource;
  /** Highest risk of the write operations this feature can perform. */
  risk: RiskLevel;
  status: ImplementationStatus;
  notes: string;
}

/**
 * The agreed scope: all 26 features Shamim chose on 2026-12-12.
 * Status reflects reality today: the connection/setup flow is real, but
 * no router session or write is enabled until the C54 protocol is
 * verified read-only against his actual firmware.
 */
export const FEATURES: Feature[] = [
  { id: 'secure-login', number: 1, title: 'Secure login, router detection, PIN/biometric lock', category: 'Dashboard & Devices', source: 'app', risk: 'medium', status: 'app-ready', notes: 'Host probe + password saved only in expo-secure-store; actual login waits on protocol verification.' },
  { id: 'live-dashboard', number: 2, title: 'Live dashboard: internet state, WAN IP, connection type, firmware', category: 'Dashboard & Devices', source: 'router', risk: 'low', status: 'protocol-verify', notes: 'Read-only; first capability to verify during protocol discovery.' },
  { id: 'connected-devices', number: 3, title: 'Connected devices: name, IP, MAC, band/LAN, connected time', category: 'Dashboard & Devices', source: 'router', risk: 'low', status: 'protocol-verify', notes: 'Read-only device list from the firmware.' },
  { id: 'device-identity', number: 4, title: 'Device identity: custom name, icon, owner/group', category: 'Dashboard & Devices', source: 'app', risk: 'low', status: 'planned', notes: 'Stored locally on the phone, keyed by MAC; needs the verified device list first.' },
  { id: 'device-alerts-history', number: 5, title: 'New/unknown device alerts and join/leave history', category: 'Dashboard & Devices', source: 'app', risk: 'low', status: 'planned', notes: 'Needs periodic polling; reliable only while the app or a home agent runs.' },
  { id: 'reboot', number: 6, title: 'Router reboot with confirmation', category: 'Dashboard & Devices', source: 'router', risk: 'destructive', status: 'protocol-verify', notes: 'Always requires explicit confirmation; expect a temporary outage.' },
  { id: 'main-wifi-settings', number: 7, title: 'Main Wi-Fi settings for 2.4 GHz and 5 GHz', category: 'Wi-Fi', source: 'router', risk: 'high', status: 'protocol-verify', notes: 'Changing SSID/password disconnects clients; snapshot + confirm required.' },
  { id: 'guest-network', number: 8, title: 'Guest network controls, password and QR sharing', category: 'Wi-Fi', source: 'router', risk: 'medium', status: 'protocol-verify', notes: 'QR code is generated in-app from the guest credentials the user enters.' },
  { id: 'schedules', number: 9, title: 'Wi-Fi/device schedules', category: 'Wi-Fi', source: 'app', risk: 'medium', status: 'planned', notes: 'App-driven unless the firmware exposes its own schedule.' },
  { id: 'wps-control', number: 10, title: 'WPS status/control', category: 'Wi-Fi', source: 'verify', risk: 'high', status: 'protocol-verify', notes: 'Only if the firmware exposes it; disabling WPS is the safer default.' },
  { id: 'led-control', number: 11, title: 'LED control/schedule', category: 'Wi-Fi', source: 'verify', risk: 'low', status: 'protocol-verify', notes: 'Firmware-dependent; may not exist on the C54.' },
  { id: 'access-control', number: 12, title: 'Device internet block/unblock through Access Control', category: 'Device Controls', source: 'router', risk: 'medium', status: 'protocol-verify', notes: 'Whitelist/blacklist semantics must be confirmed before enabling.' },
  { id: 'qos-priority', number: 13, title: 'QoS priority by device', category: 'Device Controls', source: 'router', risk: 'medium', status: 'protocol-verify', notes: 'QoS by Device is an advertised C54 feature.' },
  { id: 'parental-controls', number: 14, title: 'Parental controls: time limits, bedtime, URL filtering', category: 'Device Controls', source: 'router', risk: 'medium', status: 'protocol-verify', notes: 'URL filtering + time controls are advertised C54 features.' },
  { id: 'dhcp-reservation', number: 15, title: 'DHCP reservation / static IP', category: 'Device Controls', source: 'router', risk: 'medium', status: 'protocol-verify', notes: 'Address reservation is an advertised C54 feature.' },
  { id: 'ip-mac-binding', number: 16, title: 'IP-MAC binding', category: 'Device Controls', source: 'router', risk: 'high', status: 'protocol-verify', notes: 'Wrong bindings can lock devices out; snapshot + confirm required.' },
  { id: 'wan-dns-settings', number: 17, title: 'WAN and DNS settings', category: 'Advanced Network', source: 'router', risk: 'destructive', status: 'protocol-verify', notes: 'Read-only first; a wrong PPPoE/DNS change kills internet access.' },
  { id: 'port-forwarding', number: 18, title: 'Port forwarding/triggering, UPnP and DMZ status/control', category: 'Advanced Network', source: 'router', risk: 'high', status: 'protocol-verify', notes: 'DMZ/UPnP changes widen exposure; warnings required in UI.' },
  { id: 'ddns', number: 19, title: 'DDNS status/settings', category: 'Advanced Network', source: 'router', risk: 'medium', status: 'protocol-verify', notes: 'NO-IP / DynDNS on the C54.' },
  { id: 'ipv6', number: 20, title: 'IPv6 status/settings', category: 'Advanced Network', source: 'router', risk: 'high', status: 'protocol-verify', notes: 'Status first; settings only after verification.' },
  { id: 'iptv-vlan', number: 21, title: 'IPTV/VLAN and IGMP settings', category: 'Advanced Network', source: 'router', risk: 'destructive', status: 'protocol-verify', notes: 'Wrong VLAN tags can break the WAN; last write feature to enable.' },
  { id: 'speed-ping-tests', number: 22, title: 'Speed and ping tests with history', category: 'Smart Features', source: 'app', risk: 'low', status: 'planned', notes: 'Measured from the phone, clearly labelled as such.' },
  { id: 'outage-log', number: 23, title: 'Internet outage log', category: 'Smart Features', source: 'app', risk: 'low', status: 'planned', notes: 'Built from polling history; gaps when the app is closed are shown honestly.' },
  { id: 'backup-change-log', number: 24, title: 'Backup snapshots and change log', category: 'Smart Features', source: 'app', risk: 'low', status: 'planned', notes: 'Snapshot types + safety hooks exist; snapshots need verified reads, restore needs verified writes.' },
  { id: 'automation-rules', number: 25, title: 'Automation rules', category: 'Smart Features', source: 'app', risk: 'high', status: 'planned', notes: 'Runs only while the app/home agent is alive; never silently.' },
  { id: 'remote-access-multi-router', number: 26, title: 'Remote access through private VPN and multi-router profiles', category: 'Smart Features', source: 'app', risk: 'high', status: 'planned', notes: 'Tailscale/VPN only. The admin UI is never exposed to the internet.' },
];

export function featureById(id: string): Feature | undefined {
  return FEATURES.find((f) => f.id === id);
}

export function featuresByCategory(category: FeatureCategory): Feature[] {
  return FEATURES.filter((f) => f.category === category);
}
