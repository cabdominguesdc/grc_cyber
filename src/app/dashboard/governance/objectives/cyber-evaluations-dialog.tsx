"use client"

import { useState, useEffect, useCallback } from "react"
import { Plus, Trash2, ClipboardCheck, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { canWrite } from "@/lib/rbac"
import type { Role } from "@prisma/client"

type Evaluation = {
  id: string
  evaluatedAt: string
  period: string | null
  indicator: string
  notes: string | null
  createdAt: string
  createdBy: { id: string; name: string | null; email: string }
}

type Objective = {
  id: string
  code: string | null
  title: string
  kpi: string | null
  target: string | null
}

interface Props {
  objective: Objective | null
  open: boolean
  onClose: () => void
  role: string
}

const today = () => new Date().toISOString().slice(0, 10)

const EMPTY_FORM = { evaluatedAt: today(), period: "", indicator: "", notes: "" }

export function CyberEvaluationsDialog({ objective, open, onClose, role }: Props) {
  const canEdit = canWrite(role as Role, "governance")
  const [evaluations, setEvaluations] = useState<Evaluation[]>([])
  const [fetching, setFetching] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const fetchEvaluations = useCallback(async () => {
    if (!objective) return
    setFetching(true)
    const res = await fetch(`/api/governance/objectives/cyber/${objective.id}/evaluations`)
    const data = await res.json()
    setEvaluations(Array.isArray(data) ? data : [])
    setFetching(false)
  }, [objective])

  useEffect(() => {
    if (open && objective) {
      setShowForm(false)
      setForm({ ...EMPTY_FORM, evaluatedAt: today() })
      fetchEvaluations()
    }
  }, [open, objective, fetchEvaluations])

  async function handleSave() {
    if (!objective || !form.indicator || !form.evaluatedAt) return
    setSaving(true)
    await fetch(`/api/governance/objectives/cyber/${objective.id}/evaluations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })
    setSaving(false)
    setShowForm(false)
    setForm({ ...EMPTY_FORM, evaluatedAt: today() })
    fetchEvaluations()
  }

  async function handleDelete(evalId: string) {
    if (!objective || !confirm("Eliminar esta avaliação?")) return
    await fetch(`/api/governance/objectives/cyber/${objective.id}/evaluations/${evalId}`, {
      method: "DELETE",
    })
    fetchEvaluations()
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-blue-600" />
            Avaliações de Eficácia
          </DialogTitle>
        </DialogHeader>

        {objective && (
          <div className="bg-slate-50 border rounded-lg px-4 py-3 text-sm space-y-0.5">
            <div className="font-semibold">
              {objective.code && (
                <span className="font-mono text-xs text-slate-500 mr-2">{objective.code}</span>
              )}
              {objective.title}
            </div>
            {(objective.kpi || objective.target) && (
              <div className="text-xs text-muted-foreground flex gap-4">
                {objective.kpi && <span>KPI: {objective.kpi}</span>}
                {objective.target && <span>Meta: {objective.target}</span>}
              </div>
            )}
          </div>
        )}

        {/* Add evaluation form */}
        {canEdit && (
          <div>
            {!showForm ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowForm(true)}
                className="w-full"
              >
                <Plus className="w-3.5 h-3.5" />
                Nova Avaliação
              </Button>
            ) : (
              <div className="border rounded-lg p-4 space-y-3 bg-blue-50/40">
                <p className="text-sm font-medium text-blue-700">Nova Avaliação</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Data da avaliação *</Label>
                    <Input
                      type="date"
                      value={form.evaluatedAt}
                      onChange={(e) => setForm({ ...form, evaluatedAt: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Período</Label>
                    <Input
                      placeholder="Ex: T1 2025, Jan 2025"
                      value={form.period}
                      onChange={(e) => setForm({ ...form, period: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Indicador obtido *</Label>
                  <Input
                    placeholder="Ex: 87%, 4.2/5, 12 incidentes, Satisfatório"
                    value={form.indicator}
                    onChange={(e) => setForm({ ...form, indicator: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Observações</Label>
                  <Textarea
                    placeholder="Notas sobre esta avaliação..."
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => setShowForm(false)}>
                    Cancelar
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleSave}
                    disabled={saving || !form.indicator || !form.evaluatedAt}
                  >
                    {saving ? "A guardar..." : "Guardar"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Evaluations list */}
        <div>
          {fetching ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              A carregar...
            </div>
          ) : evaluations.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              <ClipboardCheck className="w-10 h-10 mx-auto mb-2 opacity-25" />
              <p className="text-sm">Nenhuma avaliação registada</p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                Histórico — {evaluations.length} avaliação{evaluations.length !== 1 ? "ões" : ""}
              </p>
              {evaluations.map((ev) => (
                <div
                  key={ev.id}
                  className="border rounded-lg px-4 py-3 flex items-start gap-4 hover:bg-slate-50/60 transition-colors"
                >
                  <div className="text-center shrink-0 w-14">
                    <div className="text-xs text-muted-foreground">
                      {new Date(ev.evaluatedAt).toLocaleDateString("pt-PT", {
                        day: "2-digit",
                        month: "short",
                      })}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(ev.evaluatedAt).getFullYear()}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded">
                        {ev.indicator}
                      </span>
                      {ev.period && (
                        <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                          {ev.period}
                        </span>
                      )}
                    </div>
                    {ev.notes && (
                      <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">
                        {ev.notes}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1.5">
                      Registado por {ev.createdBy.name ?? ev.createdBy.email} ·{" "}
                      {new Date(ev.createdAt).toLocaleDateString("pt-PT")}
                    </p>
                  </div>
                  {canEdit && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="shrink-0"
                      onClick={() => handleDelete(ev.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-red-400" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
