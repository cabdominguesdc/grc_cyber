"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Plus, ArrowLeft, ClipboardList, CheckCircle, Clock, XCircle, Package, ExternalLink } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { canWrite } from "@/lib/rbac"
import { scoreToRiskColor, scoreToRiskLabel } from "@/lib/csv-parser"
import type { Role } from "@prisma/client"

const CRITICALITY: Record<string, { label: string; bg: string }> = {
  LOW:      { label: "Baixa",   bg: "bg-green-100 text-green-800" },
  MEDIUM:   { label: "Média",   bg: "bg-yellow-100 text-yellow-800" },
  HIGH:     { label: "Alta",    bg: "bg-orange-100 text-orange-800" },
  CRITICAL: { label: "Crítica", bg: "bg-red-100 text-red-800" },
}

const ASSESSMENT_STATUS: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  IN_PROGRESS: { label: "Em progresso", icon: Clock,         color: "text-yellow-600" },
  COMPLETED:   { label: "Concluída",    icon: CheckCircle,   color: "text-green-600" },
  CANCELLED:   { label: "Cancelada",    icon: XCircle,       color: "text-slate-400" },
}

type Assessment = {
  id: string
  status: string
  score: number | null
  completedAt: Date | string | null
  createdAt: Date | string
  questionnaire: { id: string; name: string }
  assessedBy: { id: string; name: string | null; email: string }
  _count: { answers: number }
}

type SupplierAsset = {
  id: string
  code: string | null
  name: string
  type: string
  criticality: number
  status: string
  documentationUrl: string | null
  category: { name: string } | null
}

type Supplier = {
  id: string
  name: string
  nif: string | null
  email: string | null
  phone: string | null
  sector: string | null
  criticality: string
  status: string
  assessments: Assessment[]
  assets: SupplierAsset[]
}

interface Props {
  supplier: Supplier
  questionnaires: { id: string; name: string; _count: { questions: number } }[]
  role: string
}

