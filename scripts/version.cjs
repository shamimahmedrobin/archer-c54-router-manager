/**
 * Single source of truth for app versioning.
 *
 * Local development: versionName is package.json's version, versionCode 1.
 * CI (GitHub Actions): every run produces a new version automatically —
 *   versionCode = 1000 + github.run_number
 *   versionName = <major.minor from package.json>.<github.run_number>
 * e.g. package.json 0.1.0 + run 1  ->  versionName 0.1.1,  versionCode 1001
 *      package.json 0.1.0 + run 42 ->  versionName 0.1.42, versionCode 1042
 * No version-bump commit is ever made, so CI cannot loop on itself.
 * APP_VERSION_NAME / APP_VERSION_CODE env vars override both values.
 */

function parseBaseVersion(baseVersion) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(baseVersion || '').trim());
  if (!match) {
    throw new Error(`package.json version must look like x.y.z, got: ${baseVersion}`);
  }
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]) };
}

/** Version for a CI run number (github.run_number, starting at 1). */
function ciVersion(baseVersion, runNumber) {
  const run = Number(runNumber);
  if (!Number.isInteger(run) || run < 1) {
    throw new Error(`run number must be a positive integer, got: ${runNumber}`);
  }
  const { major, minor } = parseBaseVersion(baseVersion);
  return {
    versionName: `${major}.${minor}.${run}`,
    versionCode: 1000 + run,
  };
}

/** Resolve the effective version, honouring env overrides. */
function resolveVersion(baseVersion, env = process.env) {
  parseBaseVersion(baseVersion); // validate even when overridden
  const envName = (env.APP_VERSION_NAME || '').trim();
  const envCode = Number.parseInt(env.APP_VERSION_CODE || '', 10);
  return {
    versionName: envName || baseVersion,
    versionCode: Number.isInteger(envCode) && envCode > 0 ? envCode : 1,
  };
}

module.exports = { parseBaseVersion, ciVersion, resolveVersion };

if (require.main === module) {
  // Used by .github/workflows/android.yml:
  //   node scripts/version.cjs --ci "$GITHUB_RUN_NUMBER"
  // Prints KEY=value lines for $GITHUB_ENV / $GITHUB_OUTPUT.
  const args = process.argv.slice(2);
  const pkg = require('../package.json');
  if (args[0] === '--ci') {
    const { versionName, versionCode } = ciVersion(pkg.version, args[1]);
    console.log(`APP_VERSION_NAME=${versionName}`);
    console.log(`APP_VERSION_CODE=${versionCode}`);
    console.log(`version_name=${versionName}`);
    console.log(`version_code=${versionCode}`);
    console.log(`tag=v${versionName}`);
  } else {
    const { versionName, versionCode } = resolveVersion(pkg.version);
    console.log(`APP_VERSION_NAME=${versionName}`);
    console.log(`APP_VERSION_CODE=${versionCode}`);
  }
}
