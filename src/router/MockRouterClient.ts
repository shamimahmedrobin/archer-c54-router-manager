import type {
  ChangeLogEntry,
  ConnectedDevice,
  DdnsStatus,
  DhcpReservation,
  GuestNetworkSettings,
  IptvSettings,
  Ipv6Status,
  IpMacBinding,
  LedStatus,
  NatStatus,
  ParentalProfile,
  PortForwardRule,
  QosPriority,
  RouterProfile,
  RouterStatus,
  SettingsSnapshot,
  WanSettings,
  WifiSettings,
  WpsStatus,
  WriteOptions,
} from '../domain/types';
import { FEATURES } from '../features/featureCatalog';
import type { RouterClient } from './RouterClient';
import { assertWriteAllowed, type SafetyContext } from './safety';

/**
 * In-memory demo backend. Every value here is fictional and labelled as demo
 * data in the UI. It exists so the full app shell, safety policy and feature
 * flows can be built and tested before the real C54 protocol is verified.
 *
 * The mock marks every capability "verified" *for itself only* — that says
 * nothing about the real firmware.
 */
export class MockRouterClient implements RouterClient {
  readonly kind = 'mock' as const;
  readonly profile: RouterProfile = {
    id: 'demo-router',
    label: 'Demo Archer C54',
    host: '192.168.0.1',
    model: 'Archer C54 (demo)',
    hardwareVersion: 'v1 (demo)',
    firmwareVersion: 'demo',
    protocolVerified: false,
  };
  readonly safety: SafetyContext = {
    mode: 'write-enabled',
    verifiedCapabilities: new Set(FEATURES.map((f) => f.id)),
  };

  readonly changeLog: ChangeLogEntry[] = [];
  private seq = 0;

  private devices: ConnectedDevice[] = [
    { mac: '02:00:00:00:00:01', ip: '192.168.0.101', reportedName: 'Demo-Phone', band: '5GHz', blocked: false, qosPriority: 'high', identity: { customName: 'My Phone (demo)', group: 'family', trusted: true } },
    { mac: '02:00:00:00:00:02', ip: '192.168.0.102', reportedName: 'Demo-Laptop', band: '5GHz', blocked: false, qosPriority: 'standard', identity: { customName: 'Laptop (demo)', group: 'work', trusted: true } },
    { mac: '02:00:00:00:00:03', ip: '192.168.0.103', reportedName: 'Demo-TV', band: '2.4GHz', blocked: false, qosPriority: 'standard', identity: { customName: 'TV (demo)', group: 'iot', trusted: true } },
    { mac: '02:00:00:00:00:04', ip: '192.168.0.104', reportedName: undefined, band: '2.4GHz', blocked: false, qosPriority: 'low', identity: { group: 'unknown', trusted: false } },
  ];

  private wifi: WifiSettings[] = [
    { band: '2.4GHz', enabled: true, ssid: 'DemoHome-2.4G', passwordSet: true, security: 'WPA2/WPA3', channel: 'auto', channelWidthMHz: 40, hidden: false },
    { band: '5GHz', enabled: true, ssid: 'DemoHome-5G', passwordSet: true, security: 'WPA2/WPA3', channel: 'auto', channelWidthMHz: 80, hidden: false },
  ];

  private guest: GuestNetworkSettings[] = [
    { band: '2.4GHz', enabled: false, ssid: 'DemoGuest-2.4G', passwordSet: true, isolateFromLan: true },
    { band: '5GHz', enabled: true, ssid: 'DemoGuest-5G', passwordSet: true, isolateFromLan: true },
  ];

  private reservations: DhcpReservation[] = [
    { mac: '02:00:00:00:00:02', ip: '192.168.0.102', label: 'Laptop (demo)' },
  ];

  private portForwards: PortForwardRule[] = [];

  verifiedCapabilities(): ReadonlySet<string> {
    return this.safety.verifiedCapabilities;
  }

