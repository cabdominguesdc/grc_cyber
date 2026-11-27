"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Plus, Pencil, Trash2, Target, Shield, ClipboardCheck, Calendar, AlertCircle, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { canWrite } from "@/lib/rbac"
import { PERIOD_LABELS, reviewStatus } from "@/lib/evaluation-periods"
import { CyberEvaluationsDialog } from "./cyber-evaluations-dialog"
import type { Role } from "@prisma/client"

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Rascunho",
  ACTIVE: "Ativo",
  COMPLETED: "Concluído",
  CANCELLED: "Cancelado",
}

type BadgeVariant = "default" | "secondary" | "destructive" | "outline" | "success" | "warning" | "danger" | "info"

const STATUS_VARIANTS: Record<string, BadgeVariant> = {
  DRAFT: "secondary",
  ACTIVE: "success",
  COMPLETED: "info",
  CANCELLED: "danger",
}

type StrategicObj = {
  id: string
  code: string | null
  title: string
  description: string | null
  owner: string | null
  status: string
  _count: { cybersecurityObjectives: number }
}

type CyberObj = {
  id: string
  code: string | null
  title: string
  description: string | null
  owner: string | null
  status: string
  kpi: string | null
  target: string | null
  evaluationPeriod: string | null
  nextReviewAt: Date | string | null
  strategicObjectives: { id: string; title: string; code: string | null }[]
  _count?: { evaluations: number }
}

interface Props {
  data: { strategic: StrategicObj[]; cyber: CyberObj[] }
  organizationId: string
  role: string
  initialTab?: "strategic" | "cyber"
}

const EMPTY_STRATEGIC = {
  code: "", title: "", description: "", owner: "", status: "DRAFT",
}
const EMPTY_CYBER = {
  code: "", title: "", description: "", owner: "",
  status: "DRAFT", kpi: "", target: "",
  evaluationPeriod: "",
  strategicObjectiveIds: [] as string[],
}

