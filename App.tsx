import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';

import type {
  ConnectedDevice,
  GuestNetworkSettings,
  RouterStatus,
  WifiSettings,
} from './src/domain/types';
import { FEATURES } from './src/features/featureCatalog';
import { MockRouterClient } from './src/router/MockRouterClient';
import {
  ActionButton,
  Card,
  Chip,
  Row,
  Screen,
  ToggleRow,
  theme,
} from './src/ui/components';

/**
 * App shell. Until the real Archer C54 protocol is verified read-only
 * against the owner's firmware (docs/PROTOCOL_DISCOVERY.md), the UI runs on
 * MockRouterClient and every value is clearly labelled demo data. Swapping
 * in ArcherC54Client later must not change these screens.
 */

const TABS = ['Dashboard', 'Devices', 'Wi-Fi', 'Controls', 'Advanced', 'Activity'] as const;
type Tab = (typeof TABS)[number];

export default function App() {
  const client = useMemo(() => new MockRouterClient(), []);
  const [tab, setTab] = useState<Tab>('Dashboard');
  const [status, setStatus] = useState<RouterStatus | null>(null);
  const [devices, setDevices] = useState<ConnectedDevice[]>([]);
  const [wifi, setWifi] = useState<WifiSettings[]>([]);
  const [guest, setGuest] = useState<GuestNetworkSettings[]>([]);

  const refresh = async () => {
    const [s, d, w, g] = await Promise.all([
      client.getStatus(),
      client.listDevices(),
      client.getWifiSettings(),
      client.getGuestNetworks(),
    ]);
    setStatus(s);
    setDevices(d);
    setWifi(w);
    setGuest(g);
  };

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const confirm = (title: string, message: string, action: () => Promise<void>) => {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        style: 'destructive',
        onPress: () => {
          void action().then(refresh);
        },
      },
    ]);
  };

  const unknownCount = devices.filter((d) => !d.identity?.trusted).length;

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.title}>Archer C54 Manager</Text>
        <Chip label="DEMO DATA — protocol not verified yet" tone="warn" />
      </View>

      {tab === 'Dashboard' && (
        <Screen>
          <Card title="Internet" subtitle="Feature 2 · read-only until protocol verification">
            <Row label="Status" value={status?.internetConnected ? 'Connected' : 'Offline'} tone={status?.internetConnected ? 'good' : 'bad'} />
            <Row label="WAN IP" value={status?.wanIp ?? '—'} />
            <Row label="Connection" value={status?.connectionType ?? '—'} />
            <Row label="Firmware" value={status?.firmwareVersion ?? '—'} />
            <Row label="Devices online" value={String(devices.length)} />
            <Row label="Unknown devices" value={String(unknownCount)} tone={unknownCount ? 'warn' : 'good'} />
          </Card>
          <Card title="Quick actions">
            <ActionButton
              label="Reboot router"
              danger
              onPress={() =>
                confirm('Reboot router?', 'Internet will drop for a minute. (Demo: nothing really reboots.)', async () => {
                  const snap = await client.createSnapshot('before demo reboot');
                  await client.reboot({ confirmed: true, snapshotId: snap.id, summary: 'Demo reboot' });
                })
              }
            />
            <ActionButton label="Refresh" onPress={() => void refresh()} />
          </Card>
          <Card title="Safety mode" subtitle="Writes to a real router stay disabled until the C54 protocol is verified read-only on the owner's firmware. See docs/SECURITY.md." />
        </Screen>
      )}

      {tab === 'Devices' && (
        <Screen>
          {devices.map((d) => (
            <Card
              key={d.mac}
              title={d.identity?.customName ?? d.reportedName ?? 'Unknown device'}
              subtitle={`${d.ip} · ${d.mac} · ${d.band}`}
            >
              <Row label="Group" value={d.identity?.group ?? 'unknown'} />
              <Row label="QoS" value={d.qosPriority} />
              <ToggleRow
                label="Block internet"
                hint="Feature 12 · Access Control (demo)"
                value={d.blocked}
                onValueChange={(v) =>
                  confirm(
                    v ? 'Block device?' : 'Unblock device?',
                    `${d.identity?.customName ?? d.mac} will ${v ? 'lose' : 'regain'} internet access.`,
                    async () => {
                      await client.setDeviceBlocked(d.mac, v, {
                        confirmed: true,
                        summary: `${v ? 'Block' : 'Unblock'} ${d.mac} (demo)`,
                      });
                    },
                  )
                }
              />
            </Card>
          ))}
        </Screen>
      )}

      {tab === 'Wi-Fi' && (
        <Screen>
          {wifi.map((w) => (
            <Card key={w.band} title={`${w.band} · ${w.ssid}`} subtitle="Feature 7 · main Wi-Fi (demo values)">
              <Row label="Enabled" value={w.enabled ? 'Yes' : 'No'} />
              <Row label="Security" value={w.security} />
              <Row label="Channel" value={String(w.channel)} />
              <Row label="Password" value={w.passwordSet ? 'Set (never shown)' : 'Not set'} />
            </Card>
          ))}
          {guest.map((g) => (
            <Card key={g.band} title={`Guest ${g.band} · ${g.ssid}`} subtitle="Feature 8 · guest network + QR sharing">
              <ToggleRow
                label="Guest network"
                hint={g.isolateFromLan ? 'Isolated from home LAN' : 'Can reach home LAN'}
                value={g.enabled}
                onValueChange={(v) =>
                  confirm(
                    v ? 'Enable guest network?' : 'Disable guest network?',
                    `Guest ${g.band} will be turned ${v ? 'on' : 'off'}.`,
                    async () => {
                      await client.updateGuestNetwork(g.band, { enabled: v }, {
                        confirmed: true,
                        summary: `Guest ${g.band} ${v ? 'on' : 'off'} (demo)`,
                      });
                    },
                  )
                }
              />
            </Card>
          ))}
          <Card title="Schedules, WPS, LED" subtitle="Features 9–11 · schedules are app-driven; WPS/LED depend on firmware verification." />
        </Screen>
      )}

      {tab === 'Controls' && (
        <Screen>
          <Card title="QoS priority" subtitle="Feature 13 · per-device priority (demo)">
            {devices.map((d) => (
              <Row key={d.mac} label={d.identity?.customName ?? d.mac} value={d.qosPriority} />
            ))}
          </Card>
          <Card title="Parental controls" subtitle="Feature 14 · time limits, bedtime, URL filtering" />
          <Card title="DHCP reservations" subtitle="Feature 15 · fixed IP per device" />
          <Card title="IP-MAC binding" subtitle="Feature 16 · high risk, snapshot + confirmation required" />
        </Screen>
      )}

      {tab === 'Advanced' && (
        <Screen>
          <Card title="WAN & DNS" subtitle="Feature 17 · destructive risk, read-only first" />
          <Card title="Port forwarding / UPnP / DMZ" subtitle="Feature 18 · exposure warnings required" />
          <Card title="DDNS" subtitle="Feature 19 · NO-IP / DynDNS" />
          <Card title="IPv6" subtitle="Feature 20 · status before settings" />
          <Card title="IPTV / VLAN" subtitle="Feature 21 · last write feature to enable" />
        </Screen>
      )}

      {tab === 'Activity' && (
        <Screen>
          <Card title="Speed & ping" subtitle="Feature 22 · measured from the phone, with history" />
          <Card title="Outage log" subtitle="Feature 23 · honest gaps when the app was closed" />
          <Card title="Backup & change log" subtitle="Feature 24 · snapshot before risky changes">
            {client.changeLog.length === 0 ? (
              <Text style={styles.muted}>No changes yet this session.</Text>
            ) : (
              client.changeLog.map((c) => (
                <Row key={c.id} label={c.operation} value={c.summary} />
              ))
            )}
          </Card>
          <Card title="Automation & remote access" subtitle="Features 25–26 · VPN/Tailscale only, never expose the admin UI" />
          <Card title="All 26 features" subtitle="Agreed scope and current status">
            {FEATURES.map((f) => (
              <View key={f.id} style={styles.featureRow}>
                <Text style={styles.featureTitle}>
                  {f.number}. {f.title}
                </Text>
                <Chip
                  label={f.status}
                  tone={f.status === 'demo' ? 'good' : 'warn'}
                />
              </View>
            ))}
          </Card>
        </Screen>
      )}

      <View style={styles.tabBar}>
        {TABS.map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={styles.tabItem}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t}
            </Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.bg },
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4, gap: 6 },
  title: { color: theme.text, fontSize: 24, fontWeight: '800' },
  muted: { color: theme.muted, fontSize: 13 },
  featureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 5,
  },
  featureTitle: { color: theme.text, fontSize: 13, flex: 1 },
  tabBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    backgroundColor: theme.surface,
    borderTopColor: theme.border,
    borderTopWidth: 1,
    paddingVertical: 10,
  },
  tabItem: { flex: 1, alignItems: 'center' },
  tabText: { color: theme.muted, fontSize: 11, fontWeight: '600' },
  tabTextActive: { color: theme.accent2 },
});
