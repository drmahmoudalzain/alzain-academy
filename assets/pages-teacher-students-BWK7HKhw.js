import"./modulepreload-polyfill-B5Qt9EMX.js";import{b as M,e as s,a as $}from"./portal-YvBeRFhN.js";import{s as o}from"./identity-rules-o2LbfFOJ.js";import{$ as n,e as a}from"./common-DvxxMj6m.js";import{i as f}from"./loaders-CnjR2xQi.js";import"./base-CLcZMpw2.js";import"./first-visit-BDQ6DJqx.js";import"https://esm.sh/@supabase/supabase-js@2";M({portal:"teacher",title:"طلابي",render:async({profile:r})=>{const c=r==null?void 0:r.id,e=n("tsTable");if(e.innerHTML=f("skeleton-cards",{},'<div class="td-skeleton td-skeleton-row"></div>'.repeat(5)),!c){e.innerHTML=a("تعذّر تحديد المستخدم","","users");return}const{data:u}=await o.from("courses").select("id, title, code").eq("teacher_id",c),m=(u||[]).map(t=>t.id);if(!m.length){e.innerHTML=a("لا توجد مقررات","لا يوجد طلاب.","users"),n("tsCount").textContent="0";return}const _=new Map((u||[]).map(t=>[t.id,t])),{data:l,error:p}=await o.from("enrollments").select("course_id, student_id, status").in("course_id",m);if(p){e.innerHTML=a("تعذّر تحميل الطلاب",p.message||"","users"),n("tsCount").textContent="—";return}const i=[...new Set((l||[]).map(t=>t.student_id))],{data:v}=await o.from("users").select("id, name, email, university_id, is_active, track, level").in("id",i.length?i:[0]),w=new Map((v||[]).map(t=>[t.id,t])),h=(l||[]).map(t=>{const d=w.get(t.student_id)||{},b=_.get(t.course_id)||{};return`<tr>
        <td>${s(d.name||"—")}</td>
        <td>${s(d.email||"—")}</td>
        <td>${s(d.university_id||"—")}</td>
        <td>${s(b.code||"—")} — ${s(b.title||"—")}</td>
        <td>${t.status==="active"?"نشط":t.status||"—"}</td>
      </tr>`}).join("");e.innerHTML=h?`<div class="td-table-wrap"><table class="td-table">
          <thead><tr><th>الاسم</th><th>البريد</th><th>الرقم الجامعي</th><th>المقرر</th><th>الحالة</th></tr></thead>
          <tbody>${h}</tbody>
        </table></div>`:a("لا يوجد طلاب","لا يوجد طلاب مسجّلون.","users"),n("tsCount").textContent=`${$(i.length)}`}});
