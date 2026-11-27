"use client"

import { useState, useRef, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Plus, Pencil, Trash2, CheckSquare, Download, Upload, Search, Filter } from "lucide-react"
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

type BadgeVariant = "default" | "secondary" | "destructive" | "outline" | "success" | "warning" | "danger" | "info"

const CONTROL_STATUS: Record<string, { label: string; variant: BadgeVariant }> = {
  PLANNED:        { label: "Planeado",      variant: "secondary" },
  PARTIAL:        { label: "Parcial",       variant: "warning" },
  IMPLEMENTED:    { label: "Implementado",  variant: "success" },
  NOT_APPLICABLE: { label: "N/A",           variant: "outline" },
}

const MATURITY_LABELS: Record<string, { label: string; color: string }> = {
  L0_NOT_EXISTING: { label: "L0 — Inexistente",      color: "text-red-600" },
  L1_INITIAL:      { label: "L1 — Inicial",           color: "text-orange-600" },
  L2_REPEATABLE:   { label: "L2 — Repetível",         color: "text-yellow-600" },
  L3_DEFINED:      { label: "L3 — Definido",          color: "text-blue-600" },
  L4_MANAGED:      { label: "L4 — Gerido",            color: "text-indigo-600" },
  L5_OPTIMIZING:   { label: "L5 — Otimizando",        color: "text-green-600" },
}

type Control = {
  id: string
  code: string | null
  title: string
  description: string | null
  controlType: string | null
  status: string
  maturityLevel: string
  owner: { id: string; name: string | null; email: string }
  _count: { mappings: number; evidence: number }
}

const EMPTY_FORM = {
  code: "", title: "", description: "", controlType: "", status: "PLANNED",
  maturityLevel: "L1_INITIAL", ownerId: "", notes: "",
}

interface Props {
  data: { controls: Control[]; users: { id: string; name: string | null; email: string }[] }
  organizationId: string
  role: string
}

