"use client";
import React, { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

export default function OrdersBulkActions({ orders }: { orders: { id: string; orderNumber: string }[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const allIds = useMemo(() => orders.map(o => o.id), [orders]);
  const allSelected = selected.length > 0 && selected.length === allIds.length;

  function toggle(id: string) { setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]); }
  function toggleAll() { setSelected(allSelected ? [] : allIds); }

  async function bulkDelete() {
    if (selected.length === 0) return;
    if (!confirm(`سيتم حذف ${selected.length} طلب نهائيًا مع بياناتهم المخزنة المرتبطة. هل أنت متأكد؟`)) return;
    setLoading(true); setMsg(null); setErr(null);
    try {
      const res = await fetch('/api/admin/orders/bulk-delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: selected }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'فشل الحذف الجماعي');
      setMsg(`تم حذف ${(data.deleted||[]).length} طلب نهائيًا${(data.failed||[]).length ? `, فشل ${data.failed.length}` : ''}`);
      setSelected([]);
      startTransition(() => router.refresh());
    } catch (e: any) {
      setErr(e.message || 'فشل الحذف الجماعي');
    } finally { setLoading(false); }
  }

  return (
    <div style={{ padding: '12px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', background: '#fff' }}>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: '#334155' }}>
        <input type="checkbox" checked={allSelected} onChange={toggleAll} /> تحديد الكل
      </label>
      <span style={{ fontSize: 13, color: '#64748b' }}>المحدد: {selected.length}</span>
      <button type="button" onClick={bulkDelete} disabled={loading || isPending || selected.length===0} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #fecaca', background: '#fff1f2', color: '#991b1b', fontWeight: 700, cursor: 'pointer' }}>
        {loading ? 'جارٍ الحذف...' : 'حذف المحدد نهائيًا'}
      </button>
      {msg && <span style={{ fontSize: 13, color: '#166534' }}>{msg}</span>}
      {err && <span style={{ fontSize: 13, color: '#b91c1c' }}>{err}</span>}
      <input type="hidden" id="__bulk_selected_orders" value={JSON.stringify(selected)} readOnly />
      <script dangerouslySetInnerHTML={{__html: `window.__naqerSelectedOrders = ${JSON.stringify(selected)};`}} />
      {orders.map(o => (
        <input key={o.id} type="checkbox" data-order-select={o.id} checked={selected.includes(o.id)} onChange={() => toggle(o.id)} style={{ display: 'none' }} />
      ))}
    </div>
  );
}
