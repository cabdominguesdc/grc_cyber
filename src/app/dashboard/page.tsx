import { auth } from "../../../auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import {
  Shield, AlertTriangle, Package, CheckSquare,
  TrendingUp, Target, Activity, Truck, Calendar, AlertCircle,
} from "lucide-react"
import { scoreToRiskColor, scoreToRiskLabel } from "@/lib/csv-parser"
import { reviewStatus, PERIOD_LABELS } from "@/lib/evaluation-periods"
import { frameworkScore } from "@/lib/compliance-score"

async function getDashboardStats(organizationId: string) {
  const in30days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)

  const [assets, risks, controls, objectives, pendingReviews, supplierRows, frameworksRaw] = await Promise.all([
    prisma.asset.count({ where: { organizationId, status: "ACTIVE" } }),
    prisma.riskAssessment.groupBy({
      by: ["riskLevel"],
      where: { organizationId },
      _count: true,
    }),
    prisma.organizationalControl.count({ where: { organizationId } }),
    prisma.strategicObjective.count({ where: { organizationId, status: "ACTIVE" } }),
    prisma.cybersecurityObjective.findMany({
      where: {
        organizationId,
        evaluationPeriod: { not: null },
        OR: [
          { nextReviewAt: { lte: in30days } },
          { nextReviewAt: null },          // period set but never evaluated
        ],
      },
      orderBy: { nextReviewAt: "asc" },
      select: {
        id: true, code: true, title: true,
        nextReviewAt: true, evaluationPeriod: true,
      },
    }),
    prisma.supplier.findMany({
      where: { organizationId },
      select: {
        id: true,
        name: true,
        assessments: {
          where: { status: "COMPLETED" },
          orderBy: { completedAt: "desc" },
          take: 1,
          select: { score: true },
        },
      },
    }),
    prisma.complianceFramework.findMany({
      where: {
        isActive: true,
        organizationFrameworks: { some: { organizationId, isActive: true } },
      },
      select: {
        id: true,
        name: true,
        domains: {
          select: {
            controls: {
              where: { isActive: true },
              select: {
                applicabilities: { where: { organizationId }, select: { isApplicable: true } },
                mappings: {
                  where: { organizationalControl: { organizationId } },
                  select: { complianceStatus: true },
                },
                gaps: { where: { organizationId }, select: { status: true } },
              },
            },
          },
        },
      },
      orderBy: { name: "asc" },
    }),
  ])

  const riskCounts = Object.fromEntries(risks.map((r) => [r.riskLevel, r._count]))

  // Compute compliance status per adopted framework
  const frameworksStatus = frameworksRaw.map((fw) => {
    const allControls = fw.domains.flatMap((d) => d.controls)
    const hasAnyWork =
      allControls.some((c) => c.mappings.length > 0) ||
      allControls.some((c) => c.applicabilities.length > 0)

    if (!hasAnyWork) {
      return { id: fw.id, name: fw.name, status: "por_avaliar" as const, score: null }
    }

    const score = frameworkScore(allControls) ?? 0
    if (score >= 100) return { id: fw.id, name: fw.name, status: "completo" as const, score: 100 }
    return { id: fw.id, name: fw.name, status: "em_progresso" as const, score }
  })

  const assessed = supplierRows.filter((s) => s.assessments.length > 0)
  const avgScore =
    assessed.length > 0
      ? assessed.reduce((sum, s) => sum + (s.assessments[0]?.score ?? 0), 0) / assessed.length
      : null

  const scoreDist = {
    low:      assessed.filter((s) => (s.assessments[0]?.score ?? 0) >= 85).length,
    medium:   assessed.filter((s) => { const sc = s.assessments[0]?.score ?? 0; return sc >= 65 && sc < 85 }).length,
    high:     assessed.filter((s) => { const sc = s.assessments[0]?.score ?? 0; return sc >= 40 && sc < 65 }).length,
    critical: assessed.filter((s) => (s.assessments[0]?.score ?? 0) < 40).length,
  }

  const worstSuppliers = [...assessed]
    .sort((a, b) => (a.assessments[0]?.score ?? 0) - (b.assessments[0]?.score ?? 0))
    .slice(0, 5)

  const overdueCount = pendingReviews.filter(
    (r) => r.nextReviewAt && new Date(r.nextReviewAt) < new Date()
  ).length

  return {
    assets, riskCounts, controls, objectives,
    pendingReviews,
    overdueReviews: overdueCount,
    frameworksStatus,
    suppliers: {
      total: supplierRows.length,
      assessed: assessed.length,
      notAssessed: supplierRows.length - assessed.length,
      avgScore,
      scoreDist,
      worstSuppliers,
    },
  }
}

