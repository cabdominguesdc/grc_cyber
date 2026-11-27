"use client"

import { useState, useTransition, useRef } from "react"
import { useRouter } from "next/navigation"
import {
  ChevronDown, ChevronRight, Plus, Trash2, AlertTriangle,
  Download, Upload, CheckCircle2, XCircle, Link2, Info, Search,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { canWrite, hasMinimumRole } from "@/lib/rbac"
import type { Role } from "@prisma/client"
import Link from "next/link"
import { format } from "date-fns"

// ─── Types ────────────────────────────────────────────────────────────────────

type OrgControlRef = { id: string; code: string | null; title: string; status: string }

type Gap = {
  id: string
  type: string
  description: string | null
  responsibleEmail: string | null
  dueDate: Date | string | null
  status: string
}

type Applicability = { isApplicable: boolean; justification: string | null }

type FrameworkCtrl = {
  id: string
  code: string
  title: string
  description: string | null
  guidance: string | null
  isMandatory: boolean
  mappings: Array<{ id: string; complianceStatus: string; notes: string | null; organizationalControl: OrgControlRef }>
  applicabilities: Applicability[]
  gaps: Gap[]
}

type Domain = { id: string; code: string; name: string; controls: FrameworkCtrl[] }

type Framework = {
  id: string
  name: string
  code: string
  domains: Domain[]
}

// ─── Constants ────────────────────────────────────────────────────────────────

const COMPLIANCE_BADGE: Record<string, { label: string; variant: "success" | "warning" | "danger" | "outline" | "secondary" }> = {
  COMPLIANT:           { label: "Conforme",     variant: "success" },
  PARTIALLY_COMPLIANT: { label: "Parcial",      variant: "warning" },
  NON_COMPLIANT:       { label: "Não Conforme", variant: "danger" },
  NOT_APPLICABLE:      { label: "N/A",          variant: "outline" },
  NOT_ASSESSED:        { label: "Por Avaliar",  variant: "secondary" },
}

const GAP_TYPE_LABEL: Record<string, string> = {
  DOCUMENTAL: "Documental",
  TECHNOLOGICAL: "Tecnológico",
  PROCESSUAL: "Processual",
}

const GAP_STATUS_LABEL: Record<string, string> = {
  OPEN: "Aberto",
  IN_PROGRESS: "Em tratamento",
  RESOLVED: "Resolvido",
  CLOSED: "Encerrado",
}

const GAP_STATUS_VARIANT: Record<string, "danger" | "warning" | "success" | "outline"> = {
  OPEN: "danger",
  IN_PROGRESS: "warning",
  RESOLVED: "success",
  CLOSED: "outline",
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface Props {
  frameworks: Framework[]
  orgControls: OrgControlRef[]
  organizationId: string
  role: string
}

export function MappingsClient({ frameworks, orgControls, organizationId, role }: Props) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const canEdit = canWrite(role as Role, "compliance")
  const canManageFramework = hasMinimumRole(role as Role, "CISO")
  const [importLoading, setImportLoading] = useState(false)
  const [importResult, setImportResult] = useState<Record<string, unknown> | null>(null)
  const importFileRef = useRef<HTMLInputElement>(null)

  const [activeFramework, setActiveFramework] = useState(frameworks[0]?.id ?? "")
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())

  // Map dialog
  const [mapDialog, setMapDialog] = useState<{ ctrl: FrameworkCtrl } | null>(null)
  const [mapOrgControlId, setMapOrgControlId] = useState("")
  const [mapStatus, setMapStatus] = useState("NOT_ASSESSED")
  const [mapNotes, setMapNotes] = useState("")
  const [mapLoading, setMapLoading] = useState(false)
  const [mapSearch, setMapSearch] = useState("")

  // Gap dialog
  const [gapDialog, setGapDialog] = useState<{ ctrl: FrameworkCtrl; existing?: Gap } | null>(null)
  const [gapType, setGapType] = useState("DOCUMENTAL")
  const [gapDesc, setGapDesc] = useState("")
  const [gapEmail, setGapEmail] = useState("")
  const [gapDue, setGapDue] = useState("")
  const [gapStatus, setGapStatus] = useState("OPEN")
  const [gapLoading, setGapLoading] = useState(false)

  // N/A dialog
  const [naDialog, setNaDialog] = useState<{ ctrl: FrameworkCtrl } | null>(null)
  const [naJust, setNaJust] = useState("")
  const [naLoading, setNaLoading] = useState(false)

  const fw = frameworks.find((f) => f.id === activeFramework)

  function toggleCollapse(id: string) {
    setCollapsed((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  function refresh() {
    startTransition(() => router.refresh())
  }

  // ── Map actions ──────────────────────────────────────────────────────────────

  function openMapDialog(ctrl: FrameworkCtrl) {
    setMapOrgControlId("")
    setMapStatus("NOT_ASSESSED")
    setMapNotes("")
    setMapSearch("")
    setMapDialog({ ctrl })
  }

  async function submitMap() {
    if (!mapDialog || !mapOrgControlId) return
    setMapLoading(true)
    await fetch("/api/compliance/mappings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        frameworkControlId: mapDialog.ctrl.id,
        organizationalControlId: mapOrgControlId,
        complianceStatus: mapStatus,
        notes: mapNotes || null,
      }),
    })
    setMapLoading(false)
    setMapDialog(null)
    refresh()
  }

  async function deleteMapping(mappingId: string) {
    await fetch(`/api/compliance/mappings/${mappingId}`, { method: "DELETE" })
    refresh()
  }

  // ── Applicability actions ─────────────────────────────────────────────────────

  async function setApplicable(ctrl: FrameworkCtrl, isApplicable: boolean) {
    if (!isApplicable) {
      setNaJust(ctrl.applicabilities[0]?.justification ?? "")
      setNaDialog({ ctrl })
      return
    }
    await fetch("/api/compliance/applicability", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ frameworkControlId: ctrl.id, isApplicable: true, justification: null }),
    })
    refresh()
  }

  async function confirmNotApplicable() {
    if (!naDialog) return
    setNaLoading(true)
    await fetch("/api/compliance/applicability", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        frameworkControlId: naDialog.ctrl.id,
        isApplicable: false,
        justification: naJust || null,
      }),
    })
    setNaLoading(false)
    setNaDialog(null)
    refresh()
  }

  // ── Gap actions ───────────────────────────────────────────────────────────────

  function openGapDialog(ctrl: FrameworkCtrl, existing?: Gap) {
    if (existing) {
      setGapType(existing.type)
      setGapDesc(existing.description ?? "")
      setGapEmail(existing.responsibleEmail ?? "")
      setGapDue(existing.dueDate ? new Date(existing.dueDate).toISOString().split("T")[0] : "")
      setGapStatus(existing.status)
    } else {
      setGapType("DOCUMENTAL")
      setGapDesc("")
      setGapEmail("")
      setGapDue("")
      setGapStatus("OPEN")
    }
    setGapDialog({ ctrl, existing })
  }

  async function submitGap() {
    if (!gapDialog) return
    setGapLoading(true)
    const body = {
      frameworkControlId: gapDialog.ctrl.id,
      type: gapType,
      description: gapDesc || null,
      responsibleEmail: gapEmail || null,
      dueDate: gapDue || null,
      status: gapStatus,
    }

    if (gapDialog.existing) {
      await fetch(`/api/compliance/gaps/${gapDialog.existing.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
    } else {
      await fetch("/api/compliance/gaps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
    }
    setGapLoading(false)
    setGapDialog(null)
    refresh()
  }

  async function deleteGap(gapId: string) {
    await fetch(`/api/compliance/gaps/${gapId}`, { method: "DELETE" })
    refresh()
  }

  // ── SoA export ───────────────────────────────────────────────────────────────

  function exportSoA() {
    window.location.href = `/api/compliance/soa?frameworkId=${activeFramework}`
  }

  function exportRequirements() {
    window.location.href = `/api/compliance/frameworks/${activeFramework}/requirements/export`
  }

  async function handleImportRequirements(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setImportLoading(true); setImportResult(null)
    const fd = new FormData(); fd.append("file", file)
    const res = await fetch(`/api/compliance/frameworks/${activeFramework}/requirements/import`, { method: "POST", body: fd })
    const result = await res.json()
    setImportResult(result); setImportLoading(false); e.target.value = ""
    if ((result.controlsCreated ?? 0) + (result.controlsUpdated ?? 0) > 0) refresh()
  }

  // ── Render ────────────────────────────────────────────────────────────────────

  if (frameworks.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Mapeamento de Controlos</h1>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <p className="text-base mb-2">Nenhum framework adotado</p>
            <Link href="/dashboard/compliance/frameworks" className="text-sm text-blue-600 hover:underline">
              Adotar um framework →
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Mapeamento de Controlos</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Mapeie requisitos normativos com controlos implementados, registe desvios e exporte o SoA.
          </p>
        </div>
        <div className="flex gap-2 shrink-0 flex-wrap">
          <Button variant="outline" size="sm" onClick={exportSoA} className="gap-1.5">
            <Download className="w-4 h-4" /> Exportar SoA
          </Button>
          <Button variant="outline" size="sm" onClick={exportRequirements} className="gap-1.5">
            <Download className="w-4 h-4" /> Exportar Requisitos
          </Button>
          {canManageFramework && (
            <>
              <input ref={importFileRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={handleImportRequirements} />
              <Button variant="outline" size="sm" disabled={importLoading} onClick={() => importFileRef.current?.click()} className="gap-1.5">
                <Upload className="w-4 h-4" /> {importLoading ? "A importar..." : "Importar Requisitos"}
              </Button>
            </>
          )}
        </div>
      </div>

      {importResult && (
        <div className="rounded-md px-4 py-3 text-sm border bg-green-50 border-green-200">
          Requisitos importados — {String(importResult.domainsCreated ?? 0)} domínios criados, {String(importResult.domainsUpdated ?? 0)} atualizados;
          {" "}{String(importResult.controlsCreated ?? 0)} controlos criados, {String(importResult.controlsUpdated ?? 0)} atualizados.
          {(importResult.errors as string[] | undefined)?.length ? (
            <ul className="list-disc list-inside text-xs mt-1 text-yellow-800">
              {(importResult.errors as string[]).map((e, i) => <li key={i}>{e}</li>)}
            </ul>
          ) : null}
        </div>
      )}

      {/* Framework tabs */}
      {frameworks.length > 1 && (
        <div className="flex gap-2 flex-wrap">
          {frameworks.map((f) => (
            <button
              key={f.id}
              onClick={() => setActiveFramework(f.id)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                f.id === activeFramework
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {f.name}
            </button>
          ))}
        </div>
      )}

      {/* Domains & controls */}
      {fw && fw.domains.map((domain) => (
        <Card key={domain.id}>
          <CardHeader
            className="cursor-pointer select-none"
            onClick={() => toggleCollapse(domain.id)}
          >
            <CardTitle className="text-sm flex items-center gap-2">
              {collapsed.has(domain.id)
                ? <ChevronRight className="w-4 h-4 text-muted-foreground" />
                : <ChevronDown className="w-4 h-4 text-muted-foreground" />
              }
              <span className="font-mono text-muted-foreground">{domain.code}</span>
              <span>{domain.name}</span>
              <span className="ml-auto text-xs font-normal text-muted-foreground">
                {domain.controls.length} controlos
              </span>
            </CardTitle>
          </CardHeader>

          {!collapsed.has(domain.id) && (
            <CardContent className="pt-0 space-y-3">
              {domain.controls.map((ctrl) => (
                <ControlRow
                  key={ctrl.id}
                  ctrl={ctrl}
                  canEdit={canEdit}
                  orgControls={orgControls}
                  onMap={() => openMapDialog(ctrl)}
                  onDeleteMapping={deleteMapping}
                  onApplicable={(v) => setApplicable(ctrl, v)}
                  onAddGap={() => openGapDialog(ctrl)}
                  onEditGap={(g) => openGapDialog(ctrl, g)}
                  onDeleteGap={deleteGap}
                />
              ))}
            </CardContent>
          )}
        </Card>
      ))}

      {/* Map dialog */}
      <Dialog open={!!mapDialog} onOpenChange={(o) => !o && setMapDialog(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Mapear Controlo</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-xs text-muted-foreground font-mono">
              {mapDialog?.ctrl.code} — {mapDialog?.ctrl.title}
            </p>
            <div className="space-y-1.5">
              <Label>Controlo implementado</Label>
              {(() => {
                const available = orgControls.filter(
                  (oc) => !mapDialog?.ctrl.mappings.some((m) => m.organizationalControl.id === oc.id)
                )
                const selected = available.find((oc) => oc.id === mapOrgControlId)
                const q = mapSearch.toLowerCase()
                const filtered = available.filter(
                  (oc) =>
                    !q ||
                    oc.title.toLowerCase().includes(q) ||
                    (oc.code?.toLowerCase() ?? "").includes(q)
                )
                return (
                  <div className="space-y-1">
                    {selected && (
                      <div className="flex items-center gap-2 px-2 py-1.5 rounded-md bg-blue-50 border border-blue-200 text-sm">
                        <span className="flex-1 text-blue-800 font-medium">
                          {selected.code ? `${selected.code} — ` : ""}{selected.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => { setMapOrgControlId(""); setMapSearch("") }}
                          className="text-blue-400 hover:text-blue-700 text-xs"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                    {!selected && (
                      <>
                        <div className="relative">
                          <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-muted-foreground" />
                          <Input
                            className="pl-8 text-sm h-9"
                            placeholder="Pesquisar controlo…"
                            value={mapSearch}
                            onChange={(e) => setMapSearch(e.target.value)}
                          />
                        </div>
                        <div className="max-h-48 overflow-y-auto border rounded-md divide-y bg-white">
                          {filtered.length === 0 && (
                            <p className="text-xs text-muted-foreground text-center py-3">Sem resultados</p>
                          )}
                          {filtered.map((oc) => (
                            <button
                              key={oc.id}
                              type="button"
                              onClick={() => { setMapOrgControlId(oc.id); setMapSearch("") }}
                              className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 transition-colors"
                            >
                              {oc.code && (
                                <span className="font-mono text-xs text-muted-foreground mr-1.5">{oc.code}</span>
                              )}
                              {oc.title}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )
              })()}
            </div>
            <div className="space-y-1.5">
              <Label>Estado de conformidade</Label>
              <Select value={mapStatus} onValueChange={setMapStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(COMPLIANCE_BADGE).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Notas (opcional)</Label>
              <Textarea value={mapNotes} onChange={(e) => setMapNotes(e.target.value)} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMapDialog(null)}>Cancelar</Button>
            <Button onClick={submitMap} disabled={!mapOrgControlId || mapLoading}>
              {mapLoading ? "..." : "Mapear"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* N/A dialog */}
      <Dialog open={!!naDialog} onOpenChange={(o) => !o && setNaDialog(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Marcar como Não Aplicável</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-xs text-muted-foreground font-mono">
              {naDialog?.ctrl.code} — {naDialog?.ctrl.title}
            </p>
            <div className="space-y-1.5">
              <Label>Justificação</Label>
              <Textarea
                placeholder="Razão pela qual este controlo não se aplica..."
                value={naJust}
                onChange={(e) => setNaJust(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNaDialog(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={confirmNotApplicable} disabled={naLoading}>
              {naLoading ? "..." : "Confirmar N/A"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Gap dialog */}
      <Dialog open={!!gapDialog} onOpenChange={(o) => !o && setGapDialog(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{gapDialog?.existing ? "Editar GAP" : "Registar GAP (Desvio)"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-xs text-muted-foreground font-mono">
              {gapDialog?.ctrl.code} — {gapDialog?.ctrl.title}
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Tipo de desvio</Label>
                <Select value={gapType} onValueChange={setGapType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DOCUMENTAL">Documental</SelectItem>
                    <SelectItem value="TECHNOLOGICAL">Tecnológico</SelectItem>
                    <SelectItem value="PROCESSUAL">Processual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Estado</Label>
                <Select value={gapStatus} onValueChange={setGapStatus}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OPEN">Aberto</SelectItem>
                    <SelectItem value="IN_PROGRESS">Em tratamento</SelectItem>
                    <SelectItem value="RESOLVED">Resolvido</SelectItem>
                    <SelectItem value="CLOSED">Encerrado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Descrição</Label>
              <Textarea
                placeholder="Descreva o desvio identificado..."
                value={gapDesc}
                onChange={(e) => setGapDesc(e.target.value)}
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Responsável (email)</Label>
                <Input
                  type="email"
                  placeholder="responsavel@empresa.pt"
                  value={gapEmail}
                  onChange={(e) => setGapEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Data limite</Label>
                <Input
                  type="date"
                  value={gapDue}
                  onChange={(e) => setGapDue(e.target.value)}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGapDialog(null)}>Cancelar</Button>
            <Button onClick={submitGap} disabled={gapLoading}>
              {gapLoading ? "..." : gapDialog?.existing ? "Guardar" : "Registar GAP"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ─── Control Row ──────────────────────────────────────────────────────────────

function ControlRow({
  ctrl, canEdit, orgControls,
  onMap, onDeleteMapping, onApplicable, onAddGap, onEditGap, onDeleteGap,
}: {
  ctrl: FrameworkCtrl
  canEdit: boolean
  orgControls: OrgControlRef[]
  onMap: () => void
  onDeleteMapping: (id: string) => void
  onApplicable: (v: boolean) => void
  onAddGap: () => void
  onEditGap: (g: Gap) => void
  onDeleteGap: (id: string) => void
}) {
  const applicability = ctrl.applicabilities[0]
  // tri-state: null = not yet classified, true = applicable, false = not applicable
  const applicabilityState: boolean | null = applicability ? applicability.isApplicable : null
  const isApplicable = applicabilityState !== false   // treat unclassified as applicable for mapping purposes
  const isNotClassified = applicabilityState === null
  const [expanded, setExpanded] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)

  return (
    <>
    {/* Detail dialog */}
    <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
      <DialogContent className="sm:max-w-2xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-6">
            <span className="text-xs font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 shrink-0">
              {ctrl.code}
            </span>
            <span>{ctrl.title}</span>
          </DialogTitle>
        </DialogHeader>
        <div className="overflow-y-auto flex-1 space-y-4 pr-1">
          {ctrl.description ? (
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Descrição</h4>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{ctrl.description}</p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground italic">Sem descrição.</p>
          )}
          {ctrl.guidance && (
            <div className="border-t pt-4">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Orientação de Implementação</h4>
              <p className="text-sm leading-relaxed whitespace-pre-wrap text-slate-700">{ctrl.guidance}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>

    <div className={`border rounded-lg overflow-hidden ${applicabilityState === false ? "border-slate-200" : ""}`}>
      {/* Control header */}
      <div
        className={`flex items-start gap-3 p-3 cursor-pointer hover:bg-muted/40 transition-colors ${
          applicabilityState === false ? "bg-slate-50 opacity-60" : ""
        } ${isNotClassified ? "border-l-4 border-l-amber-400" : ""}`}
        onClick={() => setExpanded((v) => !v)}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 shrink-0">
              {ctrl.code}
            </span>
            <span className={`text-sm font-medium ${applicabilityState === false ? "text-muted-foreground" : ""}`}>
              {ctrl.title}
            </span>
            {(ctrl.description || ctrl.guidance) && (
              <button
                className="text-slate-400 hover:text-blue-600 transition-colors shrink-0"
                title="Ver detalhe do requisito"
                onClick={(e) => { e.stopPropagation(); setDetailOpen(true) }}
              >
                <Info className="w-3.5 h-3.5" />
              </button>
            )}
            {isNotClassified && (
              <span className="inline-flex items-center gap-1 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5 shrink-0">
                <AlertTriangle className="w-3 h-3" />
                Por classificar
              </span>
            )}
            {applicabilityState === false && (
              <Badge variant="outline" className="text-xs shrink-0 text-slate-500">Não Aplicável</Badge>
            )}
          </div>
          {/* Summary badges */}
          <div className="flex flex-wrap gap-1 mt-1.5">
            {ctrl.mappings.length === 0 && isApplicable && (
              <Badge variant="secondary" className="text-xs">Por mapear</Badge>
            )}
            {ctrl.mappings.map((m) => (
              <Badge
                key={m.id}
                variant={COMPLIANCE_BADGE[m.complianceStatus]?.variant ?? "secondary"}
                className="text-xs cursor-default"
                title={m.notes ?? undefined}
              >
                {m.organizationalControl.code ? `${m.organizationalControl.code} — ` : ""}
                {m.organizationalControl.title}
              </Badge>
            ))}
            {ctrl.gaps.length > 0 && (
              <Badge variant="warning" className="text-xs gap-1">
                <AlertTriangle className="w-3 h-3" />
                {ctrl.gaps.length} GAP{ctrl.gaps.length > 1 ? "s" : ""}
              </Badge>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {expanded ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
        </div>
      </div>

      {/* Expanded content */}
      {expanded && (
        <div className="border-t p-3 space-y-4 bg-slate-50/50">

          {/* Applicability toggle */}
          {canEdit && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-muted-foreground">Aplicabilidade:</span>
              {isNotClassified && (
                <span className="flex items-center gap-1 text-xs px-2 py-1 rounded-md border bg-amber-50 border-amber-300 text-amber-700">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Por classificar
                </span>
              )}
              <button
                onClick={() => onApplicable(true)}
                className={`flex items-center gap-1 text-xs px-2 py-1 rounded-md border transition-colors ${
                  applicabilityState === true
                    ? "bg-green-50 border-green-300 text-green-700"
                    : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Aplicável
              </button>
              <button
                onClick={() => onApplicable(false)}
                className={`flex items-center gap-1 text-xs px-2 py-1 rounded-md border transition-colors ${
                  applicabilityState === false
                    ? "bg-red-50 border-red-300 text-red-700"
                    : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                }`}
              >
                <XCircle className="w-3.5 h-3.5" />
                Não Aplicável
              </button>
              {applicabilityState === false && applicability?.justification && (
                <span className="text-xs text-slate-500 italic">
                  — {applicability.justification}
                </span>
              )}
            </div>
          )}

          {/* Mappings */}
          {isApplicable && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Controlos Mapeados
                </span>
                {canEdit && (
                  <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={onMap}>
                    <Link2 className="w-3.5 h-3.5" />
                    Mapear
                  </Button>
                )}
              </div>
              {ctrl.mappings.length === 0 ? (
                <p className="text-xs text-muted-foreground italic">Nenhum controlo mapeado.</p>
              ) : (
                <div className="space-y-1.5">
                  {ctrl.mappings.map((m) => (
                    <div key={m.id} className="flex items-center gap-2 text-xs bg-white border rounded px-2 py-1.5">
                      <Badge variant={COMPLIANCE_BADGE[m.complianceStatus]?.variant ?? "secondary"} className="text-xs shrink-0">
                        {COMPLIANCE_BADGE[m.complianceStatus]?.label}
                      </Badge>
                      <span className="flex-1 truncate">
                        {m.organizationalControl.code ? `${m.organizationalControl.code} — ` : ""}
                        {m.organizationalControl.title}
                      </span>
                      {m.notes && (
                        <span
                          title={m.notes}
                          className="shrink-0 cursor-help text-slate-400 hover:text-blue-500 transition-colors"
                        >
                          <Info className="w-3.5 h-3.5" />
                        </span>
                      )}
                      {canEdit && (
                        <button
                          onClick={() => onDeleteMapping(m.id)}
                          className="text-slate-400 hover:text-red-500 transition-colors shrink-0"
                          title="Remover mapeamento"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* GAPs */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                GAPs (Desvios)
              </span>
              {canEdit && (
                <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={onAddGap}>
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Registar GAP
                </Button>
              )}
            </div>
            {ctrl.gaps.length === 0 ? (
              <p className="text-xs text-muted-foreground italic">Nenhum desvio registado.</p>
            ) : (
              <div className="space-y-2">
                {ctrl.gaps.map((g) => (
                  <div key={g.id} className="bg-white border rounded p-2.5 text-xs space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="text-xs">{GAP_TYPE_LABEL[g.type] ?? g.type}</Badge>
                      <Badge variant={GAP_STATUS_VARIANT[g.status] ?? "outline"} className="text-xs">
                        {GAP_STATUS_LABEL[g.status] ?? g.status}
                      </Badge>
                      {g.dueDate && (
                        <span className="text-slate-500">
                          Limite: {format(new Date(g.dueDate), "dd/MM/yyyy")}
                        </span>
                      )}
                      {g.responsibleEmail && (
                        <span className="text-slate-500">{g.responsibleEmail}</span>
                      )}
                      {canEdit && (
                        <div className="ml-auto flex items-center gap-1">
                          <button
                            onClick={() => onEditGap(g)}
                            className="text-slate-400 hover:text-blue-600 transition-colors"
                            title="Editar GAP"
                          >
                            <Plus className="w-3.5 h-3.5 rotate-45" />
                          </button>
                          <button
                            onClick={() => onDeleteGap(g.id)}
                            className="text-slate-400 hover:text-red-500 transition-colors"
                            title="Eliminar GAP"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    {g.description && (
                      <p className="text-slate-600">{g.description}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
    </>
  )
}
