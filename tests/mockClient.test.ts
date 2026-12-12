import { describe, expect, it } from 'vitest';
import { MockRouterClient } from '../src/router/MockRouterClient';

describe('MockRouterClient', () => {
  it('serves clearly fictional demo status and devices', async () => {
    const client = new MockRouterClient();
    const status = await client.getStatus();
    expect(status.internetConnected).toBe(true);
    expect(status.wanIp).toBe('203.0.113.10'); // documentation range, not real
    const devices = await client.listDevices();
    expect(devices.length).toBeGreaterThan(0);
    expect(devices.every((d) => d.mac.startsWith('02:'))).toBe(true);
  });

  it('applies confirmed writes and records a change log', async () => {
    const client = new MockRouterClient();
    const [first] = await client.listDevices();
    await client.setDeviceBlocked(first!.mac, true, {
      confirmed: true,
      summary: 'Block demo device',
    });
    const after = await client.listDevices();
    expect(after.find((d) => d.mac === first!.mac)?.blocked).toBe(true);
    expect(client.changeLog).toHaveLength(1);
    expect(client.changeLog[0]?.summary).toBe('Block demo device');
  });

  it('refuses unconfirmed medium-risk writes', async () => {
    const client = new MockRouterClient();
    const [first] = await client.listDevices();
    await expect(
      client.setDeviceBlocked(first!.mac, true, {
        confirmed: false,
        summary: 'Block demo device',
      }),
    ).rejects.toThrow(/confirmation/);
  });

  it('refuses destructive writes without a snapshot', async () => {
    const client = new MockRouterClient();
    await expect(
      client.reboot({ confirmed: true, summary: 'Reboot' }),
    ).rejects.toThrow(/snapshot/);
    const snap = await client.createSnapshot('before reboot');
    await expect(
      client.reboot({ confirmed: true, snapshotId: snap.id, summary: 'Reboot' }),
    ).resolves.toBeUndefined();
  });

  it('guest network toggle round-trips', async () => {
    const client = new MockRouterClient();
    await client.updateGuestNetwork('2.4GHz', { enabled: true }, {
      confirmed: true,
      summary: 'Guest 2.4GHz on',
    });
    const guest = await client.getGuestNetworks();
    expect(guest.find((g) => g.band === '2.4GHz')?.enabled).toBe(true);
  });
});