export function ComplianceControlsClient({ data, organizationId, role }: Props) {
  const router = useRouter()
  const canEdit = canWrite(role as Role, "compliance")
  const [dialog, setDialog] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(false)
  const [importLoading, setImportLoading] = useState(false)
  const [importResult, setImportResult] = useState<{ created: number; updated: number; errors: string[] } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [search, setSearch] = useState("")
  const [filterType, setFilterType] = useState("ALL")
  const [filterStatus, setFilterStatus] = useState("ALL")
  const [filterMaturity, setFilterMaturity] = useState("ALL")

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return data.controls.filter((c) => {
      const matchSearch = !search
        || c.title.toLowerCase().includes(q)
        || (c.code?.toLowerCase() ?? "").includes(q)
      const matchType   = filterType    === "ALL" || (c.controlType ?? "") === filterType
      const matchStatus = filterStatus  === "ALL" || c.status === filterStatus
      const matchMat    = filterMaturity === "ALL" || c.maturityLevel === filterMaturity
      return matchSearch && matchType && matchStatus && matchMat
    })
  }, [data.controls, search, filterType, filterStatus, filterMaturity])

  const controlTypes = useMemo(() => {
    const types = new Set(data.controls.map((c) => c.controlType ?? "").filter(Boolean))
    return Array.from(types).sort()
  }, [data.controls])

  function openCreate() { setForm(EMPTY_FORM); setEditingId(null); setDialog(true) }
  function openEdit(c: Control) {
    setForm({
      code: c.code ?? "", title: c.title, description: c.description ?? "",
      controlType: c.controlType ?? "", status: c.status,
      maturityLevel: c.maturityLevel, ownerId: c.owner.id, notes: "",
    })
    setEditingId(c.id)
    setDialog(true)
  }

  async function handleSave() {
    setLoading(true)
    const url = editingId ? `/api/compliance/controls/${editingId}` : "/api/compliance/controls"
    await fetch(url, {
      method: editingId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, organizationId }),
    })
    setLoading(false); setDialog(false); router.refresh()
  }

  async function handleDelete(id: string) {
    if (!confirm("Eliminar este controlo?")) return
    await fetch(`/api/compliance/controls/${id}`, { method: "DELETE" })
    router.refresh()
  }

  function handleExport() {
    window.location.href = "/api/compliance/controls/export"
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setImportLoading(true)
    setImportResult(null)
    const fd = new FormData()
    fd.append("file", file)
    const res = await fetch("/api/compliance/controls/import", { method: "POST", body: fd })
    const result = await res.json()
    setImportResult(result)
    setImportLoading(false)
    e.target.value = ""
    if (result.created > 0 || result.updated > 0) router.refresh()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Controlos Organizacionais</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {data.controls.length} controlos registados
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExport} className="gap-1.5">
            <Download className="w-4 h-4" />
            Exportar
          </Button>
          {canEdit && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={handleImport}
              />
              <Button
                variant="outline"
                size="sm"
                disabled={importLoading}
                onClick={() => fileInputRef.current?.click()}
                className="gap-1.5"
              >
                <Upload className="w-4 h-4" />
                {importLoading ? "A importar..." : "Importar"}
              </Button>
              <Button size="sm" onClick={openCreate} className="gap-1.5">
                <Plus className="w-4 h-4" /> Novo Controlo
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Import result feedback */}
      {importResult && (
        <div className={`rounded-md px-4 py-3 text-sm border ${
          importResult.errors.length > 0 ? "bg-yellow-50 border-yellow-200" : "bg-green-50 border-green-200"
        }`}>
          <p className="font-medium mb-1">
            Importação concluída — {importResult.created} criados, {importResult.updated} atualizados
            {importResult.errors.length > 0 && `, ${importResult.errors.length} erros`}
          </p>
          {importResult.errors.length > 0 && (
            <ul className="list-disc list-inside text-xs text-yellow-800 space-y-0.5">
              {importResult.errors.map((e, i) => <li key={i}>{e}</li>)}
            </ul>
          )}
        </div>
      )}

      {/* Search + Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Pesquisar título ou código…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-44">
            <Filter className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue placeholder="Tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos os tipos</SelectItem>
            {controlTypes.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Estado" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos os estados</SelectItem>
            {Object.entries(CONTROL_STATUS).map(([v, { label }]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterMaturity} onValueChange={setFilterMaturity}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Maturidade" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Toda a maturidade</SelectItem>
            {Object.entries(MATURITY_LABELS).map(([v, { label }]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-slate-50">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Controlo</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Tipo</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Estado</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Maturidade</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Responsável</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Mapeamentos</th>
                {canEdit && <th className="px-4 py-3" />}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-muted-foreground">
                    <CheckSquare className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p>Nenhum controlo encontrado</p>
                  </td>
                </tr>
              )}
              {filtered.map((c) => (
                <tr key={c.id} className="border-b hover:bg-slate-50/50">
                  <td className="px-4 py-3">
                    <button
                      onClick={() => canEdit ? openEdit(c) : undefined}
                      className={canEdit ? "text-left hover:text-blue-600 hover:underline cursor-pointer" : "text-left cursor-default"}
                    >
                      <div className="font-medium">{c.title}</div>
                      {c.code && <div className="text-xs font-mono text-muted-foreground">{c.code}</div>}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">{c.controlType ?? "—"}</td>
                  <td className="px-4 py-3">
                    <Badge variant={CONTROL_STATUS[c.status]?.variant}>
                      {CONTROL_STATUS[c.status]?.label}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium ${MATURITY_LABELS[c.maturityLevel]?.color}`}>
                      {MATURITY_LABELS[c.maturityLevel]?.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{c.owner.name ?? c.owner.email}</td>
                  <td className="px-4 py-3 text-center text-muted-foreground">{c._count.mappings}</td>
                  {canEdit && (
                    <td className="px-4 py-3">
                      <div className="flex gap-1 justify-end">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(c)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(c.id)}>
                          <Trash2 className="w-3.5 h-3.5 text-red-500" />
                        </Button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar Controlo" : "Novo Controlo Organizacional"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Código</Label>
                <Input placeholder="CTL-001" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Tipo</Label>
                <Input placeholder="Técnico / Organizacional..." value={form.controlType} onChange={(e) => setForm({ ...form, controlType: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Título *</Label>
              <Input placeholder="Título do controlo" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Descrição</Label>
              <Textarea placeholder="Como este controlo é implementado..." rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Estado</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(CONTROL_STATUS).map(([v, { label }]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Nível de Maturidade</Label>
                <Select value={form.maturityLevel} onValueChange={(v) => setForm({ ...form, maturityLevel: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(MATURITY_LABELS).map(([v, { label }]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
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
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(false)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={loading || !form.title || !form.ownerId}>
              {loading ? "A guardar..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
