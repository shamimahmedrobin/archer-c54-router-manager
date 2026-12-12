import type {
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
import type { RouterClient } from './RouterClient';
import {
  assertWriteAllowed,
  READ_ONLY_CONTEXT,
  type SafetyContext,
} from './safety';

/**
 * Real Archer C54 adapter — deliberately a safe stub for now.
 *
 * TP-Link publishes no official local API for this router, and no endpoint,
 * login flow, token scheme or payload shape is assumed here. Guessing
 * undocumented endpoints from other Archer models could lock the owner out
 * or corrupt settings, so:
 *
 * - `probe()` performs one unauthenticated GET of the management root and
 *   reports only what it observed. It never sends credentials.
 * - Every read that needs a session throws ProtocolNotVerifiedError until
 *   the discovery checklist in docs/PROTOCOL_DISCOVERY.md has been completed
 *   against the owner's actual hardware/firmware and the verified request
 *   shapes are implemented here, capability by capability.
 * - Every write is refused by the safety policy (read-only context, no
 *   verified capabilities) until that verification exists.
 */

export class ProtocolNotVerifiedError extends Error {
  constructor(operation: string) {
    super(
      `"${operation}" is not available yet: the Archer C54 protocol has not ` +
        'been verified against the real firmware. See docs/PROTOCOL_DISCOVERY.md.',
    );
    this.name = 'ProtocolNotVerifiedError';
  }
}

export interface ProbeResult {
  host: string;
  reachable: boolean;
  httpStatus?: number;
  serverHeader?: string;
  /** Always false today; flips only after the discovery checklist passes. */
  protocolVerified: boolean;
  notes: string[];
}

type FetchFn = typeof fetch;

export class ArcherC54Client implements RouterClient {
  readonly kind = 'archer-c54' as const;
  readonly profile: RouterProfile;
  readonly safety: SafetyContext = READ_ONLY_CONTEXT;
  private readonly fetchFn: FetchFn;

  constructor(profile: RouterProfile, fetchFn: FetchFn = fetch) {
    this.profile = { ...profile, protocolVerified: false };
    this.fetchFn = fetchFn;
  }

  verifiedCapabilities(): ReadonlySet<string> {
    return this.safety.verifiedCapabilities;
  }

  /**
   * Unauthenticated reachability probe of the LAN management page.
   * Sends no credentials and changes nothing on the router.
   */
  async probe(timeoutMs = 4000): Promise<ProbeResult> {
    const url = `http://${this.profile.host}/`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await this.fetchFn(url, {
        method: 'GET',
        signal: controller.signal,
      });
      return {
        host: this.profile.host,
        reachable: true,
        httpStatus: res.status,
        serverHeader: res.headers.get('server') ?? undefined,
        protocolVerified: false,
        notes: [
          'Management page answered on the LAN.',
          'Login flow and endpoints are still unverified; no credentials were sent.',
        ],
      };
    } catch {
      return {
        host: this.profile.host,
        reachable: false,
        protocolVerified: false,
        notes: [
          'No answer from the management page. Check the phone is on the ' +
            'router LAN and the host address is correct.',
        ],
      };
    } finally {
      clearTimeout(timer);
    }
  }

  async connect(_password: string): Promise<void> {
    throw new ProtocolNotVerifiedError('connect');
  }

  async disconnect(): Promise<void> {
    // No session exists yet, so there is nothing to close.
  }

  private notVerified<T>(operation: string): Promise<T> {
    return Promise.reject(new ProtocolNotVerifiedError(operation));
  }

  getStatus(): Promise<RouterStatus> {
    return this.notVerified('getStatus');
  }
  listDevices(): Promise<ConnectedDevice[]> {
    return this.notVerified('listDevices');
  }
  getWifiSettings(): Promise<WifiSettings[]> {
    return this.notVerified('getWifiSettings');
  }
  getGuestNetworks(): Promise<GuestNetworkSettings[]> {
    return this.notVerified('getGuestNetworks');
  }
  getParentalProfiles(): Promise<ParentalProfile[]> {
    return this.notVerified('getParentalProfiles');
  }
  listDhcpReservations(): Promise<DhcpReservation[]> {
    return this.notVerified('listDhcpReservations');
  }
  listIpMacBindings(): Promise<IpMacBinding[]> {
    return this.notVerified('listIpMacBindings');
  }
  getWanSettings(): Promise<WanSettings> {
    return this.notVerified('getWanSettings');
  }
  listPortForwards(): Promise<PortForwardRule[]> {
    return this.notVerified('listPortForwards');
  }
  getNatStatus(): Promise<NatStatus> {
    return this.notVerified('getNatStatus');
  }
  getDdnsStatus(): Promise<DdnsStatus> {
    return this.notVerified('getDdnsStatus');
  }
  getIpv6Status(): Promise<Ipv6Status> {
    return this.notVerified('getIpv6Status');
  }
  getIptvSettings(): Promise<IptvSettings> {
    return this.notVerified('getIptvSettings');
  }
  getWpsStatus(): Promise<WpsStatus> {
    return this.notVerified('getWpsStatus');
  }
  getLedStatus(): Promise<LedStatus> {
    return this.notVerified('getLedStatus');
  }
  createSnapshot(_reason: string): Promise<SettingsSnapshot> {
    return this.notVerified('createSnapshot');
  }

  /**
   * All writes funnel through the safety policy with the read-only context,
   * so every one is refused until capabilities are verified one by one.
   */
  private refuseWrite(
    capabilityId: string,
    operation: string,
    risk: Parameters<typeof assertWriteAllowed>[1]['risk'],
    options: WriteOptions,
  ): Promise<void> {
    try {
      assertWriteAllowed(this.safety, { capabilityId, operation, risk, options });
    } catch (err) {
      return Promise.reject(err);
    }
    // Unreachable while the context is read-only; kept as a hard stop so a
    // future edit cannot accidentally enable an unimplemented write.
    return Promise.reject(new ProtocolNotVerifiedError(operation));
  }

  reboot(options: WriteOptions): Promise<void> {
    return this.refuseWrite('reboot', 'reboot', 'destructive', options);
  }
  updateWifiSettings(
    _band: WifiSettings['band'],
    _patch: Partial<Omit<WifiSettings, 'band'>>,
    options: WriteOptions,
  ): Promise<void> {
    return this.refuseWrite('main-wifi-settings', 'updateWifiSettings', 'high', options);
  }
  updateGuestNetwork(
    _band: GuestNetworkSettings['band'],
    _patch: Partial<Omit<GuestNetworkSettings, 'band'>>,
    options: WriteOptions,
  ): Promise<void> {
    return this.refuseWrite('guest-network', 'updateGuestNetwork', 'medium', options);
  }
  setDeviceBlocked(_mac: string, _blocked: boolean, options: WriteOptions): Promise<void> {
    return this.refuseWrite('access-control', 'setDeviceBlocked', 'medium', options);
  }
  setQosPriority(_mac: string, _priority: QosPriority, options: WriteOptions): Promise<void> {
    return this.refuseWrite('qos-priority', 'setQosPriority', 'medium', options);
  }
  upsertParentalProfile(_profile: ParentalProfile, options: WriteOptions): Promise<void> {
    return this.refuseWrite('parental-controls', 'upsertParentalProfile', 'medium', options);
  }
  upsertDhcpReservation(_reservation: DhcpReservation, options: WriteOptions): Promise<void> {
    return this.refuseWrite('dhcp-reservation', 'upsertDhcpReservation', 'medium', options);
  }
  removeDhcpReservation(_mac: string, options: WriteOptions): Promise<void> {
    return this.refuseWrite('dhcp-reservation', 'removeDhcpReservation', 'medium', options);
  }
  upsertIpMacBinding(_binding: IpMacBinding, options: WriteOptions): Promise<void> {
    return this.refuseWrite('ip-mac-binding', 'upsertIpMacBinding', 'high', options);
  }
  updateWanSettings(_patch: Partial<WanSettings>, options: WriteOptions): Promise<void> {
    return this.refuseWrite('wan-dns-settings', 'updateWanSettings', 'destructive', options);
  }
  upsertPortForward(_rule: PortForwardRule, options: WriteOptions): Promise<void> {
    return this.refuseWrite('port-forwarding', 'upsertPortForward', 'high', options);
  }
  removePortForward(_id: string, options: WriteOptions): Promise<void> {
    return this.refuseWrite('port-forwarding', 'removePortForward', 'high', options);
  }
  updateNatStatus(_patch: Partial<NatStatus>, options: WriteOptions): Promise<void> {
    return this.refuseWrite('port-forwarding', 'updateNatStatus', 'high', options);
  }
  updateDdns(_patch: Partial<DdnsStatus>, options: WriteOptions): Promise<void> {
    return this.refuseWrite('ddns', 'updateDdns', 'medium', options);
  }
  updateIpv6(_patch: Partial<Ipv6Status>, options: WriteOptions): Promise<void> {
    return this.refuseWrite('ipv6', 'updateIpv6', 'high', options);
  }
  updateIptvSettings(_patch: Partial<IptvSettings>, options: WriteOptions): Promise<void> {
    return this.refuseWrite('iptv-vlan', 'updateIptvSettings', 'destructive', options);
  }
  setWpsEnabled(_enabled: boolean, options: WriteOptions): Promise<void> {
    return this.refuseWrite('wps-control', 'setWpsEnabled', 'high', options);
  }
  setLedEnabled(_enabled: boolean, options: WriteOptions): Promise<void> {
    return this.refuseWrite('led-control', 'setLedEnabled', 'low', options);
  }
}
