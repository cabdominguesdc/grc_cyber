export const PERIOD_DAYS: Record<string, number> = {
  WEEKLY:     7,
  MONTHLY:    30,
  QUARTERLY:  90,
  SEMIANNUAL: 180,
  ANNUAL:     365,
}

export const PERIOD_LABELS: Record<string, string> = {
  WEEKLY:     "Semanal",
  MONTHLY:    "Mensal",
  QUARTERLY:  "Trimestral",
  SEMIANNUAL: "Semestral",
  ANNUAL:     "Anual",
}

export function computeNextReview(lastDate: Date, period: string): Date {
  const days = PERIOD_DAYS[period] ?? 0
  const next = new Date(lastDate)
  next.setDate(next.getDate() + days)
  return next
}

export function reviewStatus(nextReviewAt: Date | string | null): "overdue" | "soon" | "ok" | "none" {
  if (!nextReviewAt) return "none"
  const now = new Date()
  const dt = new Date(nextReviewAt)
  if (dt < now) return "overdue"
  const diff = (dt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
  return diff <= 30 ? "soon" : "ok"
}