  async connect(_password: string): Promise<void> {
    // Demo only: accepts anything, stores nothing.
  }

  async disconnect(): Promise<void> {}

  async getStatus(): Promise<RouterStatus> {
    return {
      online: true,
      internetConnected: true,
      wanIp: '203.0.113.10', // TEST-NET-3 documentation address
      connectionType: 'PPPoE',
      gateway: '203.0.113.1',
      dnsServers: ['1.1.1.1', '8.8.8.8'],
      firmwareVersion: 'demo',
      hardwareVersion: 'v1 (demo)',
      uptimeSeconds: 3 * 24 * 3600 + 4 * 3600,
      readAt: Date.now(),
    };
  }

  async listDevices(): Promise<ConnectedDevice[]> {
    return this.devices.map((d) => ({ ...d }));
  }

  async getWifiSettings(): Promise<WifiSettings[]> {
    return this.wifi.map((w) => ({ ...w }));
  }

  async getGuestNetworks(): Promise<GuestNetworkSettings[]> {
    return this.guest.map((g) => ({ ...g }));
  }

  async getParentalProfiles(): Promise<ParentalProfile[]> {
    return [
      { id: 'demo-kids', label: 'Kids (demo)', deviceMacs: [], dailyLimitMinutes: 120, bedtime: { from: '22:00', to: '07:00' }, blockedUrls: [], enabled: false },
    ];
  }

  async listDhcpReservations(): Promise<DhcpReservation[]> {
    return this.reservations.map((r) => ({ ...r }));
  }

  async listIpMacBindings(): Promise<IpMacBinding[]> {
    return [];
  }

  async getWanSettings(): Promise<WanSettings> {
    return { connectionType: 'PPPoE', pppoeUsername: 'demo-user', dnsServers: ['1.1.1.1', '8.8.8.8'] };
  }

  async listPortForwards(): Promise<PortForwardRule[]> {
    return this.portForwards.map((r) => ({ ...r }));
  }

  async getNatStatus(): Promise<NatStatus> {
    return { upnpEnabled: true, dmzEnabled: false };
  }

  async getDdnsStatus(): Promise<DdnsStatus> {
    return { provider: 'none', enabled: false };
  }

  async getIpv6Status(): Promise<Ipv6Status> {
    return { enabled: false };
  }

  async getIptvSettings(): Promise<IptvSettings> {
    return { igmpProxy: true, igmpSnooping: true, vlanTagEnabled: false };
  }

  async getWpsStatus(): Promise<WpsStatus> {
    return { enabled: false, verified: false };
  }

  async getLedStatus(): Promise<LedStatus> {
    return { enabled: true, verified: false };
  }

  async createSnapshot(reason: string): Promise<SettingsSnapshot> {
    return {
      id: `snap-${++this.seq}`,
      at: Date.now(),
      routerProfileId: this.profile.id,
      reason,
      status: await this.getStatus(),
      wifi: await this.getWifiSettings(),
      guest: await this.getGuestNetworks(),
      reservations: await this.listDhcpReservations(),
      portForwards: await this.listPortForwards(),
    };
  }

  private guard(
    capabilityId: string,
    operation: string,
    risk: ChangeLogEntry['risk'],
    options: WriteOptions,
  ): void {
    assertWriteAllowed(this.safety, { capabilityId, operation, risk, options });
    this.changeLog.push({
      id: `chg-${++this.seq}`,
      at: Date.now(),
      operation,
      risk,
      summary: options.summary,
      snapshotId: options.snapshotId,
      verifiedAfterChange: true, // mock state is authoritative by construction
    });
  }

  async reboot(options: WriteOptions): Promise<void> {
    this.guard('reboot', 'reboot', 'destructive', options);
  }

  async updateWifiSettings(
    band: WifiSettings['band'],
    patch: Partial<Omit<WifiSettings, 'band'>>,
    options: WriteOptions,
  ): Promise<void> {
    this.guard('main-wifi-settings', 'updateWifiSettings', 'high', options);
    this.wifi = this.wifi.map((w) => (w.band === band ? { ...w, ...patch } : w));
  }