export default async function DashboardPage() {
  const session = await auth()
  const orgId = session?.user?.organizationId

  if (!orgId) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center text-muted-foreground">
          <Shield className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-lg font-medium">Sem organização associada</p>
          <p className="text-sm">Contacte o administrador para ser adicionado a uma organização.</p>
        </div>
      </div>
    )
  }

  const stats = await getDashboardStats(orgId)

  const criticalRisks = (stats.riskCounts["CRITICAL"] ?? 0) + (stats.riskCounts["HIGH"] ?? 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard GRC</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Visão geral do estado de Governança, Risco e Conformidade
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard
          title="Ativos Ativos"
          value={stats.assets}
          icon={Package}
          iconColor="text-blue-600"
          iconBg="bg-blue-50"
        />
        <KpiCard
          title="Riscos Críticos/Altos"
          value={criticalRisks}
          icon={AlertTriangle}
          iconColor="text-red-600"
          iconBg="bg-red-50"
          alert={criticalRisks > 0}
        />
        <KpiCard
          title="Controlos Implementados"
          value={stats.controls}
          icon={CheckSquare}
          iconColor="text-green-600"
          iconBg="bg-green-50"
        />
        <KpiCard
          title="Objetivos Ativos"
          value={stats.objectives}
          icon={Target}
          iconColor="text-purple-600"
          iconBg="bg-purple-50"
        />
        <KpiCard
          title="Fornecedores"
          value={stats.suppliers.total}
          icon={Truck}
          iconColor="text-orange-600"
          iconBg="bg-orange-50"
          subtitle={`${stats.suppliers.assessed} avaliados`}
          alert={stats.suppliers.scoreDist.critical > 0}
        />
      </div>

      {/* Risk distribution + Supplier assessment + Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="w-4 h-4" />
              Distribuição de Risco
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { level: "CRITICAL", label: "Crítico", color: "bg-red-600" },
              { level: "HIGH", label: "Alto", color: "bg-orange-500" },
              { level: "MEDIUM", label: "Médio", color: "bg-yellow-500" },
              { level: "LOW", label: "Baixo", color: "bg-green-500" },
              { level: "VERY_LOW", label: "Muito Baixo", color: "bg-blue-400" },
            ].map(({ level, label, color }) => {
              const count = stats.riskCounts[level] ?? 0
              const total = Object.values(stats.riskCounts).reduce((a, b) => a + b, 0)
              const pct = total > 0 ? Math.round((count / total) * 100) : 0
              return (
                <div key={level} className="flex items-center gap-3">
                  <span className="text-sm w-20 text-muted-foreground">{label}</span>
                  <div className="flex-1 bg-slate-100 rounded-full h-2">
                    <div className={`${color} h-2 rounded-full`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-sm font-medium w-8 text-right">{count}</span>
                </div>
              )
            })}
            {Object.values(stats.riskCounts).reduce((a, b) => a + b, 0) === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">
                Nenhum risco registado
              </p>
            )}
          </CardContent>
        </Card>

        {/* Supplier Assessment Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Truck className="w-4 h-4" />
              Avaliação de Fornecedores
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {stats.suppliers.total === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                Nenhum fornecedor registado
              </p>
            ) : (
              <>
                {/* Average score */}
                {stats.suppliers.avgScore != null ? (
                  <div>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="text-muted-foreground">Pontuação média</span>
                      <span className={`font-bold text-base ${
                        stats.suppliers.avgScore >= 85 ? "text-green-700"
                        : stats.suppliers.avgScore >= 65 ? "text-yellow-700"
                        : stats.suppliers.avgScore >= 40 ? "text-orange-700"
                        : "text-red-700"
                      }`}>
                        {stats.suppliers.avgScore.toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="h-2 rounded-full transition-all"
                        style={{
                          width: `${stats.suppliers.avgScore}%`,
                          backgroundColor:
                            stats.suppliers.avgScore >= 85 ? "#16a34a"
                            : stats.suppliers.avgScore >= 65 ? "#ca8a04"
                            : stats.suppliers.avgScore >= 40 ? "#ea580c"
                            : "#dc2626",
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Nenhuma avaliação concluída</p>
                )}

                {/* Score distribution */}
                <div className="space-y-1.5">
                  {[
                    { key: "critical" as const, label: "Crítico",  color: "bg-red-500"    },
                    { key: "high"     as const, label: "Alto",     color: "bg-orange-500" },
                    { key: "medium"   as const, label: "Médio",    color: "bg-yellow-500" },
                    { key: "low"      as const, label: "Baixo",    color: "bg-green-500"  },
                  ].map(({ key, label, color }) => {
                    const count = stats.suppliers.scoreDist[key]
                    const pct = stats.suppliers.assessed > 0
                      ? Math.round((count / stats.suppliers.assessed) * 100) : 0
                    return (
                      <div key={key} className="flex items-center gap-2">
                        <span className="text-xs w-14 text-muted-foreground">{label}</span>
                        <div className="flex-1 bg-slate-100 rounded-full h-1.5">
                          <div className={`${color} h-1.5 rounded-full`} style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs font-medium w-5 text-right">{count}</span>
                      </div>
                    )
                  })}
                </div>

                {/* Not assessed */}
                {stats.suppliers.notAssessed > 0 && (
                  <div className="flex items-center justify-between text-xs pt-1 border-t">
                    <span className="text-muted-foreground">Sem avaliação</span>
                    <span className="font-medium text-orange-600">
                      {stats.suppliers.notAssessed} fornecedor{stats.suppliers.notAssessed !== 1 ? "es" : ""}
                    </span>
                  </div>
                )}

                {/* Worst suppliers */}
                {stats.suppliers.worstSuppliers.length > 0 && (
                  <div className="space-y-1 pt-1 border-t">
                    <p className="text-xs text-muted-foreground mb-1.5">Pior desempenho</p>
                    {stats.suppliers.worstSuppliers.map((s) => {
                      const score = s.assessments[0]?.score ?? 0
                      return (
                        <div key={s.id} className="flex items-center justify-between gap-2">
                          <Link
                            href={`/dashboard/risk/suppliers/${s.id}`}
                            className="text-xs truncate text-slate-700 hover:text-blue-600 hover:underline"
                          >
                            {s.name}
                          </Link>
                          <span className={`text-xs font-semibold shrink-0 rounded px-1.5 py-0.5 ${scoreToRiskColor(score)}`}>
                            {score.toFixed(0)}%
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="w-4 h-4" />
              Estado de Conformidade
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.frameworksStatus.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                Nenhum framework adotado
              </p>
            ) : (
              stats.frameworksStatus.map((fw) => (
                <StatusRow key={fw.id} label={fw.name} status={fw.status} score={fw.score} />
              ))
            )}
          </CardContent>
        </Card>

      </div>

      {/* Pending reviews — full width below main grid */}
      {stats.pendingReviews.length > 0 && (
        <Card className={stats.overdueReviews > 0 ? "border-red-200" : "border-orange-200"}>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              {stats.overdueReviews > 0
                ? <AlertCircle className="w-4 h-4 text-red-500" />
                : <Calendar className="w-4 h-4 text-orange-500" />}
              Revisões de Objetivos de Cibersegurança
              <span className={`ml-auto text-xs font-semibold px-2 py-0.5 rounded-full ${
                stats.overdueReviews > 0
                  ? "bg-red-100 text-red-700"
                  : "bg-orange-100 text-orange-700"
              }`}>
                {stats.overdueReviews > 0
                  ? `${stats.overdueReviews} em atraso`
                  : `${stats.pendingReviews.length} a vencer`}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {stats.pendingReviews.map((r) => {
                const st = r.nextReviewAt ? reviewStatus(r.nextReviewAt) : "none"
                const isOverdue = st === "overdue"
                const neverEvaluated = !r.nextReviewAt
                return (
                  <Link
                    key={r.id}
                    href="/dashboard/governance/cyber-objectives"
                    className={`flex items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-slate-50 ${
                      isOverdue ? "border-red-200 bg-red-50/40"
                      : neverEvaluated ? "border-slate-200"
                      : "border-orange-200 bg-orange-50/40"
                    }`}
                  >
                    <div className={`mt-0.5 shrink-0 ${
                      isOverdue ? "text-red-500"
                      : neverEvaluated ? "text-slate-400"
                      : "text-orange-500"
                    }`}>
                      {isOverdue || neverEvaluated
                        ? <AlertCircle className="w-4 h-4" />
                        : <Calendar className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {r.code ? `${r.code} — ` : ""}{r.title}
                      </p>
                      <p className={`text-xs mt-0.5 ${
                        isOverdue ? "text-red-600"
                        : neverEvaluated ? "text-slate-500"
                        : "text-orange-600"
                      }`}>
                        {neverEvaluated
                          ? `Nunca avaliado · ${PERIOD_LABELS[r.evaluationPeriod!]}`
                          : isOverdue
                            ? `Em atraso · era ${new Date(r.nextReviewAt!).toLocaleDateString("pt-PT")}`
                            : `Revisão a ${new Date(r.nextReviewAt!).toLocaleDateString("pt-PT")}`}
                      </p>
                    </div>
                  </Link>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

    </div>
  )
}

function KpiCard({
  title, value, icon: Icon, iconColor, iconBg, alert = false, subtitle,
}: {
  title: string
  value: number
  icon: React.ElementType
  iconColor: string
  iconBg: string
  alert?: boolean
  subtitle?: string
}) {
  return (
    <Card className={alert && value > 0 ? "border-red-200" : ""}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-3xl font-bold mt-1">{value}</p>
            {subtitle && (
              <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
            )}
          </div>
          <div className={`p-2.5 rounded-lg ${iconBg}`}>
            <Icon className={`w-5 h-5 ${iconColor}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function StatusRow({
  label,
  status,
  score,
}: {
  label: string
  status: "por_avaliar" | "em_progresso" | "completo"
  score: number | null
}) {
  const config = {
    por_avaliar: { label: "Por avaliar", variant: "secondary" as const, color: "" },
    em_progresso: { label: "Em progresso", variant: "warning" as const, color: "" },
    completo:  { label: "Completo", variant: "success" as const, color: "text-green-600" },
  }[status]

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium truncate">{label}</span>
        <div className="flex items-center gap-2 shrink-0">
          {status === "em_progresso" && score !== null && (
            <span className="text-xs font-semibold text-slate-600">{score}%</span>
          )}
          {status === "completo" && (
            <span className="text-xs font-semibold text-green-600">100%</span>
          )}
          <Badge variant={config.variant} className="text-xs">{config.label}</Badge>
        </div>
      </div>
      {status === "em_progresso" && score !== null && (
        <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
          <div
            className="h-1.5 rounded-full transition-all"
            style={{
              width: `${score}%`,
              backgroundColor: score >= 80 ? "#16a34a" : score >= 50 ? "#ca8a04" : "#dc2626",
            }}
          />
        </div>
      )}
      {status === "completo" && (
        <div className="w-full bg-green-100 rounded-full h-1.5">
          <div className="bg-green-500 h-1.5 rounded-full w-full" />
        </div>
      )}
    </div>
  )
}
