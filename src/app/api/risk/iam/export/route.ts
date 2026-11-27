import { NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import * as XLSX from "xlsx"

const PROFILE_LABEL: Record<string, string> = {
  LIMITED: "Limitado", NORMAL: "Normal", MANAGER: "Gestor", ADMIN: "Administrador",
}
const RISK_LABEL: Record<string, string> = {
  VERY_LOW: "Muito Baixo", LOW: "Baixo", MEDIUM: "Médio", HIGH: "Alto", CRITICAL: "Crítico",
}
const ACTION_LABEL: Record<string, string> = {
  GRANT: "Atribuição de Acesso", REVOKE: "Suspensão de Acesso",
}

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const [accesses, logs] = await Promise.all([
    prisma.assetAccess.findMany({
      where: { organizationId: orgId },
      orderBy: [{ iamUser: { name: "asc" } }, { asset: { name: "asc" } }],
      include: {
        iamUser: { select: { name: true, email: true } },
        asset: { select: { name: true, code: true } },
      },
    }),
    prisma.accessLog.findMany({
      where: { organizationId: orgId },
      orderBy: { performedAt: "desc" },
      take: 1000,
      include: {
        performedBy: { select: { name: true, email: true } },
        iamUser: { select: { name: true, email: true } },
      },
    }),
  ])

  const wb = XLSX.utils.book_new()

  // Sheet 1: Acessos
  const accessHeader = [
    "Nome Utilizador", "Email Utilizador", "Ativo", "Código Ativo",
    "Perfil", "MFA", "Nível de Risco", "Estado", "Data de Atribuição", "Data de Revogação", "Observações",
  ]
  const accessRows = accesses.map((a) => [
    a.iamUser.name,
    a.iamUser.email,
    a.asset.name,
    a.asset.code ?? "",
    PROFILE_LABEL[a.profile] ?? a.profile,
    a.hasMfa ? "Sim" : "Não",
    RISK_LABEL[a.riskLevel] ?? a.riskLevel,
    a.isActive ? "Ativo" : "Revogado",
    a.grantedAt ? new Date(a.grantedAt).toLocaleString("pt-PT") : "",
    a.revokedAt ? new Date(a.revokedAt).toLocaleString("pt-PT") : "",
    a.observations ?? "",
  ])
  const wsAccesses = XLSX.utils.aoa_to_sheet([accessHeader, ...accessRows])
  wsAccesses["!cols"] = [
    { wch: 25 }, { wch: 30 }, { wch: 35 }, { wch: 12 },
    { wch: 15 }, { wch: 6 }, { wch: 14 }, { wch: 10 },
    { wch: 20 }, { wch: 20 }, { wch: 40 },
  ]
  XLSX.utils.book_append_sheet(wb, wsAccesses, "Acessos")

  // Sheet 2: Log de Alterações
  const logHeader = [
    "Data e Hora", "Ação", "Utilizador Afetado", "Email Utilizador Afetado",
    "Ativo", "Perfil", "MFA", "Nível de Risco",
    "Realizado por", "Email Realizador", "Observações",
  ]
  const logRows = logs.map((l) => [
    new Date(l.performedAt).toLocaleString("pt-PT"),
    ACTION_LABEL[l.action] ?? l.action,
    l.iamUser.name,
    l.iamUser.email,
    l.assetId,
    l.profile ? (PROFILE_LABEL[l.profile] ?? l.profile) : "",
    l.hasMfa != null ? (l.hasMfa ? "Sim" : "Não") : "",
    l.riskLevel ? (RISK_LABEL[l.riskLevel] ?? l.riskLevel) : "",
    l.performedBy.name ?? "",
    l.performedBy.email,
    l.observations ?? "",
  ])
  const wsLogs = XLSX.utils.aoa_to_sheet([logHeader, ...logRows])
  wsLogs["!cols"] = [
    { wch: 20 }, { wch: 25 }, { wch: 25 }, { wch: 30 },
    { wch: 30 }, { wch: 15 }, { wch: 6 }, { wch: 14 },
    { wch: 25 }, { wch: 30 }, { wch: 40 },
  ]
  XLSX.utils.book_append_sheet(wb, wsLogs, "Log de Alterações")

  // Sheet 3: Referência
  const ref: string[][] = [
    ["VALORES VÁLIDOS PARA IMPORTAÇÃO"],
    [],
    ["Campo: Perfil"],
    ...Object.entries(PROFILE_LABEL).map(([k, v]) => [k, v]),
    [],
    ["Campo: Nível de Risco"],
    ...Object.entries(RISK_LABEL).map(([k, v]) => [k, v]),
    [],
    ["Campo: MFA"],
    ["Sim", "Com MFA ativo"],
    ["Não", "Sem MFA"],
  ]
  const wsRef = XLSX.utils.aoa_to_sheet(ref)
  wsRef["!cols"] = [{ wch: 22 }, { wch: 25 }]
  XLSX.utils.book_append_sheet(wb, wsRef, "Referência")

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" })
  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Gestao_Acessos.xlsx"`,
    },
  })
}
