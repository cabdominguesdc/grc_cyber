"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowRight } from "lucide-react"

type Risk = {
  id: string
  title: string
  probability: number
  impact: number
  riskScore: number
  riskLevel: string
  residualProbability: number | null
  residualImpact: number | null
  residualRiskScore: number | null
  residualRiskLevel: string | null
  asset: { name: string; type: string }
  threat: { name: string } | null
}

const CELL_COLORS: Record<string, string> = {
  "1-1": "bg-green-100",  "1-2": "bg-green-100",  "1-3": "bg-yellow-100",
  "1-4": "bg-orange-100", "1-5": "bg-orange-100",
  "2-1": "bg-green-100",  "2-2": "bg-yellow-100",  "2-3": "bg-yellow-100",
  "2-4": "bg-orange-100", "2-5": "bg-red-100",
  "3-1": "bg-yellow-100", "3-2": "bg-yellow-100",  "3-3": "bg-orange-100",
  "3-4": "bg-red-100",    "3-5": "bg-red-100",
  "4-1": "bg-yellow-100", "4-2": "bg-orange-100",  "4-3": "bg-red-100",
  "4-4": "bg-red-100",    "4-5": "bg-red-950",
  "5-1": "bg-orange-100", "5-2": "bg-red-100",     "5-3": "bg-red-100",
  "5-4": "bg-red-950",    "5-5": "bg-red-950",
}

type BadgeVariant = "default" | "secondary" | "destructive" | "outline" | "success" | "warning" | "danger" | "info"

const RISK_LEVEL_INFO: Record<string, { label: string; variant: BadgeVariant }> = {
  VERY_LOW: { label: "Muito Baixo", variant: "success" },
  LOW:      { label: "Baixo",       variant: "success" },
  MEDIUM:   { label: "Médio",       variant: "warning" },
  HIGH:     { label: "Alto",        variant: "danger"  },
  CRITICAL: { label: "Crítico",     variant: "danger"  },
}

const IMPACT_LABELS = ["", "Insignificante", "Menor", "Moderado", "Grave", "Catastrófico"]
const PROB_LABELS   = ["", "Raro", "Pouco Provável", "Possível", "Provável", "Quase Certo"]

function calcRiskLevel(prob: number, impact: number): string {
  const score = prob * impact
  if (score <= 2)  return "VERY_LOW"
  if (score <= 6)  return "LOW"
  if (score <= 12) return "MEDIUM"
  if (score <= 20) return "HIGH"
  return "CRITICAL"
}

// ─── Reutilizável: uma matriz 5×5 ────────────────────────────────────────────

