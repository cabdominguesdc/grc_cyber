"use client"

import { useState, useEffect } from "react"
import { Plus, Pencil, Trash2, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { format } from "date-fns"

const TREATMENT_TYPE: Record<string, { label: string; color: string }> = {
  MITIGATE: { label: "Mitigar",    color: "bg-blue-100 text-blue-800" },
  TRANSFER: { label: "Transferir", color: "bg-purple-100 text-purple-800" },
  ACCEPT:   { label: "Aceitar",    color: "bg-yellow-100 text-yellow-800" },
  AVOID:    { label: "Eliminar",   color: "bg-red-100 text-red-800" },
}

const TREATMENT_STATUS: Record<string, { label: string; variant: "success" | "warning" | "secondary" | "info" | "outline" }> = {
  PLANNED:     { label: "Planeado",     variant: "secondary" },
  IN_PROGRESS: { label: "Em Progresso", variant: "warning" },
  IMPLEMENTED: { label: "Implementado", variant: "success" },
  VERIFIED:    { label: "Verificado",   variant: "info" },
  CANCELLED:   { label: "Cancelado",    variant: "outline" },
}

const PROBABILITY_LABELS: Record<number, string> = {
  1: "1 — Raro",       2: "2 — Improvável", 3: "3 — Possível",
  4: "4 — Provável",   5: "5 — Quase Certo",
}
const IMPACT_LABELS: Record<number, string> = {
  1: "1 — Insignificante", 2: "2 — Menor",    3: "3 — Moderado",
  4: "4 — Grave",          5: "5 — Catastrófico",
}
const RISK_LEVEL_LABELS: Record<string, { label: string; color: string }> = {
  VERY_LOW: { label: "Muito Baixo", color: "text-green-700 bg-green-50"   },
  LOW:      { label: "Baixo",       color: "text-blue-700 bg-blue-50"     },
  MEDIUM:   { label: "Médio",       color: "text-amber-700 bg-amber-50"   },
  HIGH:     { label: "Alto",        color: "text-orange-700 bg-orange-50" },
  CRITICAL: { label: "Crítico",     color: "text-red-700 bg-red-50"       },
}

function calcLevel(score: number): string {
  if (score <= 2)  return "VERY_LOW"
  if (score <= 6)  return "LOW"
  if (score <= 12) return "MEDIUM"
  if (score <= 20) return "HIGH"
  return "CRITICAL"
}

type Treatment = {
  id: string
  treatmentType: string
  title: string
  description: string | null
  deadline: string | null
  sharepointUrl: string | null
  status: string
  notes: string | null
  responsible: { id: string; name: string | null; email: string }
  residualProbability: number | null
  residualImpact: number | null
  residualRiskScore: number | null
  residualRiskLevel: string | null
}

const EMPTY_FORM = {
  treatmentType: "MITIGATE", title: "", description: "", responsibleId: "",
  deadline: "", sharepointUrl: "", status: "PLANNED", notes: "",
  residualProbability: "", residualImpact: "",
}

interface Props {
  assessmentId: string
  users: { id: string; name: string | null; email: string }[]
  canEdit: boolean
}

export function TreatmentsPanel({ assessmentId, users, canEdit }: Props) {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [fetched, setFetched] = useState(false)
  const [dialog, setDialog] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!fetched) {
      fetch(`/api/risk/treatments?riskAssessmentId=${assessmentId}`)
        .then((r) => { if (!r.ok) throw new Error(r.statusText); return r.json() })
        .then((d) => { setTreatments(d); setFetched(true) })
        .catch((err) => { console.error("Erro ao carregar tratamentos:", err); setFetched(true) })
    }
  }, [assessmentId, fetched])

  function openNew() { setForm(EMPTY_FORM); setEditingId(null); setDialog(true) }
  function openEdit(t: Treatment) {
    setForm({
      treatmentType: t.treatmentType, title: t.title,
      description: t.description ?? "", responsibleId: t.responsible.id,
      deadline: t.deadline ? t.deadline.split("T")[0] : "",
      sharepointUrl: t.sharepointUrl ?? "", status: t.status, notes: t.notes ?? "",
      residualProbability: t.residualProbability ? String(t.residualProbability) : "",
      residualImpact: t.residualImpact ? String(t.residualImpact) : "",
    })
    setEditingId(t.id); setDialog(true)
  }

  async function save() {
    setLoading(true)
    try {
      const body = {
        ...form,
        riskAssessmentId: assessmentId,
        deadline: form.deadline || null,
        sharepointUrl: form.sharepointUrl || null,
        residualProbability: form.residualProbability || null,
        residualImpact: form.residualImpact || null,
      }
      if (editingId) {
        const res = await fetch(`/api/risk/treatments/${editingId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        if (!res.ok) { console.error("Erro ao actualizar tratamento:", res.status, await res.text()); return }
        const updated = await res.json()
        setTreatments((prev) => prev.map((t) => t.id === editingId ? updated : t))
      } else {
        const res = await fetch("/api/risk/treatments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        if (!res.ok) { console.error("Erro ao criar tratamento:", res.status, await res.text()); return }
        const created = await res.json()
        setTreatments((prev) => [created, ...prev])
      }
      setDialog(false)
    } catch (err) {
      console.error("Erro ao guardar tratamento:", err)
    } finally {
      setLoading(false)
    }
  }

  async function deleteTreatment(id: string) {
    if (!confirm("Eliminar tratamento?")) return
    await fetch(`/api/risk/treatments/${id}`, { method: "DELETE" })
    setTreatments((prev) => prev.filter((t) => t.id !== id))
  }

  return (
    <div className="bg-slate-50 border-t px-4 py-3 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Tratamentos ISO 27005 ({treatments.length})
        </span>
        {canEdit && (
          <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={openNew}>
            <Plus className="w-3.5 h-3.5" /> Adicionar
          </Button>
        )}
      </div>

      {!fetched && <p className="text-xs text-muted-foreground italic">A carregar...</p>}
      {fetched && treatments.length === 0 && <p className="text-xs text-muted-foreground italic">Sem tratamentos registados.</p>}

      {treatments.map((t) => (
        <div key={t.id} className="bg-white border rounded-md p-3 text-xs space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`rounded px-2 py-0.5 font-semibold text-xs ${TREATMENT_TYPE[t.treatmentType]?.color ?? "bg-slate-100"}`}>
                {TREATMENT_TYPE[t.treatmentType]?.label ?? t.treatmentType}
              </span>
              <Badge variant={TREATMENT_STATUS[t.status]?.variant ?? "secondary"} className="text-xs">
                {TREATMENT_STATUS[t.status]?.label ?? t.status}
              </Badge>
              <span className="font-medium text-sm">{t.title}</span>
            </div>
            {canEdit && (
              <div className="flex gap-1 shrink-0">
                <button className="text-slate-400 hover:text-blue-600" onClick={() => openEdit(t)}>
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button className="text-slate-400 hover:text-red-500" onClick={() => deleteTreatment(t.id)}>
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
          {t.description && <p className="text-slate-600">{t.description}</p>}
          <div className="flex flex-wrap gap-4 text-slate-500">
            <span>Responsável: {t.responsible.name ?? t.responsible.email}</span>
            {t.deadline && <span>Limite: {format(new Date(t.deadline), "dd/MM/yyyy")}</span>}
            {t.sharepointUrl && (
              <a href={t.sharepointUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-blue-600 hover:underline">
                <ExternalLink className="w-3 h-3" /> SharePoint
              </a>
            )}
          </div>
          {t.residualRiskLevel && (
            <div className="flex items-center gap-2 pt-0.5">
              <span className="text-slate-400">Risco residual esperado:</span>
              <span className={`rounded px-2 py-0.5 font-semibold text-xs ${RISK_LEVEL_LABELS[t.residualRiskLevel]?.color}`}>
                {RISK_LEVEL_LABELS[t.residualRiskLevel]?.label}
              </span>
              <span className="text-slate-400">
                (P{t.residualProbability} × I{t.residualImpact} = {t.residualRiskScore})
              </span>
            </div>
          )}
        </div>
      ))}

      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar Tratamento" : "Novo Tratamento"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-1">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Tipo de resposta *</Label>
                <Select value={form.treatmentType} onValueChange={(v) => setForm({ ...form, treatmentType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(TREATMENT_TYPE).map(([k, { label }]) => (
                      <SelectItem key={k} value={k}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Estado</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(TREATMENT_STATUS).map(([k, { label }]) => (
                      <SelectItem key={k} value={k}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Título *</Label>
              <Input placeholder="Descrição da ação de tratamento" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Descrição</Label>
              <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Responsável *</Label>
                <Select value={form.responsibleId} onValueChange={(v) => setForm({ ...form, responsibleId: v })}>
                  <SelectTrigger><SelectValue placeholder="Selecionar" /></SelectTrigger>
                  <SelectContent>
                    {users.map((u) => <SelectItem key={u.id} value={u.id}>{u.name ?? u.email}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Data Limite</Label>
                <Input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>URL SharePoint (pasta/documento)</Label>
              <Input placeholder="https://empresa.sharepoint.com/..." value={form.sharepointUrl} onChange={(e) => setForm({ ...form, sharepointUrl: e.target.value })} />
            </div>

            {/* Risco Residual Esperado */}
            <div className="rounded-md border border-amber-200 bg-amber-50 p-3 space-y-3">
              <p className="text-xs font-semibold text-amber-800 uppercase tracking-wide">
                Risco Residual Esperado após este Tratamento
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Probabilidade Residual</Label>
                  <Select value={form.residualProbability || "0"} onValueChange={(v) => setForm({ ...form, residualProbability: v === "0" ? "" : v })}>
                    <SelectTrigger><SelectValue placeholder="Selecionar" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">— Não definido —</SelectItem>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <SelectItem key={n} value={String(n)}>{PROBABILITY_LABELS[n]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Impacto Residual</Label>
                  <Select value={form.residualImpact || "0"} onValueChange={(v) => setForm({ ...form, residualImpact: v === "0" ? "" : v })}>
                    <SelectTrigger><SelectValue placeholder="Selecionar" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">— Não definido —</SelectItem>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <SelectItem key={n} value={String(n)}>{IMPACT_LABELS[n]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {form.residualProbability && form.residualImpact && (() => {
                const score = Number(form.residualProbability) * Number(form.residualImpact)
                const level = calcLevel(score)
                const meta = RISK_LEVEL_LABELS[level]
                return (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-amber-700">Pontuação: <strong>{score}</strong></span>
                    <span className={`rounded px-2 py-0.5 font-semibold ${meta.color}`}>{meta.label}</span>
                  </div>
                )
              })()}
            </div>

            <div className="space-y-1.5">
              <Label>Notas</Label>
              <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(false)}>Cancelar</Button>
            <Button onClick={save} disabled={loading || !form.title || !form.responsibleId}>
              {loading ? "A guardar..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
