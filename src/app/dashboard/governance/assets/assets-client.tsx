"use client"

import { useState, useMemo, useRef, KeyboardEvent } from "react"
import { useRouter } from "next/navigation"
import {
  Plus, Pencil, Trash2, Package, Search, Filter,
  AlertTriangle, Monitor, Database, Users2, Building, FileText, Wifi,
  Download, Upload, ExternalLink, ChevronUp, ChevronDown, ChevronsUpDown, X, KeyRound,
} from "lucide-react"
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

// ─── Constants ────────────────────────────────────────────────────────────────

const ASSET_TYPE_LABELS: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  INFORMATION: { label: "Informação", icon: FileText,  color: "text-blue-600"   },
  SOFTWARE:    { label: "Software",   icon: Monitor,   color: "text-purple-600" },
  HARDWARE:    { label: "Hardware",   icon: Database,  color: "text-orange-600" },
  SERVICE:     { label: "Serviço",    icon: Wifi,      color: "text-cyan-600"   },
  PEOPLE:      { label: "Pessoas",    icon: Users2,    color: "text-green-600"  },
  FACILITY:    { label: "Instalação", icon: Building,  color: "text-slate-600"  },
  OTHER:       { label: "Outro",      icon: Package,   color: "text-gray-600"   },
}

type BadgeVariant = "default" | "secondary" | "destructive" | "outline" | "success" | "warning" | "danger" | "info"

const CLASSIFICATION_LABELS: Record<string, { label: string; variant: BadgeVariant }> = {
  PUBLIC:       { label: "Público",       variant: "success"  },
  INTERNAL:     { label: "Interno",       variant: "info"     },
  CONFIDENTIAL: { label: "Confidencial",  variant: "warning"  },
  RESTRICTED:   { label: "Restrito",      variant: "danger"   },
}

const STATUS_LABELS: Record<string, { label: string; variant: BadgeVariant }> = {
  ACTIVE:       { label: "Ativo",       variant: "success"   },
  INACTIVE:     { label: "Inativo",     variant: "secondary" },
  DECOMMISSIONED: { label: "Desativado", variant: "danger"   },
  UNDER_REVIEW: { label: "Em Revisão",  variant: "warning"   },
}

const CRITICALITY_LABELS = ["", "Muito Baixo", "Baixo", "Médio", "Alto", "Crítico"]

// ─── Types ────────────────────────────────────────────────────────────────────

type Asset = {
  id: string
  code: string | null
  name: string
  description: string | null
  type: string
  classification: string
  status: string
  location: string | null
  value: string | null
  criticality: number
  manageAccess: boolean
  version: string | null
  tags: string[]
  documentationUrl: string | null
  notes: string | null
  owner: { id: string; name: string | null; email: string }
  supplier: { id: string; name: string } | null
  _count: { riskAssessments: number }
}

type SortField = "name" | "type" | "classification" | "criticality" | "status" | "owner" | "supplier" | "risks"
type SortDir   = "asc" | "desc"

const EMPTY_FORM = {
  code: "", name: "", description: "", type: "INFORMATION",
  classification: "INTERNAL", status: "ACTIVE",
  location: "", value: "", criticality: "3", version: "", notes: "",
  ownerId: "", supplierId: "", documentationUrl: "",
  tags: [] as string[],
  manageAccess: false,
}

interface Props {
  data: {
    assets: Asset[]
    users: { id: string; name: string | null; email: string }[]
    suppliers: { id: string; name: string }[]
    categories: { id: string; name: string }[]  // kept for compat, unused in UI
  }
  organizationId: string
  role: string
}

// ─── Tag Input ────────────────────────────────────────────────────────────────

function TagInput({ tags, onChange }: { tags: string[]; onChange: (tags: string[]) => void }) {
  const [input, setInput] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  function addTag(raw: string) {
    const tag = raw.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9À-ſ-]/g, "")
    if (tag && !tags.includes(tag)) onChange([...tags, tag])
    setInput("")
  }

  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (["Enter", ",", " "].includes(e.key)) {
      e.preventDefault()
      addTag(input)
    } else if (e.key === "Backspace" && !input && tags.length > 0) {
      onChange(tags.slice(0, -1))
    }
  }

  function removeTag(tag: string) {
    onChange(tags.filter((t) => t !== tag))
  }

  return (
    <div
      className="flex flex-wrap gap-1.5 p-2 border rounded-md min-h-[40px] cursor-text bg-background focus-within:ring-1 focus-within:ring-ring"
      onClick={() => inputRef.current?.focus()}
    >
      {tags.map((tag) => (
        <span
          key={tag}
          className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 text-xs px-2 py-0.5 rounded-full border border-slate-200"
        >
          #{tag}
          <button type="button" onClick={() => removeTag(tag)} className="text-slate-400 hover:text-red-500">
            <X className="w-3 h-3" />
          </button>
        </span>
      ))}
      <input
        ref={inputRef}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKey}
        onBlur={() => input && addTag(input)}
        placeholder={tags.length === 0 ? "Adicionar tags (Enter ou vírgula para confirmar)…" : ""}
        className="flex-1 min-w-[140px] text-sm outline-none bg-transparent placeholder:text-muted-foreground"
      />
    </div>
  )
}

