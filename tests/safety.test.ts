import { describe, expect, it } from 'vitest';
import {
  evaluateWrite,
  READ_ONLY_CONTEXT,
  type SafetyContext,
} from '../src/router/safety';
import { ArcherC54Client, ProtocolNotVerifiedError } from '../src/router/ArcherC54Client';

const verifiedCtx: SafetyContext = {
  mode: 'write-enabled',
  verifiedCapabilities: new Set(['guest-network', 'reboot']),
};

describe('safety policy', () => {
  it('refuses every write in read-only mode', () => {
    const d = evaluateWrite(READ_ONLY_CONTEXT, {
      capabilityId: 'guest-network',
      operation: 'updateGuestNetwork',
      risk: 'medium',
      options: { confirmed: true, summary: 'guest on' },
    });
    expect(d.allowed).toBe(false);
    expect(d.reasons.join(' ')).toMatch(/read-only/);
  });

  it('refuses writes for unverified capabilities', () => {
    const d = evaluateWrite(verifiedCtx, {
      capabilityId: 'iptv-vlan',
      operation: 'updateIptvSettings',
      risk: 'destructive',
      options: { confirmed: true, snapshotId: 's1', summary: 'vlan' },
    });
    expect(d.allowed).toBe(false);
    expect(d.reasons.join(' ')).toMatch(/not verified/);
  });

  it('requires confirmation for medium risk and above', () => {
    const d = evaluateWrite(verifiedCtx, {
      capabilityId: 'guest-network',
      operation: 'updateGuestNetwork',
      risk: 'medium',
      options: { confirmed: false, summary: 'guest on' },
    });
    expect(d.allowed).toBe(false);
    expect(d.requiresConfirmation).toBe(true);
  });

  it('requires a snapshot for destructive writes', () => {
    const d = evaluateWrite(verifiedCtx, {
      capabilityId: 'reboot',
      operation: 'reboot',
      risk: 'destructive',
      options: { confirmed: true, summary: 'reboot' },
    });
    expect(d.allowed).toBe(false);
    expect(d.requiresSnapshot).toBe(true);
  });

  it('allows a confirmed, snapshotted, verified write', () => {
    const d = evaluateWrite(verifiedCtx, {
      capabilityId: 'reboot',
      operation: 'reboot',
      risk: 'destructive',
      options: { confirmed: true, snapshotId: 's1', summary: 'reboot' },
    });
    expect(d.allowed).toBe(true);
    expect(d.reasons).toEqual([]);
  });
});

describe('ArcherC54Client stub', () => {
  const client = new ArcherC54Client({
    id: 'home',
    label: 'Home',
    host: '192.168.0.1',
    model: 'Archer C54',
    protocolVerified: true, // even if a caller claims this…
  });

  it('never claims protocol verification', () => {
    expect(client.profile.protocolVerified).toBe(false);
    expect(client.verifiedCapabilities().size).toBe(0);
    expect(client.safety.mode).toBe('read-only');
  });

  it('refuses writes until verification exists', async () => {
    await expect(
      client.reboot({ confirmed: true, snapshotId: 's1', summary: 'reboot' }),
    ).rejects.toThrow(/safety policy/);
    await expect(
      client.updateGuestNetwork('5GHz', { enabled: true }, { confirmed: true, summary: 'guest on' }),
    ).rejects.toThrow(/safety policy/);
  });

  it('refuses session reads and login until verification exists', async () => {
    await expect(client.getStatus()).rejects.toBeInstanceOf(ProtocolNotVerifiedError);
    await expect(client.connect('not-a-real-password')).rejects.toBeInstanceOf(
      ProtocolNotVerifiedError,
    );
  });

  it('probe reports reachability without sending credentials', async () => {
    const seen: string[] = [];
    const fakeFetch = (async (url: string, init?: RequestInit) => {
      seen.push(`${init?.method ?? 'GET'} ${url}`);
      return new Response('<html></html>', {
        status: 200,
        headers: { server: 'test-server' },
      });
    }) as typeof fetch;
    const probeClient = new ArcherC54Client(
      { id: 'home', label: 'Home', host: '192.168.0.1', model: 'Archer C54', protocolVerified: false },
      fakeFetch,
    );
    const result = await probeClient.probe();
    expect(result.reachable).toBe(true);
    expect(result.protocolVerified).toBe(false);
    expect(seen).toEqual(['GET http://192.168.0.1/']);
  });
});
