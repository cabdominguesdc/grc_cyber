"use client"

import { useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Plus, Pencil, Trash2, Search, Truck, ChevronRight, ArrowUpDown, Filter } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { canWrite } from "@/lib/rbac"
import { scoreToRiskColor } from "@/lib/csv-parser"
import type { Role } from "@prisma/client"

const CRITICALITY: Record<string, { label: string; bg: string }> = {
  LOW:      { label: "Baixa",    bg: "bg-green-100 text-green-800" },
  MEDIUM:   { label: "Média",    bg: "bg-yellow-100 text-yellow-800" },
  HIGH:     { label: "Alta",     bg: "bg-orange-100 text-orange-800" },
  CRITICAL: { label: "Crítica",  bg: "bg-red-100 text-red-800" },
}

const STATUS: Record<string, string> = {
  ACTIVE:    "Ativo",
  INACTIVE:  "Inativo",
  SUSPENDED: "Suspenso",
}

const EMPTY_FORM = {
  name: "", nif: "", email: "", phone: "", website: "",
  sector: "", criticality: "MEDIUM", status: "ACTIVE", notes: "",
  requiresRiskAssessment: false, requiresNda: false, documentationUrl: "",
}

type Supplier = {
  id: string
  name: string
  nif: string | null
  email: string | null
  phone: string | null
  website: string | null
  sector: string | null
  notes: string | null
  criticality: string
  status: string
  requiresRiskAssessment: boolean
  requiresNda: boolean
  documentationUrl: string | null
  _count: { assessments: number }
  assessments: { score: number | null; completedAt: Date | string | null }[]
}

interface Props {
  data: {
    suppliers: Supplier[]
    questionnaires: { id: string; name: string }[]
  }
  organizationId: string
  role: string
}

