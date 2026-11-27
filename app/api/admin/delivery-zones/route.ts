import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

function normalizeAlias(value: string) {
  return value.trim().toLowerCase().replace(/s+/g, " ");
}

export async function POST(req: NextRequest) {
  await requireAdmin();
  try {
    const body = await req.json();
    const zones = Array.isArray(body?.zones) ? body.zones : [];
    const deleteIds = Array.isArray(body?.deleteZoneIds) ? body.deleteZoneIds.map((x:any)=>String(x)) : [];

    // Validate duplicate aliases/names within payload (normalized)
    const aliasOwner = new Map<string,string>();
    for (const z of zones) {
      const nameAr = String(z?.nameAr || "").trim();
      const id = String(z?.id || "");
      const candidates = [nameAr, ...(Array.isArray(z?.aliases)?z.aliases:[])].map((a:any)=>normalizeAlias(String(a||""))).filter(Boolean);
      for (const a of candidates) {
        const prev = aliasOwner.get(a);
        if (prev && prev !== id) {
          return NextResponse.json({ error: "يوجد اسم منطقة أو اسم بديل مكرر. يرجى توحيد الأسماء البديلة قبل الحفظ." }, { status: 400 });
        }
        aliasOwner.set(a, id || nameAr);
      }
    }

    const savedIds: string[] = [];
    for (const z of zones) {
      const data: any = {
        nameAr: String(z.nameAr || "").trim(),
        nameEn: z.nameEn?.trim() || null,
        descriptionAr: z.descriptionAr?.trim() || null,
        descriptionEn: z.descriptionEn?.trim() || null,
        cityAr: z.cityAr?.trim() || null,
        cityEn: z.cityEn?.trim() || null,
        aliases: Array.from(new Set((Array.isArray(z.aliases) ? z.aliases : []).map((a:any)=>String(a).trim()).filter(Boolean))),
        isActive: Boolean(z.isActive),
        sortOrder: Number.isFinite(Number(z.sortOrder)) ? Number(z.sortOrder) : 0,
      };
      if (!data.nameAr) return NextResponse.json({ error: "اسم المنطقة بالعربية مطلوب." }, { status: 400 });
      const saved = z.id && !String(z.id).startsWith("new-")
        ? await prisma.deliveryZone.update({ where: { id: z.id }, data })
        : await prisma.deliveryZone.create({ data });
      savedIds.push(saved.id);

      const cfgs = Array.isArray(z.branchConfigs) ? z.branchConfigs : [];
      for (const c of cfgs) {
        if (!c.branchId) continue;
        const fee = Math.max(0, Number(c.deliveryFee ?? 0));
        const minOrder = c.minimumOrderAmount === null || c.minimumOrderAmount === "" || c.minimumOrderAmount === undefined ? null : Math.max(0, Number(c.minimumOrderAmount));
        const eta = c.estimatedDeliveryMinutes === null || c.estimatedDeliveryMinutes === "" || c.estimatedDeliveryMinutes === undefined ? null : Math.max(0, Math.floor(Number(c.estimatedDeliveryMinutes)));
        await prisma.branchDeliveryZone.upsert({
          where: { branchId_deliveryZoneId: { branchId: c.branchId, deliveryZoneId: saved.id } },
          create: { branchId: c.branchId, deliveryZoneId: saved.id, isEnabled: Boolean(c.isEnabled), deliveryFee: fee, minimumOrderAmount: minOrder, estimatedDeliveryMinutes: eta },
          update: { isEnabled: Boolean(c.isEnabled), deliveryFee: fee, minimumOrderAmount: minOrder, estimatedDeliveryMinutes: eta },
        });
      }
    }

    // Safe delete/deactivate: never hard-delete zones referenced by historical orders or saved addresses.
    for (const id of deleteIds) {
      if (!id || id.startsWith("new-")) continue;
      const [orderRefs, addressRefs] = await Promise.all([
        prisma.order.count({ where: { deliveryZoneId: id } }),
        (prisma as any).customerAddress.count({ where: { deliveryZoneId: id } }).catch(() => 0),
      ]);
      if (orderRefs > 0 || addressRefs > 0) {
        await prisma.deliveryZone.update({ where: { id }, data: { isActive: false } }).catch(() => null);
        continue;
      }
      await prisma.branchDeliveryZone.deleteMany({ where: { deliveryZoneId: id } });
      await prisma.deliveryZone.delete({ where: { id } }).catch(() => null);
    }

    const zonesOut = await prisma.deliveryZone.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], include: { branchConfigs: true } });
    return NextResponse.json({ ok: true, zones: zonesOut });
  } catch (e:any) {
    console.error("[admin/delivery-zones] POST", e);
    return NextResponse.json({ error: e?.message || "تعذر الحفظ." }, { status: 500 });
  }
}
