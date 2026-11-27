/**
 * Compliance score calculation — ISO 27001 methodology
 *
 * Per applicable requirement:
 *   - No mapping          → 0.0  (incumprimento total)
 *   - Has mappings:
 *       base  = avg(COMPLIANT→1.0, PARTIALLY_COMPLIANT→0.5, else→0.0)
 *       penalty = activeGaps × 0.30   (OPEN + IN_PROGRESS only)
 *       score = max(0, base − penalty)
 *   - N/A                 → excluded from average
 *
 * Framework score = mean(all applicable req scores) × 100  (rounded)
 */

export type CtrlInput = {
  applicabilities: { isApplicable: boolean }[]
  mappings: { complianceStatus: string }[]
  gaps: { status: string }[]
}

const MAPPING_SCORE: Record<string, number> = {
  COMPLIANT: 1.0,
  PARTIALLY_COMPLIANT: 0.5,
  NON_COMPLIANT: 0.0,
  NOT_ASSESSED: 0.0,
  NOT_APPLICABLE: 0.0,
}

/** Returns 0–1 score for one requirement, or null if N/A. */
export function controlScore(ctrl: CtrlInput): number | null {
  const ap = ctrl.applicabilities[0]
  if (ap && !ap.isApplicable) return null          // N/A — exclude

  if (ctrl.mappings.length === 0) return 0          // no mapping → 0%

  const base =
    ctrl.mappings.reduce((sum, m) => sum + (MAPPING_SCORE[m.complianceStatus] ?? 0), 0) /
    ctrl.mappings.length

  const activeGaps = ctrl.gaps.filter(
    (g) => g.status === "OPEN" || g.status === "IN_PROGRESS"
  ).length

  return Math.max(0, base - activeGaps * 0.3)
}

/** Returns 0–100 integer, or null if no applicable requirements. */
export function frameworkScore(controls: CtrlInput[]): number | null {
  const scores = controls.map(controlScore).filter((s): s is number => s !== null)
  if (scores.length === 0) return null
  return Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100)
}

export type ComplianceClass =
  | "COMPLIANT"
  | "PARTIALLY_COMPLIANT"
  | "NON_COMPLIANT"
  | "NOT_ASSESSED"
  | "NOT_APPLICABLE"

/**
 * Classify a requirement for display breakdown.
 * NOT_ASSESSED only when mappings exist but all are NOT_ASSESSED (and no active gaps).
 */
export function classifyControl(ctrl: CtrlInput): ComplianceClass {
  const score = controlScore(ctrl)
  if (score === null) return "NOT_APPLICABLE"
  if (ctrl.mappings.length === 0) return "NON_COMPLIANT"

  const allNotAssessed = ctrl.mappings.every((m) => m.complianceStatus === "NOT_ASSESSED")
  const activeGaps = ctrl.gaps.filter(
    (g) => g.status === "OPEN" || g.status === "IN_PROGRESS"
  ).length
  if (allNotAssessed && activeGaps === 0) return "NOT_ASSESSED"

  if (score >= 1.0) return "COMPLIANT"
  if (score >= 0.5) return "PARTIALLY_COMPLIANT"
  return "NON_COMPLIANT"
}

/** Count breakdown across all controls. */
export function complianceBreakdown(controls: CtrlInput[]): Record<ComplianceClass, number> {
  const counts: Record<ComplianceClass, number> = {
    COMPLIANT: 0, PARTIALLY_COMPLIANT: 0, NON_COMPLIANT: 0, NOT_ASSESSED: 0, NOT_APPLICABLE: 0,
  }
  for (const ctrl of controls) counts[classifyControl(ctrl)]++
  return counts
}
