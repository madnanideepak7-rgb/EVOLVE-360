const $=s=>document.querySelector(s);
const el=(tag,text,props={})=>Object.assign(document.createElement(tag),{textContent:text??"",...props});
const btn=(t,f,p={})=>el("button",t,{onclick:f,...p});
const box=(...c)=>{const s=el("section");s.append(...c);return s};
const iso=(d=new Date())=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,"0")).join("-");
const ACTS=["Discipline & habits","Learning & study","Physical activity","Spiritual practice","Skill development","Personal goals","Journal completed"];
const MOODS=["😞 Very Bad","😠 Angry","😔 Sad","😢 Very Emotional","😐 Normal","🙂 Happy","😄 Very Happy","🏆 Achievement Day"];
let db,view="Today",month=iso().slice(0,7),pos=0;
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const store=(n,m="readonly")=>db.transaction(n,m).objectStore(n);
const days=()=>req(store("days").getAll());
const progress=async()=>await req(store("kv").get("chalisa"))||{read:[],last:0};
const saveProgress=p=>req(store("kv","readwrite").put(p,"chalisa"));

const pages={
async Today(m){
 const all=await days(),today=all.find(d=>d.date===iso());
 let streak=0,d=new Date();if(!today)d.setDate(d.getDate()-1);
 while(all.some(x=>x.date===iso(d))){streak++;d.setDate(d.getDate()-1)}
 const avg=all.length?Math.round(all.reduce((s,x)=>s+x.percent,0)/all.length)+"%":"no data yet";
 m.append(box(el("h2",new Date().toDateString()),el("p",`Recorded days: ${all.length} · Streak: ${streak} · Average completion: ${avg}`)));
 if(today)return m.append(record(today));
 const date=iso(),f=el("form"),note=el("textarea","",{placeholder:"How did your day go overall?",rows:4,maxLength:5000});
 const check=a=>{const l=el("label");l.append(el("input","",{type:"checkbox",name:"act",value:a})," "+a,el("br"));return l};
 const select=(label,opts)=>{const s=el("select","",{required:true});s.append(el("option",label,{value:""}),...opts.map(o=>el("option",o)));return s};
 const mood=select("Choose mood",MOODS),energy=select("Energy (1–5)",[1,2,3,4,5]);
 f.append(...ACTS.map(check),mood," ",energy,note,el("button","Save today’s record"));
 f.onsubmit=async e=>{e.preventDefault();
  if(date!==iso()){alert("The date has changed. Please fill in today’s check-in.");return render()}
  const activities=[...f.querySelectorAll(":checked[name=act]")].map(i=>i.value);
  try{await req(store("days","readwrite").add({id:crypto.randomUUID(),date,time:new Date().toISOString(),mood:mood.value,energy:+energy.value,activities,reflection:note.value,percent:Math.round(activities.length/ACTS.length*100)}));alert("Your daily record has been saved.")}
  catch{alert("Not saved. A record for today may already exist.")}
  render()};
 m.append(box(f));
},
async Calendar(m){
 const all=await days(),[y,mo]=month.split("-").map(Number),detail=el("div");
 const pick=el("input","",{type:"month",value:month,max:iso().slice(0,7),onchange:e=>{month=e.target.value||iso().slice(0,7);render()}});
 const step=n=>{month=iso(new Date(y,mo-1+n,1)).slice(0,7);render()};
 const g=el("div","",{className:"grid"});
 ["Su","Mo","Tu","We","Th","Fr","Sa"].forEach(x=>g.append(el("span",x)));
 for(let i=new Date(y,mo-1,1).getDay();i--;)g.append(el("span"));
 for(let n=1;n<=new Date(y,mo,0).getDate();n++){
  const k=`${month}-${String(n).padStart(2,"0")}`,r=all.find(x=>x.date===k);
  g.append(btn(r?`${n} ${r.percent}%${r.mood.startsWith("🏆")?" 🏆":""}`:n,()=>detail.replaceChildren(r?record(r):el("p","No record for "+k)),{disabled:k>iso(),className:(r?"done ":"")+(k===iso()?"on":"")}));
 }
 m.append(box(btn("‹",()=>step(-1)),pick,btn("›",()=>step(1),{disabled:month>=iso().slice(0,7)}),btn("Today",()=>{month=iso().slice(0,7);render()}),g),detail);
},
async Chalisa(m){
 const p=await progress(),n=p.read.length;
 m.append(box(el("h2","श्री हनुमान चालीसा"),el("p","Shri Hanuman Chalisa"),el("progress","",{max:40,value:n}),el("p",`${n} read · ${40-n} remaining · ${Math.round(n/.4)}%${p.date?" · last read "+p.date:""}`)));
 const go=async i=>{pos=i;await saveProgress({...p,last:i});await render();document.getElementById("v"+i).scrollIntoView()};
 m.append(btn("Start",()=>go(0)),btn("Continue",()=>go(p.last)),btn("Previous",()=>go(Math.max(0,pos-1))),btn("Next",()=>go(Math.min(39,pos+1))),btn("Reset progress",async()=>{if(confirm("Reset reading progress?")){await saveProgress({read:[],last:0});render()}}));
 DOHA.forEach(t=>m.append(box(el("h3","दोहा"),el("p",t,{className:"verse"}))));
 CH.forEach((t,i)=>{const done=p.read.includes(i);m.append(box(el("h3","चौपाई "+(i+1),{id:"v"+i}),el("p",t,{className:"verse"}),btn(done?"Read ✓":"Mark as read",async()=>{pos=i;await saveProgress({read:[...p.read,i],last:i,date:iso()});const y=scrollY;await render();scrollTo(0,y)},{disabled:done})))});
 m.append(box(el("h3","समापन दोहा"),el("p",END,{className:"verse"})));
},
async Backup(m){
 m.append(box(el("p","Records stay only in this browser. Clearing browser data deletes them, so download backups."),
 btn("Download backup",async()=>{const a=el("a","",{download:`evolve360-${iso()}.json`,href:URL.createObjectURL(new Blob([JSON.stringify({app:"evolve360",days:await days(),chalisa:await progress()})],{type:"application/json"}))});a.click()}),
 el("p","Restore (replaces current data):"),el("input","",{type:"file",accept:".json",onchange:async e=>{
  try{const b=JSON.parse(await e.target.files[0].text());
   const ok=d=>/^\d{4}-\d\d-\d\d$/.test(d.date)&&d.date<=iso()&&typeof d.mood==="string"&&Array.isArray(d.activities)&&d.percent>=0&&d.percent<=100;
   if(b.app!=="evolve360"||!b.days.every(ok)||!Array.isArray(b.chalisa.read))throw 0;
   if(!confirm(`Replace all data with ${b.days.length} records?`))return;
   const t=db.transaction(["days","kv"],"readwrite"),s=t.objectStore("days");s.clear();b.days.forEach(d=>s.add(d));t.objectStore("kv").put(b.chalisa,"chalisa");
   t.oncomplete=()=>alert("Restored.");t.onabort=()=>alert("Restore failed. Nothing changed.");
  }catch{alert("That file is not a valid EVOLVE 360 backup.")}}})));
}};
function record(r){return box(el("h3",`${r.date} · ${r.percent}%`),el("p",`${r.mood} · Energy ${r.energy}/5`),el("p",r.activities.join(", ")||"No activities selected"),el("p",r.reflection))}
async function render(){
 $("nav").replaceChildren(...Object.keys(pages).map(k=>btn(k,()=>{view=k;render()},{className:k===view?"on":""})));
 const m=el("main");await pages[view](m);$("main").replaceWith(m);
}
$("#theme").onclick=()=>{const r=document.documentElement;r.dataset.t=localStorage.theme=r.dataset.t==="dark"?"light":"dark"};
const open=indexedDB.open("evolve360",1);
open.onupgradeneeded=()=>{open.result.createObjectStore("days",{keyPath:"date"});open.result.createObjectStore("kv")};
req(open).then(d=>{db=d;render()}).catch(()=>$("main").textContent="Browser storage is unavailable. Try outside private browsing.");
if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js");
