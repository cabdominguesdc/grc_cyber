import { NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import * as XLSX from "xlsx"

const TYPE_LABEL: Record<string, string> = {
  INFORMATION: "Informação", SOFTWARE: "Software", HARDWARE: "Hardware",
  SERVICE: "Serviço", PEOPLE: "Pessoas", FACILITY: "Instalação", OTHER: "Outro",
}
const CLASS_LABEL: Record<string, string> = {
  PUBLIC: "Público", INTERNAL: "Interno", CONFIDENTIAL: "Confidencial", RESTRICTED: "Restrito",
}
const STATUS_LABEL: Record<string, string> = {
  ACTIVE: "Ativo", INACTIVE: "Inativo", DECOMMISSIONED: "Desativado", UNDER_REVIEW: "Em Revisão",
}
const CRIT_LABEL = ["", "Muito Baixo", "Baixo", "Médio", "Alto", "Crítico"]

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const assets = await prisma.asset.findMany({
    where: { organizationId: orgId },
    orderBy: { name: "asc" },
    include: {
      owner: { select: { email: true, name: true } },
      category: { select: { name: true } },
    },
  })

  const header = [
    "Código", "Nome", "Descrição", "Tipo", "Tags", "Classificação",
    "Estado", "Criticidade", "Gerir Acessos", "Versão", "Localização", "Valor", "Email Responsável", "Notas",
  ]

  const rows = assets.map((a) => [
    a.code ?? "",
    a.name,
    a.description ?? "",
    a.type,
    a.tags.join(", "),
    a.classification,
    a.status,
    a.criticality,
    a.manageAccess ? "Sim" : "Não",
    a.version ?? "",
    a.location ?? "",
    a.value ?? "",
    a.owner.email,
    a.notes ?? "",
  ])

  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.aoa_to_sheet([header, ...rows])
  ws["!cols"] = [
    { wch: 12 }, { wch: 35 }, { wch: 40 }, { wch: 14 }, { wch: 20 },
    { wch: 15 }, { wch: 14 }, { wch: 12 }, { wch: 14 }, { wch: 10 },
    { wch: 25 }, { wch: 15 }, { wch: 30 }, { wch: 40 },
  ]
  XLSX.utils.book_append_sheet(wb, ws, "Ativos")

  // Reference sheet
  const ref: string[][] = [
    ["VALORES VÁLIDOS PARA IMPORTAÇÃO"],
    [],
    ["Campo: Tipo"],
    ...Object.entries(TYPE_LABEL).map(([k, v]) => [k, v]),
    [],
    ["Campo: Classificação"],
    ...Object.entries(CLASS_LABEL).map(([k, v]) => [k, v]),
    [],
    ["Campo: Estado"],
    ...Object.entries(STATUS_LABEL).map(([k, v]) => [k, v]),
    [],
    ["Campo: Criticidade (número de 1 a 5)"],
    ...CRIT_LABEL.slice(1).map((v, i) => [String(i + 1), v]),
  ]
  const wsRef = XLSX.utils.aoa_to_sheet(ref)
  wsRef["!cols"] = [{ wch: 22 }, { wch: 22 }]
  XLSX.utils.book_append_sheet(wb, wsRef, "Referência")

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" })
  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Inventario_Ativos.xlsx"`,
    },
  })
}
