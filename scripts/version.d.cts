export interface ResolvedVersion {
  versionName: string;
  versionCode: number;
}

export declare function parseBaseVersion(baseVersion: string): {
  major: number;
  minor: number;
  patch: number;
};

export declare function ciVersion(
  baseVersion: string,
  runNumber: number | string,
): ResolvedVersion;

export declare function resolveVersion(
  baseVersion: string,
  env?: Record<string, string | undefined>,
): ResolvedVersion;
