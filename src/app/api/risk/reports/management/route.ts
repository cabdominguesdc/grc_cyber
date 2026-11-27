import { NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  HeadingLevel, AlignmentType, WidthType, BorderStyle, ShadingType, PageBreak,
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
const RISK_STATUS_PT: Record<string, string> = {
  IDENTIFIED: "Identificado", UNDER_ANALYSIS: "Em Análise", TREATED: "Tratado",
  ACCEPTED: "Aceite", CLOSED: "Fechado", MONITORING: "Em Monitorização",
}
const RISK_LEVEL_BG: Record<string, string> = {
  VERY_LOW: "D1FAE5", LOW: "DBEAFE", MEDIUM: "FEF3C7",
  HIGH: "FFEDD5", CRITICAL: "FEE2E2",
}
const LEVEL_ORDER = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "VERY_LOW"]

function levelBg(level: string | null) {
  return level ? RISK_LEVEL_BG[level] ?? "F8FAFC" : "F8FAFC"
}

function cell(text: string, bold = false, bg?: string, width?: number, center = false) {
  return new TableCell({
    width: width ? { size: width, type: WidthType.PERCENTAGE } : undefined,
    shading: bg ? { type: ShadingType.CLEAR, fill: bg } : undefined,
    children: [new Paragraph({
      alignment: center ? AlignmentType.CENTER : AlignmentType.LEFT,
      children: [new TextRun({ text, bold, size: 18 })],
      spacing: { before: 80, after: 80 },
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
      spacing: { before: 100, after: 100 },
    })],
  })
}

function accentCell(text: string, width?: number) {
  return new TableCell({
    width: width ? { size: width, type: WidthType.PERCENTAGE } : undefined,
    shading: { type: ShadingType.CLEAR, fill: "F1F5F9" },
    children: [new Paragraph({
      children: [new TextRun({ text, bold: true, size: 18, color: "1E3A5F" })],
      spacing: { before: 80, after: 80 },
    })],
  })
}

function h1(text: string) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 400, after: 160 },
    children: [new TextRun({ text, bold: true, size: 28, color: "1E3A5F" })],
    border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: "1E3A5F" } },
  })
}

function h2(text: string) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 280, after: 100 },
    children: [new TextRun({ text, bold: true, size: 22, color: "374151" })],
  })
}

