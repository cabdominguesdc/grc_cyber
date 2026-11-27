"use client"

import { useState, useRef } from "react"
import { useRouter } from "next/navigation"
import { Plus, Trash2, FileText, ChevronDown, ChevronRight, Upload, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { canWrite } from "@/lib/rbac"
import type { Role } from "@prisma/client"

type Option = { id: string; label: string; score: number; order: number }
type Question = { id: string; num: number; weight: number; text: string; options: Option[] }
type Questionnaire = {
  id: string
  name: string
  description: string | null
  fileName: string
  createdAt: Date | string
  questions: Question[]
  _count: { questions: number; assessments: number }
}

interface Props {
  questionnaires: Questionnaire[]
  role: string
}

export function QuestionnairesClient({ questionnaires, role }: Props) {
  const router = useRouter()
  const canEdit = canWrite(role as Role, "risk")
  const [dialog, setDialog] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({ name: "", description: "" })
  const [file, setFile] = useState<File | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  function openDialog() {
    setForm({ name: "", description: "" })
    setFile(null)
    setError(null)
    if (fileRef.current) fileRef.current.value = ""
    setDialog(true)
  }

  async function handleUpload() {
    if (!form.name || !file) return
    setLoading(true)
    setError(null)

    const fd = new FormData()
    fd.append("name", form.name)
    fd.append("description", form.description)
    fd.append("file", file)

    const res = await fetch("/api/risk/suppliers/questionnaires", {
      method: "POST",
      body: fd,
    })
    const data = await res.json()

    if (!res.ok) {
      setError(data.error ?? "Erro ao carregar o questionário")
      setLoading(false)
      return
    }

    setLoading(false)
    setDialog(false)
    router.refresh()
  }

  async function handleDelete(id: string) {
    if (!confirm("Eliminar este questionário? As avaliações associadas também serão eliminadas.")) return
    await fetch(`/api/risk/suppliers/questionnaires/${id}`, { method: "DELETE" })
    router.refresh()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Questionários de Fornecedores</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {questionnaires.length} {questionnaires.length === 1 ? "questionário carregado" : "questionários carregados"}
          </p>
        </div>
        {canEdit && (
          <Button onClick={openDialog}>
            <Upload className="w-4 h-4" />
            Carregar Questionário
          </Button>
        )}
      </div>

      {questionnaires.length === 0 && (
        <div className="rounded-lg border border-dashed p-12 text-center text-muted-foreground">
          <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">Nenhum questionário carregado</p>
          <p className="text-sm mt-1">
            Carregue um ficheiro CSV exportado do Excel para criar um questionário de avaliação.
          </p>
          <p className="text-xs mt-3 font-mono bg-slate-50 border rounded p-2 text-left max-w-lg mx-auto">
            Formato: num;peso;pergunta;(opção1,opção2);(pontuação1;pontuação2)<br />
            Exemplo: 1;10;Tem ISO 27001?;(sim,não);(100;0)
          </p>
        </div>
      )}

      <div className="space-y-3">
        {questionnaires.map((q) => {
          const isExpanded = expanded === q.id
          const totalWeight = q.questions.reduce((s, qu) => s + qu.weight, 0)

          return (
            <Card key={q.id} className="overflow-hidden">
              <div
                className="flex items-center gap-4 px-5 py-4 cursor-pointer hover:bg-slate-50/50 transition-colors"
                onClick={() => setExpanded(isExpanded ? null : q.id)}
              >
                <FileText className="w-5 h-5 text-blue-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold">{q.name}</div>
                  <div className="text-xs text-muted-foreground mt-0.5 flex gap-3">
                    <span>{q._count.questions} perguntas</span>
                    <span>·</span>
                    <span>{q._count.assessments} avaliações</span>
                    <span>·</span>
                    <span>Peso total: {totalWeight.toFixed(0)}%</span>
                    <span>·</span>
                    <span className="font-mono">{q.fileName}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {canEdit && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => { e.stopPropagation(); handleDelete(q.id) }}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-red-500" />
                    </Button>
                  )}
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  )}
                </div>
              </div>

              {isExpanded && (
                <div className="border-t bg-slate-50/30">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-slate-50">
                        <th className="text-left px-5 py-2 font-medium text-muted-foreground w-8">#</th>
                        <th className="text-left px-3 py-2 font-medium text-muted-foreground">Pergunta</th>
                        <th className="text-center px-3 py-2 font-medium text-muted-foreground w-16">Peso</th>
                        <th className="text-left px-3 py-2 font-medium text-muted-foreground">Opções (pontuação)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {q.questions.map((qu) => (
                        <tr key={qu.id} className="border-b last:border-0">
                          <td className="px-5 py-2.5 text-muted-foreground font-mono text-xs">{qu.num}</td>
                          <td className="px-3 py-2.5">{qu.text}</td>
                          <td className="px-3 py-2.5 text-center">
                            <span className="text-xs bg-slate-200 px-1.5 py-0.5 rounded font-mono">
                              {qu.weight}%
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex flex-wrap gap-1.5">
                              {qu.options.map((opt) => (
                                <span
                                  key={opt.id}
                                  className="text-xs rounded px-2 py-0.5 border bg-white"
                                >
                                  {opt.label}{" "}
                                  <span className="font-semibold text-muted-foreground">
                                    ({opt.score})
                                  </span>
                                </span>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )
        })}
      </div>

      {/* Upload dialog */}
      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Carregar Questionário CSV</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-1">
            <div className="space-y-1.5">
              <Label>Nome do questionário *</Label>
              <Input
                placeholder="Ex: Avaliação de Segurança ISO 27001"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Descrição</Label>
              <Textarea
                placeholder="Descrição opcional do questionário..."
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Ficheiro CSV *</Label>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,.txt"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border file:border-slate-200 file:text-xs file:bg-slate-50 file:cursor-pointer hover:file:bg-slate-100"
              />
              <p className="text-xs text-muted-foreground">
                Formato: <span className="font-mono">num;peso;pergunta;(opções);(pontuações)</span>
              </p>
              <div className="text-xs text-muted-foreground bg-slate-50 rounded p-2 font-mono border">
                1;10;A entidade tem ISO 27001?;(sim,não);(100;0)<br />
                2;15;Realiza backups regulares?;(sim,parcial,não);(100;50;0)
              </div>
            </div>
            {error && (
              <div className="flex items-start gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded p-3">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                {error}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(false)}>Cancelar</Button>
            <Button onClick={handleUpload} disabled={loading || !form.name || !file}>
              <Upload className="w-4 h-4" />
              {loading ? "A carregar..." : "Carregar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
