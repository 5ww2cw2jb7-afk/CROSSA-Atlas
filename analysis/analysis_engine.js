/* CROSSA offline query engine. Reference: handover code/engine.py and run_analysis.py. */
(function(global){
"use strict";
const LAYERS=["D","I+","I0"], CLASSES=["GO","TF family","Gene"];
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
const ascii=(a,b)=>a<b?-1:a>b?1:0;
function assert(ok,msg){if(!ok)throw Error(msg)}
function decode64(s){
 if(typeof Uint8Array.fromBase64==="function")return Uint8Array.fromBase64(s);
 const raw=atob(s), out=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);return out;
}
async function unpack(s,Type=Uint8Array){
 assert(typeof DecompressionStream==="function","このブラウザはgzip展開に対応していません。Safari/Chrome/Edgeの最新版をご利用ください。");
 const stream=new Blob([decode64(s)]).stream().pipeThrough(new DecompressionStream("gzip"));
 return new Type(await new Response(stream).arrayBuffer());
}
function sortedUnique(a){return Uint32Array.from([...a].sort((x,y)=>x-y))}
function sortedDifference(a,b){const x=[],y=[],d=[];let i=0,j=0;while(i<a.length&&j<b.length){if(a[i]<b[j])x.push(a[i++]);else if(a[i]>b[j])y.push(b[j++]);else{d.push(a[i++]);j++}}
 while(i<a.length)x.push(a[i++]);while(j<b.length)y.push(b[j++]);return [x,y,d]}
function countDistinct(a){return new Set(a).size}
function byClass(meta){const map={};for(const k of CLASSES)map[k]=[];meta.features.forEach((f,i)=>map[f.kind].push(i));return map}
function filterComparisons(meta,f={}){
 const tokens=s=>String(s||'').split(/[,，\n]+/).map(v=>v.trim().toLowerCase()).filter(Boolean);
 const a={};for(const k of ["keyword","tag","study","tissue","category","id","treatment","control","cultivar","time"])a[k]=tokens(f[k]);
 const match=(x,t,exact=false)=>!t.length||t.some(v=>exact?String(x||"").toLowerCase()===v:String(x||"").toLowerCase().includes(v));
 return meta.comparisons.filter(r=>match([r.id,r.treatment,r.control,r.study,r.category,r.detail,r.tissue,r.cultivar,r.time].join(" "),a.keyword)&&
 (!a.tag.length||r.tags.some(t=>(f.candidates||t.level==="auto")&&a.tag.includes(t.key.toLowerCase())))&&
 match(r.study,a.study,true)&&match(r.tissue,a.tissue)&&match(r.category,a.category,true)&&match(r.id,a.id,true)&&match(r.treatment,a.treatment)&&match(r.control,a.control)&&match(r.cultivar,a.cultivar)&&match(r.time,a.time));
}
class Engine{
 constructor(meta,arrays,presets){this.meta=meta;this.encoded=arrays;this.presetData=presets;this.n=meta.comparisons.length;this.nF=meta.F_count;this.nFeatures=meta.features.length;
  this.ids=new Map(meta.comparisons.map((r,i)=>[r.id,i]));this.classes=byClass(meta);this.dict=Float64Array.from(meta.features.map(f=>100*f.dictionary_count/this.nF));this.arr=null;this.bits=null;this.initializing=null}
 async init(onProgress=()=>{}){
  if(this.arr)return; if(this.initializing)return this.initializing;
  this.initializing=(async()=>{let a={};for(const k of ["supportOffset","supportPost","edgeOffset","edges","featureOffset","featurePost"]){onProgress("固定データを展開: "+k);a[k]=await unpack(this.encoded[k],["edges","featurePost"].includes(k)?Uint16Array:Uint32Array)}
   assert(a.supportOffset.length===this.n+1&&a.featureOffset.length===this.nF+1,"固定データ形式不一致");
   assert(a.edges.length===4*a.edgeOffset[a.edgeOffset.length-1],"BR edge形式不一致");
   this.arr=a;this.supp=Array.from({length:this.n},(_,i)=>a.supportPost.subarray(a.supportOffset[i],a.supportOffset[i+1]));
  })();try{await this.initializing}finally{this.initializing=null}
 }
 async initBits(onProgress){if(this.bits)return;await this.init(onProgress);onProgress("厳密間接関係用のF支持プロフィールを構成");
  const words=Math.ceil(this.n/32);let bits=new Uint32Array(this.nF*words);
  for(let i=0;i<this.n;i++){const w=i>>>5,b=1<<(i&31);for(const f of this.supp[i])bits[f*words+w]|=b;if(i%100===0)await tick()}
  this.words=words;this.bits=bits
 }
 roots(i,j,direct,cache){
  const key=i*this.n+j;let r=cache.get(key);
  if(!r){const [left,right,shared]=sortedDifference(this.supp[i],this.supp[j]);r={left,right,shared};cache.set(key,r);if(cache.size>2500)cache.delete(cache.keys().next().value)}
  if(direct)return [r.shared,r.shared];
  if(r.roots)return r.roots;
  const w=this.words,bits=this.bits,ab=new Uint32Array(w),bb=new Uint32Array(w);
  for(const f of r.left){const o=f*w;for(let k=0;k<w;k++)ab[k]|=bits[o+k]}
  for(const f of r.right){const o=f*w;for(let k=0;k<w;k++)bb[k]|=bits[o+k]}
  for(let k=0;k<w;k++)ab[k]&=bb[k];
  const hits=f=>{const o=f*w;for(let k=0;k<w;k++)if(bits[o+k]&ab[k])return true;return false};
  r.roots=[r.left.filter(hits),r.right.filter(hits)];assert(r.roots[0].length&&r.roots[1].length,"厳密間接edgeの根拠Fが空");return r.roots;
 }
 async counts(ev,onProgress=()=>{},check=()=>{}){await this.init(onProgress);const {featureOffset:o,featurePost:p}=this.arr;const counts=[];
  for(let s=0;s<ev.length;s++){check();const c=new Uint32Array(this.nFeatures);for(const f of ev[s])for(let i=o[f];i<o[f+1];i++)c[p[i]]++;counts.push(c);if(s%3===0){onProgress("特徴集計 "+(s+1)+"/"+ev.length);await tick()}}
  return counts
 }
 async cached(key,onProgress=()=>{}){
  assert(this.presetData[key],"不明なプリセット");
  onProgress("保存済みプリセットを復元");
  const obj=JSON.parse(new TextDecoder().decode(await unpack(this.presetData[key])));
  const flat=await unpack(obj.counts,Uint32Array), evidence=[];
  for(const s of obj.evidence)evidence.push(await unpack(s,Uint32Array));
  const counts=obj.scopes.map((_,i)=>flat.subarray(i*this.nFeatures,(i+1)*this.nFeatures));
  return {scopes:obj.scopes,endpoints:obj.endpoints,categories:obj.categories,edges:obj.edges,evidence,counts,source:"検証済み保存キャッシュ",overall:false}
 }
 async query(config,onProgress=()=>{},check=()=>{}){
  const c={...config}; const m=this.meta, comparisons=m.comparisons;
  const toIndices=items=>[...new Set(items||[])].map(x=>{assert(this.ids.has(x),"不明な比較ID: "+x);return this.ids.get(x)});
  const focus=toIndices(c.focus), excluded=toIndices(c.exclude), focusSet=new Set(focus), excludedSet=new Set([...focus,...excluded]);
  const overall=c.overall===true;
  const brs=new Set(c.brs===undefined?m.BR.map(b=>b.index):c.brs), layers=new Set(c.layers||LAYERS);
  assert(brs.size&&layers.size,"BRと関係層を選択してください");assert(overall||focus.length,"焦点比較を選択してください");
  if(overall)assert(!focus.length,"BR全体では焦点比較を選択しないでください");
  const allowed=c.partnerIds==null?null:new Set(toIndices(c.partnerIds));
  const isPartner=j=>!excludedSet.has(j)&&(allowed===null||allowed.has(j));
  if(c.preset&&!c.forceRecompute&&!overall&&allowed===null&&brs.size===54&&layers.size===3){
   const p=m.presets[c.preset],eq=(x,y)=>x.length===y.length&&x.every(v=>y.includes(v));
   if(p&&eq(c.focus,p.focus)&&eq(c.exclude||[],p.exclude)){
    const result=await this.cached(c.preset,onProgress);return {...result,focus:c.focus.slice(),exclude:c.exclude||[],background:"dictionary",config:c};
   }
  }
  await this.initBits(onProgress);check();
  const {edges,edgeOffset}=this.arr, stride=this.arr.edgeStride||4, scopes=[],endpoints=[],categories=[],outEdges=[],evidence=[],rootCache=new Map();
  for(const br of m.BR){
   if(!brs.has(br.index))continue;check();
   const selected=[];const pos=br.index-1;
   for(let r=edgeOffset[pos];r<edgeOffset[pos+1];r++){
    const o=r*stride,i=edges[o],j=edges[o+1],d=edges[o+2],ind=edges[o+3],adoptD=stride===5?edges[o+4]:Number(d>0);
    if(overall){if(excludedSet.has(i)||excludedSet.has(j))continue;selected.push([i,j,d,ind,false,adoptD]);}
    else if(focusSet.has(i)&&isPartner(j))selected.push([i,j,d,ind,false,adoptD]);
    else if(focusSet.has(j)&&isPartner(i))selected.push([i,j,d,ind,true,adoptD]);
   }
   if(!selected.length)continue;
   const focalKeys=overall?[...new Set(selected.flatMap(e=>[e[0],e[1]]))].sort((a,b)=>a-b):focus;
   for(const layer of LAYERS){
    if(!layers.has(layer))continue;
    const af=new Map(focalKeys.map(k=>[k,new Set()])),pf=new Set(),partner=new Set(),study=new Set(),cat=new Map();let pairs=0;
    for(const [i,j,d,ind,flip,adoptD] of selected){
     if(!(layer==="D"?adoptD>0:layer==="I+"?d>0&&ind>0:d===0&&ind>0))continue;
     let [a,b]=this.roots(i,j,layer==="D",rootCache);if(flip)[a,b]=[b,a];const fi=flip?j:i,pj=flip?i:j;
     assert(a.length&&b.length,"空のedge根拠");
     for(const f of a)af.get(fi).add(f);
     if(overall)for(const f of b)af.get(pj).add(f);
     for(const f of b)pf.add(f);
     const targets=overall?[fi,pj]:[pj];
     for(const t of targets){
      partner.add(t);study.add(comparisons[t].study);
      const g=comparisons[t].category;let rec=cat.get(g);if(!rec){rec={pairs:0,partner:new Set(),study:new Set(),focus:new Set()};cat.set(g,rec)}
      rec.pairs++;rec.partner.add(t);rec.study.add(comparisons[t].study);rec.focus.add(fi);
     }
     outEdges.push({BR_ID:br.id,layer,focus_id:comparisons[fi].id,partner_id:comparisons[pj].id,partner_study:comparisons[pj].study,partner_category:comparisons[pj].category});pairs++;
     if(pairs%400===0){check();await tick()}
    }
    const ff=new Set();for(const v of af.values())for(const f of v)ff.add(f);
    const all=new Set(ff);for(const f of pf)all.add(f);
    const intersection=[...pf].reduce((x,v)=>x+Number(ff.has(v)),0);
    const key=br.id+"__"+layer;
    scopes.push({key,BR_ID:br.id,layer,BR_index:br.index,focal_F:ff.size,partner_F:overall?null:pf.size,intersection_F:overall?null:intersection,F:all.size,pairs,partner_comparisons:partner.size,partner_studies:study.size});
    evidence.push(sortedUnique(all));
    for(const k of focalKeys){const n=this.supp[k].length,e=af.get(k).size;endpoints.push({BR_ID:br.id,layer,comparison_id:comparisons[k].id,evidence_F:e,support_F:n,fraction_pct:n?100*e/n:null})}
    for(const g of [...cat.keys()].sort(ascii)){const r=cat.get(g);categories.push({BR_ID:br.id,layer,group:g,pairs:r.pairs,partner_comparisons:r.partner.size,partner_studies:r.study.size,focus_comparisons:r.focus.size,all_partner_studies:study.size})}
   }
   onProgress("BR "+String(br.index).padStart(2,"0")+" / "+m.BR.length);await tick();
  }
  const counts=await this.counts(evidence,onProgress,check);
  let backgroundCounts=null,backgroundF=0;
  if(c.background==="focal"){
   const inds=overall?new Set(endpoints.filter(x=>x.evidence_F>0).map(x=>this.ids.get(x.comparison_id))):focusSet;const support=new Set();for(const i of inds)for(const f of this.supp[i])support.add(f);
   backgroundF=support.size;if(backgroundF)backgroundCounts=(await this.counts([sortedUnique(support)],onProgress,check))[0];
  }
  return {scopes,endpoints,categories,edges:outEdges,evidence,counts,source:"ブラウザ内再計算",overall,focus:c.focus||[],exclude:c.exclude||[],background:c.background||"dictionary",backgroundCounts,backgroundF,config:c};
 }
 async forBuilt(built,progress=()=>{}){
  await this.init(progress);
  const e=new Engine({...this.meta,BR:built.catalog},this.encoded,{});
  e.arr={...this.arr,edges:built.edges,edgeOffset:built.edgeOffset,edgeStride:built.stride};e.supp=this.supp;e.bits=this.bits;e.words=this.words;
  return e;
 }
 // Add Fig.5-style cross-BR scopes from the exact same restricted BR query.
 // The original BR-specific scopes, endpoints, categories and edge rows are retained.
 async addPairSummary(q,c,onProgress=()=>{},check=()=>{}){
  assert(c.partnerIds&&c.focus.length&&c.partnerIds.length,"Two nonempty comparison groups are required");
  assert(c.focus.every(id=>!c.partnerIds.includes(id)),"Comparison groups must be disjoint");
  const scopes=[],evidence=[],pairBR=[],uniqueEdges=[],layerSet=new Set(c.layers||LAYERS),brSet=new Set(c.brs||this.meta.BR.map(b=>b.index));
  const original=q.scopes.map((s,i)=>[s,i]);
  for(const layer of LAYERS){
   if(!layerSet.has(layer))continue;
   check();
   const records=original.filter(([s])=>s.layer===layer),F=new Set(),pairs=new Map(),studies=new Set(),participants=new Set();
   for(const [s,i] of records)for(const f of q.evidence[i])F.add(f);
   const edge=q.edges.filter(e=>e.layer===layer);
   for(const e of edge){
    const key=e.focus_id+"|"+e.partner_id;
    let item=pairs.get(key);if(!item){item={focus_id:e.focus_id,partner_id:e.partner_id,layer,partner_study:e.partner_study,partner_category:e.partner_category,BRs:new Set()};pairs.set(key,item)}
    item.BRs.add(e.BR_ID);studies.add(e.partner_study);participants.add(e.partner_id);
   }
   for(const item of pairs.values())uniqueEdges.push({...item,BR_count:item.BRs.size,BR_IDs:[...item.BRs].join(";"),BRs:undefined});
   const byBR=new Map(records.map(([s])=>[s.BR_index,s]));
   for(const br of this.meta.BR)if(brSet.has(br.index))pairBR.push({pair_index:0,A:"A",B:"B",layer,BR_index:br.index,BR_ID:br.id,edge_count:byBR.get(br.index)?.pairs||0});
   scopes.push({key:"A_B_union__"+layer,BR_ID:"A_B_union",BR_index:0,pair_index:0,pair_label:"A × B",aggregate:"BR_union",layer,F:F.size,focal_F:null,partner_F:null,intersection_F:null,pairs:pairs.size,BR_edge_rows:edge.length,BR_count:records.filter(([s])=>s.pairs>0).length,partner_studies:studies.size,partner_comparisons:participants.size});
   evidence.push(sortedUnique(F));onProgress("BR横断集計 "+layer);await tick();
  }
  const counts=await this.counts(evidence,onProgress,check);
  return {...q,customPair:true,pairBR,pairUniqueEdges:uniqueEdges,pairSets:[{pair_index:0,A:"A",B:"B",focus:c.focus,partner:c.partnerIds,exclude_both:c.overlapExcludedIds||[],focus_requested:c.focusRequestedIds||c.focus,partner_requested:c.partnerRequestedIds||c.partnerIds}],scopes:[...q.scopes,...scopes],evidence:[...q.evidence,...evidence],counts:[...q.counts,...counts]};
 }
 async queryPaperPairs(pairList,onProgress=()=>{},check=()=>{}){
  const out={scopes:[],endpoints:[],categories:[],edges:[],evidence:[],counts:[],pairBR:[],pairSets:[],background:"dictionary",source:"論文Fig.5・固定54 BRから再計算",overall:false,kind:"paperPairs",focus:[],exclude:[]};
  for(const [p,pair] of pairList.entries()){
   const tags=t=>new Set(filterComparisons(this.meta,{tag:t}).map(x=>x.id));
   const A=tags(pair[0]),B=tags(pair[1]),both=[...A].filter(i=>B.has(i));for(const i of both){A.delete(i);B.delete(i)}
   const focus=[...A],partner=[...B];out.pairSets.push({pair_index:p,A:pair[0],B:pair[1],focus,partner,exclude_both:both});
   check();onProgress("論文解析例 "+pair.join(" × "));
   const q=await this.query({focus,exclude:both,partnerIds:partner,background:"dictionary",forceRecompute:true},onProgress,check);
   for(const layer of LAYERS){
    const records=q.scopes.map((s,i)=>[s,i]).filter(([s])=>s.layer===layer);
    const F=new Set(),uniquePairs=new Set(),studies=new Set(),participants=new Set(),edge=q.edges.filter(e=>e.layer===layer);
    for(const [s,i] of records)for(const f of q.evidence[i])F.add(f);
    for(const e of edge){uniquePairs.add(e.focus_id+"|"+e.partner_id);studies.add(e.partner_study);participants.add(e.partner_id);out.edges.push({...e,pair_index:p,pair_label:pair.join(" × ")})}
    for(const br of this.meta.BR){const s=records.find(([s])=>s.BR_index===br.index)?.[0];out.pairBR.push({pair_index:p,A:pair[0],B:pair[1],layer,BR_index:br.index,BR_ID:br.id,edge_count:s?.pairs||0})}
    const key=p+"_"+layer+"_union";out.scopes.push({key,BR_ID:"pair-"+p,BR_index:p+1,pair_index:p,pair_label:pair.join(" × "),layer,F:F.size,focal_F:null,partner_F:null,intersection_F:null,pairs:uniquePairs.size,BR_edge_rows:edge.length,BR_count:records.filter(([s])=>s.pairs>0).length,partner_studies:studies.size,partner_comparisons:participants.size});out.evidence.push(sortedUnique(F));
   }
  }
  out.counts=await this.counts(out.evidence,onProgress,check);return out;
 }
 base(result,i){return result.background==="focal"&&result.backgroundF?100*result.backgroundCounts[i]/result.backgroundF:this.dict[i]}
 rank(result,scopeIndex,kind,top=3){
  const s=result.scopes[scopeIndex];if(!s||!s.F)return [];
  const c=result.counts[scopeIndex], ix=this.classes[kind]||[];const f=this.meta.features;
  const vals=ix.map(i=>{const rate=100*c[i]/s.F;const b=this.base(result,i);return {i,rate,b,delta:rate-b}});
  vals.sort((a,b)=>b.delta-a.delta||ascii(f[a.i].id,f[b.i].id));
  return vals.map((v,j)=>({scope_key:s.key,BR_index:s.BR_index,pair_label:s.pair_label,layer:s.layer,feature_class:kind,rank:j+1,id:f[v.i].id,name:f[v.i].name,containing_F:c[v.i],evidence_F:s.F,prevalence_pct:v.rate,dictionary_pct:this.dict[v.i],background_pct:v.b,delta_pp:v.delta,selected_top3:j<3,selected_for_plot:j<top,featureIndex:v.i}));
 }
 topUnion(result,indices,kind,k,filters={}){
  // Rank in the full class, then use the top k among rank-eligible features;
  // filters only hide features from the figure; do not rerank.
  const union=new Set(),selected=new Map();
  for(const s of indices){
   let rows=this.rank(result,s,kind,k).slice(0,k);
   rows=rows.filter(r=>(filters.minPrevalence==null||r.prevalence_pct>=filters.minPrevalence)&&(filters.minDelta==null||r.delta_pp>=filters.minDelta));
   const u=new Set(rows.map(r=>r.featureIndex));selected.set(s,u);for(const i of u)union.add(i)
  }
  return {union:[...union],selected}
 }
}
global.CrossaAnalysis={Engine,filterComparisons,LAYERS,CLASSES,unpack};
if(typeof module!=="undefined"&&module.exports)module.exports=global.CrossaAnalysis;
})(globalThis);
