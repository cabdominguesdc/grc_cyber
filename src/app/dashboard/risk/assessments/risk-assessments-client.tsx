"use client"

import { useState, useMemo, Fragment } from "react"
import { useRouter } from "next/navigation"
import { Plus, Pencil, Trash2, AlertTriangle, Search, ChevronDown, ChevronRight, FileDown, ClipboardList } from "lucide-react"
import { TreatmentsPanel } from "./treatments-panel"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { canWrite } from "@/lib/rbac"
import type { Role } from "@prisma/client"

const RISK_LEVEL: Record<string, { label: string; variant: string; bg: string }> = {
  VERY_LOW: { label: "Muito Baixo", variant: "success",   bg: "bg-green-100 text-green-800" },
  LOW:      { label: "Baixo",       variant: "success",   bg: "bg-green-100 text-green-800" },
  MEDIUM:   { label: "Médio",       variant: "warning",   bg: "bg-yellow-100 text-yellow-800" },
  HIGH:     { label: "Alto",        variant: "danger",    bg: "bg-orange-100 text-orange-800" },
  CRITICAL: { label: "Crítico",     variant: "danger",    bg: "bg-red-100 text-red-800" },
}

const RISK_STATUS: Record<string, string> = {
  IDENTIFIED: "Identificado",
  UNDER_ANALYSIS: "Em Análise",
  TREATED: "Tratado",
  ACCEPTED: "Aceite",
  CLOSED: "Fechado",
  MONITORING: "Em Monitorização",
}

function calcRiskLevel(prob: number, impact: number): string {
  const score = prob * impact
  if (score <= 2) return "VERY_LOW"
  if (score <= 6) return "LOW"
  if (score <= 12) return "MEDIUM"
  if (score <= 20) return "HIGH"
  return "CRITICAL"
}

const NONE = "__none__"

const EMPTY_FORM = {
  code: "", title: "", description: "", assetId: NONE, threatId: NONE, vulnerabilityId: NONE,
  ownerId: NONE,
  // Inherent risk
  probability: "3", impact: "3",
  // Effective risk (with controls)
  residualProbability: "", residualImpact: "",
  // Residual risk treatment
  residualTreatmentType: "", residualCommunicatedAt: "", residualCommunicatedTo: "",
  status: "IDENTIFIED", notes: "",
}

type Assessment = {
  id: string
  code: string | null
  title: string
  description: string | null
  notes: string | null
  probability: number
  impact: number
  riskScore: number
  riskLevel: string
  residualProbability: number | null
  residualImpact: number | null
  residualRiskScore: number | null
  residualRiskLevel: string | null
  residualTreatmentType: string | null
  residualCommunicatedAt: Date | string | null
  residualCommunicatedTo: string | null
  status: string
  asset: { id: string; name: string; type: string }
  threat: { id: string; name: string } | null
  vulnerability: { id: string; name: string } | null
  owner: { id: string; name: string | null; email: string }
  _count: { treatments: number }
}

interface Props {
  data: {
    assessments: Assessment[]
    assets: { id: string; name: string; type: string }[]
    threats: { id: string; name: string }[]
    vulnerabilities: { id: string; name: string }[]
    users: { id: string; name: string | null; email: string }[]
  }
  organizationId: string
  role: string
}

