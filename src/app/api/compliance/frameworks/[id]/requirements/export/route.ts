import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../../../auth"
import { prisma } from "@/lib/prisma"
import * as XLSX from "xlsx"

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id: frameworkId } = await params

  const framework = await prisma.complianceFramework.findUnique({
    where: { id: frameworkId },
    include: {
      domains: {
        orderBy: { order: "asc" },
        include: { controls: { orderBy: { order: "asc" } } },
      },
    },
  })
  if (!framework) return NextResponse.json({ error: "Framework não encontrada" }, { status: 404 })

  const header = [
    "Domínio Código", "Domínio Nome", "Domínio Ordem",
    "Controlo Código", "Controlo Título", "Descrição", "Orientação", "Obrigatório", "Controlo Ordem",
  ]

  const rows: unknown[][] = []
  for (const d of framework.domains) {
    for (const c of d.controls) {
      rows.push([
        d.code, d.name, d.order,
        c.code, c.title, c.description ?? "", c.guidance ?? "",
        c.isMandatory ? "Sim" : "Não", c.order,
      ])
    }
  }

  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.aoa_to_sheet([header, ...rows])
  ws["!cols"] = [
    { wch: 16 }, { wch: 35 }, { wch: 12 },
    { wch: 16 }, { wch: 50 }, { wch: 60 }, { wch: 60 }, { wch: 12 }, { wch: 12 },
  ]
  XLSX.utils.book_append_sheet(wb, ws, "Requisitos")

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" })
  const safeName = framework.name.replace(/[^a-zA-Z0-9]/g, "_")
  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Requisitos_${safeName}.xlsx"`,
    },
  })
}
