"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, CheckCircle, Send } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { scoreToRiskColor, scoreToRiskLabel } from "@/lib/csv-parser"

type Option = { id: string; label: string; score: number; order: number }
type Question = { id: string; num: number; weight: number; text: string; options: Option[] }
type Answer = { question: { id: string; num: number; weight: number; text: string }; option: { id: string; label: string; score: number } }

type Assessment = {
  id: string
  status: string
  score: number | null
  completedAt: Date | string | null
  createdAt: Date | string
  supplier: { id: string; name: string }
  questionnaire: { id: string; name: string; questions: Question[] }
  answers: Answer[]
  assessedBy: { id: string; name: string | null; email: string }
}

interface Props {
  assessment: Assessment
  role: string
}

export function AssessmentClient({ assessment }: Props) {
  const router = useRouter()
  const isCompleted = assessment.status === "COMPLETED"

  // Build initial answers map from existing answers (for completed or partially saved)
  const initialAnswers: Record<string, string> = {}
  for (const a of assessment.answers) {
    initialAnswers[a.question.id] = a.option.id
  }

  const [selected, setSelected] = useState<Record<string, string>>(initialAnswers)
  const [loading, setLoading] = useState(false)

  const questions = assessment.questionnaire.questions
  const totalQuestions = questions.length
  const answeredCount = Object.keys(selected).length
  const allAnswered = answeredCount === totalQuestions

  // Live score preview while filling
  function computePreview(): number {
    const totalWeight = questions.reduce((s, q) => s + q.weight, 0)
    if (totalWeight === 0) return 0
    let raw = 0
    for (const q of questions) {
      const optId = selected[q.id]
      if (!optId) continue
      const opt = q.options.find((o) => o.id === optId)
      if (opt) raw += q.weight * opt.score
    }
    return Math.round((raw / totalWeight) * 10) / 10
  }

  const previewScore = isCompleted ? (assessment.score ?? 0) : computePreview()

  async function handleSubmit() {
    if (!allAnswered) return
    setLoading(true)
    const answers = Object.entries(selected).map(([questionId, optionId]) => ({
      questionId,
      optionId,
    }))
    await fetch(`/api/risk/suppliers/assessments/${assessment.id}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers }),
    })
    setLoading(false)
    router.refresh()
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Link href={`/dashboard/risk/suppliers/${assessment.supplier.id}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{assessment.questionnaire.name}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Fornecedor: <strong>{assessment.supplier.name}</strong> ·{" "}
            {new Date(assessment.createdAt).toLocaleDateString("pt-PT")}
          </p>
        </div>
        {isCompleted && (
          <div className="text-right">
            <div className="flex items-center gap-1.5 text-green-600 text-sm font-medium">
              <CheckCircle className="w-4 h-4" />
              Avaliação concluída
            </div>
          </div>
        )}
      </div>

      {/* Score summary */}
      <Card className="p-5">
        <div className="flex items-center gap-6">
          <div className="text-center">
            <div className="text-4xl font-black">{previewScore.toFixed(1)}%</div>
            <div className="text-xs text-muted-foreground mt-0.5">Pontuação</div>
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
              <span>Conformidade do fornecedor</span>
              <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${scoreToRiskColor(previewScore)}`}>
                Risco {scoreToRiskLabel(previewScore)}
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
              <div
                className="h-3 rounded-full transition-all duration-500"
                style={{
                  width: `${previewScore}%`,
                  backgroundColor: previewScore >= 85 ? "#16a34a" : previewScore >= 65 ? "#ca8a04" : previewScore >= 40 ? "#ea580c" : "#dc2626",
                }}
              />
            </div>
            {!isCompleted && (
              <p className="text-xs text-muted-foreground mt-1.5">
                {answeredCount}/{totalQuestions} perguntas respondidas
              </p>
            )}
          </div>
        </div>
      </Card>

      {/* Questions */}
      <div className="space-y-4">
        {questions.map((q, idx) => {
          const answeredOption = isCompleted
            ? assessment.answers.find((a) => a.question.id === q.id)?.option
            : null

          return (
            <Card key={q.id} className="p-5">
              <div className="flex items-start justify-between gap-4 mb-3">
                <div>
                  <span className="text-xs font-mono text-muted-foreground">P{q.num}</span>
                  <p className="font-medium mt-0.5">{q.text}</p>
                </div>
                <span className="text-xs text-muted-foreground shrink-0 bg-slate-100 px-2 py-0.5 rounded-md">
                  Peso: {q.weight}%
                </span>
              </div>

              <div className="space-y-2">
                {q.options.map((opt) => {
                  const isSelected = isCompleted
                    ? answeredOption?.id === opt.id
                    : selected[q.id] === opt.id

                  return (
                    <label
                      key={opt.id}
                      className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                        isSelected
                          ? "border-blue-500 bg-blue-50"
                          : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                      } ${isCompleted ? "cursor-default" : ""}`}
                    >
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        value={opt.id}
                        checked={isSelected}
                        disabled={isCompleted}
                        onChange={() => {
                          if (!isCompleted) {
                            setSelected((prev) => ({ ...prev, [q.id]: opt.id }))
                          }
                        }}
                        className="accent-blue-600"
                      />
                      <span className="flex-1 text-sm">{opt.label}</span>
                      {isCompleted && (
                        <span className="text-xs font-mono text-muted-foreground">
                          {opt.score}pts
                        </span>
                      )}
                      {!isCompleted && isSelected && (
                        <span className="text-xs text-blue-600 font-medium">
                          {opt.score}pts
                        </span>
                      )}
                    </label>
                  )
                })}
              </div>

              {/* Contribution to score (completed only) */}
              {isCompleted && answeredOption && (
                <div className="mt-3 text-xs text-muted-foreground border-t pt-2">
                  Contribuição: {q.weight}% × {answeredOption.score}pts ={" "}
                  <strong>{((q.weight * answeredOption.score) / 100).toFixed(2)}%</strong>
                </div>
              )}
            </Card>
          )
        })}
      </div>

      {/* Submit button */}
      {!isCompleted && (
        <div className="flex justify-end">
          <Button
            size="lg"
            onClick={handleSubmit}
            disabled={loading || !allAnswered}
          >
            <Send className="w-4 h-4" />
            {loading ? "A submeter..." : "Submeter Avaliação"}
          </Button>
        </div>
      )}

      {/* Completed breakdown */}
      {isCompleted && (
        <Card className="p-5">
          <h3 className="font-semibold mb-3 text-sm">Detalhe por pergunta</h3>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b">
                <th className="text-left py-1.5 text-muted-foreground">Pergunta</th>
                <th className="text-left py-1.5 text-muted-foreground">Resposta</th>
                <th className="text-right py-1.5 text-muted-foreground">Peso</th>
                <th className="text-right py-1.5 text-muted-foreground">Pts</th>
                <th className="text-right py-1.5 text-muted-foreground">Contribuição</th>
              </tr>
            </thead>
            <tbody>
              {assessment.answers.map((a) => (
                <tr key={a.question.id} className="border-b">
                  <td className="py-1.5 pr-3 text-muted-foreground">
                    P{a.question.num} — {a.question.text.slice(0, 50)}
                    {a.question.text.length > 50 ? "…" : ""}
                  </td>
                  <td className="py-1.5 font-medium">{a.option.label}</td>
                  <td className="py-1.5 text-right">{a.question.weight}%</td>
                  <td className="py-1.5 text-right">{a.option.score}</td>
                  <td className="py-1.5 text-right font-medium">
                    {((a.question.weight * a.option.score) / 100).toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4} className="pt-2 font-semibold text-right">Total</td>
                <td className="pt-2 text-right font-bold text-base">
                  {assessment.score?.toFixed(1)}%
                </td>
              </tr>
            </tfoot>
          </table>
        </Card>
      )}
    </div>
  )
}
