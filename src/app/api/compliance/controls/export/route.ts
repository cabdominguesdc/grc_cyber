import { NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import * as XLSX from "xlsx"

const STATUS_LABEL: Record<string, string> = {
  PLANNED: "Planeado",
  PARTIAL: "Parcial",
  IMPLEMENTED: "Implementado",
  NOT_APPLICABLE: "N/A",
}

const MATURITY_LABEL: Record<string, string> = {
  L0_NOT_EXISTING: "L0 — Inexistente",
  L1_INITIAL:      "L1 — Inicial",
  L2_REPEATABLE:   "L2 — Repetível",
  L3_DEFINED:      "L3 — Definido",
  L4_MANAGED:      "L4 — Gerido",
  L5_OPTIMIZING:   "L5 — Otimizando",
}

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const controls = await prisma.organizationalControl.findMany({
    where: { organizationId: orgId },
    orderBy: { code: "asc" },
    include: { owner: { select: { email: true, name: true } } },
  })

  const wb = XLSX.utils.book_new()

  // --- Main data sheet ---
  const header = [
    "Código", "Título", "Descrição", "Tipo",
    "Estado", "Maturidade", "Email Responsável", "Notas",
  ]
  const rows = controls.map((c) => [
    c.code ?? "",
    c.title,
    c.description ?? "",
    c.controlType ?? "",
    c.status,
    c.maturityLevel,
    c.owner.email,
    c.notes ?? "",
  ])

  const ws = XLSX.utils.aoa_to_sheet([header, ...rows])
  ws["!cols"] = [
    { wch: 12 }, { wch: 40 }, { wch: 50 }, { wch: 20 },
    { wch: 18 }, { wch: 22 }, { wch: 30 }, { wch: 40 },
  ]
  XLSX.utils.book_append_sheet(wb, ws, "Controlos")

  // --- Reference sheet ---
  const refRows: string[][] = [
    ["VALORES VÁLIDOS PARA IMPORTAÇÃO"],
    [],
    ["Campo: Estado"],
    ...Object.entries(STATUS_LABEL).map(([k, v]) => [k, v]),
    [],
    ["Campo: Maturidade"],
    ...Object.entries(MATURITY_LABEL).map(([k, v]) => [k, v]),
  ]
  const wsRef = XLSX.utils.aoa_to_sheet(refRows)
  wsRef["!cols"] = [{ wch: 22 }, { wch: 25 }]
  XLSX.utils.book_append_sheet(wb, wsRef, "Referência")

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" })

  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Controlos_Organizacionais.xlsx"`,
    },
  })
}
