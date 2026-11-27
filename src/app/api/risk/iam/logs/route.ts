import { NextRequest, NextResponse } from "next/server"
import { auth } from "../../../../../../auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const orgId = session.user.organizationId
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 })

  const { searchParams } = new URL(req.url)
  const iamUserId = searchParams.get("iamUserId")
  const assetId = searchParams.get("assetId")

  const logs = await prisma.accessLog.findMany({
    where: {
      organizationId: orgId,
      ...(iamUserId ? { iamUserId } : {}),
      ...(assetId ? { assetId } : {}),
    },
    orderBy: { performedAt: "desc" },
    take: 500,
    include: {
      performedBy: { select: { id: true, name: true, email: true } },
      iamUser: { select: { id: true, name: true, email: true } },
    },
  })

  return NextResponse.json(logs)
}
