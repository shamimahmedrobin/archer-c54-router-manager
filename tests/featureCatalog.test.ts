import { describe, expect, it } from 'vitest';
import { FEATURES, featureById } from '../src/features/featureCatalog';

describe('feature catalog', () => {
  it('contains exactly the agreed 26 features', () => {
    expect(FEATURES).toHaveLength(26);
  });

  it('has unique ids and numbers 1..26', () => {
    const ids = new Set(FEATURES.map((f) => f.id));
    expect(ids.size).toBe(26);
    const numbers = FEATURES.map((f) => f.number).sort((a, b) => a - b);
    expect(numbers).toEqual(Array.from({ length: 26 }, (_, i) => i + 1));
  });

  it('every feature declares source, risk and status', () => {
    for (const f of FEATURES) {
      expect(['router', 'app', 'verify']).toContain(f.source);
      expect(['low', 'medium', 'high', 'destructive']).toContain(f.risk);
      expect(['app-ready', 'protocol-verify', 'planned']).toContain(f.status);
      expect(f.title.length).toBeGreaterThan(0);
      expect(f.notes.length).toBeGreaterThan(0);
    }
  });

  it('dangerous network features are marked high/destructive risk', () => {
    expect(featureById('wan-dns-settings')?.risk).toBe('destructive');
    expect(featureById('iptv-vlan')?.risk).toBe('destructive');
    expect(featureById('reboot')?.risk).toBe('destructive');
    expect(featureById('ip-mac-binding')?.risk).toBe('high');
  });

  it('firmware-dependent features are not claimed as verified', () => {
    expect(featureById('wps-control')?.source).toBe('verify');
    expect(featureById('led-control')?.source).toBe('verify');
    for (const f of FEATURES.filter((x) => x.source === 'router')) {
      expect(f.status).toBe('protocol-verify');
    }
  });
});
