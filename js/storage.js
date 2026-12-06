/* Storage: localStorage with an in-memory fallback, plus data cleaning for loaded/imported sheets. */
const KEY={sheets:"ninewells_ot_v1_sheets",profiles:"ninewells_ot_v1_profiles"};
const mem={};
const store={
 get(k){try{const v=localStorage.getItem(k);return v?JSON.parse(v):(mem[k]||null)}catch(e){return mem[k]||null}},
 set(k,v){mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},
 list(k,oldKey){let v=store.get(k);if(!Array.isArray(v))v=store.get(oldKey);return Array.isArray(v)?v:[]}
};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const blank=()=>({r:"",i:"",o:"",e:"",x:"",a:"",xm:false});

/* Returns a clean sheet object, or null when the data is not a usable sheet. */
function cleanSheet(s){
 if(!s||typeof s!=="object")return null;
 const y=+s.year,m=+s.month;
 if(!(y>=2000&&y<=2100&&m>=1&&m<=12))return null;
 const rows=Array.from({length:31},(_,i)=>{
  const src=(s.rows&&s.rows[i])||{},r=blank();
  for(const f of["r","i","o","e","x","a"])r[f]=String(src[f]==null?"":src[f]);
  r.xm=!!src.xm;return r;
 });
 return {id:String(s.id||uid()),name:String(s.name||""),dept:String(s.dept||""),epf:String(s.epf||""),year:y,month:m,rows,upd:+s.upd||Date.now()};
}
