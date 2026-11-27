import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ClipboardList, CheckCircle2, XCircle, AlertTriangle, Link2, FileDown } from "lucide-react"
import Link from "next/link"
import { frameworkScore, complianceBreakdown } from "@/lib/compliance-score"

// ─── Helpers ──────────────────────────────────────────────────────────────────

function pct(n: number, total: number) {
  return total === 0 ? 0 : Math.round((n / total) * 100)
}

function ProgressBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
      <div className={`h-2 rounded-full ${color}`} style={{ width: `${value}%` }} />
    </div>
  )
}

function StatBlock({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div className="text-center">
      <div className={`text-2xl font-bold ${color ?? "text-foreground"}`}>{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
      {sub && <div className="text-xs font-medium text-muted-foreground">{sub}</div>}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AssessmentsPage() {
  const session = await auth()
  const orgId = session?.user?.organizationId ?? undefined
  if (!orgId) return <p className="text-muted-foreground">Sem organização.</p>

  const frameworks = await prisma.complianceFramework.findMany({
    where: {
      isActive: true,
      organizationFrameworks: { some: { organizationId: orgId, isActive: true } },
    },
    include: {
      organizationFrameworks: {
        where: { organizationId: orgId },
        select: { scope: true },
      },
      domains: {
        include: {
          controls: {
            where: { isActive: true },
            include: {
              mappings: {
                where: { organizationalControl: { organizationId: orgId } },
                select: { complianceStatus: true },
              },
              applicabilities: {
                where: { organizationId: orgId },
                select: { isApplicable: true, justification: true },
              },
              gaps: {
                where: { organizationId: orgId },
                select: { type: true, status: true },
              },
            },
          },
        },
      },
    },
  })

  if (frameworks.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Avaliações de Conformidade</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Mapa de conformidade por framework adotado</p>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <ClipboardList className="w-10 h-10 mb-3 opacity-30" />
            <p className="mb-2">Nenhum framework adotado</p>
            <Link href="/dashboard/compliance/frameworks" className="text-sm text-blue-600 hover:underline">
              Adotar um framework →
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Compute metrics per framework ──────────────────────────────────────────

  const fwMetrics = frameworks.map((fw) => {
    const allControls = fw.domains.flatMap((d) => d.controls)
    const total = allControls.length

    // Applicability
    let applicable = 0, notApplicable = 0, notSet = 0
    for (const ctrl of allControls) {
      const ap = ctrl.applicabilities[0]
      if (!ap) notSet++
      else if (ap.isApplicable) applicable++
      else notApplicable++
    }

    // Mappings & compliance
    const applicableControls = allControls.filter((c) => {
      const ap = c.applicabilities[0]
      return !ap || ap.isApplicable
    })
    const mapped = applicableControls.filter((c) => c.mappings.length > 0).length

    // New formula: no-mapping=0%, gaps penalise 30% each (active only)
    const complianceCounts = complianceBreakdown(allControls)
    const complianceScore = frameworkScore(allControls)

    // Gaps
    const allGaps = allControls.flatMap((c) => c.gaps)
    const gapStatus = { OPEN: 0, IN_PROGRESS: 0, RESOLVED: 0, CLOSED: 0 }
    const gapType   = { DOCUMENTAL: 0, TECHNOLOGICAL: 0, PROCESSUAL: 0 }
    for (const g of allGaps) {
      const ks = g.status as keyof typeof gapStatus
      if (ks in gapStatus) gapStatus[ks]++
      const kt = g.type as keyof typeof gapType
      if (kt in gapType) gapType[kt]++
    }

    return {
      fw,
      scope: fw.organizationFrameworks[0]?.scope ?? null,
      total, applicable, notApplicable, notSet,
      mapped, applicableTotal: applicableControls.length,
      complianceCounts, complianceScore,
      gapStatus, gapType, totalGaps: allGaps.length,
    }
  })

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Avaliações de Conformidade</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Mapa de conformidade consolidado por framework — com base no mapeamento de controlos e GAPs registados
          </p>
        </div>
        <a
          href="/api/compliance/report"
          className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground shrink-0"
        >
          <FileDown className="w-4 h-4" />
          Exportar Relatório HTML
        </a>
      </div>

      {fwMetrics.map((m) => (
        <Card key={m.fw.id}>
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                <CardTitle className="text-base">{m.fw.name}</CardTitle>
                {m.scope && (
                  <p className="text-xs text-muted-foreground mt-1">
                    <span className="font-medium">Âmbito:</span> {m.scope}
                  </p>
                )}
              </div>
              <div className="text-right shrink-0">
                {m.complianceScore !== null ? (
                  <>
                    <div className={`text-3xl font-bold ${
                      m.complianceScore >= 80 ? "text-green-600"
                      : m.complianceScore >= 50 ? "text-yellow-600"
                      : "text-red-600"
                    }`}>
                      {m.complianceScore}%
                    </div>
                    <div className="text-xs text-muted-foreground">conformidade</div>
                  </>
                ) : (
                  <>
                    <div className="text-3xl font-bold text-slate-300">—</div>
                    <div className="text-xs text-muted-foreground">sem dados</div>
                  </>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">

            {/* ── Applicability section ───────────────────────────────── */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Aplicabilidade
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-3">
                <StatBlock label="Total de controlos" value={m.total} />
                <StatBlock
                  label="Aplicáveis"
                  value={m.applicable}
                  sub={`${pct(m.applicable, m.total)}%`}
                  color="text-green-600"
                />
                <StatBlock
                  label="Não Aplicáveis"
                  value={m.notApplicable}
                  sub={`${pct(m.notApplicable, m.total)}%`}
                  color="text-slate-500"
                />
                <StatBlock
                  label="Não definidos"
                  value={m.notSet}
                  sub={`${pct(m.notSet, m.total)}%`}
                  color={m.notSet > 0 ? "text-yellow-600" : "text-slate-400"}
                />
              </div>
              <ProgressBar value={pct(m.applicable, m.total)} color="bg-green-500" />
              <div className="flex gap-4 text-xs text-muted-foreground mt-1">
                <span className="flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full bg-green-500" /> Aplicável</span>
                <span className="flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full bg-slate-300" /> N/A ou não definido</span>
              </div>
            </div>

            {/* ── Mapping & Compliance section ────────────────────────── */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3 flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5" /> Mapeamento e Conformidade
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-3">
                <StatBlock label="Aplicáveis" value={m.applicableTotal} />
                <StatBlock
                  label="Mapeados"
                  value={m.mapped}
                  sub={`${pct(m.mapped, m.applicableTotal)}%`}
                  color="text-blue-600"
                />
                <StatBlock
                  label="Por mapear"
                  value={m.applicableTotal - m.mapped}
                  sub={m.applicableTotal > 0 ? `${pct(m.applicableTotal - m.mapped, m.applicableTotal)}%` : undefined}
                  color={(m.applicableTotal - m.mapped) > 0 ? "text-orange-500" : "text-slate-400"}
                />
              </div>

              {/* Compliance breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-3">
                {(
                  [
                    ["COMPLIANT",           "Conforme",     "bg-green-100 text-green-800"],
                    ["PARTIALLY_COMPLIANT", "Parcial",      "bg-yellow-100 text-yellow-800"],
                    ["NON_COMPLIANT",       "Não Conforme", "bg-red-100 text-red-800"],
                    ["NOT_ASSESSED",        "Por Avaliar",  "bg-slate-100 text-slate-600"],
                    ["NOT_APPLICABLE",      "N/A",          "bg-slate-50 text-slate-400"],
                  ] as [string, string, string][]
                ).map(([key, label, cls]) => (
                  <div key={key} className={`rounded-md px-3 py-2 text-center ${cls}`}>
                    <div className="text-lg font-bold">{m.complianceCounts[key as keyof typeof m.complianceCounts]}</div>
                    <div className="text-xs">{label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── GAPs section ─────────────────────────────────────────── */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> GAPs Registados ({m.totalGaps})
              </h3>
              {(m.gapStatus.OPEN + m.gapStatus.IN_PROGRESS) > 0 && (
                <p className="text-xs text-orange-700 bg-orange-50 border border-orange-200 rounded px-3 py-1.5 mb-3">
                  Cada GAP activo (Aberto ou Em tratamento) penaliza −30% no score do requisito afectado.
                  GAPs resolvidos/encerrados não penalizam.
                </p>
              )}

              {m.totalGaps === 0 ? (
                <p className="text-sm text-muted-foreground italic">Nenhum desvio registado para este framework.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* By status */}
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">Por estado</p>
                    <div className="space-y-2">
                      {(
                        [
                          ["OPEN",        "Aberto",        "bg-red-100 text-red-800",      m.gapStatus.OPEN],
                          ["IN_PROGRESS", "Em tratamento", "bg-yellow-100 text-yellow-800", m.gapStatus.IN_PROGRESS],
                          ["RESOLVED",    "Resolvido",     "bg-green-100 text-green-800",   m.gapStatus.RESOLVED],
                          ["CLOSED",      "Encerrado",     "bg-slate-100 text-slate-600",   m.gapStatus.CLOSED],
                        ] as [string, string, string, number][]
                      ).map(([, label, cls, count]) => (
                        <div key={label} className="flex items-center gap-3">
                          <Badge className={`text-xs w-28 justify-center border-0 ${cls}`}>{label}</Badge>
                          <div className="flex-1">
                            <ProgressBar value={pct(count, m.totalGaps)} color={
                              label === "Aberto" ? "bg-red-500"
                              : label === "Em tratamento" ? "bg-yellow-500"
                              : label === "Resolvido" ? "bg-green-500"
                              : "bg-slate-400"
                            } />
                          </div>
                          <span className="text-xs font-mono w-8 text-right text-muted-foreground">{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* By type */}
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">Por tipo</p>
                    <div className="space-y-2">
                      {(
                        [
                          ["DOCUMENTAL",    "Documental",  "bg-blue-100 text-blue-800",    m.gapType.DOCUMENTAL],
                          ["TECHNOLOGICAL", "Tecnológico", "bg-purple-100 text-purple-800", m.gapType.TECHNOLOGICAL],
                          ["PROCESSUAL",    "Processual",  "bg-orange-100 text-orange-800", m.gapType.PROCESSUAL],
                        ] as [string, string, string, number][]
                      ).map(([, label, cls, count]) => (
                        <div key={label} className="flex items-center gap-3">
                          <Badge className={`text-xs w-28 justify-center border-0 ${cls}`}>{label}</Badge>
                          <div className="flex-1">
                            <ProgressBar value={pct(count, m.totalGaps)} color={
                              label === "Documental" ? "bg-blue-500"
                              : label === "Tecnológico" ? "bg-purple-500"
                              : "bg-orange-500"
                            } />
                          </div>
                          <span className="text-xs font-mono w-8 text-right text-muted-foreground">{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {m.totalGaps > 0 && (
                <div className="mt-3 flex gap-4 text-xs">
                  <span className={`font-medium ${(m.gapStatus.OPEN + m.gapStatus.IN_PROGRESS) > 0 ? "text-red-600" : "text-green-600"}`}>
                    {m.gapStatus.OPEN + m.gapStatus.IN_PROGRESS} desvios por resolver
                  </span>
                  <span className="text-muted-foreground">
                    {m.gapStatus.RESOLVED + m.gapStatus.CLOSED} resolvidos/encerrados
                  </span>
                </div>
              )}
            </div>

            <div className="pt-2 border-t">
              <p className="text-xs text-muted-foreground italic mb-2">
                Fórmula: score = média por requisito aplicável, onde requisito sem mapeamento = 0%, e cada GAP activo penaliza −30% (mín. 0%).
              </p>
              <Link
                href="/dashboard/compliance/mappings"
                className="text-xs text-blue-600 hover:underline"
              >
                Ver mapeamento detalhado →
              </Link>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
