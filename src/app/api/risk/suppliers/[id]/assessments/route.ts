import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { id: supplierId } = await params

  const assessments = await prisma.supplierAssessment.findMany({
    where: { supplierId, organizationId: orgId },
    orderBy: { createdAt: "desc" },
    include: {
      questionnaire: { select: { id: true, name: true } },
      assessedBy: { select: { id: true, name: true, email: true } },
      _count: { select: { answers: true } },
    },
  })

  return NextResponse.json(assessments)
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "risk:write"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const userId = session.user.id
  const { id: supplierId } = await params
  const body = await req.json()

  const supplier = await prisma.supplier.findFirst({
    where: { id: supplierId, organizationId: orgId },
  })
  if (!supplier) return NextResponse.json({ error: "Fornecedor não encontrado" }, { status: 404 })

  const questionnaire = await prisma.supplierQuestionnaire.findFirst({
    where: { id: body.questionnaireId, organizationId: orgId },
  })
  if (!questionnaire) return NextResponse.json({ error: "Questionário não encontrado" }, { status: 404 })

  const assessment = await prisma.supplierAssessment.create({
    data: {
      supplierId,
      questionnaireId: body.questionnaireId,
      organizationId: orgId,
      assessedById: userId,
      notes: body.notes || null,
      status: "IN_PROGRESS",
    },
  })

  return NextResponse.json(assessment, { status: 201 })
}
