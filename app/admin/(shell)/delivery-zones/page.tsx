import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import DeliveryZonesAdmin from "./delivery-zones-admin";

export default async function DeliveryZonesPage() {
  await requireAdmin();
  let zones: any[] = [];
  let dbReady = true;
  try {
    const rows = await prisma.deliveryZone.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], include: { branchConfigs: true } });
    zones = rows.map(z => ({
      ...z,
      branchConfigs: z.branchConfigs.map(c => ({
        ...c,
        deliveryFee: Number(c.deliveryFee ?? 0),
        minimumOrderAmount: c.minimumOrderAmount == null ? null : Number(c.minimumOrderAmount),
      }))
    }));
  } catch (e: any) {
    const msg = String(e?.message || e);
    if (e?.code === 'P2021' || msg.includes('does not exist')) {
      dbReady = false;
      zones = [];
    } else {
      throw e;
    }
  }
  const branches = await prisma.branch.findMany({ orderBy: [{ sortOrder: "asc" }, { nameAr: "asc" }], select: { id:true, nameAr:true, nameEn:true, isActive:true } });
  return (
    <div>
      {!dbReady && (
        <div style={{margin:'16px 24px',padding:'12px 16px',borderRadius:10,background:'#fff7ed',border:'1px solid #fdba74',color:'#9a3412',fontWeight:600}}>
          جداول مناطق التوصيل غير موجودة في قاعدة البيانات الحالية. قم بتطبيق migration <code>20261126180000_add_delivery_zones</code> على قاعدة البيانات المستهدفة أولاً.
        </div>
      )}
      <DeliveryZonesAdmin initialZones={zones as any} branches={branches as any} />
    </div>
  );
}