function RiskMatrix({
  title,
  subtitle,
  risks,
  getProbability,
  getImpact,
  getRiskLevel,
  getRiskScore,
  headerColor,
}: {
  title: string
  subtitle: string
  risks: Risk[]
  getProbability: (r: Risk) => number
  getImpact:     (r: Risk) => number
  getRiskLevel:  (r: Risk) => string
  getRiskScore:  (r: Risk) => number
  headerColor:   string
}) {
  const [selected, setSelected] = useState<string | null>(null)

  const risksByCell: Record<string, Risk[]> = {}
  for (const risk of risks) {
    const p = getProbability(risk)
    const i = getImpact(risk)
    if (!p || !i) continue
    const key = `${p}-${i}`
    if (!risksByCell[key]) risksByCell[key] = []
    risksByCell[key].push(risk)
  }

  const selectedRisks = selected ? (risksByCell[selected] ?? []) : []

  const levelCounts: Record<string, number> = {}
  for (const r of risks) {
    const lv = getRiskLevel(r)
    levelCounts[lv] = (levelCounts[lv] ?? 0) + 1
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className={`rounded-lg px-4 py-3 ${headerColor}`}>
        <h2 className="font-semibold text-sm">{title}</h2>
        <p className="text-xs opacity-80 mt-0.5">{subtitle}</p>
      </div>

      {/* Level summary */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(RISK_LEVEL_INFO).map(([level, info]) => (
          <div key={level} className="flex items-center gap-1.5 bg-white border rounded-md px-2.5 py-1.5">
            <Badge variant={info.variant} className="text-xs">{info.label}</Badge>
            <span className="text-sm font-semibold">{levelCounts[level] ?? 0}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5 bg-white border rounded-md px-2.5 py-1.5 text-xs text-muted-foreground">
          Total: <span className="font-semibold ml-0.5">{risks.length}</span>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        {/* Matrix */}
        <Card className="flex-1">
          <CardContent className="pt-4">
            <div className="overflow-x-auto">
              <div className="min-w-[460px]">
                <div className="flex mb-1">
                  <div className="w-28" />
                  <div className="flex-1 text-center text-xs font-semibold text-muted-foreground pb-1">
                    IMPACTO →
                  </div>
                </div>
                <div className="flex mb-1">
                  <div className="w-28" />
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="flex-1 text-center text-xs text-muted-foreground py-1">
                      <div className="font-bold">{i}</div>
                      <div className="leading-tight hidden sm:block">{IMPACT_LABELS[i]}</div>
                    </div>
                  ))}
                </div>
                {[5, 4, 3, 2, 1].map((p) => (
                  <div key={p} className="flex mb-1">
                    <div className="w-28 flex flex-col items-end justify-center pr-2 text-xs text-muted-foreground">
                      {p === 5 && <span className="text-[10px] font-semibold mb-0.5">↑ PROB</span>}
                      <span className="font-bold">{p}</span>
                      <span className="leading-tight hidden sm:block text-right">{PROB_LABELS[p]}</span>
                    </div>
                    {[1, 2, 3, 4, 5].map((i) => {
                      const key = `${p}-${i}`
                      const cellRisks = risksByCell[key] ?? []
                      const cellColor = CELL_COLORS[key] ?? "bg-white"
                      const isSelected = selected === key
                      return (
                        <button
                          key={i}
                          onClick={() => setSelected(isSelected ? null : key)}
                          className={`flex-1 min-h-[56px] border rounded-md mx-0.5 flex flex-col items-center justify-center transition-all ${cellColor} ${
                            isSelected ? "ring-2 ring-blue-500 ring-offset-1" : "hover:brightness-95"
                          }`}
                        >
                          {cellRisks.length > 0 ? (
                            <div className="flex flex-col items-center gap-0.5">
                              <span className="font-bold text-sm">{cellRisks.length}</span>
                              <span className="text-[10px] text-muted-foreground">
                                risco{cellRisks.length > 1 ? "s" : ""}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground/30">{p * i}</span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-green-200" /> Baixo</div>
              <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-yellow-200" /> Médio</div>
              <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-orange-200" /> Alto</div>
              <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-red-200" /> Crítico</div>
            </div>
          </CardContent>
        </Card>

        {/* Detail panel */}
        <div className="w-full lg:w-72">
          <Card className="h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">
                {selected
                  ? `P${selected.split("-")[0]} × I${selected.split("-")[1]} — ${selectedRisks.length} risco${selectedRisks.length !== 1 ? "s" : ""}`
                  : "Clique numa célula"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 overflow-y-auto max-h-72">
              {!selected && (
                <p className="text-xs text-muted-foreground text-center py-6">
                  Selecione uma célula da matriz para ver os riscos
                </p>
              )}
              {selectedRisks.length === 0 && selected && (
                <p className="text-xs text-muted-foreground text-center py-6">Nenhum risco nesta célula</p>
              )}
              {selectedRisks.map((risk) => {
                const p = getProbability(risk)
                const i = getImpact(risk)
                const lv = getRiskLevel(risk)
                const sc = getRiskScore(risk)
                return (
                  <div key={risk.id} className="border rounded-md p-2.5 space-y-1">
                    <div className="font-medium text-xs leading-tight">{risk.title}</div>
                    <div className="text-xs text-muted-foreground">{risk.asset.name}</div>
                    {risk.threat && <div className="text-xs text-blue-600">⚠ {risk.threat.name}</div>}
                    <Badge variant={RISK_LEVEL_INFO[lv]?.variant} className="text-xs">
                      {RISK_LEVEL_INFO[lv]?.label} · P{p}×I{i}={sc}
                    </Badge>
                  </div>
                )
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface Props {
  data: { risks: Risk[] }
}

export function RiskMatrixClient({ data }: Props) {
  const [view, setView] = useState<"inherent" | "effective">("inherent")

  const effectiveRisks = data.risks.filter(
    (r) => r.residualProbability != null && r.residualImpact != null
  )

  // Risks with delta (changed between inherent and effective)
  const movedRisks = effectiveRisks.filter((r) => {
    const inherentLevel = r.riskLevel
    const effectiveLevel = r.residualRiskLevel ?? calcRiskLevel(r.residualProbability!, r.residualImpact!)
    return inherentLevel !== effectiveLevel
  })

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Matriz de Risco</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Probabilidade × Impacto — ISO 27005 · {data.risks.length} riscos avaliados
          </p>
        </div>
        {/* View toggle */}
        <div className="flex rounded-lg border overflow-hidden shrink-0">
          <button
            onClick={() => setView("inherent")}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              view === "inherent"
                ? "bg-blue-600 text-white"
                : "bg-white text-muted-foreground hover:bg-slate-50"
            }`}
          >
            Risco Inerente
          </button>
          <button
            onClick={() => setView("effective")}
            className={`px-4 py-2 text-sm font-medium transition-colors border-l ${
              view === "effective"
                ? "bg-amber-500 text-white"
                : "bg-white text-muted-foreground hover:bg-slate-50"
            }`}
          >
            Risco Efetivo
          </button>
        </div>
      </div>

      {view === "inherent" && (
        <RiskMatrix
          title="Risco Inerente (Bruto)"
          subtitle="Risco natural antes de qualquer controlo ou medida de mitigação"
          risks={data.risks}
          getProbability={(r) => r.probability}
          getImpact={(r) => r.impact}
          getRiskLevel={(r) => r.riskLevel}
          getRiskScore={(r) => r.riskScore}
          headerColor="bg-blue-50 text-blue-900 border border-blue-200"
        />
      )}

      {view === "effective" && (
        <>
          <RiskMatrix
            title="Risco Efetivo (com Controlos)"
            subtitle={`Exposição real com os controlos implementados · ${effectiveRisks.length} de ${data.risks.length} riscos avaliados`}
            risks={effectiveRisks}
            getProbability={(r) => r.residualProbability!}
            getImpact={(r) => r.residualImpact!}
            getRiskLevel={(r) => r.residualRiskLevel ?? calcRiskLevel(r.residualProbability!, r.residualImpact!)}
            getRiskScore={(r) => r.residualRiskScore ?? r.residualProbability! * r.residualImpact!}
            headerColor="bg-amber-50 text-amber-900 border border-amber-200"
          />

          {/* Movement summary */}
          {effectiveRisks.length > 0 && movedRisks.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Variação de Nível (Inerente → Efetivo)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {movedRisks.map((r) => {
                    const effLevel = r.residualRiskLevel ?? calcRiskLevel(r.residualProbability!, r.residualImpact!)
                    const improved = ["VERY_LOW","LOW","MEDIUM","HIGH","CRITICAL"].indexOf(effLevel) <
                                     ["VERY_LOW","LOW","MEDIUM","HIGH","CRITICAL"].indexOf(r.riskLevel)
                    return (
                      <div key={r.id} className="flex items-center gap-3 text-sm">
                        <span className="flex-1 truncate text-xs">{r.title}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Badge variant={RISK_LEVEL_INFO[r.riskLevel]?.variant} className="text-xs">
                            {RISK_LEVEL_INFO[r.riskLevel]?.label}
                          </Badge>
                          <ArrowRight className={`w-3.5 h-3.5 shrink-0 ${improved ? "text-green-600" : "text-red-500"}`} />
                          <Badge variant={RISK_LEVEL_INFO[effLevel]?.variant} className="text-xs">
                            {RISK_LEVEL_INFO[effLevel]?.label}
                          </Badge>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {effectiveRisks.length < data.risks.length && (
            <p className="text-xs text-muted-foreground text-center">
              {data.risks.length - effectiveRisks.length} risco{data.risks.length - effectiveRisks.length !== 1 ? "s" : ""} ainda sem avaliação efetiva (P×I efetivo não preenchido)
            </p>
          )}
        </>
      )}
    </div>
  )
}
