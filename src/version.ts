import Constants from 'expo-constants';

/**
 * App version as stamped at build time by app.config.js.
 * CI builds get a fresh versionName/versionCode on every run
 * (see scripts/version.cjs); local builds show the package defaults.
 */
export interface AppVersion {
  versionName: string;
  versionCode: number | null;
}

export function appVersion(): AppVersion {
  const extra = (Constants.expoConfig?.extra ?? {}) as {
    versionName?: string;
    versionCode?: number;
  };
  return {
    versionName: extra.versionName ?? Constants.expoConfig?.version ?? '0.0.0',
    versionCode:
      typeof extra.versionCode === 'number' ? extra.versionCode : null,
  };
}

export function appVersionLabel(): string {
  const { versionName, versionCode } = appVersion();
  return versionCode === null
    ? `v${versionName}`
    : `v${versionName} (build ${versionCode})`;
}
