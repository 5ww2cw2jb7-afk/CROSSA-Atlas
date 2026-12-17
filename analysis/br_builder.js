/* Offline BR construction from the frozen F-derived pair matrices.
   NetworkX-compatible Louvain local moves, multilevel aggregation, MT19937 shuffle.
   Independent implementation; exact default reproduction tested against frozen catalog. */
(function(g){
"use strict";
const tick=()=>new Promise(r=>setTimeout(r,0));
const PAPER_CONFIGS=[{kind:"D",C:0,resolution:.7},{kind:"D",C:0,resolution:1.4},{kind:"I",C:.4,resolution:.7},{kind:"I",C:.4,resolution:1.4},{kind:"I",C:.3,resolution:1},{kind:"I",C:.5,resolution:1}];
const paperSettings=()=>({configs:PAPER_CONFIGS.map(x=>({...x})),minShared:1,minJ:0,minStrict:1,minNodes:2,merge:true,mergeJ:.5,adoption:"paper",adoptC:.4,adoptShared:1,adoptJ:0,seed:20261213});
const label=c=>c.kind+":"+c.C+":r"+c.resolution;
class PyMT{
 constructor(seed){this.state=new Uint32Array(624);this.state[0]=19650218;
  for(let i=1;i<624;i++){const p=this.state[i-1];this.state[i]=(Math.imul(1812433253,p^(p>>>30))+i)>>>0}
  let i=1;for(let k=624;k>0;k--){const p=this.state[i-1];this.state[i]=((this.state[i]^Math.imul(p^(p>>>30),1664525))+(seed>>>0))>>>0;if(++i>=624){this.state[0]=this.state[623];i=1}}
  for(let k=623;k>0;k--){const p=this.state[i-1];this.state[i]=((this.state[i]^Math.imul(p^(p>>>30),1566083941))-i)>>>0;if(++i>=624){this.state[0]=this.state[623];i=1}}this.state[0]=0x80000000;this.index=624;
 }
 next(){if(this.index>=624){const a=this.state;for(let i=0;i<624;i++){const y=(a[i]&0x80000000)|(a[(i+1)%624]&0x7fffffff);a[i]=(a[(i+397)%624]^(y>>>1)^((y&1)?0x9908b0df:0))>>>0}this.index=0}let y=this.state[this.index++];y^=y>>>11;y^=(y<<7)&0x9d2c5680;y^=(y<<15)&0xefc60000;return(y^(y>>>18))>>>0}
 below(n){const bits=32-Math.clz32(n);let k;do{k=this.next()>>>(32-bits)}while(k>=n);return k}
 shuffle(v){for(let i=v.length-1;i>0;i--){const j=this.below(i+1);[v[i],v[j]]=[v[j],v[i]]}}
}
function graph(n,original=null){return {adj:Array.from({length:n},()=>new Map()),original:original||Array.from({length:n},(_,i)=>[i])}}
function add(G,u,v,w){const next=(G.adj[u].get(v)||0)+w;G.adj[u].set(v,next);if(u!==v)G.adj[v].set(u,next)}
function * edges(G){for(let u=0;u<G.adj.length;u++)for(const [v,w] of G.adj[u])if(v>=u)yield[u,v,w]}
function degrees(G){return G.adj.map((a,u)=>{let s=0;for(const w of a.values())s+=w;return s+(a.get(u)||0)})}
function modularity(G,partition,m,res){if(!m)return 0;const map=new Uint32Array(G.adj.length);partition.forEach((c,k)=>{for(const x of c)map[x]=k});const vol=new Float64Array(partition.length),internal=new Float64Array(partition.length),d=degrees(G);for(let i=0;i<d.length;i++)vol[map[i]]+=d[i];for(const [u,v,w] of edges(G))if(map[u]===map[v])internal[map[u]]+=w;let q=0;for(let i=0;i<vol.length;i++)q+=internal[i]/m-res*(vol[i]/(2*m))**2;return q}
async function oneLevel(G,m,res,rng,notify,check){
 const n=G.adj.length,d=degrees(G),tot=Float64Array.from(d),node2com=Uint32Array.from({length:n},(_,i)=>i),inner=Array.from({length:n},(_,i)=>new Set([i])),orig=G.original.map(a=>new Set(a));const order=Array.from({length:n},(_,i)=>i);rng.shuffle(order);let moves=1,improvement=false,pass=0;
 while(moves){moves=0;pass++;check();for(const u of order){
   const old=node2com[u],w2=new Map();
   for(const [v,w] of G.adj[u])if(u!==v){const c=node2com[v];w2.set(c,(w2.get(c)||0)+w)}
   let best=old,bestGain=0,deg=d[u];tot[old]-=deg;
   const remove=-(w2.get(old)||0)/m+res*(tot[old]*deg)/(2*m*m);
   if(!w2.has(old))w2.set(old,0);
   for(const [c,w] of w2){const gain=remove+w/m-res*(tot[c]*deg)/(2*m*m);if(gain>bestGain){bestGain=gain;best=c}}
   tot[best]+=deg;
   if(best!==old){inner[old].delete(u);inner[best].add(u);for(const x of G.original[u]){orig[old].delete(x);orig[best].add(x)}node2com[u]=best;moves++;improvement=true}
  }
  if(pass%2===0){notify("Louvain 局所移動 "+pass+" sweep");await tick()}
 }
 return {inner:inner.filter(a=>a.size).map(a=>[...a]),original:orig.filter(a=>a.size).map(a=>[...a]),improvement};
}
async function louvain(G,res,seed,notify=()=>{},check=()=>{}){
 const all=G.original.map(a=>a.slice()),m=degrees(G).reduce((a,b)=>a+b,0)/2;if(!m)return all;
 const rng=new PyMT(seed);let prev=modularity(G,G.original.map((_,i)=>[i]),m,res),last=all,level=0;
 while(true){check();const p=await oneLevel(G,m,res,rng,notify,check);last=p.original;const q=modularity(G,p.inner,m,res);notify("Louvain level "+(++level)+" · "+p.inner.length+" communities");await tick();
  if(!p.improvement||q-prev<=1e-7)return last;
  prev=q;const map=new Uint32Array(G.adj.length);p.inner.forEach((a,i)=>a.forEach(x=>map[x]=i));const H=graph(p.inner.length,p.original);
  for(const [u,v,w] of edges(G))add(H,map[u],map[v],w);G=H;
 }
}
function intersection(a,b){const s=new Set(a);let n=0;for(const x of b)if(s.has(x))n++;return n}
function cmpNodes(a,b){if(a.length!==b.length)return b.length-a.length;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];return 0}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(16).padStart(8,"0")}
class Builder{
 constructor(meta,encoded,unpack){this.meta=meta;this.encoded=encoded;this.unpack=unpack;this.n=meta.comparisons.length;this.a=null}
 async init(progress){if(this.a)return;const a={};for(const k of ["shared","jaccard","indirect","strict"]){progress("F由来比較行列を展開 · "+k);a[k]=await this.unpack(this.encoded[k],["shared","strict"].includes(k)?Uint16Array:Float32Array);if(a[k].length!==this.n*this.n)throw Error("比較行列のサイズ不一致")}this.a=a;}
 async build(config,progress=()=>{},check=()=>{}){
  await this.init(progress);check();const n=this.n,m=this.meta.comparisons,a=this.a,stats=[],groups=new Map();
  const isCross=(i,j)=>m[i].study!==m[j].study;
  const addSeed=(nodes,source)=>{nodes=[...nodes].sort((a,b)=>a-b);if(nodes.length<config.minNodes)return;const key=nodes.join(",");if(!groups.has(key))groups.set(key,{nodes,sources:[]});const rec=groups.get(key);if(!rec.sources.includes(source))rec.sources.push(source)};
  for(const c of config.configs){check();const G=graph(n);let nEdges=0;progress("ネットワーク構築 "+label(c));
   for(let i=0;i<n;i++){for(let j=i+1;j<n;j++){if(!isCross(i,j))continue;const k=i*n+j,ok=c.kind==="D"?a.shared[k]>=config.minShared&&a.jaccard[k]>=Math.fround(config.minJ):a.strict[k]>=config.minStrict&&a.indirect[k]>=Math.fround(c.C);if(ok){const w=c.kind==="D"?a.jaccard[k]:a.indirect[k];if(w>0){add(G,i,j,w);nEdges++}}}
    if(i%200===0){check();await tick()}}
   const parts=await louvain(G,c.resolution,config.seed,m=>progress(label(c)+" · "+m),check);
   stats.push({config:label(c),edges:nEdges,communities:parts.length,singleton:parts.filter(p=>p.length===1).length});
   for(const p of parts)addSeed(p,label(c));
  }
  if(config.merge){const ds=[...groups.values()].filter(x=>x.sources.some(s=>s.startsWith("D:"))),is=[...groups.values()].filter(x=>x.sources.some(s=>s.startsWith("I:")));
   for(const x of ds)for(const y of is){const n=intersection(x.nodes,y.nodes),union=x.nodes.length+y.nodes.length-n;if(union&&n/union>=config.mergeJ)addSeed(new Set([...x.nodes,...y.nodes]),"D+I:union:J>="+config.mergeJ)}
  }
  const run="EXP-"+hash(JSON.stringify(config)),catalog=[],flat=[],offset=[0];
  let k=0;for(const x of [...groups.values()].sort((a,b)=>cmpNodes(a.nodes,b.nodes))){
   check();const threshold=config.adoption==="paper"?(x.sources.some(s=>s.startsWith("I:0.3:"))?.3:.4):config.adoptC;
   const block=[],layerCounts=[0,0,0],adoptedNodes=new Set();
   for(let u=0;u<x.nodes.length;u++){const i=x.nodes[u];for(let v=u+1;v<x.nodes.length;v++){const j=x.nodes[v];if(!isCross(i,j))continue;const pos=i*n+j,d=a.shared[pos]>=config.adoptShared&&a.jaccard[pos]>=Math.fround(config.adoptJ),ind=a.strict[pos]>=config.minStrict&&a.indirect[pos]>=Math.fround(threshold);
     // D/I layer classification uses actual direct sharing. Raising D adoption threshold only suppresses D edge.
     // I+ is still determined by nonzero direct shared F, even if D is below a user-selected adoption cutoff.
     if(!d&&!ind)continue;
     if(d)layerCounts[0]++;if(ind)layerCounts[a.shared[pos]?1:2]++;
     block.push(i,j,a.shared[pos],Number(ind),Number(d));adoptedNodes.add(i);adoptedNodes.add(j);
   }}
   if(block.length){const index=catalog.length+1;catalog.push({index,id:run+"-BR"+String(index).padStart(3,"0"),title:"探索BR "+String(index).padStart(3,"0")+" · "+x.nodes.length+" 比較",nodes:x.nodes,sources:x.sources,threshold,edgeCounts:layerCounts,studies:new Set(x.nodes.map(i=>m[i].study)).size,adopted_nodes:adoptedNodes.size});for(const v of block)flat.push(v);offset.push(flat.length/5)}
   if(++k%3===0){progress("候補BRの採用辺 "+k+"/"+groups.size);await tick()}
  }
  const covered=new Set(catalog.flatMap(x=>x.nodes));
  return {run,catalog,stats,edges:Uint16Array.from(flat),edgeOffset:Uint32Array.from(offset),stride:5,config,unassigned:n-covered.size,undirected:true};
 }
}
g.CrossaBR={Builder,PyMT,louvain,paperSettings,PAPER_CONFIGS};if(typeof module!=="undefined"&&module.exports)module.exports=g.CrossaBR;
})(globalThis);
