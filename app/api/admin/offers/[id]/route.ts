import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAdmin(["OWNER", "ADMIN", "EDITOR"]);
  const { id } = await params;
  const offer = await prisma.offer.findUnique({
    where: { id },
    include: {
      productTargets: { include: { product: { include: { variants: { orderBy: { sortOrder: "asc" } }, images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 }, optionGroups: { include: { group: { include: { options: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } } } }, orderBy: { sortOrder: "asc" } } } } } },
      categoryTargets: { include: { category: { select: { id: true, nameAr: true } } } },
      locationTargets: { include: {  } },
    },
  });
  if (!offer) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ offer });
}
