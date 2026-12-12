import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { FEATURES, featuresByCategory } from './src/features/featureCatalog';
import {
  ArcherC54Client,
  type ProbeResult,
} from './src/router/ArcherC54Client';
import {
  deleteRouterPassword,
  hasRouterPassword,
  saveRouterPassword,
} from './src/services/credentials';
import {
  ActionButton,
  Card,
  Chip,
  Row,
  Screen,
  theme,
} from './src/ui/components';
import { appVersionLabel } from './src/version';

/**
 * Real connection flow only — this app invents no router data.
 *
 * TP-Link publishes no official local API for the Archer C54, so until the
 * protocol is verified read-only against the owner's actual firmware
 * (docs/PROTOCOL_DISCOVERY.md) the app can:
 *   1. probe whether the router management page answers on the LAN
 *      (unauthenticated GET, no credentials sent), and
 *   2. save the admin password in the device secure store for later.
 * Login, device lists and every setting stay locked behind honest empty
 * states until a verified session exists.
 */

const TABS = ['Dashboard', 'Devices', 'Wi-Fi', 'Controls', 'Advanced', 'Activity'] as const;
type Tab = (typeof TABS)[number];

const PROFILE_ID = 'home';
const DEFAULT_HOST = process.env.EXPO_PUBLIC_ROUTER_HOST ?? '192.168.0.1';

type ProbeState = 'idle' | 'checking' | 'reachable' | 'unreachable';

