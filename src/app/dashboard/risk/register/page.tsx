import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { AlertTriangle, ArrowRight } from "lucide-react"

const RISK_LEVEL: Record<string, { label: string; bg: string }> = {
  VERY_LOW: { label: "Muito Baixo", bg: "bg-green-100 text-green-800" },
  LOW:      { label: "Baixo",       bg: "bg-green-100 text-green-800" },
  MEDIUM:   { label: "Médio",       bg: "bg-yellow-100 text-yellow-800" },
  HIGH:     { label: "Alto",        bg: "bg-orange-100 text-orange-800" },
  CRITICAL: { label: "Crítico",     bg: "bg-red-100 text-red-800" },
}

const TREATMENT_TYPE: Record<string, string> = {
  ACCEPT: "Aceitar", MITIGATE: "Mitigar", TRANSFER: "Transferir", AVOID: "Evitar",
}

export default async function RiskRegisterPage() {
  const session = await auth()
  const orgId = session?.user?.organizationId
  if (!orgId) return <p>Sem organização.</p>

  const risks = await prisma.riskAssessment.findMany({
    where: { organizationId: orgId },
    orderBy: [{ riskScore: "desc" }],
    include: {
      asset: { select: { name: true } },
      threat: { select: { name: true } },
      owner: { select: { name: true, email: true } },
      treatments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Registo de Risco</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Visão consolidada de todos os riscos — {risks.length} registados
          </p>
        </div>
        <Link href="/dashboard/risk/assessments" className="flex items-center gap-1.5 text-sm text-blue-600 hover:underline">
          Gerir Avaliações <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-slate-50">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Risco</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Ativo</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Ameaça</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">P×I</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Nível</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Tratamento</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Responsável</th>
              </tr>
            </thead>
            <tbody>
              {risks.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-muted-foreground">
                    <AlertTriangle className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p>Nenhum risco registado</p>
                  </td>
                </tr>
              )}
              {risks.map((r) => (
                <tr key={r.id} className="border-b hover:bg-slate-50/50">
                  <td className="px-4 py-3 font-medium">{r.title}</td>
                  <td className="px-4 py-3 text-muted-foreground">{r.asset.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{r.threat?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-center font-bold">{r.probability}×{r.impact}={r.riskScore}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${RISK_LEVEL[r.riskLevel]?.bg}`}>
                      {RISK_LEVEL[r.riskLevel]?.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {r.treatments[0] ? TREATMENT_TYPE[r.treatments[0].treatmentType] : "—"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {r.owner.name ?? r.owner.email}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
