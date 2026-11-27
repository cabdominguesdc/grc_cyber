"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Plus, Pencil, Power, FolderPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { canWrite } from "@/lib/rbac"
import type { Role } from "@prisma/client"

type Threat = { id: string; name: string; description: string | null; source: string | null; isSystem: boolean; isActive: boolean; organizationId: string | null }
type Category = { id: string; name: string; description: string | null; isSystem: boolean; isActive: boolean; organizationId: string | null; threats: Threat[] }

interface Props { categories: Category[]; orgId: string; role: string }

const EMPTY_THREAT = { name: "", description: "", source: "", categoryId: "" }
const EMPTY_CAT    = { name: "", description: "" }

export function ThreatsClient({ categories, orgId, role }: Props) {
  const router = useRouter()
  const canEdit = canWrite(role as Role, "risk")

  const [threatDialog, setThreatDialog] = useState(false)
  const [catDialog, setCatDialog] = useState(false)
  const [editingThreat, setEditingThreat] = useState<Threat & { categoryId: string } | null>(null)
  const [editingCat, setEditingCat] = useState<Category | null>(null)
  const [threatForm, setThreatForm] = useState(EMPTY_THREAT)
  const [catForm, setCatForm] = useState(EMPTY_CAT)
  const [loading, setLoading] = useState(false)

  function openNewThreat(categoryId: string) {
    setThreatForm({ ...EMPTY_THREAT, categoryId })
    setEditingThreat(null)
    setThreatDialog(true)
  }

  function openEditThreat(t: Threat, categoryId: string) {
    setThreatForm({ name: t.name, description: t.description ?? "", source: t.source ?? "", categoryId })
    setEditingThreat({ ...t, categoryId })
    setThreatDialog(true)
  }

  function openNewCat() { setCatForm(EMPTY_CAT); setEditingCat(null); setCatDialog(true) }
  function openEditCat(c: Category) { setCatForm({ name: c.name, description: c.description ?? "" }); setEditingCat(c); setCatDialog(true) }

  async function saveThreat() {
    setLoading(true)
    if (editingThreat) {
      await fetch(`/api/risk/threats/${editingThreat.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entityType: "threat", ...threatForm, isActive: editingThreat.isActive }),
      })
    } else {
      await fetch("/api/risk/threats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entityType: "threat", ...threatForm }),
      })
    }
    setLoading(false); setThreatDialog(false); router.refresh()
  }

  async function saveCat() {
    setLoading(true)
    if (editingCat) {
      await fetch(`/api/risk/threats/${editingCat.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entityType: "category", ...catForm, isActive: editingCat.isActive }),
      })
    } else {
      await fetch("/api/risk/threats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entityType: "category", ...catForm }),
      })
    }
    setLoading(false); setCatDialog(false); router.refresh()
  }

  async function toggleThreat(t: Threat, categoryId: string) {
    await fetch(`/api/risk/threats/${t.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entityType: "threat", name: t.name, categoryId, isActive: !t.isActive }),
    })
    router.refresh()
  }

  async function toggleCat(c: Category) {
    await fetch(`/api/risk/threats/${c.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entityType: "category", name: c.name, isActive: !c.isActive }),
    })
    router.refresh()
  }

  const isOwn = (item: { organizationId: string | null; isSystem: boolean }) =>
    !item.isSystem && item.organizationId === orgId

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Catálogo de Ameaças</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Ameaças de sistema e organizacionais — ISO 27005</p>
        </div>
        {canEdit && (
          <Button size="sm" variant="outline" onClick={openNewCat} className="gap-1.5">
            <FolderPlus className="w-4 h-4" /> Nova Categoria
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {categories.map((cat) => (
          <Card key={cat.id} className={!cat.isActive ? "opacity-60" : ""}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  {cat.name}
                  {!cat.isActive && <Badge variant="secondary" className="text-xs">Desativado</Badge>}
                  {cat.isSystem && <Badge variant="outline" className="text-xs">Sistema</Badge>}
                </CardTitle>
                <div className="flex gap-1">
                  {canEdit && isOwn(cat) && (
                    <>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditCat(cat)}><Pencil className="w-3.5 h-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7" title={cat.isActive ? "Desativar" : "Ativar"} onClick={() => toggleCat(cat)}>
                        <Power className={`w-3.5 h-3.5 ${cat.isActive ? "text-green-600" : "text-slate-400"}`} />
                      </Button>
                    </>
                  )}
                  {canEdit && (
                    <Button variant="ghost" size="icon" className="h-7 w-7" title="Adicionar ameaça" onClick={() => openNewThreat(cat.id)}>
                      <Plus className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-1.5">
                {cat.threats.map((t) => (
                  <div key={t.id} className={`group flex items-center gap-1 rounded-md border px-2 py-1 text-xs ${!t.isActive ? "opacity-50 bg-slate-50" : "bg-white"}`}>
                    <span>{t.name}</span>
                    {!t.isActive && <span className="text-slate-400">(desativado)</span>}
                    {canEdit && isOwn(t) && (
                      <>
                        <button className="hidden group-hover:inline-flex ml-1 text-slate-400 hover:text-blue-600" onClick={() => openEditThreat(t, cat.id)}>
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button className="hidden group-hover:inline-flex text-slate-400 hover:text-orange-500" onClick={() => toggleThreat(t, cat.id)} title={t.isActive ? "Desativar" : "Ativar"}>
                          <Power className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                ))}
                {cat.threats.length === 0 && <p className="text-xs text-muted-foreground italic">Sem ameaças nesta categoria.</p>}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Threat dialog */}
      <Dialog open={threatDialog} onOpenChange={setThreatDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{editingThreat ? "Editar Ameaça" : "Nova Ameaça"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Nome *</Label>
              <Input placeholder="Ex: Phishing, Malware..." value={threatForm.name} onChange={(e) => setThreatForm({ ...threatForm, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Categoria</Label>
              <Select value={threatForm.categoryId} onValueChange={(v) => setThreatForm({ ...threatForm, categoryId: v })}>
                <SelectTrigger><SelectValue placeholder="Selecionar categoria" /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Fonte</Label>
              <Input placeholder="Ex: Externa, Interna..." value={threatForm.source} onChange={(e) => setThreatForm({ ...threatForm, source: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Descrição</Label>
              <Textarea rows={2} value={threatForm.description} onChange={(e) => setThreatForm({ ...threatForm, description: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setThreatDialog(false)}>Cancelar</Button>
            <Button onClick={saveThreat} disabled={loading || !threatForm.name}>Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Category dialog */}
      <Dialog open={catDialog} onOpenChange={setCatDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{editingCat ? "Editar Categoria" : "Nova Categoria"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Nome *</Label>
              <Input placeholder="Ex: Ameaças Físicas, Cibernéticas..." value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Descrição</Label>
              <Textarea rows={2} value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCatDialog(false)}>Cancelar</Button>
            <Button onClick={saveCat} disabled={loading || !catForm.name}>Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
