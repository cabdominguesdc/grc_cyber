"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  ChevronDown, ChevronRight, Plus, Pencil, Power, Trash2,
  CheckSquare, FolderOpen, FileText,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { hasMinimumRole } from "@/lib/rbac"
import type { Role } from "@prisma/client"

// ─── Types ────────────────────────────────────────────────────────────────────

type FwControl = {
  id: string; domainId: string; code: string; title: string
  description: string | null; guidance: string | null
  isMandatory: boolean; isActive: boolean; order: number
}
type FwDomain = {
  id: string; frameworkId: string; code: string; name: string
  description: string | null; order: number; controls: FwControl[]
}
type Framework = {
  id: string; code: string; name: string; version: string | null
  description: string | null; publisher: string | null; isActive: boolean
  domains: FwDomain[]
}

interface Props { frameworks: Framework[]; role: string }

// ─── Empty forms ──────────────────────────────────────────────────────────────

const EMPTY_FW     = { code: "", name: "", version: "", description: "", publisher: "" }
const EMPTY_DOMAIN = { code: "", name: "", description: "", order: "0" }
const EMPTY_CTRL   = { code: "", title: "", description: "", guidance: "", isMandatory: true, order: "0" }

// ─── Component ───────────────────────────────────────────────────────────────

export function FrameworksAdminClient({ frameworks, role }: Props) {
  const router = useRouter()
  const canEdit = hasMinimumRole(role as Role, "CISO")

  const [expandedFw, setExpandedFw] = useState<Set<string>>(new Set())
  const [expandedDomain, setExpandedDomain] = useState<Set<string>>(new Set())

  // Framework dialog
  const [fwDialog, setFwDialog] = useState(false)
  const [editingFw, setEditingFw] = useState<Framework | null>(null)
  const [fwForm, setFwForm] = useState(EMPTY_FW)

  // Domain dialog
  const [domainDialog, setDomainDialog] = useState(false)
  const [domainCtx, setDomainCtx] = useState<{ frameworkId: string; domain?: FwDomain } | null>(null)
  const [domainForm, setDomainForm] = useState(EMPTY_DOMAIN)

  // Control dialog
  const [ctrlDialog, setCtrlDialog] = useState(false)
  const [ctrlCtx, setCtrlCtx] = useState<{ domainId: string; ctrl?: FwControl } | null>(null)
  const [ctrlForm, setCtrlForm] = useState(EMPTY_CTRL)

  const [saving, setSaving] = useState(false)

  // ── Helpers ──────────────────────────────────────────────────────────────────

  function toggleFw(id: string) {
    setExpandedFw((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  }
  function toggleDomain(id: string) {
    setExpandedDomain((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  }

  // ── Framework actions ─────────────────────────────────────────────────────────

  function openEditFw(fw: Framework) {
    setFwForm({ code: fw.code, name: fw.name, version: fw.version ?? "", description: fw.description ?? "", publisher: fw.publisher ?? "" })
    setEditingFw(fw); setFwDialog(true)
  }

  async function saveFw() {
    if (!editingFw) return
    setSaving(true)
    await fetch(`/api/compliance/frameworks/${editingFw.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...fwForm, isActive: editingFw.isActive }),
    })
    setSaving(false); setFwDialog(false); router.refresh()
  }

  async function toggleFwActive(fw: Framework) {
    await fetch(`/api/compliance/frameworks/${fw.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: fw.name, code: fw.code, version: fw.version, description: fw.description, publisher: fw.publisher, isActive: !fw.isActive }),
    })
    router.refresh()
  }

  // ── Domain actions ────────────────────────────────────────────────────────────

  function openNewDomain(frameworkId: string) {
    setDomainForm(EMPTY_DOMAIN); setDomainCtx({ frameworkId }); setDomainDialog(true)
  }
  function openEditDomain(domain: FwDomain) {
    setDomainForm({ code: domain.code, name: domain.name, description: domain.description ?? "", order: String(domain.order) })
    setDomainCtx({ frameworkId: domain.frameworkId, domain }); setDomainDialog(true)
  }

  async function saveDomain() {
    if (!domainCtx) return
    setSaving(true)
    const body = { ...domainForm, order: parseInt(domainForm.order) || 0 }
    if (domainCtx.domain) {
      await fetch(`/api/compliance/framework-domains/${domainCtx.domain.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      })
    } else {
      await fetch("/api/compliance/framework-domains", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, frameworkId: domainCtx.frameworkId }),
      })
    }
    setSaving(false); setDomainDialog(false); router.refresh()
  }

  async function deleteDomain(domain: FwDomain) {
    if (!confirm(`Eliminar o domínio "${domain.name}" e todos os seus requisitos?`)) return
    await fetch(`/api/compliance/framework-domains/${domain.id}`, { method: "DELETE" })
    router.refresh()
  }

  // ── Control actions ───────────────────────────────────────────────────────────

  function openNewCtrl(domainId: string) {
    setCtrlForm(EMPTY_CTRL); setCtrlCtx({ domainId }); setCtrlDialog(true)
  }
  function openEditCtrl(ctrl: FwControl) {
    setCtrlForm({
      code: ctrl.code, title: ctrl.title, description: ctrl.description ?? "",
      guidance: ctrl.guidance ?? "", isMandatory: ctrl.isMandatory, order: String(ctrl.order),
    })
    setCtrlCtx({ domainId: ctrl.domainId, ctrl }); setCtrlDialog(true)
  }

  async function saveCtrl() {
    if (!ctrlCtx) return
    setSaving(true)
    const body = { ...ctrlForm, order: parseInt(ctrlForm.order) || 0 }
    if (ctrlCtx.ctrl) {
      await fetch(`/api/compliance/framework-controls/${ctrlCtx.ctrl.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, isActive: ctrlCtx.ctrl.isActive }),
      })
    } else {
      await fetch("/api/compliance/framework-controls", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, domainId: ctrlCtx.domainId }),
      })
    }
    setSaving(false); setCtrlDialog(false); router.refresh()
  }

  async function toggleCtrlActive(ctrl: FwControl) {
    await fetch(`/api/compliance/framework-controls/${ctrl.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: ctrl.code, title: ctrl.title, description: ctrl.description,
        guidance: ctrl.guidance, isMandatory: ctrl.isMandatory,
        order: ctrl.order, isActive: !ctrl.isActive,
      }),
    })
    router.refresh()
  }

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Frameworks & Requisitos</h1>
        <p className="text-muted-foreground text-sm mt-0.5">
          Gerir frameworks, domínios e requisitos normativos
        </p>
      </div>

      <div className="space-y-3">
        {frameworks.map((fw) => (
          <Card key={fw.id} className={!fw.isActive ? "opacity-60" : ""}>
            {/* Framework header */}
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-3">
                <button
                  className="flex items-center gap-2 flex-1 min-w-0 text-left"
                  onClick={() => toggleFw(fw.id)}
                >
                  {expandedFw.has(fw.id)
                    ? <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
                    : <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />}
                  <CheckSquare className="w-4 h-4 text-blue-600 shrink-0" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <CardTitle className="text-base">{fw.name}</CardTitle>
                      {fw.version && <span className="text-xs text-muted-foreground">v{fw.version}</span>}
                      {!fw.isActive && <Badge variant="secondary" className="text-xs">Suspenso</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">{fw.code}{fw.publisher ? ` · ${fw.publisher}` : ""} · {fw.domains.length} domínios · {fw.domains.reduce((s, d) => s + d.controls.length, 0)} requisitos</p>
                  </div>
                </button>
                {canEdit && (
                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditFw(fw)} title="Editar framework">
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toggleFwActive(fw)} title={fw.isActive ? "Suspender" : "Ativar"}>
                      <Power className={`w-3.5 h-3.5 ${fw.isActive ? "text-green-600" : "text-slate-400"}`} />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openNewDomain(fw.id)} title="Novo domínio">
                      <FolderOpen className="w-3.5 h-3.5 text-blue-600" />
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>

            {/* Domains */}
            {expandedFw.has(fw.id) && (
              <CardContent className="pt-0 space-y-2">
                {fw.domains.length === 0 && (
                  <p className="text-xs text-muted-foreground italic py-2">Sem domínios. Adicione o primeiro.</p>
                )}
                {fw.domains.map((domain) => (
                  <div key={domain.id} className="border rounded-md overflow-hidden">
                    {/* Domain header */}
                    <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 hover:bg-slate-100 transition-colors">
                      <button
                        className="flex items-center gap-2 flex-1 min-w-0 text-left"
                        onClick={() => toggleDomain(domain.id)}
                      >
                        {expandedDomain.has(domain.id)
                          ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
                        <span className="text-xs font-mono text-slate-500 shrink-0">{domain.code}</span>
                        <span className="text-sm font-medium truncate">{domain.name}</span>
                        <span className="text-xs text-muted-foreground shrink-0">({domain.controls.length} req.)</span>
                      </button>
                      {canEdit && (
                        <div className="flex gap-0.5 shrink-0">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditDomain(domain)}>
                            <Pencil className="w-3 h-3" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openNewCtrl(domain.id)} title="Novo requisito">
                            <Plus className="w-3 h-3 text-blue-600" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteDomain(domain)} title="Eliminar domínio">
                            <Trash2 className="w-3 h-3 text-red-400" />
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Controls list */}
                    {expandedDomain.has(domain.id) && (
                      <div className="divide-y">
                        {domain.controls.length === 0 && (
                          <p className="text-xs text-muted-foreground italic px-4 py-3">Sem requisitos. Adicione o primeiro.</p>
                        )}
                        {domain.controls.map((ctrl) => (
                          <div
                            key={ctrl.id}
                            className={`flex items-start gap-3 px-4 py-2.5 group hover:bg-slate-50/50 ${!ctrl.isActive ? "opacity-50 bg-slate-50" : ""}`}
                          >
                            <FileText className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 shrink-0">{ctrl.code}</span>
                                <span className={`text-sm ${!ctrl.isActive ? "line-through text-muted-foreground" : ""}`}>{ctrl.title}</span>
                                {!ctrl.isMandatory && <Badge variant="outline" className="text-xs shrink-0">Opcional</Badge>}
                                {!ctrl.isActive && <Badge variant="secondary" className="text-xs shrink-0">Suspenso</Badge>}
                              </div>
                              {ctrl.description && (
                                <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{ctrl.description}</p>
                              )}
                            </div>
                            {canEdit && (
                              <div className="hidden group-hover:flex gap-0.5 shrink-0">
                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditCtrl(ctrl)} title="Editar">
                                  <Pencil className="w-3 h-3" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => toggleCtrlActive(ctrl)} title={ctrl.isActive ? "Suspender" : "Ativar"}>
                                  <Power className={`w-3 h-3 ${ctrl.isActive ? "text-green-600" : "text-slate-400"}`} />
                                </Button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            )}
          </Card>
        ))}
      </div>

      {/* ── Framework edit dialog ── */}
      <Dialog open={fwDialog} onOpenChange={setFwDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Editar Framework</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Código *</Label>
                <Input placeholder="ISO-27001" value={fwForm.code} onChange={(e) => setFwForm({ ...fwForm, code: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Versão</Label>
                <Input placeholder="2022" value={fwForm.version} onChange={(e) => setFwForm({ ...fwForm, version: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Nome *</Label>
              <Input placeholder="ISO/IEC 27001:2022" value={fwForm.name} onChange={(e) => setFwForm({ ...fwForm, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Publicador</Label>
              <Input placeholder="ISO, ENISA, CNCS..." value={fwForm.publisher} onChange={(e) => setFwForm({ ...fwForm, publisher: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Descrição</Label>
              <Textarea rows={2} value={fwForm.description} onChange={(e) => setFwForm({ ...fwForm, description: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFwDialog(false)}>Cancelar</Button>
            <Button onClick={saveFw} disabled={saving || !fwForm.name || !fwForm.code}>
              {saving ? "A guardar..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Domain dialog ── */}
      <Dialog open={domainDialog} onOpenChange={setDomainDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{domainCtx?.domain ? "Editar Domínio" : "Novo Domínio"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Código *</Label>
                <Input placeholder="A.5" value={domainForm.code} onChange={(e) => setDomainForm({ ...domainForm, code: e.target.value })} />
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Ordem</Label>
                <Input type="number" min={0} value={domainForm.order} onChange={(e) => setDomainForm({ ...domainForm, order: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Nome *</Label>
              <Input placeholder="Políticas de segurança da informação" value={domainForm.name} onChange={(e) => setDomainForm({ ...domainForm, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Descrição</Label>
              <Textarea rows={2} value={domainForm.description} onChange={(e) => setDomainForm({ ...domainForm, description: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDomainDialog(false)}>Cancelar</Button>
            <Button onClick={saveDomain} disabled={saving || !domainForm.code || !domainForm.name}>
              {saving ? "A guardar..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Control dialog ── */}
      <Dialog open={ctrlDialog} onOpenChange={setCtrlDialog}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{ctrlCtx?.ctrl ? "Editar Requisito" : "Novo Requisito"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Código *</Label>
                <Input placeholder="A.5.1" value={ctrlForm.code} onChange={(e) => setCtrlForm({ ...ctrlForm, code: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Ordem</Label>
                <Input type="number" min={0} value={ctrlForm.order} onChange={(e) => setCtrlForm({ ...ctrlForm, order: e.target.value })} />
              </div>
              <div className="space-y-1.5 flex items-end">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ctrlForm.isMandatory}
                    onChange={(e) => setCtrlForm({ ...ctrlForm, isMandatory: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm">Obrigatório</span>
                </label>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Título *</Label>
              <Input placeholder="Título do requisito/controlo" value={ctrlForm.title} onChange={(e) => setCtrlForm({ ...ctrlForm, title: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Descrição</Label>
              <Textarea
                rows={4}
                placeholder="Descrição completa do requisito normativo..."
                value={ctrlForm.description}
                onChange={(e) => setCtrlForm({ ...ctrlForm, description: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Orientação de implementação</Label>
              <Textarea
                rows={3}
                placeholder="Orientação sobre como implementar este controlo..."
                value={ctrlForm.guidance}
                onChange={(e) => setCtrlForm({ ...ctrlForm, guidance: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCtrlDialog(false)}>Cancelar</Button>
            <Button onClick={saveCtrl} disabled={saving || !ctrlForm.code || !ctrlForm.title}>
              {saving ? "A guardar..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
