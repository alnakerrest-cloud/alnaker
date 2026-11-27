import { NextRequest, NextResponse } from "next/server";
import { getSessionAdmin } from "@/lib/auth";
import { getOrderByIdAsync, deleteOrderAsync } from "@/lib/orders-store";
import { logAction } from "@/lib/audit";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getSessionAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await params;
  const order = await getOrderByIdAsync(id);
  if (!order) {
    return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
  }

  return NextResponse.json({ order });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getSessionAdmin();
  if (!admin || (admin.role !== "OWNER" && admin.role !== "ADMIN")) {
    return NextResponse.json({ error: "غير مصرح. حذف الطلبات متاح للمالك/المدير فقط." }, { status: 403 });
  }

  const { id } = await params;
  const existing = await getOrderByIdAsync(id);
  if (!existing) {
    return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
  }

  const result = await deleteOrderAsync(id);
  if (!result.success) {
    return NextResponse.json({ error: result.error || "تعذر حذف الطلب" }, { status: 500 });
  }

  try {
    await logAction({
      adminId: admin.id,
      action: "delete",
      entityType: "Order",
      entityId: existing.id,
      summaryAr: `حذف نهائي للطلب ${existing.orderNumber}`,
      changes: {
        before: { orderNumber: existing.orderNumber, total: existing.total, status: existing.status },
        after: { deleted: true },
      },
    });
  } catch {}

  return NextResponse.json({ success: true, deletedId: result.deletedId, deletedOrderNumber: result.deletedOrderNumber });
}