export function RiskAssessmentsClient({ data, organizationId, role }: Props) {
  const router = useRouter()
  const canEdit = canWrite(role as Role, "risk")
  const [search, setSearch] = useState("")
  const [filterLevel, setFilterLevel] = useState("ALL")
  const [dialog, setDialog] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(false)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  function toggleExpand(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const prob = Number(form.probability)
  const impact = Number(form.impact)
  const previewScore = prob * impact
  const previewLevel = calcRiskLevel(prob, impact)

  const filtered = useMemo(() => {
    return data.assessments.filter((a) => {
      const matchSearch = !search || a.title.toLowerCase().includes(search.toLowerCase()) || a.asset.name.toLowerCase().includes(search.toLowerCase())
      const matchLevel = filterLevel === "ALL" || a.riskLevel === filterLevel
      return matchSearch && matchLevel
    })
  }, [data.assessments, search, filterLevel])

  function openCreate() {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setDialog(true)
  }

  function openEdit(a: Assessment) {
    setForm({
      code: a.code ?? "",
      title: a.title,
      description: a.description ?? "",
      assetId: a.asset.id,
      threatId: a.threat?.id ?? NONE,
      vulnerabilityId: a.vulnerability?.id ?? NONE,
      ownerId: a.owner.id,
      probability: String(a.probability),
      impact: String(a.impact),
      residualProbability: a.residualProbability != null ? String(a.residualProbability) : "",
      residualImpact: a.residualImpact != null ? String(a.residualImpact) : "",
      residualTreatmentType: a.residualTreatmentType ?? "",
      residualCommunicatedAt: a.residualCommunicatedAt ? new Date(a.residualCommunicatedAt).toISOString().split("T")[0] : "",
      residualCommunicatedTo: a.residualCommunicatedTo ?? "",
      status: a.status,
      notes: a.notes ?? "",
    })
    setEditingId(a.id)
    setDialog(true)
  }

  async function handleSave() {
    if (!form.title || !form.assetId || form.assetId === NONE || !form.ownerId || form.ownerId === NONE) return
    setLoading(true)
    const prob = Number(form.probability)
    const impact = Number(form.impact)
    const url = editingId ? `/api/risk/assessments/${editingId}` : "/api/risk/assessments"
    await fetch(url, {
      method: editingId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        organizationId,
        probability: prob,
        impact,
        riskScore: prob * impact,
        riskLevel: calcRiskLevel(prob, impact),
        threatId: form.threatId && form.threatId !== NONE ? form.threatId : null,
        vulnerabilityId: form.vulnerabilityId && form.vulnerabilityId !== NONE ? form.vulnerabilityId : null,
        residualProbability: form.residualProbability ? Number(form.residualProbability) : null,
        residualImpact: form.residualImpact ? Number(form.residualImpact) : null,
        residualRiskScore: form.residualProbability && form.residualImpact
          ? Number(form.residualProbability) * Number(form.residualImpact) : null,
        residualRiskLevel: form.residualProbability && form.residualImpact
          ? calcRiskLevel(Number(form.residualProbability), Number(form.residualImpact)) : null,
        residualTreatmentType: form.residualTreatmentType || null,
        residualCommunicatedAt: form.residualCommunicatedAt || null,
        residualCommunicatedTo: form.residualCommunicatedTo || null,
      }),
    })
    setLoading(false)
    setDialog(false)
    router.refresh()
  }

  async function handleDelete(id: string) {
    if (!confirm("Eliminar esta avaliação de risco?")) return
    await fetch(`/api/risk/assessments/${id}`, { method: "DELETE" })
    router.refresh()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Avaliações de Risco</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {data.assessments.length} riscos avaliados — ISO 27005
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/api/risk/reports/technical" download>
              <ClipboardList className="w-4 h-4" />
              Relatório Técnico
            </a>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href="/api/risk/reports/management" download>
              <FileDown className="w-4 h-4" />
              Relatório de Gestão
            </a>
          </Button>
          {canEdit && (
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4" />
              Nova Avaliação
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Pesquisar riscos..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filterLevel} onValueChange={setFilterLevel}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos os níveis</SelectItem>
            {Object.entries(RISK_LEVEL).map(([v, { label }]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-slate-50">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Risco</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Ativo</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">P</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">I</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Risco Inerente</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Risco Efetivo</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Estado</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Tratamentos</th>
                {canEdit && <th className="px-4 py-3" />}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-muted-foreground">
                    <AlertTriangle className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p>Nenhum risco encontrado</p>
                  </td>
                </tr>
              )}
              {filtered.map((a) => (
                <Fragment key={a.id}>
                  <tr key={a.id} className="border-b hover:bg-slate-50/50 transition-colors cursor-pointer" onClick={() => toggleExpand(a.id)}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {expanded.has(a.id) ? <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />}
                        <div>
                          <div className="font-medium">{a.title}</div>
                          {a.code && <div className="text-xs font-mono text-muted-foreground">{a.code}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{a.asset.name}</td>
                    <td className="px-4 py-3 text-center font-bold">{a.probability}</td>
                    <td className="px-4 py-3 text-center font-bold">{a.impact}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${RISK_LEVEL[a.riskLevel]?.bg}`}>
                        {a.riskScore} · {RISK_LEVEL[a.riskLevel]?.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {a.residualRiskLevel ? (
                        <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${RISK_LEVEL[a.residualRiskLevel]?.bg}`}>
                          {a.residualRiskScore} · {RISK_LEVEL[a.residualRiskLevel]?.label}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{RISK_STATUS[a.status]}</td>
                    <td className="px-4 py-3 text-center text-muted-foreground">{a._count.treatments}</td>
                    {canEdit && (
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex gap-1 justify-end">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(a)}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(a.id)}>
                            <Trash2 className="w-3.5 h-3.5 text-red-500" />
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                  {expanded.has(a.id) && (
                    <tr>
                      <td colSpan={canEdit ? 9 : 8} className="p-0">
                        <TreatmentsPanel assessmentId={a.id} users={data.users} canEdit={canEdit} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar Avaliação de Risco" : "Nova Avaliação de Risco"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Código</Label>
              <Input placeholder="RSK-001" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Estado</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(RISK_STATUS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Título *</Label>
              <Input placeholder="Descrição breve do risco" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Descrição</Label>
              <Textarea placeholder="Detalhes do risco..." rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Ativo *</Label>
              <Select value={form.assetId} onValueChange={(v) => setForm({ ...form, assetId: v })}>
                <SelectTrigger><SelectValue placeholder="Selecionar ativo" /></SelectTrigger>
                <SelectContent>
                  {data.assets.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Responsável *</Label>
              <Select value={form.ownerId} onValueChange={(v) => setForm({ ...form, ownerId: v })}>
                <SelectTrigger><SelectValue placeholder="Selecionar responsável" /></SelectTrigger>
                <SelectContent>
                  {data.users.map((u) => <SelectItem key={u.id} value={u.id}>{u.name ?? u.email}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Ameaça</Label>
              <Select value={form.threatId} onValueChange={(v) => setForm({ ...form, threatId: v })}>
                <SelectTrigger><SelectValue placeholder="Selecionar ameaça" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Nenhuma</SelectItem>
                  {data.threats.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Vulnerabilidade</Label>
              <Select value={form.vulnerabilityId} onValueChange={(v) => setForm({ ...form, vulnerabilityId: v })}>
                <SelectTrigger><SelectValue placeholder="Selecionar vulnerabilidade" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Nenhuma</SelectItem>
                  {data.vulnerabilities.map((v) => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {/* ── Risco Inerente ── */}
            <div className="col-span-2">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm font-semibold text-blue-800 mb-1">Risco Inerente (Bruto)</p>
                <p className="text-xs text-blue-600 mb-3">Risco natural antes de qualquer controlo ou medida de mitigação</p>
                <div className="grid grid-cols-3 gap-4 items-end">
                  <div className="space-y-1.5">
                    <Label>Probabilidade (1-5)</Label>
                    <Select value={form.probability} onValueChange={(v) => setForm({ ...form, probability: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[1,2,3,4,5].map((n) => <SelectItem key={n} value={String(n)}>{n} — {["","Raro","Pouco Provável","Possível","Provável","Quase Certo"][n]}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Impacto (1-5)</Label>
                    <Select value={form.impact} onValueChange={(v) => setForm({ ...form, impact: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[1,2,3,4,5].map((n) => <SelectItem key={n} value={String(n)}>{n} — {["","Insignificante","Menor","Moderado","Grave","Catastrófico"][n]}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground mb-1">Score Inerente = P × I</p>
                    <div className={`inline-flex items-center rounded-md px-3 py-1.5 text-sm font-bold ${RISK_LEVEL[previewLevel]?.bg}`}>
                      {previewScore} — {RISK_LEVEL[previewLevel]?.label}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Risco Efetivo ── */}
            <div className="col-span-2">
              {(() => {
                const rProb = Number(form.residualProbability) || 0
                const rImpact = Number(form.residualImpact) || 0
                const rScore = rProb * rImpact
                const rLevel = rProb && rImpact ? calcRiskLevel(rProb, rImpact) : null
                return (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                    <p className="text-sm font-semibold text-amber-800 mb-1">Risco Efetivo (com Controlos)</p>
                    <p className="text-xs text-amber-600 mb-3">Exposição real com base nos controlos e medidas já operacionais</p>
                    <div className="grid grid-cols-3 gap-4 items-end">
                      <div className="space-y-1.5">
                        <Label>Probabilidade Efetiva (1-5)</Label>
                        <Select
                          value={form.residualProbability || NONE}
                          onValueChange={(v) => setForm({ ...form, residualProbability: v === NONE ? "" : v })}
                        >
                          <SelectTrigger><SelectValue placeholder="Opcional" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value={NONE}>Não avaliado</SelectItem>
                            {[1,2,3,4,5].map((n) => <SelectItem key={n} value={String(n)}>{n} — {["","Raro","Pouco Provável","Possível","Provável","Quase Certo"][n]}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Impacto Efetivo (1-5)</Label>
                        <Select
                          value={form.residualImpact || NONE}
                          onValueChange={(v) => setForm({ ...form, residualImpact: v === NONE ? "" : v })}
                        >
                          <SelectTrigger><SelectValue placeholder="Opcional" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value={NONE}>Não avaliado</SelectItem>
                            {[1,2,3,4,5].map((n) => <SelectItem key={n} value={String(n)}>{n} — {["","Insignificante","Menor","Moderado","Grave","Catastrófico"][n]}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground mb-1">Score Efetivo = P × I</p>
                        {rLevel ? (
                          <div className={`inline-flex items-center rounded-md px-3 py-1.5 text-sm font-bold ${RISK_LEVEL[rLevel]?.bg}`}>
                            {rScore} — {RISK_LEVEL[rLevel]?.label}
                          </div>
                        ) : (
                          <div className="inline-flex items-center rounded-md px-3 py-1.5 text-sm text-muted-foreground bg-slate-100">
                            Por avaliar
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })()}
            </div>

            {/* ── Tratamento do Risco Residual ── */}
            <div className="col-span-2">
              <div className="bg-slate-50 border rounded-lg p-4 space-y-3">
                <p className="text-sm font-semibold">Tratamento do Risco Residual</p>
                <p className="text-xs text-muted-foreground -mt-2">Decisão sobre o risco remanescente e comunicação à gestão</p>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label>Tipo de tratamento</Label>
                    <Select
                      value={form.residualTreatmentType || NONE}
                      onValueChange={(v) => setForm({ ...form, residualTreatmentType: v === NONE ? "" : v })}
                    >
                      <SelectTrigger><SelectValue placeholder="Selecionar" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>Não definido</SelectItem>
                        <SelectItem value="MITIGATE">Mitigar</SelectItem>
                        <SelectItem value="TRANSFER">Transferir</SelectItem>
                        <SelectItem value="ACCEPT">Aceitar</SelectItem>
                        <SelectItem value="AVOID">Eliminar</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Data de comunicação</Label>
                    <Input
                      type="date"
                      value={form.residualCommunicatedAt}
                      onChange={(e) => setForm({ ...form, residualCommunicatedAt: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Comunicado a</Label>
                    <Input
                      placeholder="Risk Owner, Administração..."
                      value={form.residualCommunicatedTo}
                      onChange={(e) => setForm({ ...form, residualCommunicatedTo: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Notas</Label>
              <Textarea placeholder="Observações adicionais..." rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(false)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={loading || !form.title || !form.assetId || !form.ownerId}>
              {loading ? "A guardar..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
