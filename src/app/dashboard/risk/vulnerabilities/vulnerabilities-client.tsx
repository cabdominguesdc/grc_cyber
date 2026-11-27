"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Plus, Pencil, Power, ShieldAlert, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { canWrite } from "@/lib/rbac"
import type { Role } from "@prisma/client"

type Vuln = { id: string; name: string; description: string | null; cveId: string | null; isSystem: boolean; isActive: boolean; organizationId: string | null }

interface Props { vulnerabilities: Vuln[]; orgId: string; role: string }

export function VulnerabilitiesClient({ vulnerabilities, orgId, role }: Props) {
  const router = useRouter()
  const canEdit = canWrite(role as Role, "risk")
  const [search, setSearch] = useState("")
  const [dialog, setDialog] = useState(false)
  const [editing, setEditing] = useState<Vuln | null>(null)
  const [form, setForm] = useState({ name: "", description: "", cveId: "" })
  const [loading, setLoading] = useState(false)
  const [showInactive, setShowInactive] = useState(false)

  const filtered = vulnerabilities.filter((v) => {
    const matchSearch = !search || v.name.toLowerCase().includes(search.toLowerCase()) || (v.cveId ?? "").toLowerCase().includes(search.toLowerCase())
    const matchActive = showInactive ? true : v.isActive
    return matchSearch && matchActive
  })

  function openNew() { setForm({ name: "", description: "", cveId: "" }); setEditing(null); setDialog(true) }
  function openEdit(v: Vuln) { setForm({ name: v.name, description: v.description ?? "", cveId: v.cveId ?? "" }); setEditing(v); setDialog(true) }

  async function save() {
    setLoading(true)
    if (editing) {
      await fetch(`/api/risk/vulnerabilities/${editing.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, isActive: editing.isActive }),
      })
    } else {
      await fetch("/api/risk/vulnerabilities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
    }
    setLoading(false); setDialog(false); router.refresh()
  }

  async function toggle(v: Vuln) {
    await fetch(`/api/risk/vulnerabilities/${v.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: v.name, cveId: v.cveId, description: v.description, isActive: !v.isActive }),
    })
    router.refresh()
  }

  const isOwn = (v: Vuln) => !v.isSystem && v.organizationId === orgId

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Catálogo de Vulnerabilidades</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{vulnerabilities.filter(v => v.isActive).length} vulnerabilidades ativas</p>
        </div>
        {canEdit && (
          <Button size="sm" onClick={openNew} className="gap-1.5">
            <Plus className="w-4 h-4" /> Nova Vulnerabilidade
          </Button>
        )}
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Pesquisar por nome ou CVE..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowInactive((v) => !v)}>
          {showInactive ? "Ocultar desativadas" : "Mostrar desativadas"}
        </Button>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {filtered.map((v) => (
              <div key={v.id} className={`group flex items-center gap-2 p-2.5 border rounded-md ${!v.isActive ? "opacity-50 bg-slate-50" : "bg-white"}`}>
                <ShieldAlert className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <span className="text-sm">{v.name}</span>
                  {v.cveId && <Badge variant="outline" className="text-[10px] ml-2">{v.cveId}</Badge>}
                  {!v.isActive && <span className="text-xs text-slate-400 ml-1">(desativada)</span>}
                  {v.isSystem && <Badge variant="secondary" className="text-[10px] ml-1">Sistema</Badge>}
                </div>
                {canEdit && isOwn(v) && (
                  <div className="hidden group-hover:flex gap-1 shrink-0">
                    <button className="text-slate-400 hover:text-blue-600" onClick={() => openEdit(v)}>
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button className="text-slate-400 hover:text-orange-500" onClick={() => toggle(v)} title={v.isActive ? "Desativar" : "Ativar"}>
                      <Power className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
            {filtered.length === 0 && <p className="text-sm text-muted-foreground italic col-span-3">Nenhuma vulnerabilidade encontrada.</p>}
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{editing ? "Editar Vulnerabilidade" : "Nova Vulnerabilidade"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Nome *</Label>
              <Input placeholder="Ex: SQL Injection, Buffer Overflow..." value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>CVE ID</Label>
              <Input placeholder="CVE-2024-XXXX" value={form.cveId} onChange={(e) => setForm({ ...form, cveId: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Descrição</Label>
              <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(false)}>Cancelar</Button>
            <Button onClick={save} disabled={loading || !form.name}>Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
