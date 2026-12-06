/* Time engine: pure functions, no DOM. Tested with: node tests/time.test.js */
const pad=n=>String(n).padStart(2,"0");
const dim=(y,m)=>new Date(y,m,0).getDate();   // days in month (m is 1-12)

const tm=s=>{const m=/^(\d{1,2}):(\d{2})$/.exec((s||"").trim());return m&&+m[1]<24&&+m[2]<60?+m[1]*60+ +m[2]:null};
const fmt=m=>pad(Math.floor(m/60))+":"+pad(m%60);
const isDO=r=>/^d[./]?o\.?$/i.test((r.r||"").trim());
function work(r){
 if(isDO(r))return null;
 const a=tm(r.i),b=tm(r.o); if(a==null||b==null)return null;
 let d=b-a; if(d<0)d+=1440;           // past midnight: add 24h
 return d;
}
function rost(r){
 const m=/^(\d{1,2})(?::(\d{2}))?\s*-\s*(\d{1,2})(?::(\d{2}))?$/.exec((r.r||"").trim()); if(!m)return null;
 return {s:(+m[1]%24)*60+(+m[2]||0),e:(+m[3]%24)*60+(+m[4]||0)};
}
function rdur(r){const x=rost(r);if(!x)return null;let d=x.e-x.s;if(d<=0)d+=1440;return d}
function extra(r){
 if(r.xm)return tm(r.e);
 const w=work(r),d=rdur(r); return w!=null&&d!=null&&w>d?w-d:null;
}
function normT(v,ref){
 v=(v||"").trim().toLowerCase().replace(/[.,;]/g,":").replace(/\s+/g,""); if(!v)return"";
 let ap=null,m=/^(.*?)(am|pm|a|p)$/.exec(v);
 if(m){ap=m[2][0];v=m[1].replace(/:$/,"")}
 let h,mi,raw;
 if(m=/^(\d{1,2})(?::(\d{1,2}))?$/.exec(v)){raw=m[1];h=+m[1];mi=+(m[2]||0)}
 else if(m=/^(\d{3,4})$/.exec(v)){v=v.padStart(4,"0");raw=v.slice(0,2);h=+raw;mi=+v.slice(2)}
 else return v;
 if(h>23||mi>59)return v;
 if(ap){if(h<1||h>12)return v;h=h%12+(ap==="p"?12:0)}
 else if(ref!=null&&h>=1&&h<=12&&raw[0]!=="0"){
  const am=(h%12)*60+mi,pm=am+720,dist=(a,b)=>{const d=Math.abs(a-b);return Math.min(d,1440-d)};
  h=Math.floor((dist(pm,ref)<dist(am,ref)?pm:am)/60);
 }
 return pad(h)+":"+pad(mi);
}
function sums(s){
 let w=0,e=0; const n=dim(s.year,s.month);
 s.rows.slice(0,n).forEach(r=>{w+=work(r)||0;e+=extra(r)||0}); return [w,e];
}

if(typeof module!=="undefined")module.exports={pad,dim,tm,fmt,isDO,work,rost,rdur,extra,normT,sums};