export function SupplierDetailClient({ supplier, questionnaires, role }: Props) {
  const router = useRouter()
  const canEdit = canWrite(role as Role, "risk")
  const [dialog, setDialog] = useState(false)
  const [questionnaireId, setQuestionnaireId] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleStartAssessment() {
    if (!questionnaireId) return
    setLoading(true)
    const res = await fetch(`/api/risk/suppliers/${supplier.id}/assessments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionnaireId }),
    })
    const created = await res.json()
    setLoading(false)
    setDialog(false)
    if (created.id) {
      router.push(`/dashboard/risk/suppliers/${supplier.id}/assessments/${created.id}`)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Link href="/dashboard/risk/suppliers">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{supplier.name}</h1>
            <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${CRITICALITY[supplier.criticality]?.bg}`}>
              {CRITICALITY[supplier.criticality]?.label}
            </span>
          </div>
          <div className="flex gap-4 mt-1 text-sm text-muted-foreground">
            {supplier.nif && <span>NIF: {supplier.nif}</span>}
            {supplier.sector && <span>· {supplier.sector}</span>}
            {supplier.email && <span>· {supplier.email}</span>}
            {supplier.phone && <span>· {supplier.phone}</span>}
          </div>
        </div>
        {canEdit && (
          <Button onClick={() => setDialog(true)} disabled={questionnaires.length === 0}>
            <Plus className="w-4 h-4" />
            Nova Avaliação
          </Button>
        )}
      </div>

      {questionnaires.length === 0 && canEdit && (
        <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          Não existem questionários disponíveis.{" "}
          <Link href="/dashboard/risk/questionnaires" className="text-blue-600 hover:underline">
            Carregar um questionário
          </Link>{" "}
          para poder iniciar uma avaliação.
        </div>
      )}

      {/* Assessments table */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Avaliações</h2>
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-slate-50">
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Questionário</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Estado</th>
                  <th className="text-center px-4 py-3 font-medium text-muted-foreground">Pontuação</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Nível de Risco</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Avaliado por</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Data</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {supplier.assessments.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-muted-foreground">
                      <ClipboardList className="w-10 h-10 mx-auto mb-2 opacity-30" />
                      <p>Nenhuma avaliação realizada</p>
                    </td>
                  </tr>
                )}
                {supplier.assessments.map((a) => {
                  const st = ASSESSMENT_STATUS[a.status]
                  const Icon = st?.icon ?? Clock
                  return (
                    <tr key={a.id} className="border-b hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-3 font-medium">{a.questionnaire.name}</td>
                      <td className="px-4 py-3">
                        <span className={`flex items-center gap-1.5 ${st?.color}`}>
                          <Icon className="w-3.5 h-3.5" />
                          {st?.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {a.score != null ? (
                          <span className="font-bold">{a.score.toFixed(1)}%</span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {a.score != null ? (
                          <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${scoreToRiskColor(a.score)}`}>
                            {scoreToRiskLabel(a.score)}
                          </span>
                        ) : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {a.assessedBy.name ?? a.assessedBy.email}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {new Date(a.completedAt ?? a.createdAt).toLocaleDateString("pt-PT")}
                      </td>
                      <td className="px-4 py-3">
                        <Link href={`/dashboard/risk/suppliers/${supplier.id}/assessments/${a.id}`}>
                          <Button variant="ghost" size="sm">
                            {a.status === "IN_PROGRESS" ? "Continuar" : "Ver"}
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Assets linked to this supplier */}
      <div>
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <Package className="w-5 h-5 text-muted-foreground" />
          Ativos associados ({supplier.assets.length})
        </h2>
        {supplier.assets.length === 0 ? (
          <p className="text-sm text-muted-foreground italic">
            Nenhum ativo associado a este fornecedor. Para associar, edite um ativo no Inventário de Ativos.
          </p>
        ) : (
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-slate-50">
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Ativo</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Categoria</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Criticidade</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Estado</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {supplier.assets.map((asset) => {
                    const critColor =
                      asset.criticality >= 5 ? "bg-red-100 text-red-800"
                      : asset.criticality === 4 ? "bg-orange-100 text-orange-800"
                      : asset.criticality === 3 ? "bg-yellow-100 text-yellow-800"
                      : asset.criticality === 2 ? "bg-green-100 text-green-700"
                      : "bg-slate-100 text-slate-600"
                    const critLabels = ["", "Muito Baixa", "Baixa", "Média", "Alta", "Crítica"]
                    return (
                      <tr key={asset.id} className="border-b hover:bg-slate-50/50">
                        <td className="px-4 py-3">
                          <div className="font-medium">{asset.name}</div>
                          {asset.code && <div className="text-xs font-mono text-muted-foreground">{asset.code}</div>}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          {asset.category?.name ?? "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${critColor}`}>
                            {critLabels[asset.criticality] ?? asset.criticality}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {{ ACTIVE: "Ativo", INACTIVE: "Inativo", DECOMMISSIONED: "Desativado", UNDER_REVIEW: "Em Revisão" }[asset.status] ?? asset.status}
                        </td>
                        <td className="px-4 py-3">
                          {asset.documentationUrl && (
                            <a
                              href={asset.documentationUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline text-xs flex items-center gap-1"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              Docs
                            </a>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      {/* New assessment dialog */}
      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Iniciar Nova Avaliação</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Selecione o questionário a utilizar para avaliar <strong>{supplier.name}</strong>.
            </p>
            <div className="space-y-1.5">
              <Label>Questionário *</Label>
              <Select value={questionnaireId} onValueChange={setQuestionnaireId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar questionário" />
                </SelectTrigger>
                <SelectContent>
                  {questionnaires.map((q) => (
                    <SelectItem key={q.id} value={q.id}>
                      {q.name} ({q._count.questions} perguntas)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(false)}>Cancelar</Button>
            <Button onClick={handleStartAssessment} disabled={loading || !questionnaireId}>
              {loading ? "A criar..." : "Iniciar Avaliação"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
