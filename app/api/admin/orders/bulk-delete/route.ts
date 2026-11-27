import { NextRequest, NextResponse } from "next/server";
import { getSessionAdmin } from "@/lib/auth";
import { deleteOrdersAsync, getOrderByIdAsync } from "@/lib/orders-store";
import { logAction } from "@/lib/audit";

export async function POST(request: NextRequest) {
  const admin = await getSessionAdmin();
  if (!admin || (admin.role !== "OWNER" && admin.role !== "ADMIN")) {
    return NextResponse.json({ error: "غير مصرح. الحذف الجماعي متاح للمالك/المدير فقط." }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const ids = Array.isArray(body?.ids) ? body.ids.map((x: any) => String(x)).filter(Boolean) : [];
  if (ids.length === 0) return NextResponse.json({ error: "لم يتم تحديد أي طلبات للحذف." }, { status: 400 });
  if (ids.length > 100) return NextResponse.json({ error: "الحد الأقصى للحذف الجماعي 100 طلب في المرة." }, { status: 400 });

  const before: any[] = [];
  for (const id of ids.slice(0, 20)) {
    const o = await getOrderByIdAsync(id).catch(() => null);
    if (o) before.push({ id: o.id, orderNumber: o.orderNumber, total: o.total, status: o.status });
  }

  const result = await deleteOrdersAsync(ids);

  try {
    await logAction({
      adminId: admin.id,
      action: "delete",
      entityType: "Order",
      entityId: undefined,
      summaryAr: `حذف جماعي للطلبات: ${result.deleted.length} ناجح، ${result.failed.length} فشل`,
      changes: { before, after: { deleted: result.deleted, failed: result.failed } },
    });
  } catch {}

  return NextResponse.json({ ...result, success: result.failed.length === 0 });
}
