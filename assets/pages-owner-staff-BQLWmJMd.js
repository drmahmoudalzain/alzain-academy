import"./modulepreload-polyfill-B5Qt9EMX.js";import{b as $,a as n,e as l,c as L,i as b}from"./portal-x61dvrTU.js";import{s as f}from"./identity-rules-o2LbfFOJ.js";import"./base-CLcZMpw2.js";import"./first-visit-BDQ6DJqx.js";import"https://esm.sh/@supabase/supabase-js@2";const a=t=>document.getElementById(t);let o=[],c=new Map,u="all";const w={teacher:{label:"أستاذ",badge:"ou-badge--teacher"},assistant:{label:"مساعد",badge:"ou-badge--assistant"}};function g(t,r,e="users"){return`<div class="od-empty" role="status">
    <span class="od-empty-icon">${b(e)}</span>
    <h3>${l(t)}</h3>
    <p>${l(r)}</p>
  </div>`}function d(t,r,e,s){return`<div class="os-stat os-stat--${s}">
    <span class="os-stat-icon">${b(e)}</span>
    <span class="os-stat-body">
      <span class="os-stat-value">${n(r)}</span>
      <span class="os-stat-label">${l(t)}</span>
    </span>
  </div>`}function _(){const t=o.filter(s=>s.role==="teacher").length,r=o.filter(s=>s.role==="assistant").length,e=o.filter(s=>s.is_active).length;a("osSummary").innerHTML=[d("إجمالي الفريق",o.length,"users","navy"),d("الأساتذة",t,"users","gold"),d("المساعدون",r,"shield","green"),d("الحسابات النشطة",e,"checks","green")].join(""),a("osIntro").textContent=o.length?`${n(o.length)} عضواً في الفريق: ${n(t)} أستاذاً و${n(r)} مساعداً.`:"الأساتذة والمساعدون الإداريون في المنصة."}function S(t){return`<div class="od-table-wrap os-table-wrap">
    <table class="od-table os-table">
      <thead><tr><th>الموظف</th><th>البريد</th><th>الدور</th><th>الحالة</th><th>المقررات</th><th>تاريخ الإنشاء</th></tr></thead>
      <tbody>${t.map(e=>{const s=w[e.role]||{label:e.role||"—",badge:""},i=!!e.is_active,p=c.get(e.id)||[],v=p.filter(y=>!y.archived).length;return`<tr>
      <td data-label="الموظف">
        <div class="os-person">
          <strong>${l(e.name||"—")}</strong>
          <span class="os-person-id" dir="ltr">${l(e.platform_id||"—")}</span>
        </div>
      </td>
      <td data-label="البريد" dir="ltr" class="os-ltr">${l(e.email||"—")}</td>
      <td data-label="الدور"><span class="ou-badge ${s.badge}">${l(s.label)}</span></td>
      <td data-label="الحالة"><span class="ou-badge ${i?"ou-badge--ok":"ou-badge--off"}">${i?"نشط":"معطل"}</span></td>
      <td data-label="المقررات">
        <span class="os-course-count">${n(p.length)}</span>
        <span class="os-muted">(${n(v)} نشط)</span>
      </td>
      <td data-label="تاريخ الإنشاء" class="os-date">${e.created_at?L(e.created_at):"—"}</td>
    </tr>`}).join("")}</tbody>
    </table>
  </div>`}function h(){const t=a("osSearch").value.trim().toLowerCase(),r=a("osActiveOnly").checked;document.querySelectorAll(".os-role-tab").forEach(s=>{const i=s.dataset.role===u;s.classList.toggle("is-active",i),s.setAttribute("aria-pressed",String(i))});const e=o.filter(s=>!(u!=="all"&&s.role!==u||r&&!s.is_active||t&&!`${s.name||""} ${s.email||""} ${s.platform_id||""}`.toLowerCase().includes(t)));a("osTable").innerHTML=e.length?S(e):g("لا توجد نتائج","جرّب تغيير البحث أو التصفية.","users"),a("osCount").textContent=`${n(e.length)} / ${n(o.length)}`}function C(t){a("osSummary").innerHTML="",a("osTable").innerHTML=g("تعذّر تحميل الموظفين",t||"خطأ غير معروف","users"),a("osCount").textContent="—"}async function m(){a("osSummary").innerHTML=Array.from({length:4},()=>'<div class="od-skeleton os-skeleton-stat" aria-hidden="true"></div>').join(""),a("osTable").innerHTML='<div class="od-skeleton od-skeleton-row" aria-hidden="true"></div>'.repeat(5),a("osCount").textContent="—";try{const[t,r]=await Promise.all([f.from("users").select("id, name, email, role, is_active, platform_id, created_at").in("role",["teacher","assistant"]).order("name"),f.from("courses").select("id, teacher_id, archived")]);if(t.error)throw t.error;o=Array.isArray(t.data)?t.data:[],o.sort((e,s)=>e.role!==s.role?e.role==="teacher"?-1:1:String(e.name||"").localeCompare(String(s.name||""),"ar")),c=new Map;for(const e of r.data||[])c.has(e.teacher_id)||c.set(e.teacher_id,[]),c.get(e.teacher_id).push(e);_(),h()}catch(t){C((t==null?void 0:t.message)||String(t))}}function k(){a("osSearch").addEventListener("input",h),a("osActiveOnly").addEventListener("change",h),a("osRoleTabs").addEventListener("click",t=>{const r=t.target.closest("button[data-role]");r&&(u=r.dataset.role,h())}),a("osRefresh").addEventListener("click",async()=>{const t=a("osRefresh");if(!t.disabled){t.disabled=!0,t.classList.add("is-loading");try{await m()}finally{t.disabled=!1,t.classList.remove("is-loading")}}})}$({portal:"owner",title:"الموظفون",render:async()=>{k(),await m()}});
