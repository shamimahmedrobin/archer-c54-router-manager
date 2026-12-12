import type { RiskLevel, WriteOptions } from '../domain/types';

/**
 * Safety policy for every router write.
 *
 * Rules (agreed 2026-12-12):
 * - The app starts read-only. Writes stay disabled until the C54 protocol is
 *   verified read-only against the real firmware.
 * - Medium-risk and above writes need explicit user confirmation.
 * - High-risk and destructive writes additionally need a settings snapshot
 *   taken immediately before the change.
 * - Every allowed write must be recorded in the change log by the caller.
 */

export type SafetyMode = 'read-only' | 'write-enabled';

export interface SafetyContext {
  mode: SafetyMode;
  /** Capability ids verified against the real firmware, e.g. "guest-network". */
  verifiedCapabilities: ReadonlySet<string>;
}

export interface WriteRequest {
  /** Capability/feature id this write belongs to. */
  capabilityId: string;
  operation: string;
  risk: RiskLevel;
  options: WriteOptions;
}

export interface SafetyDecision {
  allowed: boolean;
  requiresConfirmation: boolean;
  requiresSnapshot: boolean;
  reasons: string[];
}

export const READ_ONLY_CONTEXT: SafetyContext = {
  mode: 'read-only',
  verifiedCapabilities: new Set(),
};

export function evaluateWrite(
  ctx: SafetyContext,
  req: WriteRequest,
): SafetyDecision {
  const reasons: string[] = [];
  const requiresConfirmation = req.risk !== 'low';
  const requiresSnapshot = req.risk === 'high' || req.risk === 'destructive';

  if (ctx.mode === 'read-only') {
    reasons.push(
      'App is in read-only mode: the C54 protocol has not been verified yet.',
    );
  }
  if (!ctx.verifiedCapabilities.has(req.capabilityId)) {
    reasons.push(
      `Capability "${req.capabilityId}" is not verified on this firmware.`,
    );
  }
  if (requiresConfirmation && !req.options.confirmed) {
    reasons.push('This change needs explicit user confirmation.');
  }
  if (requiresSnapshot && !req.options.snapshotId) {
    reasons.push('A settings snapshot is required before this change.');
  }
  if (!req.options.summary.trim()) {
    reasons.push('A change-log summary is required.');
  }

  return {
    allowed: reasons.length === 0,
    requiresConfirmation,
    requiresSnapshot,
    reasons,
  };
}

export class SafetyPolicyError extends Error {
  readonly decision: SafetyDecision;
  constructor(operation: string, decision: SafetyDecision) {
    super(
      `Write "${operation}" refused by safety policy: ${decision.reasons.join(' ')}`,
    );
    this.name = 'SafetyPolicyError';
    this.decision = decision;
  }
}

/** Throws SafetyPolicyError unless the write is allowed. */
export function assertWriteAllowed(
  ctx: SafetyContext,
  req: WriteRequest,
): void {
  const decision = evaluateWrite(ctx, req);
  if (!decision.allowed) {
    throw new SafetyPolicyError(req.operation, decision);
  }
}
