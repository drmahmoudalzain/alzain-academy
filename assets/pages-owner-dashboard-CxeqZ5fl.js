import"./modulepreload-polyfill-B5Qt9EMX.js";import{b as k,a as u,e as n,i as d,r as H,f as S}from"./portal-x61dvrTU.js";import{s as v}from"./identity-rules-o2LbfFOJ.js";import{p}from"./base-CLcZMpw2.js";import{r as T}from"./loaders-CnjR2xQi.js";import"./first-visit-BDQ6DJqx.js";import"https://esm.sh/@supabase/supabase-js@2";const l=s=>document.getElementById(s),A=[{key:"students",label:"إجمالي الطلاب",ico:"users",href:"pages/owner/students.html"},{key:"courses",label:"المقررات النشطة",ico:"courses",href:"pages/owner/courses.html"},{key:"lectures",label:"المحاضرات",ico:"lectures",href:"pages/owner/lectures.html"},{key:"assessments",label:"الاختبارات والواجبات",ico:"exams",href:"pages/owner/report.html"}],x=[{label:"إضافة مستخدم",desc:"إنشاء حساب طالب أو أستاذ جديد",ico:"plus",href:"pages/owner/users.html?new=1"},{label:"إنشاء مقرر",desc:"بدء مقرر جديد وربطه بالمسار",ico:"courses",href:"pages/owner/courses.html?new=1"},{label:"التقرير الشامل",desc:"مراجعة أرقام المنصة ونتائجها",ico:"grades",href:"pages/owner/report.html"},{label:"دليل المستخدم",desc:"طريقة الاستخدام وإدارة البوابات",ico:"file",href:"guide.html"},{label:"الإعدادات",desc:"الصلاحيات والتفضيلات العامة",ico:"settings",href:"pages/owner/settings.html",wide:!0}];function f(s,e){return Array.from({length:e},()=>`<div class="od-skeleton od-skeleton-${s}" aria-hidden="true"></div>`).join("")}async function i(s,e=[]){let a=v.from(s).select("id",{count:"exact",head:!0});for(const t of e)t.op==="in"?a=a.in(t.column,t.value):a=a.eq(t.column,t.value);const{count:m,error:r}=await a;if(r)throw r;return Number(m||0)}async function N(){const{data:s,error:e}=await v.from("notifications").select("id, title, body, created_at").order("created_at",{ascending:!1}).limit(4);if(e)throw e;return Array.isArray(s)?s:[]}function L(s,e){const a=e===null?"—":u(e),m=`${s.label}: ${e===null?"بيانات غير متاحة":a}`;return`<a class="ui-hero-stat" href="${n(p(s.href))}" aria-label="${n(m)}">
    <span class="ui-stat-icon">${d(s.ico)}</span>
    <span class="ui-stat-value">${n(a)}</span>
    <span class="ui-stat-label">${n(s.label)}</span>
  </a>`}function $(s,e,a){return`<div class="ui-stat">
    <span class="ui-stat-icon">${d(a)}</span>
    <span class="ui-stat-body">
      <span class="ui-stat-value">${n(e===null?"—":u(e))}</span>
      <span class="ui-stat-label">${n(s)}</span>
    </span>
  </div>`}function M(s){return`<a class="od-action${s.wide?" od-action--wide":""}" href="${n(p(s.href))}">
    <span class="od-action-icon">${d(s.ico)}</span>
    <span class="od-action-body">
      <span class="od-action-label">${n(s.label)}</span>
      ${s.desc?`<span class="od-action-desc">${n(s.desc)}</span>`:""}
    </span>
  </a>`}function j(s){const e=p("pages/notifications.html"),a=s.created_at?`${H(s.created_at)} · ${S(s.created_at)}`:"بدون تاريخ";return`<a class="od-activity" href="${n(e)}">
    <span class="od-activity-icon">${d("bell")}</span>
    <span class="od-activity-body">
      <span class="od-activity-title">${n(s.title||"إشعار")}</span>
      ${s.body?`<span class="od-activity-text">${n(s.body)}</span>`:""}
      <span class="od-activity-time">${d("clock")}<span>${n(a)}</span></span>
    </span>
  </a>`}function b(s,e,a){return`<div class="od-empty" role="status">
    <span class="od-empty-icon">${d(a)}</span>
    <h3>${n(s)}</h3>
    <p>${n(e)}</p>
  </div>`}k({portal:"owner",title:"لوحة التحكم",render:async({profile:s})=>{l("odAllNotifications").href=p("pages/notifications.html"),l("odGreeting").textContent=`أهلاً بك، ${String((s==null?void 0:s.name)||"").trim().split(/\s+/)[0]||"أستاذي"}`,l("odStats").innerHTML=f("stat",4),l("odSecondary").innerHTML=f("mini",2),l("odActivity").innerHTML=f("row",3),l("odActions").innerHTML=x.map(M).join("");const e={students:i("users",[{column:"role",value:"student"}]),activeStudents:i("users",[{column:"role",value:"student"},{column:"is_active",value:!0}]),courses:i("courses",[{column:"archived",value:!1}]),lectures:i("lectures"),exams:i("exams"),assignments:i("assignments"),teachers:i("users",[{column:"role",value:"teacher"}]),assistants:i("users",[{column:"role",value:"assistant"}]),notifications:N()},a=Object.keys(e),m=await T("circular",{title:"جارٍ التحميل"},()=>Promise.allSettled(a.map(c=>e[c]))),r=Object.fromEntries(a.map((c,w)=>[c,m[w]])),t=c=>r[c].status==="fulfilled"?r[c].value:null,o={students:t("students"),courses:t("courses"),lectures:t("lectures"),assessments:t("exams")===null||t("assignments")===null?null:Number(t("exams"))+Number(t("assignments"))},g=t("teachers")===null||t("assistants")===null?null:Number(t("teachers"))+Number(t("assistants"));l("odStats").innerHTML=A.map(c=>L(c,o[c.key])).join(""),l("odSecondary").innerHTML=$("الطلاب النشطون",t("activeStudents"),"checks")+$("الأساتذة والمساعدون",g,"users");const h=[o.students===null?null:`${u(o.students)} طالباً`,o.courses===null?null:`${u(o.courses)} مقرراً نشطاً`,o.lectures===null?null:`${u(o.lectures)} محاضرة`,o.assessments===null?null:`${u(o.assessments)} اختباراً وواجباً`].filter(Boolean);if(l("odIntro").textContent=h.length?`نظرة عامة على البوابات الأربع: ${h.join(" · ")}.`:"تعذّر تحميل الإحصاءات من قاعدة البيانات. تحقّق من الاتصال ثم أعد المحاولة.",r.notifications.status!=="fulfilled"){l("odActivity").innerHTML=b("تعذّر تحميل النشاطات","لم نتمكن من قراءة الإشعارات الآن.","bell");return}const y=r.notifications.value||[];l("odActivity").innerHTML=y.length?y.map(j).join(""):b("لا توجد نشاطات حديثة","ستظهر هنا آخر الإشعارات المسجلة في المنصة.","bell")}});
