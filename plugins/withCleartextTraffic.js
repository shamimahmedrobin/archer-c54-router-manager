const { withAndroidManifest } = require('@expo/config-plugins');

/**
 * The Archer C54 management page is plain HTTP on the home LAN, and Android
 * blocks cleartext traffic by default. This plugin sets
 * android:usesCleartextTraffic="true" so the app can reach the router.
 * The app only ever speaks HTTP to the user-entered LAN/VPN router host —
 * never to an internet address. See docs/SECURITY.md.
 */
function withCleartextTraffic(config) {
  return withAndroidManifest(config, (cfg) => {
    const application = cfg.modResults.manifest.application?.[0];
    if (application) {
      application.$['android:usesCleartextTraffic'] = 'true';
    }
    return cfg;
  });
}

module.exports = withCleartextTraffic;
