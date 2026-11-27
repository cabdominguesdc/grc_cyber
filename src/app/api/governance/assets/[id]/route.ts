import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role } from "@prisma/client"

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const asset = await prisma.asset.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      category: true,
      riskAssessments: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  })

  if (!asset) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json(asset)
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "assets:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  const body = await req.json()

  const asset = await prisma.asset.update({
    where: { id },
    data: {
      ownerId: body.ownerId,
      categoryId: body.categoryId && body.categoryId !== "__none__" ? body.categoryId : null,
      supplierId: body.supplierId && body.supplierId !== "__none__" ? body.supplierId : null,
      tags: Array.isArray(body.tags) ? body.tags : [],
      code: body.code || null,
      name: body.name,
      description: body.description || null,
      type: body.type,
      classification: body.classification,
      status: body.status,
      location: body.location || null,
      value: body.value || null,
      criticality: Number(body.criticality) || 3,
      manageAccess: body.manageAccess ?? false,
      version: body.version || null,
      documentationUrl: body.documentationUrl || null,
      acquisitionDate: body.acquisitionDate ? new Date(body.acquisitionDate) : null,
      reviewDate: body.reviewDate ? new Date(body.reviewDate) : null,
      notes: body.notes || null,
    },
  })

  return NextResponse.json(asset)
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "assets:delete")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  await prisma.asset.delete({ where: { id } })

  return NextResponse.json({ success: true })
}
