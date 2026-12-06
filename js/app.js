/* Ninewells OT Claim Manager - UI and behaviour. Needs js/time.js and js/storage.js loaded first. */
const MN=["January","February","March","April","May","June","July","August","September","October","November","December"];
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");
const LBL={r:"roster time",i:"actual in time",o:"actual out time",e:"extra hours",x:"work performed",a:"approved by"};
let sheets=store.list(KEY.sheets,"otc_sheets").map(cleanSheet).filter(Boolean);
let profiles=store.list(KEY.profiles,"otc_profiles").filter(p=>p&&p.name);
let cur=null,act=-1,timer=null,pend=null,lastDel=null,tt=null,ny=2026;
const mk=(y,m,p={})=>({id:uid(),name:p.name||"",dept:p.dept||"",epf:p.epf||"",year:y,month:m,rows:Array.from({length:31},blank),upd:Date.now()});
const DEF=[2026,1];   // default month for new sheets

/* ---- rendering ---- */
function setTitle(){document.title="OT-Claim-"+(cur.name.trim().replace(/\s+/g,"-")||"Employee")+"-"+cur.year+"-"+pad(cur.month)}
function fillInfo(){
 $("#f-name").value=cur.name;$("#f-dept").value=cur.dept;$("#f-epf").value=cur.epf;
 $("#f-year").value=cur.year;$("#f-month").value=cur.month;setTitle();
}
function render(){
 fillInfo(); ny=cur.year;
 const n=dim(cur.year,cur.month);
 $("#tb").innerHTML=cur.rows.slice(0,n).map((r,i)=>`<tr data-i="${i}"><td class="d">${pad(i+1)}</td>`+
  ["r","i","o"].map(f=>`<td><input data-f="${f}" value="${esc(r[f])}" autocomplete="off"></td>`).join("")+
  `<td class="w"></td><td><input data-f="e" autocomplete="off"></td>`+
  `<td><input data-f="x" class="L" value="${esc(r.x)}"></td><td><input data-f="a" value="${esc(r.a)}"></td></tr>`).join("");
 [...$("#tb").children].forEach((tr,i)=>tr.querySelectorAll("input").forEach(el=>el.setAttribute("aria-label","Day "+pad(i+1)+" "+LBL[el.dataset.f])));
 for(let i=0;i<n;i++)calcRow(i);
 totals(); setAct(-1); hist();
 const on=$("#nav .on"); if(on)on.scrollIntoView({inline:"center",block:"nearest"});
}
function calcRow(i){
 const tr=$("#tb").children[i],r=cur.rows[i]; if(!tr)return;
 const w=work(r); tr.querySelector(".w").textContent=w==null?"":fmt(w);
 const ei=tr.querySelector('[data-f="e"]');
 if(!r.xm){const x=extra(r);ei.value=x==null?"":fmt(x)}else if(ei!==document.activeElement)ei.value=r.e;
 tr.classList.toggle("do",isDO(r));
 ["i","o"].forEach(f=>{const el=tr.querySelector(`[data-f="${f}"]`);el.classList.toggle("bad",!!r[f].trim()&&tm(r[f])==null)});
 ei.classList.toggle("bad",r.xm&&r.e.trim()!==""&&tm(r.e)==null);
}
function syncRow(i){
 const tr=$("#tb").children[i],r=cur.rows[i];
 ["r","i","o","x","a"].forEach(f=>tr.querySelector(`[data-f="${f}"]`).value=r[f]);
 tr.querySelector('[data-f="e"]').value=r.xm?r.e:""; calcRow(i);
}
function totals(){const [w,e]=sums(cur);$("#tw").textContent=fmt(w);$("#te").textContent=fmt(e)}
function setAct(i){
 act=i; [...$("#tb").children].forEach((tr,k)=>tr.classList.toggle("act",k===i));
 $("#selinfo").innerHTML=i<0?"Tap a day in the sheet, then choose a duty.":"Applying to <b>day "+pad(i+1)+"</b>. It moves to the next day after each duty.";
}
function nav(){
 const has=m=>sheets.some(x=>x.year===ny&&x.month===m);
 $("#nav").innerHTML='<div class="yr"><button data-y="-1" aria-label="Previous year">\u2039</button><b>'+ny+'</b><button data-y="1" aria-label="Next year">\u203a</button></div>'+
  MN.map((n,i)=>`<button class="m ${has(i+1)?"has":""} ${cur.year===ny&&cur.month===i+1?"on":""}" data-m="${i+1}">${n.slice(0,3)}</button>`).join("");
}
function hist(){
 nav();
 const list=[...sheets].sort((a,b)=>(b.year*12+b.month)-(a.year*12+a.month)||b.upd-a.upd);
 $("#hist").innerHTML=list.length?list.map(s=>{const [w,e]=sums(s);
  return `<div class="it ${s.id===cur.id?"on":""}" data-id="${s.id}"><b>${s.year} ${MN[s.month-1]}</b><span>${esc(s.name)||"No name yet"}</span><span>Worked ${fmt(w)}, extra ${fmt(e)}</span><div>${pend===s.id?'<button class="dng" data-a="yes">Yes, delete</button><button data-a="no">Keep it</button>':'<button data-a="dup">Duplicate</button><button data-a="del">Delete</button>'}</div></div>`}).join(""):"<p>No saved sheets yet. Start typing to save one.</p>";
}

