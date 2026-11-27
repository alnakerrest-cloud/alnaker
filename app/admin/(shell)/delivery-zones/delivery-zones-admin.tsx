"use client";
import React, { useMemo, useState } from "react";

type Branch = { id:string; nameAr:string; nameEn?:string|null; isActive:boolean };
type BranchCfg = { id?:string; branchId:string; deliveryZoneId?:string; isEnabled:boolean; deliveryFee:number|string; minimumOrderAmount?:number|string|null; estimatedDeliveryMinutes?:number|string|null };
type Zone = { id:string; nameAr:string; nameEn?:string|null; descriptionAr?:string|null; descriptionEn?:string|null; cityAr?:string|null; cityEn?:string|null; aliases:string[]; isActive:boolean; sortOrder:number; branchConfigs: BranchCfg[] };

export default function DeliveryZonesAdmin({ initialZones, branches }: { initialZones: Zone[]; branches: Branch[] }) {
  const [zones, setZones] = useState<Zone[]>(initialZones);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string|null>(null);
  const [err, setErr] = useState<string|null>(null);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);

  function addZone() {
    const id = `new-${Date.now()}`;
    setZones(z => [...z, { id, nameAr:"", nameEn:"", descriptionAr:"", descriptionEn:"", cityAr:"", cityEn:"", aliases:[], isActive:true, sortOrder:z.length, branchConfigs: branches.map(b=>({branchId:b.id,isEnabled:false,deliveryFee:0,minimumOrderAmount:null,estimatedDeliveryMinutes:null})) }]);
  }
  function updateZone(id:string, patch: Partial<Zone>) { setZones(zs=>zs.map(z=>z.id===id?{...z,...patch}:z)); }
  function deleteZone(id:string) {
    const zone = zones.find(z=>z.id===id);
    if (!zone) return;
    if (!confirm(`حذف/إلغاء تفعيل المنطقة "${zone.nameAr || 'بدون اسم'}"؟ إذا كانت مرتبطة بطلبات أو عناوين محفوظة سيتم إلغاء تفعيلها فقط للحفاظ على السجل التاريخي.`)) return;
    setZones(zs=>zs.filter(z=>z.id!==id));
    if (!id.startsWith('new-')) setDeletedIds(ids => [...ids, id]);
  }
  function updateCfg(zoneId:string, branchId:string, patch: Partial<BranchCfg>) {
    setZones(zs=>zs.map(z=>{
      if(z.id!==zoneId) return z;
      const has = z.branchConfigs.some(c=>c.branchId===branchId);
      const branchConfigs = has ? z.branchConfigs.map(c=>c.branchId===branchId?{...c,...patch}:c) : [...z.branchConfigs,{branchId,isEnabled:false,deliveryFee:0,minimumOrderAmount:null,estimatedDeliveryMinutes:null,...patch}];
      return {...z, branchConfigs};
    }));
  }
  async function save() {
    setSaving(true); setMsg(null); setErr(null);
    try {
      const res = await fetch('/api/admin/delivery-zones', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ zones, deleteZoneIds: deletedIds }) });
      const data = await res.json().catch(()=>({}));
      if(!res.ok) throw new Error(data.error || 'فشل الحفظ');
      setZones(data.zones || zones);
      setDeletedIds([]);
      setMsg('تم حفظ مناطق التوصيل وإعدادات الفروع بنجاح. المناطق المرتبطة بطلبات/عناوين محفوظة يتم إلغاء تفعيلها بدلاً من حذفها.');
    } catch(e:any) { setErr(e.message || 'حدث خطأ'); }
    finally { setSaving(false); }
  }

  return (
    <div style={{padding:'24px'}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}>
        <div>
          <h1 style={{fontSize:28,fontWeight:800,margin:0}}>مناطق التوصيل ورسوم الفروع</h1>
          <p style={{color:'#64748b',marginTop:6}}>كتالوج مناطق موحد للمطعم، مع تفعيل وسعر وحد أدنى ووقت تقديري مستقل لكل فرع.</p>
        </div>
        <div style={{display:'flex',gap:8}}>
          <button className="admin-btn" onClick={addZone}>+ إضافة منطقة</button>
          <button className="admin-btn admin-btn-primary" onClick={save} disabled={saving}>{saving?'جارٍ الحفظ...':'حفظ التغييرات'}</button>
        </div>
      </div>
      {msg && <div className="admin-flash ok" style={{marginTop:12}}>{msg}</div>}
      {err && <div className="admin-flash err" style={{marginTop:12}}>{err}</div>}
      <div style={{display:'grid',gap:16,marginTop:20}}>
        {zones.map((z, idx) => (
          <div key={z.id} style={{border:'1px solid #e2e8f0',borderRadius:14,padding:16,background:'#fff'}}>
            <div style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'center',flexWrap:'wrap'}}>
              <strong>المنطقة #{idx+1}</strong>
              <div style={{display:'flex',gap:8,alignItems:'center'}}><label style={{display:'flex',gap:8,alignItems:'center'}}><input type="checkbox" checked={z.isActive} onChange={e=>updateZone(z.id,{isActive:e.target.checked})}/> مفعلة في الكتالوج</label><button className="admin-btn" type="button" onClick={()=>deleteZone(z.id)} style={{borderColor:'#fecaca',color:'#b91c1c'}}>حذف/إلغاء تفعيل</button></div>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:10,marginTop:12}}>
              <input className="admin-input" placeholder="الاسم بالعربية" value={z.nameAr||''} onChange={e=>updateZone(z.id,{nameAr:e.target.value})}/>
              <input className="admin-input" placeholder="English name" value={z.nameEn||''} onChange={e=>updateZone(z.id,{nameEn:e.target.value})}/>
              <input className="admin-input" placeholder="المدينة/المحافظة" value={z.cityAr||''} onChange={e=>updateZone(z.id,{cityAr:e.target.value})}/>
              <input className="admin-input" placeholder="City (EN)" value={z.cityEn||''} onChange={e=>updateZone(z.id,{cityEn:e.target.value})}/>
              <input className="admin-input" placeholder="ترتيب العرض" type="number" value={z.sortOrder ?? 0} onChange={e=>updateZone(z.id,{sortOrder:Number(e.target.value||0)})}/>
              <input className="admin-input" placeholder="أسماء بديلة مفصولة بفاصلة" value={(z.aliases||[]).join(', ')} onChange={e=>updateZone(z.id,{aliases:e.target.value.split(',').map(s=>s.trim()).filter(Boolean)})}/>
            </div>
            <div style={{overflowX:'auto',marginTop:14}}>
              <table className="admin-table" style={{minWidth:860}}>
                <thead><tr><th>الفرع</th><th>متاح؟</th><th>رسوم التوصيل</th><th>الحد الأدنى للطلب</th><th>وقت التوصيل (دقيقة)</th></tr></thead>
                <tbody>
                  {branches.map(b=>{
                    const cfg = z.branchConfigs.find(c=>c.branchId===b.id) || {branchId:b.id,isEnabled:false,deliveryFee:0,minimumOrderAmount:null,estimatedDeliveryMinutes:null};
                    return <tr key={b.id}>
                      <td>{b.nameAr}{b.nameEn? <div style={{color:'#64748b',fontSize:12}}>{b.nameEn}</div>:null}</td>
                      <td><input type="checkbox" checked={!!cfg.isEnabled} onChange={e=>updateCfg(z.id,b.id,{isEnabled:e.target.checked})}/></td>
                      <td><input className="admin-input" type="number" min="0" step="0.5" value={cfg.deliveryFee ?? 0} onChange={e=>updateCfg(z.id,b.id,{deliveryFee:e.target.value})}/></td>
                      <td><input className="admin-input" type="number" min="0" step="0.5" value={cfg.minimumOrderAmount ?? ''} onChange={e=>updateCfg(z.id,b.id,{minimumOrderAmount:e.target.value===''?null:e.target.value})}/></td>
                      <td><input className="admin-input" type="number" min="0" step="1" value={cfg.estimatedDeliveryMinutes ?? ''} onChange={e=>updateCfg(z.id,b.id,{estimatedDeliveryMinutes:e.target.value===''?null:e.target.value})}/></td>
                    </tr>;
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
