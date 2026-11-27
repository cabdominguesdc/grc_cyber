import { NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  HeadingLevel, AlignmentType, WidthType, BorderStyle, ShadingType,
  PageBreak,
} from "docx"
import { format } from "date-fns"
import { pt } from "date-fns/locale"

const RISK_LEVEL_PT: Record<string, string> = {
  VERY_LOW: "Muito Baixo", LOW: "Baixo", MEDIUM: "Médio",
  HIGH: "Alto", CRITICAL: "Crítico",
}
const TREATMENT_TYPE_PT: Record<string, string> = {
  MITIGATE: "Mitigar", TRANSFER: "Transferir", ACCEPT: "Aceitar", AVOID: "Eliminar",
}
const TREATMENT_STATUS_PT: Record<string, string> = {
  PLANNED: "Planeado", IN_PROGRESS: "Em Progresso", IMPLEMENTED: "Implementado",
  VERIFIED: "Verificado", CANCELLED: "Cancelado",
}
const RISK_STATUS_PT: Record<string, string> = {
  IDENTIFIED: "Identificado", UNDER_ANALYSIS: "Em Análise", TREATED: "Tratado",
  ACCEPTED: "Aceite", CLOSED: "Fechado", MONITORING: "Em Monitorização",
}

// Cores em HEX para as células de risco (sem #)
const RISK_LEVEL_BG: Record<string, string> = {
  VERY_LOW: "D1FAE5", LOW: "DBEAFE", MEDIUM: "FEF3C7",
  HIGH: "FFEDD5", CRITICAL: "FEE2E2",
}

function levelBg(level: string | null) {
  return level ? RISK_LEVEL_BG[level] ?? "F8FAFC" : "F8FAFC"
}

function cell(text: string, bold = false, bg?: string, width?: number) {
  return new TableCell({
    width: width ? { size: width, type: WidthType.PERCENTAGE } : undefined,
    shading: bg ? { type: ShadingType.CLEAR, fill: bg } : undefined,
    children: [new Paragraph({
      children: [new TextRun({ text, bold, size: 18 })],
      spacing: { before: 60, after: 60 },
    })],
  })
}

function headerCell(text: string, width?: number) {
  return new TableCell({
    width: width ? { size: width, type: WidthType.PERCENTAGE } : undefined,
    shading: { type: ShadingType.CLEAR, fill: "1E3A5F" },
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text, bold: true, size: 18, color: "FFFFFF" })],
      spacing: { before: 80, after: 80 },
    })],
  })
}

function sectionHeader(text: string) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 400, after: 120 },
    children: [new TextRun({ text, bold: true, size: 24, color: "1E3A5F" })],
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "1E3A5F" } },
  })
}

