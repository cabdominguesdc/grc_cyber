"use client"

import { useState, useRef } from "react"
import { useRouter } from "next/navigation"
import {
  CheckSquare, BookOpen, Check, Plus, Pencil,
  Upload, Download, FileSpreadsheet,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { hasMinimumRole } from "@/lib/rbac"
import type { Role } from "@prisma/client"

const FRAMEWORK_ICONS: Record<string, { color: string; bg: string }> = {
  "ISO-27001": { color: "text-blue-600",   bg: "bg-blue-50" },
  "NIS2":      { color: "text-purple-600", bg: "bg-purple-50" },
  "QNRCS":     { color: "text-green-600",  bg: "bg-green-50" },
  "SMD":       { color: "text-orange-600", bg: "bg-orange-50" },
}

type Framework = {
  id: string
  code: string
  name: string
  version: string | null
  description: string | null
  publisher: string | null
  _count: { domains: number }
  totalControls: number
  subscribed: boolean
  scope: string | null
}

const EMPTY_NEW_FW = { name: "", code: "", version: "", publisher: "", description: "" }

type ImportResult = {
  domainsCreated: number
  domainsUpdated: number
  controlsCreated: number
  controlsUpdated: number
  errors: string[]
}

interface Props {
  data: { frameworks: Framework[] }
  organizationId: string
  role: string
}

export function ComplianceFrameworksClient({ data, organizationId, role }: Props) {
  const router = useRouter()
  const canManage = hasMinimumRole(role as Role, "CISO")

  // Adopt / scope dialog
  const [loading, setLoading] = useState<string | null>(null)
  const [scopeDialog, setScopeDialog] = useState<{ framework: Framework; mode: "adopt" | "edit" } | null>(null)
  const [scopeValue, setScopeValue] = useState("")

  // New framework dialog
  const [newFwOpen, setNewFwOpen] = useState(false)
  const [newFwStep, setNewFwStep] = useState<"meta" | "import">("meta")
  const [newFwId, setNewFwId] = useState<string | null>(null)
  const [newFwForm, setNewFwForm] = useState(EMPTY_NEW_FW)
  const [newFwLoading, setNewFwLoading] = useState(false)
  const [newFwError, setNewFwError] = useState<string | null>(null)
  const [importLoading, setImportLoading] = useState(false)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const importRef = useRef<HTMLInputElement>(null)

  // ── Adopt/scope handlers ──────────────────────────────────────
  function openAdopt(f: Framework) { setScopeValue(""); setScopeDialog({ framework: f, mode: "adopt" }) }
  function openEdit(f: Framework) { setScopeValue(f.scope ?? ""); setScopeDialog({ framework: f, mode: "edit" }) }

  async function confirmScope() {
    if (!scopeDialog) return
    const { framework, mode } = scopeDialog
    setLoading(framework.id)
    setScopeDialog(null)
    await fetch("/api/compliance/frameworks/subscribe", {
      method: mode === "adopt" ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ organizationId, frameworkId: framework.id, scope: scopeValue }),
    })
    setLoading(null)
    router.refresh()
  }

  async function unsubscribe(frameworkId: string) {
    setLoading(frameworkId)
    await fetch("/api/compliance/frameworks/subscribe", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ organizationId, frameworkId }),
    })
    setLoading(null)
    router.refresh()
  }

  // ── Nova framework handlers ───────────────────────────────────
  function openNewFw() {
    setNewFwForm(EMPTY_NEW_FW)
    setNewFwStep("meta")
    setNewFwId(null)
    setNewFwError(null)
    setImportResult(null)
    setNewFwOpen(true)
  }

  function closeNewFw() {
    setNewFwOpen(false)
    if (newFwId) router.refresh()
  }

  async function handleCreateFramework() {
    if (!newFwForm.name || !newFwForm.code) return
    setNewFwLoading(true)
    setNewFwError(null)
    const res = await fetch("/api/compliance/frameworks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newFwForm),
    })
    const data = await res.json()
    setNewFwLoading(false)
    if (!res.ok) { setNewFwError(data.error ?? "Erro ao criar framework"); return }
    setNewFwId(data.id)
    setNewFwStep("import")
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !newFwId) return
    setImportLoading(true)
    setImportResult(null)
    const fd = new FormData()
    fd.append("file", file)
    const res = await fetch(`/api/compliance/frameworks/${newFwId}/requirements/import`, { method: "POST", body: fd })
    const result = await res.json()
    setImportResult(result)
    setImportLoading(false)
    e.target.value = ""
  }

  const subscribed = data.frameworks.filter((f) => f.subscribed)
  const available  = data.frameworks.filter((f) => !f.subscribed)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Frameworks de Compliance</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Gerir os frameworks normativos e regulatórios adotados pela organização
          </p>
        </div>
        {canManage && (
          <Button onClick={openNewFw} size="sm" className="gap-1.5">
            <Plus className="w-4 h-4" />
            Nova Framework
          </Button>
        )}
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 text-green-600" />
          Frameworks Adotados ({subscribed.length})
        </h2>
        {subscribed.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhum framework adotado ainda.</p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {subscribed.map((f) => (
            <FrameworkCard
              key={f.id}
              framework={f}
              canManage={canManage}
              loading={loading === f.id}
              onUnsubscribe={unsubscribe}
              onEditScope={openEdit}
            />
          ))}
        </div>
      </section>

      {available.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-muted-foreground" />
            Disponíveis para Adoção ({available.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {available.map((f) => (
              <FrameworkCard
                key={f.id}
                framework={f}
                canManage={canManage}
                loading={loading === f.id}
                onAdopt={openAdopt}
              />
            ))}
          </div>
        </section>
      )}

      {/* ── Scope dialog ─────────────────────────────────────────── */}
      <Dialog open={!!scopeDialog} onOpenChange={(o) => !o && setScopeDialog(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {scopeDialog?.mode === "adopt" ? "Adotar Framework" : "Editar Âmbito"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{scopeDialog?.framework.name}</span>
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="scope">
                Âmbito de aplicação
                {scopeDialog?.framework.code === "ISO-27001" && (
                  <span className="ml-1 text-red-500">*</span>
                )}
              </Label>
              <Textarea
                id="scope"
                placeholder="Ex: Todos os sistemas de informação do departamento de TI, excluindo sistemas de produção legados..."
                value={scopeValue}
                onChange={(e) => setScopeValue(e.target.value)}
                rows={4}
              />
              {scopeDialog?.framework.code === "ISO-27001" && (
                <p className="text-xs text-muted-foreground">
                  Obrigatório para ISO 27001 — define o âmbito do SGSI (cláusula 4.3).
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setScopeDialog(null)}>Cancelar</Button>
            <Button
              onClick={confirmScope}
              disabled={scopeDialog?.framework.code === "ISO-27001" && !scopeValue.trim()}
            >
              {scopeDialog?.mode === "adopt" ? "Adotar" : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Nova Framework dialog ─────────────────────────────────── */}
      <Dialog open={newFwOpen} onOpenChange={(o) => !o && closeNewFw()}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {newFwStep === "meta" ? "Nova Framework" : "Importar Requisitos"}
            </DialogTitle>
          </DialogHeader>

          {newFwStep === "meta" && (
            <>
              <div className="grid grid-cols-2 gap-3 py-2">
                <div className="col-span-2 space-y-1.5">
                  <Label>Nome *</Label>
                  <Input
                    placeholder="Ex: ISO 42001 — Gestão de Sistemas de IA"
                    value={newFwForm.name}
                    onChange={(e) => setNewFwForm({ ...newFwForm, name: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Código *</Label>
                  <Input
                    placeholder="Ex: ISO-42001"
                    value={newFwForm.code}
                    onChange={(e) => setNewFwForm({ ...newFwForm, code: e.target.value.toUpperCase() })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Versão</Label>
                  <Input
                    placeholder="Ex: 2023"
                    value={newFwForm.version}
                    onChange={(e) => setNewFwForm({ ...newFwForm, version: e.target.value })}
                  />
                </div>
                <div className="col-span-2 space-y-1.5">
                  <Label>Publicador</Label>
                  <Input
                    placeholder="Ex: ISO/IEC"
                    value={newFwForm.publisher}
                    onChange={(e) => setNewFwForm({ ...newFwForm, publisher: e.target.value })}
                  />
                </div>
                <div className="col-span-2 space-y-1.5">
                  <Label>Descrição</Label>
                  <Textarea
                    placeholder="Breve descrição do âmbito e objetivo desta framework..."
                    rows={3}
                    value={newFwForm.description}
                    onChange={(e) => setNewFwForm({ ...newFwForm, description: e.target.value })}
                  />
                </div>
                {newFwError && (
                  <p className="col-span-2 text-sm text-red-600">{newFwError}</p>
                )}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={closeNewFw}>Cancelar</Button>
                <Button
                  onClick={handleCreateFramework}
                  disabled={newFwLoading || !newFwForm.name || !newFwForm.code}
                >
                  {newFwLoading ? "A criar..." : "Criar Framework"}
                </Button>
              </DialogFooter>
            </>
          )}

          {newFwStep === "import" && (
            <>
              <div className="space-y-4 py-2">
                <div className="rounded-md bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800">
                  Framework criada com sucesso. Pode importar os requisitos agora ou fazê-lo mais tarde a partir da página de frameworks.
                </div>

                <div className="rounded-md border border-dashed border-slate-300 px-6 py-8 text-center space-y-3">
                  <FileSpreadsheet className="w-10 h-10 mx-auto text-slate-400" />
                  <div>
                    <p className="text-sm font-medium">Importar domínios e controlos via Excel</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Transfira o template, preencha com os requisitos da norma e importe
                    </p>
                  </div>
                  <div className="flex justify-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.location.href = "/api/compliance/frameworks/template"}
                    >
                      <Download className="w-3.5 h-3.5" />
                      Transferir Template
                    </Button>
                    <input
                      ref={importRef}
                      type="file"
                      accept=".xlsx,.xls"
                      className="hidden"
                      onChange={handleImport}
                    />
                    <Button
                      size="sm"
                      disabled={importLoading}
                      onClick={() => importRef.current?.click()}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {importLoading ? "A importar..." : "Importar Excel"}
                    </Button>
                  </div>
                </div>

                {importResult && (
                  <div className={`rounded-md px-4 py-3 text-sm border ${
                    importResult.errors.length > 0
                      ? "bg-yellow-50 border-yellow-200"
                      : "bg-green-50 border-green-200"
                  }`}>
                    <p className="font-medium">
                      {importResult.domainsCreated} domínios e {importResult.controlsCreated} controlos importados
                      {importResult.errors.length > 0 && ` — ${importResult.errors.length} erro(s)`}
                    </p>
                    {importResult.errors.length > 0 && (
                      <ul className="mt-1 list-disc list-inside text-xs text-yellow-800 space-y-0.5">
                        {importResult.errors.slice(0, 5).map((e, i) => <li key={i}>{e}</li>)}
                        {importResult.errors.length > 5 && (
                          <li>…e mais {importResult.errors.length - 5} erros</li>
                        )}
                      </ul>
                    )}
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button onClick={closeNewFw}>
                  {importResult ? "Concluir" : "Fechar (importar mais tarde)"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function FrameworkCard({
  framework: f, canManage, loading, onAdopt, onUnsubscribe, onEditScope,
}: {
  framework: Framework
  canManage: boolean
  loading: boolean
  onAdopt?: (f: Framework) => void
  onUnsubscribe?: (id: string) => void
  onEditScope?: (f: Framework) => void
}) {
  const style = FRAMEWORK_ICONS[f.code] ?? { color: "text-slate-600", bg: "bg-slate-50" }

  return (
    <Card className={f.subscribed ? "border-green-200 bg-green-50/30" : ""}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-3">
          <div className={`w-10 h-10 rounded-lg ${style.bg} flex items-center justify-center flex-shrink-0`}>
            <CheckSquare className={`w-5 h-5 ${style.color}`} />
          </div>
          {f.subscribed && <Badge variant="success" className="text-xs">Adotado</Badge>}
        </div>
        <CardTitle className="text-base mt-2">{f.name}</CardTitle>
        {f.version && <CardDescription className="text-xs">v{f.version} · {f.publisher}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-3">
        {f.description && <p className="text-sm text-muted-foreground line-clamp-2">{f.description}</p>}
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span>{f._count.domains} domínios</span>
          <span>{f.totalControls} controlos</span>
        </div>

        {f.subscribed && f.scope && (
          <div className="rounded-md bg-slate-50 border px-3 py-2">
            <p className="text-xs font-medium text-slate-600 mb-0.5">Âmbito</p>
            <p className="text-xs text-slate-700 line-clamp-2">{f.scope}</p>
          </div>
        )}

        {canManage && f.subscribed && (
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              disabled={loading}
              onClick={() => onUnsubscribe?.(f.id)}
            >
              {loading ? "..." : "Remover"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => onEditScope?.(f)}
              title="Editar âmbito"
            >
              <Pencil className="w-3.5 h-3.5" />
            </Button>
          </div>
        )}

        {canManage && !f.subscribed && (
          <Button
            variant="default"
            size="sm"
            className="w-full"
            disabled={loading}
            onClick={() => onAdopt?.(f)}
          >
            {loading ? "..." : <><Plus className="w-3.5 h-3.5" /> Adotar Framework</>}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
