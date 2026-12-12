/**
 * Domain model for the Archer C54 Router Manager.
 *
 * These types describe what the *app* understands. They intentionally do not
 * mirror any undocumented TP-Link payload shape: the protocol adapter layer
 * (src/router) is responsible for translating verified router responses into
 * these types once the real C54 firmware protocol has been captured and
 * verified on Shamim's own hardware.
 */

export type Band = '2.4GHz' | '5GHz' | 'LAN' | 'guest-2.4GHz' | 'guest-5GHz';

export type RiskLevel = 'low' | 'medium' | 'high' | 'destructive';

/** Where a capability comes from. */
export type CapabilitySource =
  /** Exposed by the router firmware itself (web UI / Tether feature). */
  | 'router'
  /** Implemented entirely inside this app (history, alerts, identity…). */
  | 'app'
  /** Believed to exist, but must be verified against the real firmware. */
  | 'verify';

export type ImplementationStatus =
  /** App-side part is built and usable today (no router session needed). */
  | 'app-ready'
  /** UI + domain ready; waiting on protocol verification. */
  | 'protocol-verify'
  /** Designed, not yet built. */
  | 'planned';

export interface RouterProfile {
  id: string;
  /** User-chosen label, e.g. "Home". */
  label: string;
  /** LAN host of the router, e.g. "192.168.0.1". Never a public admin URL. */
  host: string;
  model: string;
  hardwareVersion?: string;
  firmwareVersion?: string;
  /** True only after read-only protocol checks pass on this exact unit. */
  protocolVerified: boolean;
}

export interface RouterStatus {
  online: boolean;
  internetConnected: boolean;
  wanIp?: string;
  connectionType: 'PPPoE' | 'Dynamic IP' | 'Static IP' | 'PPTP' | 'L2TP' | 'unknown';
  gateway?: string;
  dnsServers: string[];
  firmwareVersion?: string;
  hardwareVersion?: string;
  uptimeSeconds?: number;
  /** Epoch ms when this snapshot was read. */
  readAt: number;
}

export interface ConnectedDevice {
  mac: string;
  ip: string;
  /** Name reported by the router/DHCP, if any. */
  reportedName?: string;
  band: Band;
  connectedSince?: number;
  blocked: boolean;
  qosPriority: QosPriority;
  /** App-side identity (feature 4), stored locally only. */
  identity?: DeviceIdentity;
}

export interface DeviceIdentity {
  customName?: string;
  icon?: string;
  owner?: string;
  group?: 'family' | 'guest' | 'work' | 'iot' | 'unknown';
  trusted: boolean;
}

export type QosPriority = 'high' | 'standard' | 'low';

export interface WifiSettings {
  band: '2.4GHz' | '5GHz';
  enabled: boolean;
  ssid: string;
  /** Only populated after a verified read from the real router. */
  passwordSet: boolean;
  security: 'WPA3' | 'WPA2/WPA3' | 'WPA2' | 'WPA/WPA2' | 'open' | 'unknown';
  channel: number | 'auto';
  channelWidthMHz?: 20 | 40 | 80;
  hidden: boolean;
}

export interface GuestNetworkSettings {
  band: '2.4GHz' | '5GHz';
  enabled: boolean;
  ssid: string;
  passwordSet: boolean;
  /** Guests may not reach the home LAN when true (router-side isolation). */
  isolateFromLan: boolean;
}

export interface ScheduleRule {
  id: string;
  label: string;
  target:
    | { kind: 'guest-network'; band: '2.4GHz' | '5GHz' }
    | { kind: 'device'; mac: string }
    | { kind: 'wifi'; band: '2.4GHz' | '5GHz' };
  /** Local time "HH:mm" 24h. */
  offAt: string;
  onAt: string;
  days: Array<'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'>;
  enabled: boolean;
}

export interface ParentalProfile {
  id: string;
  label: string;
  deviceMacs: string[];
  dailyLimitMinutes?: number;
  bedtime?: { from: string; to: string };
  blockedUrls: string[];
  enabled: boolean;
}

export interface DhcpReservation {
  mac: string;
  ip: string;
  label?: string;
}

export interface IpMacBinding {
  mac: string;
  ip: string;
  enabled: boolean;
}

export interface WanSettings {
  connectionType: RouterStatus['connectionType'];
  /** PPPoE username is not a secret; the password is never stored here. */
  pppoeUsername?: string;
  staticIp?: string;
  subnetMask?: string;
  gateway?: string;
  dnsServers: string[];
}

export interface PortForwardRule {
  id: string;
  label: string;
  protocol: 'TCP' | 'UDP' | 'TCP/UDP';
  externalPort: number;
  internalIp: string;
  internalPort: number;
  enabled: boolean;
}

export interface NatStatus {
  upnpEnabled: boolean;
  dmzEnabled: boolean;
  dmzHostIp?: string;
  portTriggeringEnabled?: boolean;
}

export interface DdnsStatus {
  provider: 'NO-IP' | 'DynDNS' | 'none' | 'unknown';
  enabled: boolean;
  hostname?: string;
  lastUpdateOk?: boolean;
}

export interface Ipv6Status {
  enabled: boolean;
  connectionType?: string;
  wanAddress?: string;
  lanPrefix?: string;
}

export interface IptvSettings {
  igmpProxy: boolean;
  igmpSnooping: boolean;
  vlanTagEnabled: boolean;
  vlanId?: number;
}

export interface WpsStatus {
  enabled: boolean;
  /** Firmware-dependent; only meaningful after verification. */
  verified: boolean;
}

export interface LedStatus {
  enabled: boolean;
  nightSchedule?: { offAt: string; onAt: string };
  verified: boolean;
}

export interface SpeedTestResult {
  at: number;
  downloadMbps?: number;
  uploadMbps?: number;
  pingMs?: number;
  jitterMs?: number;
  /** Phone-side measurement; not a router-reported figure. */
  measuredFrom: 'phone';
}

export interface OutageEvent {
  startedAt: number;
  endedAt?: number;
  cause: 'wan-down' | 'router-unreachable' | 'unknown';
}

export interface DeviceEvent {
  at: number;
  mac: string;
  kind: 'joined' | 'left' | 'unknown-device';
}

/** A point-in-time copy of readable settings, taken before risky writes. */
export interface SettingsSnapshot {
  id: string;
  at: number;
  routerProfileId: string;
  reason: string;
  status?: RouterStatus;
  wifi?: WifiSettings[];
  guest?: GuestNetworkSettings[];
  reservations?: DhcpReservation[];
  portForwards?: PortForwardRule[];
}

export interface ChangeLogEntry {
  id: string;
  at: number;
  operation: string;
  risk: RiskLevel;
  summary: string;
  snapshotId?: string;
  verifiedAfterChange: boolean;
}

export interface AutomationRule {
  id: string;
  label: string;
  trigger:
    | { kind: 'time'; at: string; days: ScheduleRule['days'] }
    | { kind: 'unknown-device-joined' }
    | { kind: 'internet-restored' };
  action:
    | { kind: 'guest-network'; band: '2.4GHz' | '5GHz'; enabled: boolean }
    | { kind: 'block-device'; mac: string }
    | { kind: 'reboot' }
    | { kind: 'notify'; message: string };
  enabled: boolean;
}

/** Options every write operation must carry through the safety policy. */
export interface WriteOptions {
  /** User explicitly confirmed this exact change in the UI. */
  confirmed: boolean;
  /** Snapshot taken immediately before the change, when required. */
  snapshotId?: string;
  /** Human-readable summary for the change log. */
  summary: string;
}