function labelValue(label: string, value: string) {
  return new Paragraph({
    spacing: { before: 60, after: 60 },
    children: [
      new TextRun({ text: `${label}: `, bold: true, size: 20 }),
      new TextRun({ text: value || "—", size: 20 }),
    ],
  })
}

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const [org, assessments] = await Promise.all([
    prisma.organization.findUnique({ where: { id: orgId }, select: { name: true } }),
    prisma.riskAssessment.findMany({
      where: { organizationId: orgId },
      orderBy: [{ riskScore: "desc" }, { createdAt: "desc" }],
      include: {
        asset: { select: { name: true, type: true } },
        threat: { select: { name: true } },
        vulnerability: { select: { name: true } },
        owner: { select: { name: true, email: true } },
        treatments: {
          orderBy: { createdAt: "desc" },
          include: { responsible: { select: { name: true, email: true } } },
        },
      },
    }),
  ])

  const today = format(new Date(), "d 'de' MMMM 'de' yyyy", { locale: pt })

  const sections: (Paragraph | Table)[] = []

  // ── Capa ──────────────────────────────────────────────────────────────────
  sections.push(
    new Paragraph({ spacing: { before: 2000 } }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: org?.name ?? "Organização", bold: true, size: 48, color: "1E3A5F" })],
    }),
    new Paragraph({ spacing: { before: 200 } }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: "Relatório Técnico de Avaliação de Risco", bold: true, size: 36 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 80 },
      children: [new TextRun({ text: "ISO/IEC 27005 — Gestão de Risco de Segurança da Informação", size: 22, color: "666666" })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 300 },
      children: [new TextRun({ text: today, size: 22, color: "888888" })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 80 },
      children: [new TextRun({ text: `Total de avaliações: ${assessments.length}`, size: 22, color: "888888" })],
    }),
    new Paragraph({ children: [new PageBreak()] }),
  )

  // ── Sumário de distribuição ───────────────────────────────────────────────
  sections.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 200, after: 200 },
      children: [new TextRun({ text: "1. Sumário Executivo", bold: true, size: 28, color: "1E3A5F" })],
    }),
  )

  const levelCount: Record<string, number> = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0, VERY_LOW: 0 }
  for (const a of assessments) if (a.riskLevel) levelCount[a.riskLevel] = (levelCount[a.riskLevel] ?? 0) + 1

  sections.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({ children: [headerCell("Nível de Risco"), headerCell("Nº Riscos"), headerCell("% do Total")] }),
        ...["CRITICAL", "HIGH", "MEDIUM", "LOW", "VERY_LOW"].map((lvl) =>
          new TableRow({
            children: [
              cell(RISK_LEVEL_PT[lvl], false, levelBg(lvl)),
              cell(String(levelCount[lvl] ?? 0), true, levelBg(lvl)),
              cell(`${assessments.length ? Math.round(((levelCount[lvl] ?? 0) / assessments.length) * 100) : 0}%`, false, levelBg(lvl)),
            ],
          })
        ),
        new TableRow({
          children: [
            cell("TOTAL", true, "F1F5F9"),
            cell(String(assessments.length), true, "F1F5F9"),
            cell("100%", true, "F1F5F9"),
          ],
        }),
      ],
    }),
    new Paragraph({ children: [new PageBreak()] }),
  )

  // ── Detalhe de cada avaliação ─────────────────────────────────────────────
  sections.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 200, after: 200 },
      children: [new TextRun({ text: "2. Detalhe das Avaliações de Risco", bold: true, size: 28, color: "1E3A5F" })],
    }),
  )

  for (let i = 0; i < assessments.length; i++) {
    const a = assessments[i]

    sections.push(
      sectionHeader(`${i + 1}. ${a.code ? `[${a.code}] ` : ""}${a.title}`),
      labelValue("Estado", RISK_STATUS_PT[a.status] ?? a.status),
      labelValue("Ativo", a.asset.name),
      labelValue("Tipo de Ativo", a.asset.type ?? "—"),
      labelValue("Responsável", a.owner.name ?? a.owner.email),
      labelValue("Ameaça", a.threat?.name ?? "—"),
      labelValue("Vulnerabilidade", a.vulnerability?.name ?? "—"),
    )

    if (a.description) {
      sections.push(
        new Paragraph({
          spacing: { before: 80, after: 60 },
          children: [
            new TextRun({ text: "Descrição: ", bold: true, size: 20 }),
            new TextRun({ text: a.description, size: 20, italics: true }),
          ],
        }),
      )
    }

    // Tabela risco inerente vs residual
    sections.push(
      new Paragraph({ spacing: { before: 160, after: 60 }, children: [new TextRun({ text: "Classificação do Risco", bold: true, size: 20 })] }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({ children: [headerCell(""), headerCell("Probabilidade"), headerCell("Impacto"), headerCell("Pontuação"), headerCell("Nível")] }),
          new TableRow({
            children: [
              cell("Risco Inerente", true, "EFF6FF"),
              cell(String(a.probability), false, "EFF6FF"),
              cell(String(a.impact), false, "EFF6FF"),
              cell(String(a.riskScore), true, "EFF6FF"),
              cell(RISK_LEVEL_PT[a.riskLevel] ?? a.riskLevel, true, levelBg(a.riskLevel)),
            ],
          }),
          new TableRow({
            children: [
              cell("Risco Residual", true, "FFFBEB"),
              cell(a.residualProbability != null ? String(a.residualProbability) : "—", false, "FFFBEB"),
              cell(a.residualImpact != null ? String(a.residualImpact) : "—", false, "FFFBEB"),
              cell(a.residualRiskScore != null ? String(a.residualRiskScore) : "—", true, "FFFBEB"),
              cell(a.residualRiskLevel ? RISK_LEVEL_PT[a.residualRiskLevel] : "—", true, a.residualRiskLevel ? levelBg(a.residualRiskLevel) : "FFFBEB"),
            ],
          }),
        ],
      }),
    )

    if (a.residualTreatmentType || a.residualCommunicatedTo) {
      sections.push(
        new Paragraph({ spacing: { before: 100 } }),
        labelValue("Tipo de resposta ao risco residual", a.residualTreatmentType ? TREATMENT_TYPE_PT[a.residualTreatmentType] : "—"),
        labelValue("Comunicado a", a.residualCommunicatedTo ?? "—"),
        labelValue("Data de comunicação", a.residualCommunicatedAt ? format(new Date(a.residualCommunicatedAt), "dd/MM/yyyy") : "—"),
      )
    }

    // Tratamentos
    if (a.treatments.length > 0) {
      sections.push(
        new Paragraph({ spacing: { before: 200, after: 80 }, children: [new TextRun({ text: "Plano de Tratamento", bold: true, size: 20 })] }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [
                headerCell("Título", 25),
                headerCell("Tipo", 12),
                headerCell("Estado", 13),
                headerCell("Responsável", 20),
                headerCell("Prazo", 12),
                headerCell("P.R. (P×I)", 10),
                headerCell("Nível Residual", 8),
              ],
            }),
            ...a.treatments.map((t) => {
              const rScore = t.residualProbability && t.residualImpact
                ? `${t.residualProbability}×${t.residualImpact}=${t.residualRiskScore}`
                : "—"
              return new TableRow({
                children: [
                  cell(t.title, false, undefined, 25),
                  cell(TREATMENT_TYPE_PT[t.treatmentType] ?? t.treatmentType, false, undefined, 12),
                  cell(TREATMENT_STATUS_PT[t.status] ?? t.status, false, undefined, 13),
                  cell(t.responsible.name ?? t.responsible.email, false, undefined, 20),
                  cell(t.deadline ? format(new Date(t.deadline), "dd/MM/yyyy") : "—", false, undefined, 12),
                  cell(rScore, false, undefined, 10),
                  cell(t.residualRiskLevel ? RISK_LEVEL_PT[t.residualRiskLevel] : "—", false, t.residualRiskLevel ? levelBg(t.residualRiskLevel) : undefined, 8),
                ],
              })
            }),
          ],
        }),
      )
    } else {
      sections.push(
        new Paragraph({ spacing: { before: 100 }, children: [new TextRun({ text: "Sem tratamentos registados.", size: 18, italics: true, color: "888888" })] }),
      )
    }

    if (a.notes) {
      sections.push(labelValue("Notas", a.notes))
    }

    // quebra de página entre avaliações (excepto na última)
    if (i < assessments.length - 1) {
      sections.push(new Paragraph({ children: [new PageBreak()] }))
    }
  }

  const doc = new Document({
    creator: org?.name ?? "GRC Cyber",
    title: "Relatório Técnico de Avaliação de Risco",
    description: "ISO/IEC 27005 — Gestão de Risco de Segurança da Informação",
    sections: [{ children: sections }],
  })

  const buffer = await Packer.toBuffer(doc)
  const filename = `relatorio-tecnico-risco-${format(new Date(), "yyyyMMdd")}.docx`

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  })
}
