import { NextRequest, NextResponse } from "next/server";
import { listAvailableDeliveryZonesForBranch } from "@/lib/delivery-zones";

export async function GET(req: NextRequest) {
  const branchId = req.nextUrl.searchParams.get("branchId")?.trim();
  const catalog = req.nextUrl.searchParams.get("catalog") === "1";
  try {
    if (!branchId) {
      if (!catalog) return NextResponse.json({ zones: [] });
      const { prisma } = await import("@/lib/prisma");
      const zones = await prisma.deliveryZone.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
      return NextResponse.json({ zones: zones.map(z => ({ id: z.id, nameAr: z.nameAr, nameEn: z.nameEn, cityAr: z.cityAr, cityEn: z.cityEn })) });
    }
    const zones = await listAvailableDeliveryZonesForBranch(branchId);
    return NextResponse.json({ zones });
  } catch (e:any) {
    console.error("[delivery-zones] GET", e?.message || e);
    return NextResponse.json({ zones: [], error: "تعذر تحميل مناطق التوصيل." }, { status: 500 });
  }
}