  async updateGuestNetwork(
    band: GuestNetworkSettings['band'],
    patch: Partial<Omit<GuestNetworkSettings, 'band'>>,
    options: WriteOptions,
  ): Promise<void> {
    this.guard('guest-network', 'updateGuestNetwork', 'medium', options);
    this.guest = this.guest.map((g) => (g.band === band ? { ...g, ...patch } : g));
  }

  async setDeviceBlocked(mac: string, blocked: boolean, options: WriteOptions): Promise<void> {
    this.guard('access-control', 'setDeviceBlocked', 'medium', options);
    this.devices = this.devices.map((d) => (d.mac === mac ? { ...d, blocked } : d));
  }

  async setQosPriority(mac: string, priority: QosPriority, options: WriteOptions): Promise<void> {
    this.guard('qos-priority', 'setQosPriority', 'medium', options);
    this.devices = this.devices.map((d) => (d.mac === mac ? { ...d, qosPriority: priority } : d));
  }

  async upsertParentalProfile(_profile: ParentalProfile, options: WriteOptions): Promise<void> {
    this.guard('parental-controls', 'upsertParentalProfile', 'medium', options);
  }

  async upsertDhcpReservation(reservation: DhcpReservation, options: WriteOptions): Promise<void> {
    this.guard('dhcp-reservation', 'upsertDhcpReservation', 'medium', options);
    this.reservations = [
      ...this.reservations.filter((r) => r.mac !== reservation.mac),
      reservation,
    ];
  }

  async removeDhcpReservation(mac: string, options: WriteOptions): Promise<void> {
    this.guard('dhcp-reservation', 'removeDhcpReservation', 'medium', options);
    this.reservations = this.reservations.filter((r) => r.mac !== mac);
  }

  async upsertIpMacBinding(_binding: IpMacBinding, options: WriteOptions): Promise<void> {
    this.guard('ip-mac-binding', 'upsertIpMacBinding', 'high', options);
  }

  async updateWanSettings(_patch: Partial<WanSettings>, options: WriteOptions): Promise<void> {
    this.guard('wan-dns-settings', 'updateWanSettings', 'destructive', options);
  }

  async upsertPortForward(rule: PortForwardRule, options: WriteOptions): Promise<void> {
    this.guard('port-forwarding', 'upsertPortForward', 'high', options);
    this.portForwards = [...this.portForwards.filter((r) => r.id !== rule.id), rule];
  }

  async removePortForward(id: string, options: WriteOptions): Promise<void> {
    this.guard('port-forwarding', 'removePortForward', 'high', options);
    this.portForwards = this.portForwards.filter((r) => r.id !== id);
  }

  async updateNatStatus(_patch: Partial<NatStatus>, options: WriteOptions): Promise<void> {
    this.guard('port-forwarding', 'updateNatStatus', 'high', options);
  }

  async updateDdns(_patch: Partial<DdnsStatus>, options: WriteOptions): Promise<void> {
    this.guard('ddns', 'updateDdns', 'medium', options);
  }

  async updateIpv6(_patch: Partial<Ipv6Status>, options: WriteOptions): Promise<void> {
    this.guard('ipv6', 'updateIpv6', 'high', options);
  }

  async updateIptvSettings(_patch: Partial<IptvSettings>, options: WriteOptions): Promise<void> {
    this.guard('iptv-vlan', 'updateIptvSettings', 'destructive', options);
  }

  async setWpsEnabled(_enabled: boolean, options: WriteOptions): Promise<void> {
    this.guard('wps-control', 'setWpsEnabled', 'high', options);
  }

  async setLedEnabled(_enabled: boolean, options: WriteOptions): Promise<void> {
    this.guard('led-control', 'setLedEnabled', 'low', options);
  }
}
