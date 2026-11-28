"use client";
import Link from "next/link";
import React, { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type OrderRow = {
  id: string;
  orderNumber: string;
  verificationCode: string;
  customerName?: string;
  customerPhone: string;
  customerPhoneNormalized: string;
  branchNameAr: string;
  type: string;
  total: number;
  currency?: string;
  status: string;
  createdAt: string;
};

type StatusCfg = { label: string; bg: string; color: string; border: string; icon: string };

const fmt = (n: number) => new Intl.NumberFormat("ar-EG").format(n);

export default function OrdersTableClient({ orders, statusConfig }: { orders: OrderRow[]; statusConfig: Record<string, StatusCfg>; }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const ids = useMemo(() => orders.map(o => o.id), [orders]);
  const allSelected = ids.length > 0 && selected.length === ids.length;

  function toggle(id: string) { setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]); }
  function toggleAll() { setSelected(allSelected ? [] : ids); }

  async function deleteSelected() {
    if (selected.length === 0) return;
    if (!confirm(`سيتم حذف ${selected.length} طلب نهائيًا مع بياناتهم المخزنة وإشعاراتهم المرتبطة. هذا الإجراء لا يمكن التراجع عنه.`)) return;
    setLoading(true); setMsg(null); setErr(null);
    try {
      const res = await fetch('/api/admin/orders/bulk-delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: selected }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'فشل الحذف الجماعي');
      setMsg(`تم حذف ${(data.deleted||[]).length} طلب نهائيًا${(data.failed||[]).length ? ` • فشل ${data.failed.length}` : ''}`);
      setSelected([]);
      startTransition(() => router.refresh());
    } catch (e: any) {
      setErr(e.message || 'فشل الحذف الجماعي');
    } finally { setLoading(false); }
  }

  if (orders.length === 0) {
    return (
      <div style={{ padding: "60px 20px", textAlign: "center" }}>
        <div style={{ fontSize: "40px", marginBottom: "12px" }}>🔍</div>
        <h3 style={{ margin: "0 0 6px", fontSize: "17px", fontWeight: 700, color: "#1e293b" }}>لا توجد طلبات تطابق معايير البحث</h3>
        <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>جرّب تغيير خيارات التصفية أو إزالة كلمة البحث للعودة لكافة الطلبات.</p>
      </div>
    );
  }

  return (
    <>
      <div style={{ padding: '12px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', background: '#fff' }}>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: '#334155' }}>
          <input type="checkbox" checked={allSelected} onChange={toggleAll} /> تحديد الكل في هذه الصفحة
        </label>
        <span style={{ fontSize: 13, color: '#64748b' }}>المحدد: {selected.length}</span>
        <button type="button" onClick={deleteSelected} disabled={loading || isPending || selected.length===0} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #fecaca', background: '#fff1f2', color: '#991b1b', fontWeight: 700, cursor: selected.length===0?'not-allowed':'pointer', opacity: selected.length===0?0.6:1 }}>
          {loading ? 'جارٍ الحذف...' : 'حذف المحدد نهائيًا'}
        </button>
        {msg && <span style={{ fontSize: 13, color: '#166534' }}>{msg}</span>}
        {err && <span style={{ fontSize: 13, color: '#b91c1c' }}>{err}</span>}
      </div>

      <div className="admin-table-wrap" style={{ maxWidth: "100%", minWidth: 0 }}>
        <table className="admin-table admin-table-cards">
          <thead>
            <tr>
              <th style={{ width: 44 }}>تحديد</th>
              <th style={{ width: "13%" }}>رقم الطلب</th>
              <th style={{ width: "8%" }}>كود الأمان</th>
              <th style={{ width: "10%" }}>العميل</th>
              <th style={{ width: "12%" }}>الهاتف</th>
              <th style={{ width: "11%" }}>الفرع</th>
              <th style={{ width: "9%" }}>النوع</th>
              <th style={{ width: "8%" }}>الإجمالي</th>
              <th style={{ width: "10%" }}>الحالة</th>
              <th style={{ width: "9%" }}>الوقت</th>
              <th style={{ width: "11%", textAlign: "center" }}>الإجراء</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => {
              const cfg = statusConfig[o.status] || { label: o.status, bg: "#f8fafc", color: "#475569", border: "#e2e8f0", icon: "📋" };
              return (
                <tr key={o.id}>
                  <td data-label="تحديد"><input type="checkbox" checked={selected.includes(o.id)} onChange={() => toggle(o.id)} aria-label={`تحديد الطلب ${o.orderNumber}`} /></td>
                  <td className="cell-primary" data-label="رقم الطلب">
                    <Link href={`/admin/orders/${o.id}`} style={{ fontFamily: "monospace", fontWeight: 700, fontSize: "13px", color: "#0f172a", textDecoration: "none" }}>{o.orderNumber}</Link>
                  </td>
                  <td data-label="كود الأمان"><span style={{ fontFamily: "monospace", fontSize: "12px", background: "#f1f5f9", padding: "2px 8px", borderRadius: "6px", color: "#334155", fontWeight: 600 }}>{o.verificationCode}</span></td>
                  <td data-label="العميل"><span style={{ fontWeight: 600, fontSize: "13px", color: "#1e293b" }}>{o.customerName || "—"}</span></td>
                  <td data-label="الهاتف" dir="ltr"><a href={`https://wa.me/${o.customerPhoneNormalized}`} target="_blank" rel="noopener noreferrer" style={{ color: "#16a34a", textDecoration: "none", fontWeight: 600, fontSize: "13px", display: "inline-flex", alignItems: "center", gap: "4px" }}><span>💬</span><span>{o.customerPhone}</span></a></td>
                  <td data-label="الفرع"><span style={{ fontSize: "13px", color: "#334155" }}>{o.branchNameAr}</span></td>
                  <td data-label="النوع"><span style={{ display: "inline-block", padding: "3px 8px", borderRadius: "6px", fontSize: "12px", fontWeight: 600, background: o.type === "DELIVERY" ? "#eff6ff" : o.type === "DINE_IN" ? "#fff7ed" : "#faf5ff", color: o.type === "DELIVERY" ? "#1d4ed8" : o.type === "DINE_IN" ? "#c2410c" : "#7e22ce" }}>{o.type === "DELIVERY" ? "توصيل 🚚" : o.type === "DINE_IN" ? "داخل المطعم 🍽️" : "استلام 🏢"}</span></td>
                  <td data-label="الإجمالي"><strong style={{ fontSize: "14px", color: "#0f172a" }}>{fmt(o.total)}</strong> <small style={{ color: "#64748b" }}>ج.م</small></td>
                  <td data-label="الحالة"><span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "4px", padding: "4px 10px", borderRadius: 999, fontSize: "11.5px", fontWeight: 700, background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`, whiteSpace: "nowrap", maxWidth: "100%" }}><span>{cfg.icon}</span><span>{cfg.label}</span></span></td>
                  <td data-label="الوقت" style={{ fontSize: "12px", color: "#64748b" }}>{new Date(o.createdAt).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })} • {new Date(o.createdAt).toLocaleDateString("ar-EG")}</td>
                  <td data-label="الإجراء" style={{ textAlign: "center" }}><Link href={`/admin/orders/${o.id}`} className="admin-btn admin-btn-sm" style={{ padding: "6px 12px", fontSize: "12px", fontWeight: 700, borderRadius: 8, textDecoration: "none", background: "#fff", color: "#0f172a", border: "1px solid #cbd5e1", display: "inline-flex", minHeight: 34 }}>التفاصيل</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