export function SuppliersClient({ data, role }: Props) {
  const router = useRouter()
  const canEdit = canWrite(role as Role, "risk")
  const [search, setSearch] = useState("")
  const [filterCriticality, setFilterCriticality] = useState("ALL")
  const [filterStatus, setFilterStatus] = useState("ALL")
  const [filterRisk, setFilterRisk] = useState("ALL")
  const [filterNda, setFilterNda] = useState("ALL")
  const [sortScore, setSortScore] = useState<"NONE" | "ASC" | "DESC">("NONE")
  const [dialog, setDialog] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(false)

  const filtered = useMemo(() => {
    let list = data.suppliers.filter((s) => {
      const matchSearch = !search ||
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        (s.sector ?? "").toLowerCase().includes(search.toLowerCase())
      const matchCrit = filterCriticality === "ALL" || s.criticality === filterCriticality
      const matchStat = filterStatus === "ALL" || s.status === filterStatus
      const matchRisk = filterRisk === "ALL" ||
        (filterRisk === "SIM" ? s.requiresRiskAssessment : !s.requiresRiskAssessment)
      const matchNda = filterNda === "ALL" ||
        (filterNda === "SIM" ? s.requiresNda : !s.requiresNda)
      return matchSearch && matchCrit && matchStat && matchRisk && matchNda
    })

    if (sortScore !== "NONE") {
      list = [...list].sort((a, b) => {
        const sa = a.assessments[0]?.score ?? -1
        const sb = b.assessments[0]?.score ?? -1
        return sortScore === "ASC" ? sa - sb : sb - sa
      })
    }

    return list
  }, [data.suppliers, search, filterCriticality, filterStatus, filterRisk, filterNda, sortScore])

  function openCreate() {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setDialog(true)
  }

  function openEdit(s: Supplier) {
    setForm({
      name: s.name,
      nif: s.nif ?? "",
      email: s.email ?? "",
      phone: s.phone ?? "",
      website: s.website ?? "",
      sector: s.sector ?? "",
      criticality: s.criticality,
      status: s.status,
      notes: s.notes ?? "",
      requiresRiskAssessment: s.requiresRiskAssessment,
      requiresNda: s.requiresNda,
      documentationUrl: s.documentationUrl ?? "",
    })
    setEditingId(s.id)
    setDialog(true)
  }

  async function handleSave() {
    if (!form.name) return
    setLoading(true)
    const url = editingId ? `/api/risk/suppliers/${editingId}` : "/api/risk/suppliers"
    await fetch(url, {
      method: editingId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })
    setLoading(false)
    setDialog(false)
    router.refresh()
  }

  async function handleDelete(id: string) {
    if (!confirm("Eliminar este fornecedor e todas as suas avaliações?")) return
    await fetch(`/api/risk/suppliers/${id}`, { method: "DELETE" })
    router.refresh()
  }

  function cycleSortScore() {
    setSortScore((prev) => prev === "NONE" ? "DESC" : prev === "DESC" ? "ASC" : "NONE")
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Fornecedores</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {data.suppliers.length} fornecedores registados
          </p>
        </div>
        {canEdit && (
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Novo Fornecedor
          </Button>
        )}
      </div>

      {/* Search + Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input
            className="pl-8"
            placeholder="Pesquisar fornecedores..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={filterCriticality} onValueChange={setFilterCriticality}>
          <SelectTrigger className="w-36">
            <Filter className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue placeholder="Criticidade" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Criticidade</SelectItem>
            {Object.entries(CRITICALITY).map(([v, { label }]) => (
              <SelectItem key={v} value={v}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-32">
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Estado</SelectItem>
            {Object.entries(STATUS).map(([v, l]) => (
              <SelectItem key={v} value={v}>{l}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterRisk} onValueChange={setFilterRisk}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Av. Risco" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Av. Risco</SelectItem>
            <SelectItem value="SIM">Exige Av. Risco</SelectItem>
            <SelectItem value="NAO">Não exige</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterNda} onValueChange={setFilterNda}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="NDA" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">NDA</SelectItem>
            <SelectItem value="SIM">Exige NDA</SelectItem>
            <SelectItem value="NAO">Não exige</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-slate-50">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Fornecedor</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Setor</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Criticidade</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Estado</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">Av. Risco</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">NDA</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">Avaliações</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">
                  <button
                    onClick={cycleSortScore}
                    className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
                    title="Ordenar por pontuação"
                  >
                    Última Pontuação
                    <ArrowUpDown className={`w-3.5 h-3.5 ${sortScore !== "NONE" ? "text-blue-600" : ""}`} />
                  </button>
                </th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-muted-foreground">
                    <Truck className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p>Nenhum fornecedor encontrado</p>
                  </td>
                </tr>
              )}
              {filtered.map((s) => {
                const lastAssessment = s.assessments[0]
                return (
                  <tr key={s.id} className="border-b hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/risk/suppliers/${s.id}`}
                        className="font-medium text-blue-600 hover:underline flex items-center gap-1"
                      >
                        {s.name}
                        <ChevronRight className="w-3 h-3" />
                      </Link>
                      {s.nif && <div className="text-xs text-muted-foreground">NIF: {s.nif}</div>}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{s.sector ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${CRITICALITY[s.criticality]?.bg}`}>
                        {CRITICALITY[s.criticality]?.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">
                      {STATUS[s.status]}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {s.requiresRiskAssessment
                        ? <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold bg-orange-100 text-orange-800">Sim</span>
                        : <span className="text-muted-foreground text-xs">—</span>}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {s.requiresNda
                        ? <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold bg-purple-100 text-purple-800">Sim</span>
                        : <span className="text-muted-foreground text-xs">—</span>}
                    </td>
                    <td className="px-4 py-3 text-center text-muted-foreground">
                      {s._count.assessments}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {lastAssessment?.score != null ? (
                        <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold ${scoreToRiskColor(lastAssessment.score)}`}>
                          {lastAssessment.score.toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1 justify-end">
                        {canEdit && (
                          <>
                            <Button variant="ghost" size="icon" onClick={() => openEdit(s)}>
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(s.id)}>
                              <Trash2 className="w-3.5 h-3.5 text-red-500" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar Fornecedor" : "Novo Fornecedor"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-1.5">
              <Label>Nome *</Label>
              <Input
                placeholder="Nome do fornecedor"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>NIF</Label>
              <Input placeholder="999999999" value={form.nif} onChange={(e) => setForm({ ...form, nif: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Setor</Label>
              <Input placeholder="Ex: Tecnologia, Saúde..." value={form.sector} onChange={(e) => setForm({ ...form, sector: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" placeholder="contacto@fornecedor.pt" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Telefone</Label>
              <Input placeholder="+351 200 000 000" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Website</Label>
              <Input type="url" placeholder="https://www.fornecedor.pt" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Documentação</Label>
              <Input
                type="url"
                placeholder="https://sharepoint.com/sites/..."
                value={form.documentationUrl}
                onChange={(e) => setForm({ ...form, documentationUrl: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Criticidade</Label>
              <Select value={form.criticality} onValueChange={(v) => setForm({ ...form, criticality: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(CRITICALITY).map(([v, { label }]) => (
                    <SelectItem key={v} value={v}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Estado</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(STATUS).map(([v, l]) => (
                    <SelectItem key={v} value={v}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 flex items-start gap-6 pt-1">
              <div className="flex items-start gap-2.5">
                <input
                  id="requiresRiskAssessment"
                  type="checkbox"
                  checked={form.requiresRiskAssessment}
                  onChange={(e) => setForm({ ...form, requiresRiskAssessment: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <div>
                  <label htmlFor="requiresRiskAssessment" className="text-sm font-medium text-slate-900 cursor-pointer">
                    Exige Av. Risco
                  </label>
                  <p className="text-xs text-muted-foreground mt-0.5">Requer avaliação de risco periódica</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <input
                  id="requiresNda"
                  type="checkbox"
                  checked={form.requiresNda}
                  onChange={(e) => setForm({ ...form, requiresNda: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <div>
                  <label htmlFor="requiresNda" className="text-sm font-medium text-slate-900 cursor-pointer">
                    Exige NDA
                  </label>
                  <p className="text-xs text-muted-foreground mt-0.5">Acordo de confidencialidade obrigatório</p>
                </div>
              </div>
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Notas</Label>
              <Textarea
                placeholder="Observações sobre o fornecedor..."
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(false)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={loading || !form.name}>
              {loading ? "A guardar..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