function bodyText(text: string) {
  return new Paragraph({
    spacing: { before: 60, after: 60 },
    children: [new TextRun({ text, size: 20 })],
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
        owner: { select: { name: true, email: true } },
        treatments: {
          orderBy: { createdAt: "desc" },
          include: { responsible: { select: { name: true, email: true } } },
        },
      },
    }),
  ])

  const orgName = org?.name ?? "Organização"
  const today = format(new Date(), "d 'de' MMMM 'de' yyyy", { locale: pt })

  // Estatísticas
  const total = assessments.length
  const levelCount: Record<string, number> = {}
  for (const lvl of LEVEL_ORDER) levelCount[lvl] = 0
  for (const a of assessments) if (a.riskLevel) levelCount[a.riskLevel] = (levelCount[a.riskLevel] ?? 0) + 1

  const treated = assessments.filter((a) => ["TREATED", "ACCEPTED", "CLOSED"].includes(a.status)).length
  const criticalHigh = (levelCount["CRITICAL"] ?? 0) + (levelCount["HIGH"] ?? 0)

  // Riscos que requerem aceitação pela gestão
  const needsAcceptance = assessments.filter((a) => {
    const hasResidual = a.residualRiskLevel != null
    const isHighResidual = hasResidual && ["CRITICAL", "HIGH", "MEDIUM"].includes(a.residualRiskLevel!)
    const isAcceptType = a.residualTreatmentType === "ACCEPT"
    const notClosed = !["CLOSED"].includes(a.status)
    return notClosed && (isHighResidual || isAcceptType)
  })

  const sections: (Paragraph | Table)[] = []

  // ── Capa ──────────────────────────────────────────────────────────────────
  sections.push(
    new Paragraph({ spacing: { before: 1800 } }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: orgName, bold: true, size: 52, color: "1E3A5F" })],
    }),
    new Paragraph({ spacing: { before: 300 } }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: "Relatório de Risco para a Gestão", bold: true, size: 40 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120 },
      children: [new TextRun({ text: "Visão Global do Risco Organizacional", size: 24, color: "555555" })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120 },
      children: [new TextRun({ text: "ISO/IEC 27005 — Gestão de Risco de Segurança da Informação", size: 20, color: "888888" })],
    }),
    new Paragraph({ spacing: { before: 400 } }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: today, size: 22, color: "888888" })],
    }),
    new Paragraph({ children: [new PageBreak()] }),
  )

  // ── 1. Sumário Executivo ──────────────────────────────────────────────────
  sections.push(h1("1. Sumário Executivo"))

  sections.push(
    bodyText(`A ${orgName} dispõe actualmente de ${total} avaliações de risco registadas no âmbito da gestão de risco de segurança da informação. ${criticalHigh > 0 ? `Destes, ${criticalHigh} apresentam nível ALTO ou CRÍTICO, requerendo atenção prioritária.` : "Nenhum risco se encontra nos níveis Alto ou Crítico."} ${needsAcceptance.length} risco(s) requer(em) aceitação formal pela gestão após implementação de medidas de mitigação.`),
    new Paragraph({ spacing: { before: 160 } }),
  )

  // Painel de KPIs
  sections.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            headerCell("Total de Riscos", 25),
            headerCell("Críticos + Altos", 25),
            headerCell("Tratados / Aceites", 25),
            headerCell("Aguardam Aceitação da Gestão", 25),
          ],
        }),
        new TableRow({
          children: [
            cell(String(total), true, "F8FAFC", 25, true),
            cell(String(criticalHigh), true, criticalHigh > 0 ? "FEE2E2" : "D1FAE5", 25, true),
            cell(`${treated} (${total ? Math.round((treated / total) * 100) : 0}%)`, true, "D1FAE5", 25, true),
            cell(String(needsAcceptance.length), true, needsAcceptance.length > 0 ? "FEF3C7" : "D1FAE5", 25, true),
          ],
        }),
      ],
    }),
    new Paragraph({ spacing: { before: 240 } }),
  )

  // ── 2. Distribuição do Risco ──────────────────────────────────────────────
  sections.push(h1("2. Distribuição do Risco Inerente"))

  sections.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({ children: [headerCell("Nível", 30), headerCell("Nº Riscos", 20), headerCell("% do Total", 20), headerCell("Ação Recomendada", 30)] }),
        ...LEVEL_ORDER.map((lvl) => {
          const count = levelCount[lvl] ?? 0
          const pct = total ? Math.round((count / total) * 100) : 0
          const action: Record<string, string> = {
            CRITICAL: "Tratamento imediato obrigatório",
            HIGH: "Tratamento prioritário",
            MEDIUM: "Plano de mitigação formal",
            LOW: "Monitorização periódica",
            VERY_LOW: "Aceitação / Monitorização",
          }
          return new TableRow({
            children: [
              cell(RISK_LEVEL_PT[lvl], true, levelBg(lvl), 30),
              cell(String(count), false, levelBg(lvl), 20, true),
              cell(`${pct}%`, false, levelBg(lvl), 20, true),
              cell(action[lvl], false, "F8FAFC", 30),
            ],
          })
        }),
      ],
    }),
    new Paragraph({ children: [new PageBreak()] }),
  )

  // ── 3. Mapa de Riscos ─────────────────────────────────────────────────────
  sections.push(h1("3. Mapa de Riscos por Ativo"))

  sections.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            headerCell("Risco", 5),
            headerCell("Título", 25),
            headerCell("Ativo", 18),
            headerCell("Ameaça", 17),
            headerCell("Risco Inerente", 10),
            headerCell("Risco Residual", 10),
            headerCell("Tipo Resposta", 10),
            headerCell("Estado", 5),
          ],
        }),
        ...assessments.map((a, i) =>
          new TableRow({
            children: [
              cell(`${i + 1}`, false, "F8FAFC", 5, true),
              cell(`${a.code ? `[${a.code}] ` : ""}${a.title}`, true, undefined, 25),
              cell(a.asset.name, false, undefined, 18),
              cell(a.threat?.name ?? "—", false, undefined, 17),
              cell(RISK_LEVEL_PT[a.riskLevel] ?? a.riskLevel, true, levelBg(a.riskLevel), 10),
              cell(a.residualRiskLevel ? RISK_LEVEL_PT[a.residualRiskLevel] : "—", true, a.residualRiskLevel ? levelBg(a.residualRiskLevel) : "F8FAFC", 10),
              cell(a.residualTreatmentType ? TREATMENT_TYPE_PT[a.residualTreatmentType] : "—", false, undefined, 10),
              cell(RISK_STATUS_PT[a.status] ?? a.status, false, undefined, 5),
            ],
          })
        ),
      ],
    }),
    new Paragraph({ children: [new PageBreak()] }),
  )

  // ── 4. Aceitação do Risco Residual pela Gestão ────────────────────────────
  sections.push(h1("4. Aceitação do Risco Residual pela Gestão"))

  sections.push(
    bodyText("Os riscos abaixo identificados, após implementação das medidas de mitigação previstas, apresentam um risco residual que, pela sua natureza, dimensão ou custo de tratamento adicional, requer uma decisão formal de aceitação por parte da Gestão de Topo."),
    bodyText("A aceitação do risco residual é um acto consciente e documentado, pelo qual a Gestão reconhece e aprova formalmente a exposição ao risco remanescente, em conformidade com o apetite de risco definido pela organização (ISO/IEC 27005, secção 6.5)."),
    new Paragraph({ spacing: { before: 160 } }),
  )

  if (needsAcceptance.length === 0) {
    sections.push(
      new Paragraph({
        spacing: { before: 80 },
        children: [new TextRun({ text: "Não existem riscos residuais pendentes de aceitação pela gestão.", size: 20, italics: true, color: "16A34A" })],
      }),
    )
  } else {
    for (const a of needsAcceptance) {
      // Calcular o melhor risco residual disponível (do assessment ou do treatment com menor score)
      const bestTreatment = a.treatments
        .filter((t) => t.residualRiskScore != null)
        .sort((x, y) => (x.residualRiskScore ?? 99) - (y.residualRiskScore ?? 99))[0]

      const residualLevel = a.residualRiskLevel ?? bestTreatment?.residualRiskLevel ?? null
      const residualScore = a.residualRiskScore ?? bestTreatment?.residualRiskScore ?? null

      sections.push(
        new Paragraph({
          spacing: { before: 300, after: 80 },
          children: [new TextRun({ text: `${a.code ? `[${a.code}] ` : ""}${a.title}`, bold: true, size: 22, color: "1E3A5F" })],
        }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [
                accentCell("Ativo", 20),
                cell(a.asset.name, false, undefined, 30),
                accentCell("Responsável", 20),
                cell(a.owner.name ?? a.owner.email, false, undefined, 30),
              ],
            }),
            new TableRow({
              children: [
                accentCell("Risco Inerente", 20),
                cell(`${RISK_LEVEL_PT[a.riskLevel]} (P${a.probability}×I${a.impact}=${a.riskScore})`, true, levelBg(a.riskLevel), 30),
                accentCell("Risco Residual", 20),
                cell(
                  residualLevel
                    ? `${RISK_LEVEL_PT[residualLevel]} (${residualScore != null ? `Pontuação: ${residualScore}` : ""})`
                    : "Não calculado",
                  true,
                  residualLevel ? levelBg(residualLevel) : "FEF3C7",
                  30,
                ),
              ],
            }),
            new TableRow({
              children: [
                accentCell("Tipo de Resposta", 20),
                cell(a.residualTreatmentType ? TREATMENT_TYPE_PT[a.residualTreatmentType] : "—", false, undefined, 30),
                accentCell("Comunicado a", 20),
                cell(a.residualCommunicatedTo ?? "—", false, undefined, 30),
              ],
            }),
          ],
        }),
      )

      // Medidas implementadas
      const implementedTreatments = a.treatments.filter((t) =>
        ["IMPLEMENTED", "VERIFIED", "IN_PROGRESS", "PLANNED"].includes(t.status)
      )

      if (implementedTreatments.length > 0) {
        sections.push(
          new Paragraph({ spacing: { before: 120, after: 60 }, children: [new TextRun({ text: "Medidas de Mitigação:", bold: true, size: 20 })] }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({ children: [headerCell("Medida", 45), headerCell("Tipo", 15), headerCell("Estado", 15), headerCell("Responsável", 15), headerCell("Prazo", 10)] }),
              ...implementedTreatments.map((t) =>
                new TableRow({
                  children: [
                    cell(t.title, false, undefined, 45),
                    cell(TREATMENT_TYPE_PT[t.treatmentType] ?? t.treatmentType, false, undefined, 15),
                    cell(t.status === "IMPLEMENTED" || t.status === "VERIFIED" ? "✓ " + (t.status === "VERIFIED" ? "Verificado" : "Implementado") : t.status === "IN_PROGRESS" ? "Em Progresso" : "Planeado", false, undefined, 15),
                    cell(t.responsible.name ?? t.responsible.email, false, undefined, 15),
                    cell(t.deadline ? format(new Date(t.deadline), "dd/MM/yyyy") : "—", false, undefined, 10),
                  ],
                })
              ),
            ],
          }),
        )
      }

      // Caixa de decisão para assinatura
      sections.push(
        new Paragraph({ spacing: { before: 200, after: 60 }, children: [new TextRun({ text: "Decisão da Gestão:", bold: true, size: 20, color: "1E3A5F" })] }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  width: { size: 50, type: WidthType.PERCENTAGE },
                  shading: { type: ShadingType.CLEAR, fill: "F0FDF4" },
                  children: [
                    new Paragraph({ spacing: { before: 120, after: 120 }, children: [new TextRun({ text: "☐  Risco aceite pela gestão", size: 20 })] }),
                    new Paragraph({ spacing: { before: 60, after: 60 }, children: [new TextRun({ text: "☐  Risco não aceite — medidas adicionais requeridas", size: 20 })] }),
                  ],
                }),
                new TableCell({
                  width: { size: 50, type: WidthType.PERCENTAGE },
                  shading: { type: ShadingType.CLEAR, fill: "F0FDF4" },
                  children: [
                    new Paragraph({ spacing: { before: 60, after: 40 }, children: [new TextRun({ text: "Assinatura: _______________________________", size: 20 })] }),
                    new Paragraph({ spacing: { before: 40, after: 40 }, children: [new TextRun({ text: "Nome: ____________________________________", size: 20 })] }),
                    new Paragraph({ spacing: { before: 40, after: 40 }, children: [new TextRun({ text: "Cargo: ___________________________________", size: 20 })] }),
                    new Paragraph({ spacing: { before: 40, after: 60 }, children: [new TextRun({ text: "Data: ____________________________________", size: 20 })] }),
                  ],
                }),
              ],
            }),
          ],
        }),
        new Paragraph({ spacing: { before: 200 } }),
      )
    }
  }

  // ── 5. Plano de Acção Consolidado ─────────────────────────────────────────
  sections.push(
    new Paragraph({ children: [new PageBreak()] }),
    h1("5. Plano de Acção Consolidado"),
    bodyText("Resumo de todas as acções de tratamento de risco em curso ou planeadas, por ordem de prioridade."),
    new Paragraph({ spacing: { before: 160 } }),
  )

  const allTreatments = assessments
    .flatMap((a) => a.treatments.map((t) => ({ ...t, assessmentTitle: a.title, assessmentCode: a.code, riskLevel: a.riskLevel })))
    .filter((t) => !["CANCELLED"].includes(t.status))
    .sort((a, b) => {
      const levelWeight: Record<string, number> = { CRITICAL: 5, HIGH: 4, MEDIUM: 3, LOW: 2, VERY_LOW: 1 }
      return (levelWeight[b.riskLevel ?? "VERY_LOW"] ?? 0) - (levelWeight[a.riskLevel ?? "VERY_LOW"] ?? 0)
    })

  if (allTreatments.length > 0) {
    sections.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              headerCell("Risco", 25),
              headerCell("Medida", 25),
              headerCell("Tipo", 10),
              headerCell("Estado", 12),
              headerCell("Responsável", 18),
              headerCell("Prazo", 10),
            ],
          }),
          ...allTreatments.map((t) =>
            new TableRow({
              children: [
                cell(`${t.assessmentCode ? `[${t.assessmentCode}] ` : ""}${t.assessmentTitle}`, false, levelBg(t.riskLevel), 25),
                cell(t.title, false, undefined, 25),
                cell(TREATMENT_TYPE_PT[t.treatmentType] ?? t.treatmentType, false, undefined, 10),
                cell(
                  t.status === "IMPLEMENTED" ? "Implementado" :
                  t.status === "VERIFIED" ? "Verificado" :
                  t.status === "IN_PROGRESS" ? "Em Progresso" : "Planeado",
                  false, undefined, 12
                ),
                cell(t.responsible.name ?? t.responsible.email, false, undefined, 18),
                cell(t.deadline ? format(new Date(t.deadline), "dd/MM/yyyy") : "—", false, undefined, 10),
              ],
            })
          ),
        ],
      }),
    )
  } else {
    sections.push(bodyText("Não existem acções de tratamento em curso ou planeadas."))
  }

  const doc = new Document({
    creator: orgName,
    title: "Relatório de Risco para a Gestão",
    description: "Visão Global do Risco Organizacional — ISO/IEC 27005",
    sections: [{ children: sections }],
  })

  const buffer = await Packer.toBuffer(doc)
  const filename = `relatorio-gestao-risco-${format(new Date(), "yyyyMMdd")}.docx`

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  })
}
