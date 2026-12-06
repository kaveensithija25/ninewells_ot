const assert=require("assert");
const {work,fmt,rost,rdur,extra,normT,tm,sums}=require("../js/time.js");
const calc=(roster,i,o)=>{const r={r:roster,i:"",o:"",e:"",xm:false},x=rost(r);
 r.i=normT(i,x?x.s:null);r.o=normT(o,x?x.e:(tm(r.i)!=null?(tm(r.i)+720)%1440:null));
 const w=work(r),e=extra(r);return {i:r.i,o:r.o,w:w==null?"":fmt(w),e:e==null?"":fmt(e)}};
// overnight shifts
assert.strictEqual(calc("10-22","10:00","02:10").w,"16:10");
assert.strictEqual(calc("7-19","07:00","02:28").w,"19:28");
assert.strictEqual(calc("10-22","10:00","23:56").w,"13:56");
// AM/PM picked from the roster
assert.deepStrictEqual(calc("7-19","7","10"),{i:"07:00",o:"22:00",w:"15:00",e:"03:00"});
assert.strictEqual(calc("7-4","7","4").w,"21:00");
assert.strictEqual(calc("13-22","1","10").w,"09:00");
assert.strictEqual(normT("10pm"),"22:00");
assert.strictEqual(normT("12am"),"00:00");
assert.strictEqual(normT("0700"),"07:00");
// blanks and day off never produce NaN
assert.strictEqual(calc("DO","10:00","22:00").w,"");
assert.strictEqual(calc("7-19","","").w,"");
// totals above 24 hours
assert.strictEqual(fmt(398*60+25),"398:25");
assert.deepStrictEqual(sums({year:2026,month:1,rows:Array.from({length:31},()=>({r:"7-19",i:"07:00",o:"19:00",e:"",xm:false}))}),[31*720,0]);
console.log("All time tests passed");