// ─── Sortable header ──────────────────────────────────────────────────────────

function SortHeader({
  label, field, sort, onSort,
}: {
  label: string
  field: SortField
  sort: { field: SortField; dir: SortDir }
  onSort: (f: SortField) => void
}) {
  const active = sort.field === field
  return (
    <th
      className="text-left px-4 py-3 font-medium text-muted-foreground cursor-pointer select-none hover:text-foreground whitespace-nowrap"
      onClick={() => onSort(field)}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        {active
          ? sort.dir === "asc"
            ? <ChevronUp className="w-3.5 h-3.5" />
            : <ChevronDown className="w-3.5 h-3.5" />
          : <ChevronsUpDown className="w-3.5 h-3.5 opacity-30" />}
      </span>
    </th>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function AssetsClient({ data, organizationId, role }: Props) {
  const router = useRouter()
  const canEdit = canWrite(role as Role, "assets")

  const [search,       setSearch]       = useState("")
  const [filterType,   setFilterType]   = useState("ALL")
  const [filterStatus, setFilterStatus] = useState("ALL")
  const [filterCrit,   setFilterCrit]   = useState("ALL")
  const [sort, setSort] = useState<{ field: SortField; dir: SortDir }>({ field: "name", dir: "asc" })

  const [dialog,     setDialog]     = useState(false)
  const [editingId,  setEditingId]  = useState<string | null>(null)
  const [form,       setForm]       = useState(EMPTY_FORM)
  const [loading,    setLoading]    = useState(false)

  const [importLoading, setImportLoading] = useState(false)
  const [importResult,  setImportResult]  = useState<{ created: number; updated: number; errors: string[] } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  // ── Sort toggle ──────────────────────────────────────────────────────────────

  function toggleSort(field: SortField) {
    setSort((prev) =>
      prev.field === field
        ? { field, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { field, dir: "asc" }
    )
  }

  // ── Filter + Sort ────────────────────────────────────────────────────────────

  const filtered = useMemo(() => {
    const list = data.assets.filter((a) => {
      const q = search.toLowerCase()
      const matchSearch = !search
        || a.name.toLowerCase().includes(q)
        || (a.code?.toLowerCase() ?? "").includes(q)
        || a.tags.some((t) => t.includes(q))
      const matchType   = filterType   === "ALL" || a.type   === filterType
      const matchStatus = filterStatus === "ALL" || a.status === filterStatus
      const matchCrit   = filterCrit   === "ALL" || String(a.criticality) === filterCrit
      return matchSearch && matchType && matchStatus && matchCrit
    })

    const dir = sort.dir === "asc" ? 1 : -1
    list.sort((a, b) => {
      switch (sort.field) {
        case "name":           return dir * a.name.localeCompare(b.name)
        case "type":           return dir * a.type.localeCompare(b.type)
        case "classification": return dir * a.classification.localeCompare(b.classification)
        case "criticality":    return dir * (a.criticality - b.criticality)
        case "status":         return dir * a.status.localeCompare(b.status)
        case "owner":          return dir * ((a.owner.name ?? a.owner.email).localeCompare(b.owner.name ?? b.owner.email))
        case "supplier":       return dir * ((a.supplier?.name ?? "").localeCompare(b.supplier?.name ?? ""))
        case "risks":          return dir * (a._count.riskAssessments - b._count.riskAssessments)
        default:               return 0
      }
    })
    return list
  }, [data.assets, search, filterType, filterStatus, filterCrit, sort])

  // ── CRUD ──────────────────────────────────────────────────────────────────────

  function openCreate() { setForm(EMPTY_FORM); setEditingId(null); setDialog(true) }

  function openEdit(asset: Asset) {
    setForm({
      code: asset.code ?? "",
      name: asset.name,
      description: asset.description ?? "",
      type: asset.type,
      classification: asset.classification,
      status: asset.status,
      location: asset.location ?? "",
      value: asset.value ?? "",
      criticality: String(asset.criticality),
      version: asset.version ?? "",
      notes: asset.notes ?? "",
      ownerId: asset.owner.id,
      supplierId: asset.supplier?.id ?? "",
      documentationUrl: asset.documentationUrl ?? "",
      tags: asset.tags ?? [],
      manageAccess: asset.manageAccess ?? false,
    })
    setEditingId(asset.id)
    setDialog(true)
  }

  async function handleSave() {
    if (!form.name || !form.ownerId) return
    setLoading(true)
    const url = editingId ? `/api/governance/assets/${editingId}` : "/api/governance/assets"
    await fetch(url, {
      method: editingId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, organizationId }),
    })
    setLoading(false); setDialog(false); router.refresh()
  }

  async function handleDelete(id: string) {
    if (!confirm("Eliminar este ativo? Esta ação não pode ser revertida.")) return
    await fetch(`/api/governance/assets/${id}`, { method: "DELETE" })
    router.refresh()
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setImportLoading(true); setImportResult(null)
    const fd = new FormData(); fd.append("file", file)
    const res = await fetch("/api/governance/assets/import", { method: "POST", body: fd })
    const result = await res.json()
    setImportResult(result); setImportLoading(false); e.target.value = ""
    if (result.created > 0 || result.updated > 0) router.refresh()
  }

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Inventário de Ativos</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {data.assets.length} ativos registados — ISO 27001:2022 A.5.9
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => { window.location.href = "/api/governance/assets/export" }}>
            <Download className="w-4 h-4" /> Exportar
          </Button>
          {canEdit && (
            <>
              <input ref={fileRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={handleImport} />
              <Button variant="outline" size="sm" className="gap-1.5" disabled={importLoading} onClick={() => fileRef.current?.click()}>
                <Upload className="w-4 h-4" /> {importLoading ? "A importar..." : "Importar"}
              </Button>
              <Button size="sm" className="gap-1.5" onClick={openCreate}>
                <Plus className="w-4 h-4" /> Novo Ativo
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Import result */}
      {importResult && (
        <div className={`rounded-md px-4 py-3 text-sm border ${importResult.errors.length ? "bg-yellow-50 border-yellow-200" : "bg-green-50 border-green-200"}`}>
          Importação: {importResult.created} criados, {importResult.updated} atualizados
          {importResult.errors.length > 0 && (
            <ul className="list-disc list-inside text-xs mt-1 text-yellow-800">
              {importResult.errors.map((e, i) => <li key={i}>{e}</li>)}
            </ul>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Pesquisar nome, código ou tag…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-40">
            <Filter className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos os tipos</SelectItem>
            {Object.entries(ASSET_TYPE_LABELS).map(([v, { label }]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos os estados</SelectItem>
            {Object.entries(STATUS_LABELS).map(([v, { label }]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterCrit} onValueChange={setFilterCrit}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Toda criticidade</SelectItem>
            {[1,2,3,4,5].map((n) => <SelectItem key={n} value={String(n)}>{n} — {CRITICALITY_LABELS[n]}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-slate-50">
                <SortHeader label="Ativo"         field="name"           sort={sort} onSort={toggleSort} />
                <SortHeader label="Tipo"          field="type"           sort={sort} onSort={toggleSort} />
                <SortHeader label="Classificação" field="classification" sort={sort} onSort={toggleSort} />
                <SortHeader label="Criticidade"   field="criticality"    sort={sort} onSort={toggleSort} />
                <SortHeader label="Estado"        field="status"         sort={sort} onSort={toggleSort} />
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Acessos</th>
                <SortHeader label="Responsável"   field="owner"          sort={sort} onSort={toggleSort} />
                <SortHeader label="Fornecedor"    field="supplier"       sort={sort} onSort={toggleSort} />
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Doc.</th>
                <SortHeader label="Riscos"        field="risks"          sort={sort} onSort={toggleSort} />
                {canEdit && <th className="px-4 py-3" />}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={11} className="text-center py-12 text-muted-foreground">
                    <Package className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p>Nenhum ativo encontrado</p>
                  </td>
                </tr>
              )}
              {filtered.map((asset) => {
                const typeInfo = ASSET_TYPE_LABELS[asset.type]
                const TypeIcon = typeInfo?.icon ?? Package
                return (
                  <tr key={asset.id} className="border-b hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <button
                        onClick={() => canEdit ? openEdit(asset) : undefined}
                        className={canEdit ? "text-left hover:text-blue-600 hover:underline cursor-pointer" : "text-left cursor-default"}
                      >
                        <div className="font-medium">{asset.name}</div>
                        {asset.code && <div className="text-xs text-muted-foreground font-mono">{asset.code}</div>}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`flex items-center gap-1.5 ${typeInfo?.color}`}>
                        <TypeIcon className="w-3.5 h-3.5" />
                        {typeInfo?.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={CLASSIFICATION_LABELS[asset.classification]?.variant}>
                        {CLASSIFICATION_LABELS[asset.classification]?.label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex gap-0.5">
                          {[1,2,3,4,5].map((n) => (
                            <div key={n} className={`w-2 h-4 rounded-sm ${n <= asset.criticality ? "bg-blue-500" : "bg-slate-200"}`} />
                          ))}
                        </div>
                        <span className="text-xs text-muted-foreground">{CRITICALITY_LABELS[asset.criticality]}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={STATUS_LABELS[asset.status]?.variant}>
                        {STATUS_LABELS[asset.status]?.label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {asset.manageAccess
                        ? <span title="Gestão de acessos ativa"><KeyRound className="w-4 h-4 text-blue-500" /></span>
                        : <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{asset.owner.name ?? asset.owner.email}</td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{asset.supplier?.name ?? "—"}</td>
                    <td className="px-4 py-3">
                      {asset.documentationUrl ? (
                        <a href={asset.documentationUrl} target="_blank" rel="noopener noreferrer"
                          className="text-blue-600 hover:underline text-xs flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      {asset._count.riskAssessments > 0 ? (
                        <span className="flex items-center gap-1 text-orange-600">
                          <AlertTriangle className="w-3.5 h-3.5" />{asset._count.riskAssessments}
                        </span>
                      ) : <span className="text-muted-foreground">—</span>}
                    </td>
                    {canEdit && (
                      <td className="px-4 py-3">
                        <div className="flex gap-1 justify-end">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(asset)}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(asset.id)}>
                            <Trash2 className="w-3.5 h-3.5 text-red-500" />
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Dialog */}
      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar Ativo" : "Novo Ativo"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Código</Label>
              <Input placeholder="AST-001" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Versão</Label>
              <Input placeholder="v1.0" value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Nome *</Label>
              <Input placeholder="Nome do ativo" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Descrição</Label>
              <Textarea placeholder="Descrição do ativo…" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Tipo *</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(ASSET_TYPE_LABELS).map(([v, { label }]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Fornecedor</Label>
              <Select value={form.supplierId} onValueChange={(v) => setForm({ ...form, supplierId: v })}>
                <SelectTrigger><SelectValue placeholder="Selecionar fornecedor" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Sem fornecedor</SelectItem>
                  {data.suppliers.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Classificação *</Label>
              <Select value={form.classification} onValueChange={(v) => setForm({ ...form, classification: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(CLASSIFICATION_LABELS).map(([v, { label }]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Estado *</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(STATUS_LABELS).map(([v, { label }]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Responsável (Owner) *</Label>
              <Select value={form.ownerId} onValueChange={(v) => setForm({ ...form, ownerId: v })}>
                <SelectTrigger><SelectValue placeholder="Selecionar responsável" /></SelectTrigger>
                <SelectContent>
                  {data.users.map((u) => <SelectItem key={u.id} value={u.id}>{u.name ?? u.email}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Criticidade (1-5)</Label>
              <Select value={form.criticality} onValueChange={(v) => setForm({ ...form, criticality: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[1,2,3,4,5].map((n) => <SelectItem key={n} value={String(n)}>{n} — {CRITICALITY_LABELS[n]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Localização</Label>
              <Input placeholder="Sala de servidores, Cloud AWS…" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Valor/Custo estimado</Label>
              <Input placeholder="Ex: €10.000" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Tags</Label>
              <TagInput tags={form.tags} onChange={(tags) => setForm({ ...form, tags })} />
              <p className="text-xs text-muted-foreground">
                Prima Enter, vírgula ou espaço para confirmar cada tag. Backspace remove a última.
              </p>
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>URL de Documentação Externa</Label>
              <Input type="url" placeholder="https://sharepoint.empresa.pt/documentacao/…"
                value={form.documentationUrl} onChange={(e) => setForm({ ...form, documentationUrl: e.target.value })} />
            </div>
            <div className="col-span-2 flex items-start gap-3 pt-1">
              <input
                id="manageAccess"
                type="checkbox"
                checked={form.manageAccess}
                onChange={(e) => setForm({ ...form, manageAccess: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              <div>
                <label htmlFor="manageAccess" className="text-sm font-medium text-slate-900 cursor-pointer">
                  Gerir Acessos
                </label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Ativa a gestão de acessos individuais (autenticação) para este ativo no módulo IAM.
                </p>
              </div>
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Notas</Label>
              <Textarea placeholder="Informação adicional…" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(false)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={loading || !form.name || !form.ownerId}>
              {loading ? "A guardar…" : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
