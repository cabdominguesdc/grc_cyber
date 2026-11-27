import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import { parseSupplierCSV } from "@/lib/csv-parser"
import type { Role } from "@prisma/client"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const questionnaires = await prisma.supplierQuestionnaire.findMany({
    where: { organizationId: orgId },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { questions: true, assessments: true } },
    },
  })

  return NextResponse.json(questionnaires)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "risk:write"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const orgId = session.user.organizationId

  const formData = await req.formData()
  const name = formData.get("name") as string
  const description = (formData.get("description") as string) || null
  const file = formData.get("file") as File | null

  if (!name || !file) {
    return NextResponse.json({ error: "name e file são obrigatórios" }, { status: 400 })
  }

  const csvContent = await file.text()
  const parsed = parseSupplierCSV(csvContent)

  if (parsed.length === 0) {
    return NextResponse.json({ error: "O ficheiro CSV não contém perguntas válidas" }, { status: 400 })
  }

  const questionnaire = await prisma.supplierQuestionnaire.create({
    data: {
      organizationId: orgId,
      name,
      description,
      fileName: file.name,
      questions: {
        create: parsed.map((q) => ({
          num: q.num,
          weight: q.weight,
          text: q.text,
          options: {
            create: q.options.map((opt) => ({
              label: opt.label,
              score: opt.score,
              order: opt.order,
            })),
          },
        })),
      },
    },
    include: {
      questions: { include: { options: true } },
      _count: { select: { questions: true } },
    },
  })

  return NextResponse.json(questionnaire, { status: 201 })
}
