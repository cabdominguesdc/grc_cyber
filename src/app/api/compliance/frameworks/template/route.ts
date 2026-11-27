import { NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import * as XLSX from "xlsx"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const header = [
    "Domínio Código",
    "Domínio Nome",
    "Domínio Ordem",
    "Controlo Código",
    "Controlo Título",
    "Descrição",
    "Orientação",
    "Obrigatório",
    "Controlo Ordem",
  ]

  // Example rows showing the expected format
  const examples: unknown[][] = [
    [
      "D1", "Contexto da Organização", 1,
      "D1.C1", "Compreensão da organização e do seu contexto",
      "A organização deve determinar as questões externas e internas relevantes para o seu propósito.",
      "Realizar análise PEST/SWOT anualmente.",
      "Sim", 1,
    ],
    [
      "D1", "Contexto da Organização", 1,
      "D1.C2", "Compreensão das necessidades e expectativas das partes interessadas",
      "Identificar as partes interessadas relevantes e os seus requisitos.",
      "",
      "Sim", 2,
    ],
    [
      "D2", "Liderança", 2,
      "D2.C1", "Liderança e compromisso",
      "A gestão de topo deve demonstrar liderança e compromisso em relação ao sistema de gestão.",
      "Documentar atas de revisão pela gestão.",
      "Sim", 1,
    ],
    [
      "D2", "Liderança", 2,
      "D2.C2", "Política",
      "Estabelecer, implementar e manter uma política adequada ao propósito da organização.",
      "",
      "Sim", 2,
    ],
    [
      "D3", "Planeamento", 3,
      "D3.C1", "Ações para tratar riscos e oportunidades",
      "A organização deve determinar os riscos e oportunidades que necessitam de ser tratados.",
      "",
      "Sim", 1,
    ],
  ]

  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.aoa_to_sheet([header, ...examples])
  ws["!cols"] = [
    { wch: 16 }, { wch: 35 }, { wch: 14 },
    { wch: 16 }, { wch: 50 }, { wch: 70 }, { wch: 50 }, { wch: 12 }, { wch: 14 },
  ]
  XLSX.utils.book_append_sheet(wb, ws, "Requisitos")

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" })

  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Template_Framework.xlsx"`,
    },
  })
}
