const pkg = require('./package.json');
const { resolveVersion } = require('./scripts/version.cjs');

/**
 * Dynamic Expo config so CI can stamp a fresh version on every build
 * without a version-bump commit. See scripts/version.cjs for the rule:
 * local defaults are package.json's version + versionCode 1; GitHub
 * Actions sets APP_VERSION_NAME / APP_VERSION_CODE per run.
 */
const { versionName, versionCode } = resolveVersion(pkg.version, process.env);

module.exports = {
  expo: {
    name: 'Archer C54 Manager',
    slug: 'archer-c54-router-manager',
    scheme: 'archerc54manager',
    version: versionName,
    orientation: 'portrait',
    userInterfaceStyle: 'dark',
    backgroundColor: '#0b1020',
    plugins: [
      'expo-secure-store',
      [
        'expo-local-authentication',
        {
          faceIDPermission:
            'Unlocks the router manager and confirms sensitive router changes.',
        },
      ],
      'expo-notifications',
      'expo-sqlite',
      // LAN HTTP to the router management page (see docs/SECURITY.md).
      './plugins/withCleartextTraffic',
    ],
    android: {
      package: 'com.shamimahmedrobin.archerc54manager',
      versionCode,
      adaptiveIcon: {
        backgroundColor: '#0b1020',
      },
      permissions: [
        'ACCESS_NETWORK_STATE',
        'ACCESS_WIFI_STATE',
        'POST_NOTIFICATIONS',
        'USE_BIOMETRIC',
        'USE_FINGERPRINT',
      ],
    },
    ios: {
      bundleIdentifier: 'com.shamimahmedrobin.archerc54manager',
      buildNumber: String(versionCode),
      supportsTablet: false,
      infoPlist: {
        NSFaceIDUsageDescription:
          'Unlocks the router manager and confirms sensitive router changes.',
        NSLocalNetworkUsageDescription:
          'Connects to your Archer C54 router on your home network to show and manage its settings.',
      },
    },
    extra: {
      routerModel: 'TP-Link Archer C54',
      protocolVerified: false,
      versionName,
      versionCode,
    },
  },
};