function cleanHost(input: string): string {
  const first = input.trim().replace(/^https?:\/\//i, '').split('/')[0];
  return (first ?? '').trim();
}

export default function App() {
  const [tab, setTab] = useState<Tab>('Dashboard');
  const [host, setHost] = useState(DEFAULT_HOST);
  const [password, setPassword] = useState('');
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [probeState, setProbeState] = useState<ProbeState>('idle');
  const [probeResult, setProbeResult] = useState<ProbeResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    hasRouterPassword(PROFILE_ID)
      .then(setPasswordSaved)
      .catch(() => setPasswordSaved(false));
  }, []);

  const connectionLabel =
    probeState === 'checking'
      ? 'Checking…'
      : probeState === 'reachable'
        ? 'Router page reachable — protocol not verified'
        : probeState === 'unreachable'
          ? 'Router not reachable'
          : 'Not connected';

  async function onProbe() {
    const cleaned = cleanHost(host);
    if (!cleaned) {
      Alert.alert('Router address needed', 'Enter the router LAN address, e.g. 192.168.0.1');
      return;
    }
    setHost(cleaned);
    setBusy(true);
    setProbeState('checking');
    setMessage(null);
    try {
      const client = new ArcherC54Client({
        id: PROFILE_ID,
        label: 'Home',
        host: cleaned,
        model: 'TP-Link Archer C54',
        protocolVerified: false,
      });
      const result = await client.probe();
      setProbeResult(result);
      setProbeState(result.reachable ? 'reachable' : 'unreachable');
    } finally {
      setBusy(false);
    }
  }

  async function onSavePassword() {
    if (!password) {
      Alert.alert('Password needed', 'Type the router admin password first.');
      return;
    }
    setBusy(true);
    try {
      await saveRouterPassword(PROFILE_ID, password);
      setPassword('');
      setPasswordSaved(true);
      setMessage(
        'Password saved in this phone\u2019s secure store. It has not been sent anywhere; ' +
          'login stays disabled until the router protocol is verified.',
      );
    } catch {
      Alert.alert('Could not save', 'Secure storage was unavailable on this device.');
    } finally {
      setBusy(false);
    }
  }

  async function onDeletePassword() {
    setBusy(true);
    try {
      await deleteRouterPassword(PROFILE_ID);
      setPasswordSaved(false);
      setMessage('Saved password deleted from this phone.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Archer C54 Manager</Text>
          <Text style={styles.subtitle}>{connectionLabel}</Text>
        </View>
        <Chip label={appVersionLabel()} tone="muted" />
      </View>

      <Screen>
        {tab === 'Dashboard' && (
          <>
            <Card
              title="Connect to your router"
              subtitle="Feature 1 · secure login setup. The phone must be on the router\u2019s Wi-Fi/LAN (or a private VPN into it)."
            >
              <Text style={styles.label}>Router address</Text>
              <TextInput
                value={host}
                onChangeText={setHost}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                placeholder="192.168.0.1"
                placeholderTextColor={theme.muted}
                style={styles.input}
              />
              <Text style={styles.label}>Admin password</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                placeholder={passwordSaved ? 'Saved on this phone' : 'Router admin password'}
                placeholderTextColor={theme.muted}
                style={styles.input}
              />
              <ActionButton
                label={probeState === 'checking' ? 'Checking router…' : 'Check router'}
                onPress={onProbe}
                disabled={busy}
              />
              <ActionButton
                label="Save password on this phone"
                onPress={onSavePassword}
                disabled={busy || !password}
              />
              {passwordSaved && (
                <ActionButton
                  label="Delete saved password"
                  onPress={onDeletePassword}
                  danger
                  disabled={busy}
                />
              )}
              {message ? <Text style={styles.note}>{message}</Text> : null}
            </Card>

            <Card title="Connection status" subtitle="Only facts this app has actually observed.">
              <Row label="Router address" value={cleanHost(host) || '—'} />
              <Row
                label="Management page"
                value={
                  probeState === 'reachable'
                    ? `Reachable${probeResult?.httpStatus ? ` (HTTP ${probeResult.httpStatus})` : ''}`
                    : probeState === 'unreachable'
                      ? 'No answer'
                      : probeState === 'checking'
                        ? 'Checking…'
                        : 'Not checked yet'
                }
                tone={
                  probeState === 'reachable'
                    ? 'good'
                    : probeState === 'unreachable'
                      ? 'bad'
                      : 'warn'
                }
              />
              <Row label="Password saved" value={passwordSaved ? 'Yes, on this phone' : 'No'} />
              <Row label="Login session" value="Not started" tone="warn" />
              <Row label="Protocol verified" value="No — discovery pending" tone="warn" />
              {probeResult?.notes.map((n) => (
                <Text key={n} style={styles.note}>
                  {n}
                </Text>
              ))}
            </Card>

            <Card
              title="Why login is locked"
              subtitle="TP-Link publishes no official local API for the Archer C54. Guessing the login flow could lock you out, so this app first verifies the protocol read-only against your exact firmware. Until then it sends no credentials and shows no invented status, devices or Wi-Fi values."
            />
          </>
        )}

        {tab === 'Devices' && (
          <EmptyState
            title="No device list yet"
            body="Connected devices (feature 3), custom names/groups (4), new-device alerts (5), block/unblock (12) and QoS priority (13) need a verified read from your router. Nothing is shown here until that exists — no placeholder devices."
            connectionLabel={connectionLabel}
          />
        )}

        {tab === 'Wi-Fi' && (
          <EmptyState
            title="Wi-Fi settings locked"
            body="Main 2.4/5 GHz settings (7), guest network (8), schedules (9), WPS (10) and LED control (11) unlock after the protocol is verified capability by capability. Your current SSIDs and passwords are never guessed or displayed from anywhere else."
            connectionLabel={connectionLabel}
          />
        )}

        {tab === 'Controls' && (
          <EmptyState
            title="Device controls locked"
            body="Access Control (12), QoS (13), parental controls (14), DHCP reservation (15) and IP-MAC binding (16) are write features. Each one stays disabled until its exact request shape is verified on your firmware and the safety policy allows it."
            connectionLabel={connectionLabel}
          />
        )}

        {tab === 'Advanced' && (
          <>
            <EmptyState
              title="Advanced network locked"
              body="WAN/DNS (17), port forwarding/UPnP/DMZ (18), DDNS (19), IPv6 (20) and IPTV/VLAN (21) can disconnect the whole home if written wrongly. They will be read-only first, then enabled one by one with confirmation and snapshots."
              connectionLabel={connectionLabel}
            />
            <Card title="Agreed scope" subtitle="All 26 features remain in scope; status is tracked in Activity.">
              {featuresByCategory('Advanced Network').map((f) => (
                <Row key={f.id} label={`${f.number}. ${f.title.split(':')[0]}`} value={f.status} />
              ))}
            </Card>
          </>
        )}

        {tab === 'Activity' && (
          <>
            <Card title="App" subtitle="Every update build gets a new version automatically.">
              <Row label="Version" value={appVersionLabel()} />
              <Row label="Connection" value={connectionLabel} />
              <Row label="Password saved" value={passwordSaved ? 'Yes' : 'No'} />
            </Card>
            <Card
              title="Feature status (26)"
              subtitle="app-ready = usable today · protocol-verify = waiting on firmware verification · planned = designed, not built yet"
            >
              {FEATURES.map((f) => (
                <View key={f.id} style={styles.featureRow}>
                  <Text style={styles.featureTitle}>
                    {f.number}. {f.title}
                  </Text>
                  <Chip
                    label={f.status}
                    tone={f.status === 'app-ready' ? 'good' : 'warn'}
                  />
                </View>
              ))}
            </Card>
            <Card
              title="History"
              subtitle="Speed/ping history (22), outage log (23), backup/change log (24), automation (25) and remote access (26) start recording only from real measurements and verified sessions. There is no history yet."
            />
          </>
        )}
      </Screen>

      <View style={styles.tabBar}>
        {TABS.map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tab, tab === t && styles.tabActive]}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

function EmptyState({
  title,
  body,
  connectionLabel,
}: {
  title: string;
  body: string;
  connectionLabel: string;
}) {
  return (
    <Card title={title} subtitle={body}>
      <Row label="Connection" value={connectionLabel} tone="warn" />
      <Row label="Data shown" value="None — nothing invented" />
    </Card>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
    gap: 12,
  },
  title: { color: theme.text, fontSize: 22, fontWeight: '800' },
  subtitle: { color: theme.muted, fontSize: 13, marginTop: 2 },
  label: { color: theme.muted, fontSize: 13, fontWeight: '600', marginTop: 6 },
  input: {
    backgroundColor: theme.surfaceAlt,
    borderColor: theme.border,
    borderWidth: 1,
    borderRadius: 12,
    color: theme.text,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
  },
  note: { color: theme.muted, fontSize: 13, lineHeight: 18 },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6,
  },
  featureTitle: { color: theme.text, fontSize: 13, flex: 1, lineHeight: 17 },
  tabBar: {
    flexDirection: 'row',
    borderTopColor: theme.border,
    borderTopWidth: 1,
    backgroundColor: theme.surface,
    paddingBottom: 10,
    paddingTop: 6,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 10 },
  tabActive: { backgroundColor: theme.surfaceAlt },
  tabText: { color: theme.muted, fontSize: 11, fontWeight: '600' },
  tabTextActive: { color: theme.text },
});