export function ObjectivesClient({ data, organizationId, role, initialTab = "strategic" }: Props) {
  const router = useRouter()
  const canEdit = canWrite(role as Role, "governance")

  const [activeTab, setActiveTab] = useState<"strategic" | "cyber">(initialTab)
  const [dialog, setDialog] = useState<{
    open: boolean; type: "strategic" | "cyber"; editing: string | null
  }>({ open: false, type: "strategic", editing: null })
  const [strategicForm, setStrategicForm] = useState(EMPTY_STRATEGIC)
  const [cyberForm, setCyberForm] = useState(EMPTY_CYBER)
  const [loading, setLoading] = useState(false)
  const [evalObjective, setEvalObjective] = useState<CyberObj | null>(null)

  function toggleStrategic(id: string) {
    setCyberForm((f) => ({
      ...f,
      strategicObjectiveIds: f.strategicObjectiveIds.includes(id)
        ? f.strategicObjectiveIds.filter((x) => x !== id)
        : [...f.strategicObjectiveIds, id],
    }))
  }

  function openCreate(type: "strategic" | "cyber") {
    if (type === "strategic") setStrategicForm(EMPTY_STRATEGIC)
    else setCyberForm(EMPTY_CYBER)
    setDialog({ open: true, type, editing: null })
  }

  function openEdit(type: "strategic" | "cyber", item: StrategicObj | CyberObj) {
    if (type === "strategic") {
      const s = item as StrategicObj
      setStrategicForm({
        code: s.code ?? "", title: s.title,
        description: s.description ?? "", owner: s.owner ?? "",
        status: s.status,
      })
    } else {
      const c = item as CyberObj
      setCyberForm({
        code: c.code ?? "", title: c.title,
        description: c.description ?? "", owner: c.owner ?? "",
        status: c.status, kpi: c.kpi ?? "", target: c.target ?? "",
        evaluationPeriod: c.evaluationPeriod ?? "",
        strategicObjectiveIds: c.strategicObjectives.map((s) => s.id),
      })
    }
    setDialog({ open: true, type, editing: item.id })
  }

  async function handleSave() {
    if (dialog.type === "strategic" && !strategicForm.title) return
    if (dialog.type === "cyber" && !cyberForm.title) return
    setLoading(true)

    const isEditing = !!dialog.editing
    const url = dialog.type === "strategic"
      ? `/api/governance/objectives/strategic${isEditing ? `/${dialog.editing}` : ""}`
      : `/api/governance/objectives/cyber${isEditing ? `/${dialog.editing}` : ""}`

    const body = dialog.type === "strategic"
      ? { ...strategicForm, organizationId }
      : { ...cyberForm, organizationId }

    await fetch(url, {
      method: isEditing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })

    setLoading(false)
    setDialog({ ...dialog, open: false })
    router.refresh()
  }

  async function handleDelete(type: "strategic" | "cyber", id: string) {
    if (!confirm("Eliminar este objetivo?")) return
    const url = type === "strategic"
      ? `/api/governance/objectives/strategic/${id}`
      : `/api/governance/objectives/cyber/${id}`
    await fetch(url, { method: "DELETE" })
    router.refresh()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Objetivos</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Gestão de objetivos estratégicos e de cibersegurança
          </p>
        </div>
        {canEdit && (
          <Button onClick={() => openCreate(activeTab)}>
            <Plus className="w-4 h-4" />
            Novo Objetivo
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b">
        <button
          onClick={() => setActiveTab("strategic")}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === "strategic"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Target className="w-4 h-4" />
          Estratégicos ({data.strategic.length})
        </button>
        <button
          onClick={() => setActiveTab("cyber")}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === "cyber"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Shield className="w-4 h-4" />
          Cibersegurança ({data.cyber.length})
        </button>
      </div>

      {/* Strategic Objectives */}
      {activeTab === "strategic" && (
        <div className="space-y-3">
          {data.strategic.length === 0 && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Target className="w-10 h-10 mb-3 opacity-30" />
                <p>Nenhum objetivo estratégico registado</p>
              </CardContent>
            </Card>
          )}
          {data.strategic.map((obj) => (
            <Card key={obj.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {obj.code && (
                        <span className="text-xs font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                          {obj.code}
                        </span>
                      )}
                      <span className="font-medium text-sm">{obj.title}</span>
                      <Badge variant={STATUS_VARIANTS[obj.status]}>
                        {STATUS_LABELS[obj.status]}
                      </Badge>
                    </div>
                    {obj.description && (
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                        {obj.description}
                      </p>
                    )}
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      {obj.owner && <span>Responsável: {obj.owner}</span>}
                      <span>{obj._count.cybersecurityObjectives} obj. de cibersegurança</span>
                    </div>
                  </div>
                  {canEdit && (
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit("strategic", obj)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete("strategic", obj.id)}>
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Cyber Objectives */}
      {activeTab === "cyber" && (
        <div className="space-y-3">
          {data.cyber.length === 0 && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Shield className="w-10 h-10 mb-3 opacity-30" />
                <p>Nenhum objetivo de cibersegurança registado</p>
              </CardContent>
            </Card>
          )}
          {data.cyber.map((obj) => (
            <Card key={obj.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {obj.code && (
                        <span className="text-xs font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                          {obj.code}
                        </span>
                      )}
                      <span className="font-medium text-sm">{obj.title}</span>
                      <Badge variant={STATUS_VARIANTS[obj.status]}>
                        {STATUS_LABELS[obj.status]}
                      </Badge>
                    </div>
                    {/* Associated strategic objectives */}
                    {obj.strategicObjectives.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {obj.strategicObjectives.map((s) => (
                          <span
                            key={s.id}
                            className="inline-flex items-center gap-1 text-xs text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full"
                          >
                            <Target className="w-2.5 h-2.5" />
                            {s.code ? `${s.code} — ` : ""}{s.title}
                          </span>
                        ))}
                      </div>
                    )}
                    {obj.description && (
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                        {obj.description}
                      </p>
                    )}
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground flex-wrap">
                      {obj.owner && <span>Responsável: {obj.owner}</span>}
                      {obj.kpi && <span>KPI: {obj.kpi}</span>}
                      {obj.target && <span>Meta: {obj.target}</span>}
                      {obj.evaluationPeriod && (
                        <span className="flex items-center gap-1 text-slate-500">
                          <Clock className="w-3 h-3" />
                          {PERIOD_LABELS[obj.evaluationPeriod]}
                        </span>
                      )}
                      {obj.nextReviewAt && (() => {
                        const st = reviewStatus(obj.nextReviewAt)
                        const label = new Date(obj.nextReviewAt).toLocaleDateString("pt-PT")
                        if (st === "overdue") return (
                          <span className="flex items-center gap-1 text-red-600 font-medium">
                            <AlertCircle className="w-3 h-3" />
                            Revisão em atraso · {label}
                          </span>
                        )
                        if (st === "soon") return (
                          <span className="flex items-center gap-1 text-orange-600 font-medium">
                            <Calendar className="w-3 h-3" />
                            Revisão a {label}
                          </span>
                        )
                        return (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            Próxima revisão: {label}
                          </span>
                        )
                      })()}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs gap-1.5"
                      onClick={() => setEvalObjective(obj)}
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      Avaliações
                      {(obj._count?.evaluations ?? 0) > 0 && (
                        <span className="ml-0.5 bg-blue-600 text-white text-[10px] font-bold rounded-full px-1.5 py-0">
                          {obj._count!.evaluations}
                        </span>
                      )}
                    </Button>
                    {canEdit && (
                      <>
                        <Button variant="ghost" size="icon" onClick={() => openEdit("cyber", obj)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete("cyber", obj.id)}>
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Evaluations dialog */}
      <CyberEvaluationsDialog
        objective={evalObjective}
        open={!!evalObjective}
        onClose={() => setEvalObjective(null)}
        role={role}
      />

      {/* Create/Edit dialog */}
      <Dialog open={dialog.open} onOpenChange={(open) => setDialog({ ...dialog, open })}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {dialog.editing ? "Editar" : "Novo"} Objetivo{" "}
              {dialog.type === "strategic" ? "Estratégico" : "de Cibersegurança"}
            </DialogTitle>
          </DialogHeader>

          {dialog.type === "strategic" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Código</Label>
                  <Input
                    placeholder="OBJ-001"
                    value={strategicForm.code}
                    onChange={(e) => setStrategicForm({ ...strategicForm, code: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Estado</Label>
                  <Select
                    value={strategicForm.status}
                    onValueChange={(v) => setStrategicForm({ ...strategicForm, status: v })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(STATUS_LABELS).map(([v, l]) => (
                        <SelectItem key={v} value={v}>{l}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Título *</Label>
                <Input
                  placeholder="Título do objetivo"
                  value={strategicForm.title}
                  onChange={(e) => setStrategicForm({ ...strategicForm, title: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Descrição</Label>
                <Textarea
                  placeholder="Descrição do objetivo estratégico..."
                  rows={3}
                  value={strategicForm.description}
                  onChange={(e) => setStrategicForm({ ...strategicForm, description: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Responsável</Label>
                <Input
                  placeholder="Nome do responsável"
                  value={strategicForm.owner}
                  onChange={(e) => setStrategicForm({ ...strategicForm, owner: e.target.value })}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Código</Label>
                  <Input
                    placeholder="CS-001"
                    value={cyberForm.code}
                    onChange={(e) => setCyberForm({ ...cyberForm, code: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Estado</Label>
                  <Select
                    value={cyberForm.status}
                    onValueChange={(v) => setCyberForm({ ...cyberForm, status: v })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(STATUS_LABELS).map(([v, l]) => (
                        <SelectItem key={v} value={v}>{l}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Multi-select: strategic objectives */}
              <div className="space-y-1.5">
                <Label>
                  Objetivos Estratégicos associados
                  {cyberForm.strategicObjectiveIds.length > 0 && (
                    <span className="ml-1.5 text-xs text-blue-600 font-normal">
                      ({cyberForm.strategicObjectiveIds.length} selecionado{cyberForm.strategicObjectiveIds.length !== 1 ? "s" : ""})
                    </span>
                  )}
                </Label>
                {data.strategic.length === 0 ? (
                  <p className="text-xs text-muted-foreground border rounded-md px-3 py-2">
                    Não existem objetivos estratégicos criados.
                  </p>
                ) : (
                  <div className="border rounded-md divide-y max-h-40 overflow-y-auto">
                    {data.strategic.map((s) => {
                      const checked = cyberForm.strategicObjectiveIds.includes(s.id)
                      return (
                        <label
                          key={s.id}
                          className={`flex items-center gap-3 px-3 py-2 cursor-pointer transition-colors ${
                            checked ? "bg-blue-50" : "hover:bg-slate-50"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleStrategic(s.id)}
                            className="accent-blue-600 w-3.5 h-3.5"
                          />
                          <div className="flex items-center gap-1.5 min-w-0">
                            {s.code && (
                              <span className="text-xs font-mono text-slate-500 shrink-0">
                                {s.code}
                              </span>
                            )}
                            <span className="text-sm truncate">{s.title}</span>
                          </div>
                        </label>
                      )
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Título *</Label>
                <Input
                  placeholder="Título do objetivo"
                  value={cyberForm.title}
                  onChange={(e) => setCyberForm({ ...cyberForm, title: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Descrição</Label>
                <Textarea
                  placeholder="Descrição do objetivo de cibersegurança..."
                  rows={3}
                  value={cyberForm.description}
                  onChange={(e) => setCyberForm({ ...cyberForm, description: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>KPI</Label>
                  <Input
                    placeholder="Ex: % incidentes resolvidos"
                    value={cyberForm.kpi}
                    onChange={(e) => setCyberForm({ ...cyberForm, kpi: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Meta</Label>
                  <Input
                    placeholder="Ex: 95%"
                    value={cyberForm.target}
                    onChange={(e) => setCyberForm({ ...cyberForm, target: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Periodicidade de avaliação</Label>
                <Select
                  value={cyberForm.evaluationPeriod || "__none__"}
                  onValueChange={(v) => setCyberForm({ ...cyberForm, evaluationPeriod: v === "__none__" ? "" : v })}
                >
                  <SelectTrigger><SelectValue placeholder="Sem periodicidade definida" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Sem periodicidade</SelectItem>
                    {Object.entries(PERIOD_LABELS).map(([v, l]) => (
                      <SelectItem key={v} value={v}>{l}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  A próxima revisão é calculada automaticamente após cada avaliação.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label>Responsável</Label>
                <Input
                  placeholder="Nome do responsável"
                  value={cyberForm.owner}
                  onChange={(e) => setCyberForm({ ...cyberForm, owner: e.target.value })}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog({ ...dialog, open: false })}>
              Cancelar
            </Button>
            <Button
              onClick={handleSave}
              disabled={loading || (dialog.type === "strategic" ? !strategicForm.title : !cyberForm.title)}
            >
              {loading ? "A guardar..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
