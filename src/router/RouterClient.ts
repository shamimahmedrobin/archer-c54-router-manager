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
import type { SafetyContext } from './safety';

/**
 * The contract every router backend implements: the mock (demo data), and —
 * once verified — the real Archer C54 protocol adapter.
 *
 * TP-Link publishes no official local API for the Archer C54, so the real
 * adapter must be built from the web-management protocol observed on the
 * owner's own unit (see docs/PROTOCOL_DISCOVERY.md). Until a capability is
 * verified there, implementations must refuse its writes via the safety
 * policy in ./safety.
 */
export interface RouterClient {
  readonly kind: 'mock' | 'archer-c54';
  readonly profile: RouterProfile;
  readonly safety: SafetyContext;

  /** Capability ids this client can actually perform right now. */
  verifiedCapabilities(): ReadonlySet<string>;

  connect(password: string): Promise<void>;
  disconnect(): Promise<void>;

  // ---- Reads -------------------------------------------------------------
  getStatus(): Promise<RouterStatus>;
  listDevices(): Promise<ConnectedDevice[]>;
  getWifiSettings(): Promise<WifiSettings[]>;
  getGuestNetworks(): Promise<GuestNetworkSettings[]>;
  getParentalProfiles(): Promise<ParentalProfile[]>;
  listDhcpReservations(): Promise<DhcpReservation[]>;
  listIpMacBindings(): Promise<IpMacBinding[]>;
  getWanSettings(): Promise<WanSettings>;
  listPortForwards(): Promise<PortForwardRule[]>;
  getNatStatus(): Promise<NatStatus>;
  getDdnsStatus(): Promise<DdnsStatus>;
  getIpv6Status(): Promise<Ipv6Status>;
  getIptvSettings(): Promise<IptvSettings>;
  getWpsStatus(): Promise<WpsStatus>;
  getLedStatus(): Promise<LedStatus>;

  /** Capture readable settings before a risky write (feature 24). */
  createSnapshot(reason: string): Promise<SettingsSnapshot>;

  // ---- Writes (all gated by the safety policy) ----------------------------
  reboot(options: WriteOptions): Promise<void>;
  updateWifiSettings(
    band: WifiSettings['band'],
    patch: Partial<Omit<WifiSettings, 'band'>>,
    options: WriteOptions,
  ): Promise<void>;
  updateGuestNetwork(
    band: GuestNetworkSettings['band'],
    patch: Partial<Omit<GuestNetworkSettings, 'band'>>,
    options: WriteOptions,
  ): Promise<void>;
  setDeviceBlocked(
    mac: string,
    blocked: boolean,
    options: WriteOptions,
  ): Promise<void>;
  setQosPriority(
    mac: string,
    priority: QosPriority,
    options: WriteOptions,
  ): Promise<void>;
  upsertParentalProfile(
    profile: ParentalProfile,
    options: WriteOptions,
  ): Promise<void>;
  upsertDhcpReservation(
    reservation: DhcpReservation,
    options: WriteOptions,
  ): Promise<void>;
  removeDhcpReservation(mac: string, options: WriteOptions): Promise<void>;
  upsertIpMacBinding(
    binding: IpMacBinding,
    options: WriteOptions,
  ): Promise<void>;
  updateWanSettings(
    patch: Partial<WanSettings>,
    options: WriteOptions,
  ): Promise<void>;
  upsertPortForward(
    rule: PortForwardRule,
    options: WriteOptions,
  ): Promise<void>;
  removePortForward(id: string, options: WriteOptions): Promise<void>;
  updateNatStatus(
    patch: Partial<NatStatus>,
    options: WriteOptions,
  ): Promise<void>;
  updateDdns(
    patch: Partial<DdnsStatus>,
    options: WriteOptions,
  ): Promise<void>;
  updateIpv6(
    patch: Partial<Ipv6Status>,
    options: WriteOptions,
  ): Promise<void>;
  updateIptvSettings(
    patch: Partial<IptvSettings>,
    options: WriteOptions,
  ): Promise<void>;
  setWpsEnabled(enabled: boolean, options: WriteOptions): Promise<void>;
  setLedEnabled(enabled: boolean, options: WriteOptions): Promise<void>;
}
