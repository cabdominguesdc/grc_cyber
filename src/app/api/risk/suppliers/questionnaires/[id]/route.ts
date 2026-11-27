import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { id } = await params

  const questionnaire = await prisma.supplierQuestionnaire.findFirst({
    where: { id, organizationId: orgId },
    include: {
      questions: {
        orderBy: { num: "asc" },
        include: { options: { orderBy: { order: "asc" } } },
      },
      _count: { select: { assessments: true } },
    },
  })

  if (!questionnaire) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json(questionnaire)
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "risk:delete"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })
  const { id } = await params

  await prisma.supplierQuestionnaire.deleteMany({ where: { id, organizationId: orgId } })
  return NextResponse.json({ ok: true })
}