/* ---- persistence (autosave) ---- */
function doSave(){
 clearTimeout(timer);timer=null;
 cur.upd=Date.now();
 const k=sheets.findIndex(x=>x.id===cur.id); if(k<0)sheets.push(cur);else sheets[k]=cur;
 store.set(KEY.sheets,sheets);
 const nm=cur.name.trim();
 if(nm){
  let p=profiles.find(x=>x.name.toLowerCase()===nm.toLowerCase());
  if(!p){p={name:nm};profiles.push(p)}
  p.name=nm;p.dept=cur.dept;p.epf=cur.epf; store.set(KEY.profiles,profiles);
  $("#plist").innerHTML=profiles.map(x=>`<option value="${esc(x.name)}">`).join("");
 }
 $("#stat").textContent="Saved "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
 hist();
}
function save(){$("#stat").textContent="Saving\u2026";clearTimeout(timer);timer=setTimeout(doSave,250)}
function open(s){pend=null;document.body.classList.remove("side-open");if(timer)doSave();cur=s;render()}

/* ---- table events ---- */
const tb=$("#tb");
tb.addEventListener("input",e=>{
 const t=e.target,f=t.dataset.f; if(!f)return;
 const i=+t.closest("tr").dataset.i,r=cur.rows[i];
 r[f]=t.value; if(f==="e")r.xm=t.value.trim()!=="";
 calcRow(i);totals();save();
});
tb.addEventListener("change",e=>{
 const t=e.target,f=t.dataset.f; if(!f)return;
 const i=+t.closest("tr").dataset.i,r=cur.rows[i];
 if(f==="i"||f==="o"||f==="e"){
  const x=rost(r);let ref=null;
  if(f==="i")ref=x?x.s:null;
  else if(f==="o")ref=x?x.e:(tm(r.i)!=null?(tm(r.i)+720)%1440:null);
  r[f]=normT(t.value,ref);t.value=r[f];if(f==="e")r.xm=r[f]!=="";
 }
 if(f==="r"){
  r.r=t.value.trim().toUpperCase();t.value=r.r;
  if(isDO(r)){r.i=r.o="";r.e="";r.xm=false}
  else{const m=/^(\d{1,2})(?::(\d{2}))?\s*-/.exec(r.r);if(m&&!r.i)r.i=pad(+m[1])+":"+(m[2]||"00")}
  syncRow(i);
 }
 calcRow(i);totals();save();
});
tb.addEventListener("focusin",e=>{const tr=e.target.closest("tr");if(tr)setAct(+tr.dataset.i)});
tb.addEventListener("keydown",e=>{
 const t=e.target,k=e.key; if(!t.dataset.f||!["Enter","ArrowDown","ArrowUp"].includes(k))return;
 e.preventDefault();
 const tr=t.closest("tr"),n=k==="ArrowUp"?tr.previousElementSibling:tr.nextElementSibling;
 const x=n&&n.querySelector(`[data-f="${t.dataset.f}"]`); if(x){x.focus();x.select()}
});

/* ---- duty presets (apply, then move to next day) ---- */
document.querySelectorAll(".chip").forEach(b=>b.addEventListener("click",()=>{
 if(act<0){toast("Tap a day in the sheet first, then choose a duty.");return}
 const r=cur.rows[act],p=b.dataset.p,i=act;
 if(p==="DO")Object.assign(r,{r:"DO",i:"",o:"",e:"",xm:false});
 else{r.r=p;r.xm=false;const m=/^(\d{1,2})/.exec(p);r.i=pad(+m[1])+":00"}
 syncRow(i);totals();save();
 if(i+1<dim(cur.year,cur.month)){setAct(i+1);$("#tb").children[i+1].scrollIntoView({block:"nearest"})}
}));

/* ---- header fields ---- */
[["name","#f-name"],["dept","#f-dept"],["epf","#f-epf"]].forEach(([k,s])=>$(s).addEventListener("input",e=>{cur[k]=e.target.value;setTitle();save()}));
$("#f-name").addEventListener("change",e=>{
 const p=profiles.find(x=>x.name.toLowerCase()===e.target.value.trim().toLowerCase());
 if(p){cur.name=p.name;cur.dept=p.dept||cur.dept;cur.epf=p.epf||cur.epf;fillInfo();save()}
});
$("#f-month").innerHTML=MN.map((m,i)=>`<option value="${i+1}">${pad(i+1)} - ${m}</option>`).join("");
$("#f-month").addEventListener("change",e=>{cur.month=+e.target.value;render();save()});
$("#f-year").addEventListener("change",e=>{
 const y=Math.min(2100,Math.max(2000,parseInt(e.target.value)||cur.year));cur.year=y;render();save();
});

/* ---- month navigation ---- */
$("#nav").addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;
 if(b.dataset.y){ny+=+b.dataset.y;nav();return}
 const m=+b.dataset.m,c=sheets.filter(x=>x.year===ny&&x.month===m);
 open(c.find(x=>x.name===cur.name)||c[0]||mk(ny,m,cur));
});

