import"./modulepreload-polyfill-B5Qt9EMX.js";import{b as L,o as N,e as a}from"./portal-x61dvrTU.js";import{s as R}from"./identity-rules-o2LbfFOJ.js";import{c as v}from"./api-_d5_bVYA.js";import"./base-CLcZMpw2.js";import"./first-visit-BDQ6DJqx.js";import"https://esm.sh/@supabase/supabase-js@2";const y=Object.freeze(["originality","methodology","documentation","analysis","writing"]),T=Object.freeze({accept:3,minor:2,major:1,reject:0});function z(u){if(!u||typeof u!="object"||Array.isArray(u))return"scores must be an object";const f=Object.keys(u);if(f.length!==y.length||!y.every(p=>f.includes(p)))return"scores must contain exactly five axes";for(const p of y){const b=u[p];if(typeof b!="number"||!Number.isFinite(b))return`${p} must be numeric`;if(b<0||b>10)return`${p} must be between 0 and 10`}return null}const x={originality:"الأصالة والإضافة",methodology:"الإشكالية والمنهجية",documentation:"التوثيق والدقة",analysis:"التحليل والتطبيق",writing:"الصياغة والتنظيم"},M={accept:"قبول دون تعديل",minor:"قبول بتعديلات طفيفة",major:"قبول بتعديلات جوهرية (إعادة عرض للمحكّمين)",reject:"عدم القبول"};L({portals:["owner","teacher"],title:"النشر العلمي",render:async({portal:u})=>{const f=document.getElementById("content"),p=u==="owner",b=u==="owner"||u==="teacher",m=(n,s="info")=>{let o=document.getElementById("pubToasts");o||(o=document.createElement("div"),o.id="pubToasts",o.className="lib-toasts",o.setAttribute("aria-live","polite"),f.appendChild(o));const r=document.createElement("div");r.className=`lib-toast ${s}`,r.innerHTML=`<span>${a(n)}</span>`,o.appendChild(r),setTimeout(()=>{r.classList.add("hide"),setTimeout(()=>r.remove(),320)},2800)};function S(){var s;(s=document.getElementById("libReviewSection"))==null||s.remove();const n=document.createElement("section");return n.id="libReviewSection",n.className="library-page",n.innerHTML="<div data-owner-review></div><div data-reviewer-review></div>",f.appendChild(n),N(()=>n.remove()),n}async function k(n){const[s,o]=await Promise.all([v("management_publication_review_queue"),v("management_publication_reviewer_candidates")]);if(!s.ok||!o.ok){m(s.error||o.error||"تعذّر تحميل طابور المراجعة","error");return}const r=o.data||[],w=i=>r.map(t=>`<option value="${a(t.id)}"${String(t.id)===String(i)?" selected":""}>${a(t.name)} — ${a(t.academic_rank||t.position||"—")}</option>`).join("");n.innerHTML=`<section class="lib-review-panel">
        <h2>تعيين محكّمي النشر</h2>
        <p>تُسجَّل نسخة بلا أسماء أو عناوين أو مراجع تكشف الهوية قبل التعيين. مهلة البت ستة أشهر، ومهلة التعديل شهر واحد.</p>
        <div data-review-queue></div>
      </section>`;const d=n.querySelector("[data-review-queue]"),c=s.data||[];d.innerHTML=c.length?c.map(i=>{var t,l,e,_,g,h,$;return`<div class="lib-review-row">
                <div>
                  <strong>${a(i.title)}</strong>
                  <div>${a(i.status||"—")} · ${a(i.decision_deadline_at||"—")} · ${a(i.final_status||"")}</div>
                </div>
                <form data-anon-form data-pub="${a(i.id)}">
                  <input type="text" name="file" value="${a(i.anonymized_file||"")}" placeholder="مسار النسخة المخفية الهوية" required />
                  <button type="submit">حفظ النسخة</button>
                </form>
                <form data-assign-form data-pub="${a(i.id)}">
                  <select name="reviewer1" required>${w((t=r[0])==null?void 0:t.id)}</select>
                  <input type="text" name="rank1" value="${a(((l=r[0])==null?void 0:l.academic_rank)||"")}" placeholder="الرتبة العلمية" required />
                  <input type="text" name="specialization1" value="${a(((e=r[0])==null?void 0:e.specialization)||"")}" placeholder="الاختصاص" required />
                  <select name="reviewer2" required>${w(((_=r[1])==null?void 0:_.id)??((g=r[0])==null?void 0:g.id))}</select>
                  <input type="text" name="rank2" value="${a(((h=r[1])==null?void 0:h.academic_rank)||"")}" placeholder="الرتبة العلمية" required />
                  <input type="text" name="specialization2" value="${a((($=r[1])==null?void 0:$.specialization)||"")}" placeholder="الاختصاص" required />
                  <button type="submit">تعيين محكّمين</button>
                </form>
              </div>`}).join(""):"<p>لا توجد بحوث بانتظار التعيين.</p>",d.addEventListener("submit",async i=>{i.preventDefault();const t=i.target,l=Number(t.dataset.pub);try{if(t.matches("[data-anon-form]")){const e=await v("management_set_publication_anonymized_file",{p_publication_id:l,p_file:t.elements.file.value.trim()});if(!e.ok)throw new Error(e.error);m("تم حفظ النسخة المخفية","success"),await k(n);return}if(t.matches("[data-assign-form]")){const e=[["reviewer1","rank1","specialization1"],["reviewer2","rank2","specialization2"]];for(const[g,h,$]of e){const q=await v("management_set_publication_reviewer_credentials",{p_reviewer_id:Number(t.elements[g].value),p_academic_rank:t.elements[h].value.trim(),p_specialization:t.elements[$].value.trim()});if(!q.ok)throw new Error(q.error)}const _=await v("management_assign_publication_reviewers",{p_publication_id:l,p_reviewer1:Number(t.elements.reviewer1.value),p_reviewer2:Number(t.elements.reviewer2.value)});if(!_.ok)throw new Error(_.error);m("تم تعيين المحكّمين","success"),await k(n)}}catch(e){m(e.message||"تعذّر إكمال الطلب","error")}})}async function E(n){var w;const s=await v("reviewer_publication_assignments");if(!s.ok){m(s.error||"تعذّر تحميل مهام التحكيم","error");return}n.innerHTML=`<section class="lib-review-panel">
        <h2>أوراق مُسندة للمراجعة</h2>
        <p>تظهر الأوراق بلا أسماء أو عناوين تكشف الباحث. التوصية إلزامية، والملاحظات تحريرية سرية.</p>
        <div data-review-packets></div>
      </section>`;const o=n.querySelector("[data-review-packets]"),r=s.data||[];if(!r.length){o.innerHTML="<p>لا توجد أوراق مُسندة إليك.</p>";return}for(const d of r){const c=await v("reviewer_publication_blob",{p_publication_id:d.publication_id});if(!c.ok){m(c.error||"تعذّر تحميل الحزمة المخفية","error");continue}const i=c.data||{};let t=null;if(i.file){const e=await R.storage.from("library").createSignedUrl(String(i.file),300);e.error||(t=(w=e.data)==null?void 0:w.signedUrl)}const l=document.createElement("article");l.innerHTML=`<div class="lib-review-row">
          <div>
            <h3>${a(i.title||"بحث بلا عنوان")}</h3>
            <p>${a(i.abstract_ar||"")}</p>
            <p dir="ltr">${a(i.abstract_en||"")}</p>
            ${t?`<a href="${a(t)}" target="_blank" rel="noopener">ملف البحث المخفي الهوية</a>`:"<span>الملف غير متاح</span>"}
          </div>
          <form data-decision-form data-pub="${a(d.publication_id)}">
            ${y.map(e=>`<label>${a(x[e])} <input type="number" name="${e}" min="0" max="10" step="0.5" required /></label>`).join("")}
            <label>التوصية
              <select name="recommendation" required>
                ${Object.keys(T).map(e=>`<option value="${e}">${a(M[e])}</option>`).join("")}
              </select>
            </label>
            <label>ملاحظات تحريرية (سرية)<textarea name="notes"></textarea></label>
            <button type="submit"${d.decided?" disabled":""}>${d.decided?"تم تسجيل القرار":"تسجيل القرار"}</button>
          </form>
        </div>`,o.appendChild(l)}o.addEventListener("submit",async d=>{var l;const c=d.target.closest("[data-decision-form]");if(!c)return;d.preventDefault();const i={};for(const e of y)i[e]=Number(c.elements[e].value);const t=z(i);if(t){m(t,"warning");return}try{const e=await v("reviewer_record_publication_decision",{p_publication_id:Number(c.dataset.pub),p_scores:i,p_recommendation:c.elements.recommendation.value,p_notes:c.elements.notes.value.trim()||null});if(!e.ok)throw new Error(e.error);m((l=e.data)!=null&&l.status?`تم تسجيل القرار: ${e.data.status}`:"تم تسجيل القرار","success"),await E(n)}catch(e){m(e.message||"تعذّر تسجيل القرار","error")}})}async function j(){if(!p&&!b)return;const n=S();p&&await k(n.querySelector("[data-owner-review]")),b&&await E(n.querySelector("[data-reviewer-review]"))}await j()}});
