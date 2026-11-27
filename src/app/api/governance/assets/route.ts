import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/rbac"
import type { Role, AssetType, AssetStatus } from "@prisma/client"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const { searchParams } = new URL(req.url)
  const type = searchParams.get("type")
  const status = searchParams.get("status")

  const assets = await prisma.asset.findMany({
    where: {
      organizationId: orgId,
      ...(type ? { type: type as AssetType } : {}),
      ...(status ? { status: status as AssetStatus } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      category: { select: { id: true, name: true } },
      supplier: { select: { id: true, name: true } },
      _count: { select: { riskAssessments: true } },
    },
  })

  return NextResponse.json(assets)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const role = session.user.role
  if (!hasPermission(role, "assets:write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const orgId = session.user.organizationId
  const body = await req.json()

  const asset = await prisma.asset.create({
    data: {
      organizationId: orgId,
      ownerId: body.ownerId,
      categoryId: body.categoryId && body.categoryId !== "__none__" ? body.categoryId : null,
      supplierId: body.supplierId && body.supplierId !== "__none__" ? body.supplierId : null,
      tags: Array.isArray(body.tags) ? body.tags : [],
      code: body.code || null,
      name: body.name,
      description: body.description || null,
      type: body.type,
      classification: body.classification ?? "INTERNAL",
      status: body.status ?? "ACTIVE",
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

  return NextResponse.json(asset, { status: 201 })
}