/* ---- sheet history ---- */
$("#new").addEventListener("click",()=>{
 if(timer)doSave();
 const s=mk(DEF[0],DEF[1],cur);
 sheets.push(s);store.set(KEY.sheets,sheets);open(s);
});
$("#hist").addEventListener("click",e=>{
 const it=e.target.closest(".it"); if(!it)return;
 const s=sheets.find(x=>x.id===it.dataset.id),a=e.target.dataset.a; if(!s)return;
 if(a==="dup"){
  if(timer)doSave();
  const c=JSON.parse(JSON.stringify(s));c.id=uid();c.upd=Date.now();
  sheets.push(c);store.set(KEY.sheets,sheets);open(c);
 }else if(a==="del"){pend=s.id;hist();
 }else if(a==="no"){pend=null;hist();
 }else if(a==="yes"){
  pend=null;clearTimeout(timer);timer=null;
  lastDel=s;sheets=sheets.filter(x=>x.id!==s.id);store.set(KEY.sheets,sheets);
  if(cur.id===s.id){cur=sheets[0]||mk(DEF[0],DEF[1],s);render()}else hist();
  toast("Deleted the "+s.year+" "+MN[s.month-1]+" sheet","Undo",()=>{sheets.push(lastDel);store.set(KEY.sheets,sheets);open(lastDel)});
 }else open(s);
});

/* ---- mobile drawer, A4 preview, print ---- */
$("#hbtn").addEventListener("click",()=>document.body.classList.toggle("side-open"));
$("#bk").addEventListener("click",()=>document.body.classList.remove("side-open"));
function fit(){
 const pv=document.body.classList.contains("pv");
 $("#sheet").style.zoom=pv?Math.min(1,(document.documentElement.clientWidth-20)/794):"";
}
$("#pvbtn").addEventListener("click",()=>{
 const pv=document.body.classList.toggle("pv");
 $("#pvbtn").textContent=pv?"Edit sheet":"A4 preview";fit();scrollTo(0,0);
});
addEventListener("resize",fit);
addEventListener("beforeprint",()=>{$("#sheet").style.zoom=""});
addEventListener("afterprint",fit);
$("#print").addEventListener("click",()=>{if(timer)doSave();window.print()});
addEventListener("beforeunload",()=>{if(timer)doSave()});

function toast(msg,label,fn){
 const t=$("#toast");t.innerHTML=esc(msg)+(label?' <button id="tact">'+label+'</button>':"");
 t.classList.add("on");clearTimeout(tt);tt=setTimeout(()=>t.classList.remove("on"),6000);
 if(label)$("#tact").onclick=()=>{fn();t.classList.remove("on")};
}

/* ---- backup / restore ---- */
function exportBackup(){
 if(timer)doSave();
 const data=JSON.stringify({app:"ninewells-ot",version:1,exported:new Date().toISOString(),sheets,profiles},null,1);
 const a=document.createElement("a");
 a.href=URL.createObjectURL(new Blob([data],{type:"application/json"}));
 a.download="ninewells-ot-backup-"+new Date().toISOString().slice(0,10)+".json";
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 toast("Backup downloaded ("+sheets.length+" sheets).");
}
function importBackup(text){
 const d=JSON.parse(text),list=Array.isArray(d)?d:d.sheets;
 if(!Array.isArray(list))throw new Error("Not a backup file");
 let added=0;
 list.map(cleanSheet).filter(Boolean).forEach(s=>{if(!sheets.some(x=>x.id===s.id)){sheets.push(s);added++}});
 ((d&&d.profiles)||[]).forEach(p=>{
  if(p&&p.name&&!profiles.some(x=>x.name.toLowerCase()===String(p.name).toLowerCase()))
   profiles.push({name:String(p.name),dept:String(p.dept||""),epf:String(p.epf||"")});
 });
 store.set(KEY.sheets,sheets);store.set(KEY.profiles,profiles);
 $("#plist").innerHTML=profiles.map(x=>`<option value="${esc(x.name)}">`).join("");
 hist();return added;
}
$("#exp").addEventListener("click",exportBackup);
$("#imp").addEventListener("click",()=>$("#impf").click());
$("#impf").addEventListener("change",e=>{
 const f=e.target.files[0];if(!f)return;
 const rd=new FileReader();
 rd.onload=()=>{try{const n=importBackup(rd.result);toast(n?"Restored "+n+" sheet"+(n>1?"s":"")+".":"Nothing new to restore. Those sheets are already here.")}
  catch(err){toast("That file is not a valid backup.")}};
 rd.readAsText(f);e.target.value="";
});
addEventListener("keydown",e=>{if(e.key==="Escape")document.body.classList.remove("side-open")});

/* ---- start ---- */
if(sheets.length){cur=[...sheets].sort((a,b)=>b.upd-a.upd)[0]}
else{cur=mk(DEF[0],DEF[1])}
$("#plist").innerHTML=profiles.map(x=>`<option value="${esc(x.name)}">`).join("");
render();
