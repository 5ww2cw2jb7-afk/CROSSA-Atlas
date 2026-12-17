/* CROSSA Atlas: interface localization. Computational values and identifiers are not translated. */
(()=>{
 "use strict";
 const dict=globalThis.CROSSA_STATIC_EN||{};
 const query=new URLSearchParams(location.search).get("lang");
 const saved=()=>{try{return localStorage.getItem("crossa-atlas-language")}catch(_){return null}};
 const guide=document.body.dataset.guideLang;
 let lang=guide||(["ja","en"].includes(query)?query:(["ja","en"].includes(saved())?saved():(navigator.language||"en").toLowerCase().startsWith("ja")?"ja":"en"));
 const t=(ja,en)=>lang==="en"?en:ja;
 const messages=[
 ["このブラウザはgzip展開に対応していません。Safari/Chrome/Edgeの最新版をご利用ください。","This browser does not support gzip decompression. Use a recent Safari, Chrome or Edge."],
 ["固定データを展開: ","Decompressing fixed data: "],["固定データ形式不一致","Fixed data format mismatch"],["BR edge形式不一致","BR edge format mismatch"],
 ["厳密間接関係用のF支持プロフィールを構成","Preparing F support profiles for strict indirect relationships"],
 ["厳密間接edgeの根拠Fが空","No evidence F for strict indirect edge"],["特徴集計 ","Aggregating features "],
 ["不明なプリセット","Unknown preset"],["保存済みプリセットを復元","Loading saved paper example"],["検証済み保存キャッシュ","Saved paper results"],
 ["不明な比較ID: ","Unknown comparison ID: "],["BRと関係層を選択してください","Select BRs and relationship layers"],
 ["焦点比較を選択してください","Select focal comparisons"],["BR全体では焦点比較を選択しないでください","Do not select focal comparisons in whole-BR analysis"],
 ["空のedge根拠","No edge evidence"],["ブラウザ内再計算","Recalculated in the browser"],
 ["論文Fig.5・固定54 BRから再計算","Recalculated from the 54 fixed BRs (paper Fig. 5)"],["論文解析例 ","Paper example: "],
 ["Louvain 局所移動 ","Louvain local moves: "],["F由来比較行列を展開 · ","Loading F-derived comparison matrices · "],
 ["比較行列のサイズ不一致","Comparison matrix size mismatch"],["ネットワーク構築 ","Constructing network "],["候補BRの採用辺 ","Selecting edges in candidate BRs "],["BR横断集計 ","Aggregating across BRs: "]
 ];
 const message=s=>{s=String(s??"");if(lang==="ja")return s;for(const [a,b] of messages)if(s.includes(a))s=s.replaceAll(a,b);return s};
 const nodes=[],attrs=[],links=[];
 const walker=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
 for(let n=walker.nextNode();n;n=walker.nextNode()){
  if(n.parentElement?.closest("script,style,[data-language-controls]"))continue;
  const raw=n.nodeValue,trim=raw.trim();
  if(Object.hasOwn(dict,trim))nodes.push({n,ja:raw,en:raw.replace(trim,dict[trim])});
 }
 for(const el of document.querySelectorAll("[placeholder],[aria-label],[title],[alt]"))for(const k of ["placeholder","aria-label","title","alt"]){
  const ja=el.getAttribute(k);if(ja&&Object.hasOwn(dict,ja))attrs.push({el,k,ja,en:dict[ja]});
 }
 for(const a of document.querySelectorAll("a[href]")){const href=a.getAttribute("href");if(href&&!href.startsWith("#")&&!/^[a-z]+:/i.test(href))links.push({a,href})}
 const controls=[...document.querySelectorAll("[data-lang-choice]")];
 function apply(){
  document.documentElement.lang=lang;
  for(const x of nodes)if(x.n.isConnected)x.n.nodeValue=x[lang];
  for(const x of attrs)if(x.el.isConnected)x.el.setAttribute(x.k,x[lang]);
  for(const {a,href} of links){
   let dest=href.replace(/CROSSA_Analysis_Guide_(?:JA|EN)\.html/,lang==="en"?"CROSSA_Analysis_Guide_EN.html":"CROSSA_Analysis_Guide_JA.html");
   const url=new URL(dest,location.href);url.searchParams.set("lang",lang);a.href=url.href;
  }
  for(const b of controls){const selected=b.dataset.langChoice===lang;b.setAttribute("aria-pressed",String(selected));b.classList.toggle("selected",selected)}
  try{localStorage.setItem("crossa-atlas-language",lang)}catch(_){}
  try{const u=new URL(location.href);u.searchParams.set("lang",lang);history.replaceState(null,"",u)}catch(_){}
 }
 function setLanguage(next){
  if(!["ja","en"].includes(next)||next===lang)return;
  if(globalThis.crossaLanguageLocked?.())return;
  if(guide){const u=new URL(next==="en"?"CROSSA_Analysis_Guide_EN.html":"CROSSA_Analysis_Guide_JA.html",location.href);u.searchParams.set("lang",next);location.href=u.href;return;}
  lang=next;apply();globalThis.crossaLanguageChanged?.();
 }
 globalThis.CrossaLocale={t,message,get language(){return lang},setLanguage,lock(busy){for(const b of controls)b.disabled=!!busy}};
 for(const b of controls)b.addEventListener("click",()=>setLanguage(b.dataset.langChoice));
 apply();
})();
