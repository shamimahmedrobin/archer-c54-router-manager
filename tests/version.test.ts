import { describe, expect, it } from 'vitest';
import { ciVersion, resolveVersion } from '../scripts/version.cjs';

describe('versioning', () => {
  it('local defaults come from package.json with versionCode 1', () => {
    expect(resolveVersion('0.1.0', {})).toEqual({
      versionName: '0.1.0',
      versionCode: 1,
    });
  });

  it('env vars override name and code', () => {
    expect(
      resolveVersion('0.1.0', {
        APP_VERSION_NAME: '0.1.7',
        APP_VERSION_CODE: '1007',
      }),
    ).toEqual({ versionName: '0.1.7', versionCode: 1007 });
  });

  it('ignores invalid env overrides', () => {
    expect(
      resolveVersion('0.1.0', { APP_VERSION_NAME: '  ', APP_VERSION_CODE: 'x' }),
    ).toEqual({ versionName: '0.1.0', versionCode: 1 });
  });

  it('every CI run produces a new, increasing version', () => {
    expect(ciVersion('0.1.0', 1)).toEqual({
      versionName: '0.1.1',
      versionCode: 1001,
    });
    expect(ciVersion('0.1.0', 42)).toEqual({
      versionName: '0.1.42',
      versionCode: 1042,
    });
    expect(ciVersion('1.3.9', 5)).toEqual({
      versionName: '1.3.5',
      versionCode: 1005,
    });
  });

  it('rejects malformed base versions and run numbers', () => {
    expect(() => ciVersion('0.1', 1)).toThrow();
    expect(() => ciVersion('0.1.0', 0)).toThrow();
  });
});
