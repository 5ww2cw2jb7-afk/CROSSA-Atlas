"use strict";
const L=globalThis.CrossaLocale?.t||((ja)=>ja), LM=globalThis.CrossaLocale?.message||((s)=>s);
const M=globalThis.CROSSA_META,{Engine,filterComparisons,LAYERS,CLASSES,unpack}=globalThis.CrossaAnalysis,{Builder,paperSettings}=globalThis.CrossaBR;
const FROZEN=new Engine(M,CROSSA_ARRAYS,CROSSA_PRESETS),BUILDER=new Builder(M,CROSSA_PAIR_DATA,unpack),$=id=>document.getElementById(id);
let E=FROZEN;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const val=id=>$(id).value.trim(),num=(id,def=0)=>val(id)===""?def:Number(val(id)),fmt=(n,d=1)=>n==null||!Number.isFinite(n)?"—":n.toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d});
const ints=n=>n==null?"—":Number(n).toLocaleString("en-US"),brname=n=>S.mode==="explore"?"XBR"+String(n).padStart(3,"0"):"BR"+String(n).padStart(2,"0");
const wait=()=>new Promise(r=>setTimeout(r,0)),PAIRS=[["Drought","Osmotic"],["Drought","ABA"],["Salt","Osmotic"],["JA","Blast"],["Drought","Heat"]];
const PAGE_MODE=document.body.dataset.mode;if(!["paper","explore"].includes(PAGE_MODE))throw Error(L("ページのモード定義がありません。ホームから開き直してください。","Page mode is not defined. Open the analysis from Home."));
const S={mode:PAGE_MODE,focus:new Set(),brs:new Set(),matches:[],page:0,partnerSelected:new Set(),partnerMatches:[],partnerPage:0,preset:"",current:null,visible:[],rankRows:[],rankPage:0,figures:[],running:false,cancel:false,tab:"figures",built:null,exploreEngine:null,builderDirty:true};
const metaById=new Map(M.comparisons.map(r=>[r.id,r]));
const EN_META_LABELS={"ΔMohtr1接種":"ΔMohtr1 inoculation","ΔMohtr1::MoHTR1ΔNLS接種":"ΔMohtr1::MoHTR1ΔNLS inoculation","RSV感染":"RSV infection","KJ201 WT接種":"KJ201 WT inoculation","Mock接種":"Mock inoculation","感染葉":"Infected leaf","不明":"Unknown","葯":"Anther"};
const metaLabel=v=>EN_META_LABELS[v]?L(v,EN_META_LABELS[v]):v;
const englishSearchMeta={...M,comparisons:M.comparisons.map(r=>({...r,...Object.fromEntries(["treatment","control","tissue","cultivar"].map(k=>[k,EN_META_LABELS[r[k]]||r[k]]))}))};
function findComparisons(filters){
 const ids=new Set([...filterComparisons(M,filters),...filterComparisons(englishSearchMeta,filters)].map(r=>r.id));
 return M.comparisons.filter(r=>ids.has(r.id));
}
const namePreset=k=>({N_paper:L("N欠乏（Fig.6・7）","Nitrogen deficiency (Fig. 6 & 7)"),Fig5:L("既知ストレス関係5組（Fig.5）","Five known stress pairs (Fig. 5)")}[k]||k);
const status=(s,error=false)=>{$("status").textContent=s;$("status").classList.toggle("error",error)};
function options(id,values){$(id).innerHTML=values.map(v=>'<option value="'+esc(v)+'"></option>').join("")}
const tags=[...new Set(M.comparisons.flatMap(r=>r.tags.map(t=>t.key)))].sort();
options("tagOptions",tags);options("tissues",[...new Set(M.comparisons.map(r=>r.tissue))].sort());options("categories",[...new Set(M.comparisons.map(r=>r.category))].sort());
function localizeMenus(){
 options("tissues",[...new Set(M.comparisons.map(r=>metaLabel(r.tissue)))].sort());
 const tag=$("tag").value, preset=$("preset").value, partner=$("partnerTag").value;
$("tag").innerHTML=L('<option value="">全タグ（指定なし）</option>',"<option value=\"\">All tags (no filter)</option>")+tags.map(t=>'<option value="'+esc(t)+'">'+esc(t)+' ('+M.comparisons.filter(r=>r.tags.some(x=>x.key===t&&x.level==="auto")).length+')</option>').join("");
$("partnerTag").innerHTML=$("tag").innerHTML;
$("preset").innerHTML=L('<option value="">任意の比較を選ぶ</option><option value="N_paper">N欠乏（Fig.6・7、8比較）</option><option value="Fig5">既知ストレス関係5組（Fig.5）</option>',"<option value=\"\">Choose your own comparisons</option><option value=\"N_paper\">Nitrogen deficiency (Fig. 6 &amp; 7, 8 comparisons)</option><option value=\"Fig5\">Five known stress pairs (Fig. 5)</option>");
$("tag").value=tag;$("preset").value=preset;$("partnerTag").value=partner;
 }
localizeMenus();
const queryFields=["keyword","tag","study","tissue","category","id","treatment","control","cultivar","time"];
function focusFilters(){return Object.fromEntries([...queryFields.map(k=>[k,val(k)]),["candidates",$("candidates").checked]])}
const pairMode=()=>S.mode==="paper"&&S.preset==="Fig5";
const nPaperMode=()=>S.mode==="paper"&&S.preset==="N_paper";
const fixedPaperPreset=()=>pairMode()||nPaperMode();
const overallMode=()=>S.mode==="explore"&&val("origin")==="overall";
function activeBRs(){if(S.mode==="paper")return M.BR.map(b=>b.index);return overallMode()?[...S.brs].sort((a,b)=>a-b):(S.built?.catalog||[]).map(b=>b.index)}

function exclusionIds(){if(overallMode()||pairMode())return [];if(nPaperMode())return [...M.presets.N_paper.exclude];return [...new Set(val("exclude").split(/[,，\s]+/).filter(Boolean))]}
const invalidExclusions=()=>exclusionIds().filter(id=>!metaById.has(id));
const partnerLimited=()=>!fixedPaperPreset()&&!overallMode()&&$("limitPartners").checked;
const overlapIds=()=>partnerLimited()?[...S.focus].filter(id=>S.partnerSelected.has(id)):[];
function effectiveFocusIds(){const overlap=new Set(overlapIds());return [...S.focus].filter(id=>!overlap.has(id))}
function partnerBlocked(){return new Set(exclusionIds())}
function selectedPartnerIds(){if(!partnerLimited())return null;const blocked=new Set([...S.focus,...exclusionIds()]);return [...S.partnerSelected].filter(id=>metaById.has(id)&&!blocked.has(id))}
function clearPartners(){S.partnerSelected.clear();S.partnerMatches=[];S.partnerPage=0;["partnerKeyword","partnerTag","partnerStudy","partnerTissue","partnerCategory","partnerId"].forEach(k=>$(k).value="");$("limitPartners").checked=false;$("allPartners").checked=true;}
function partnerSearchFilters(){return {keyword:val("partnerKeyword"),tag:val("partnerTag"),study:val("partnerStudy"),category:val("partnerCategory"),tissue:val("partnerTissue"),id:val("partnerId")}}
function searchPartners(){if(!partnerLimited())return;S.partnerMatches=findComparisons(partnerSearchFilters());S.partnerPage=0;renderPartnerSelection()}
function renderPartnerSelection(){
 const ready=S.mode==="paper"||!!S.built&&!S.builderDirty,can=ready&&!fixedPaperPreset()&&!overallMode();
 const on=can&&partnerLimited(),ids=selectedPartnerIds(),n=ids?.length||0,blocked=partnerBlocked(),matches=S.partnerMatches.filter(r=>!blocked.has(r.id)),overlap=overlapIds(),a=effectiveFocusIds(),aStudies=new Set(a.map(id=>metaById.get(id)?.study));
 $("purposeCard").hidden=!can;$("partnerCard").hidden=!on;$("partnerSelectionPanel").hidden=!on;
 $("limitPartners").disabled=$("allPartners").disabled=S.running||exportBusy;
 $("focusCaption").textContent=L("比較群Aを選ぶ","Select comparison group A");
 $("selectedN").textContent=L("比較群A：","Group A: ")+a.length+L(" 比較 / "," comparisons / ")+aStudies.size+L(" 研究"," studies")+(on&&overlap.length?L("（重複除外 "," (overlap excluded: ")+overlap.length+")":"");
 $("selectedSummary").textContent=on&&overlap.length?L("AとBに共通する比較は両群から除外します：","Comparisons selected in both A and B are excluded from both: ")+overlap.join(", "):S.focus.size?L("選択した比較は下の一覧で確認できます。","Review the selected comparisons below."):L("比較を検索して選択してください。","Search and select comparisons.");
 if(!on)return;
 $("partnerCaption").textContent=L("比較群Bを選ぶ","Select comparison group B");
 $("partnerModeStatus").textContent=L("有効な比較：A ","Eligible comparisons: A ")+a.length+" × B "+n+(overlap.length?L(" ／ 両群から除外 "," / Excluded from both: ")+overlap.length:"")+(a.length&&n?L("。Fig. 5形式とBR別Fig. 6・7形式を生成します。",". Generate Fig. 5-style and BR-specific Fig. 6 & 7-style results."):L("。両群の比較を選択してください。",". Select at least one eligible comparison in both groups."));
 const pageSize=20,pages=Math.max(1,Math.ceil(matches.length/pageSize));S.partnerPage=Math.max(0,Math.min(S.partnerPage,pages-1));
 $("partnerMatchCount").textContent=matches.length?ints(matches.length)+L(" 比較候補（追加除外を除く）"," candidate comparisons (excluding additional exclusions)"):L("比較群Bの候補なし、または未検索","No group B matches, or search not yet performed");
 $("partnerAdd").textContent=matches.length?L("候補 ","Add ")+ints(matches.length)+L(" 件を追加"," matches"):L("候補を追加","Add matches");$("partnerAdd").disabled=!matches.length;
 $("partnerMatchTable").querySelector("tbody").innerHTML=matches.slice(S.partnerPage*pageSize,(S.partnerPage+1)*pageSize).map(r=>'<tr><td><input type="checkbox" data-partner="'+esc(r.id)+'" '+(S.partnerSelected.has(r.id)?"checked":"")+' aria-label="'+esc(r.id)+'"></td><td><b>'+esc(r.id)+'</b><div class="small">'+esc(r.study)+'</div>'+(S.focus.has(r.id)?'<div class="overlap-note">'+L("Aにも選択済み","Also selected in A")+'</div>':"")+'</td><td class="wrap">'+esc(metaLabel(r.treatment))+'<div class="small">vs '+esc(metaLabel(r.control))+' · '+esc(metaLabel(r.tissue))+'</div></td><td>'+ints(r.F_count)+'</td></tr>').join("");
 $("partnerPageLabel").textContent=(S.partnerPage+1)+" / "+pages;$("partnerPrev").disabled=S.partnerPage===0;$("partnerNext").disabled=S.partnerPage>=pages-1;
 $("partnerSelectedN").textContent=L("比較群B：","Group B: ")+n+L(" 有効比較"," eligible comparisons")+(S.partnerSelected.size>n?L("（対象外 "," (excluded: ")+(S.partnerSelected.size-n)+")":"");
 $("partnerSelection").innerHTML=[...S.partnerSelected].map(id=>{const r=metaById.get(id);return '<div class="chip" style="width:100%;display:flex;justify-content:space-between;gap:6px"><span><b>'+esc(id)+'</b> · '+esc(metaLabel(r?.treatment))+' vs '+esc(metaLabel(r?.control))+' · '+esc(metaLabel(r?.tissue))+'<br>'+esc(r?.study)+(S.focus.has(id)?L(" · A・B重複（両群から除外）"," · A/B overlap (excluded from both)"):blocked.has(id)?L(" · 追加除外"," · Additional exclusion"):"")+'</span><button data-remove-partner="'+esc(id)+'" aria-label="'+L("解除","Remove")+'">×</button></div>'}).join("");
}
$("limitPartners").onchange=()=>{if(!$("limitPartners").checked)clearPartners();else $("allPartners").checked=false;renderPartnerSelection();markChanged()};
$("allPartners").onchange=()=>{if($("allPartners").checked){clearPartners();renderPartnerSelection();markChanged()}};
$("partnerSearch").onclick=searchPartners;$("partnerTag").onchange=searchPartners;
["partnerKeyword","partnerStudy","partnerTissue","partnerCategory","partnerId"].forEach(k=>$(k).addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();searchPartners()}}));
$("partnerPrev").onclick=()=>{S.partnerPage--;renderPartnerSelection()};$("partnerNext").onclick=()=>{S.partnerPage++;renderPartnerSelection()};
$("partnerMatchTable").onchange=e=>{if(!partnerLimited()||!e.target.dataset.partner)return;const id=e.target.dataset.partner;if(e.target.checked&&!partnerBlocked().has(id))S.partnerSelected.add(id);else S.partnerSelected.delete(id);renderPartnerSelection();markChanged()};
$("partnerSelection").onclick=e=>{const id=e.target.dataset.removePartner;if(id){S.partnerSelected.delete(id);renderPartnerSelection();markChanged()}};
$("partnerAdd").onclick=()=>{if(!partnerLimited())return;const blocked=partnerBlocked();for(const r of S.partnerMatches)if(!blocked.has(r.id))S.partnerSelected.add(r.id);renderPartnerSelection();markChanged()};
$("partnerClear").onclick=()=>{S.partnerSelected.clear();renderPartnerSelection();markChanged()};
function eligible(){
 const ready=S.mode==="paper"||!!S.built&&!S.builderDirty&&activeBRs().length>0&&[...$("layers").querySelectorAll("input:checked")].length>0;
 return !S.running&&!exportBusy&&!invalidExclusions().length&&ready&&(pairMode()||overallMode()||effectiveFocusIds().length>0&&(!partnerLimited()||selectedPartnerIds().length>0));
}
function nPaperPreview(){
 const q=M.presets.N_paper, nstudies=new Set(q.focus.map(id=>metaById.get(id).study)).size;
 $("nPreview").innerHTML=L("<p><b>論文で使用した固定条件</b></p><p>焦点比較： ","<p><b>Fixed conditions used in the paper</b></p><p>Focal comparisons: ")+q.focus.length+L(" 比較 / "," comparisons / ")+nstudies+L(" 研究</p><p>対象BR：固定54 BR（D / I+ / I0）</p><div class='fixed-exclusion'><strong>追加除外： "," studies</p><p>BRs: 54 fixed BRs (D / I+ / I0)</p><div class='fixed-exclusion'><strong>Additional exclusions: ")+q.exclude.length+L(" 比較（適用済み）</strong><p>"," comparisons (applied)</strong><p>")+esc(q.exclude.join(", "))+L("</p><p>N・P複合欠乏の比較を外部相手から除外する論文の条件です。</p></div>","</p><p>The paper excludes this combined N and P deficiency comparison from the external partners.</p></div>");
}
function nPaperDetails(){
 const q=M.presets.N_paper;
 const rows=q.focus.map((id,i)=>{const r=metaById.get(id);return "<tr><td>N"+(i+1)+"</td><td><b>"+esc(id)+"</b><div class='small'>"+esc(r.study)+"</div></td><td class='wrap'>"+esc(metaLabel(r.treatment))+"<div class='small'>vs "+esc(metaLabel(r.control))+"</div></td><td>"+esc(metaLabel(r.tissue))+"</td></tr>"}).join("");
 const excluded=q.exclude.map(id=>{const r=metaById.get(id);return "<div><b>"+esc(id)+"</b> · "+esc(metaLabel(r.treatment))+" vs "+esc(metaLabel(r.control))+" · "+esc(metaLabel(r.tissue))+" · "+esc(r.study)+"</div>"}).join("");
 return L("<div class='preset-full'><h3>論文に使用した8比較（固定）</h3><div class='tablewrap'><table><thead><tr><th>論文番号</th><th>比較ID / 研究</th><th>処理 / 対照</th><th>組織</th></tr></thead><tbody>","<div class='preset-full'><h3>Eight comparisons used in the paper (fixed)</h3><div class='tablewrap'><table><thead><tr><th>Paper ID</th><th>Comparison ID / study</th><th>Treatment / control</th><th>Tissue</th></tr></thead><tbody>")+rows+L("</tbody></table></div><div class='fixed-note'><strong>論文の除外条件（実際に適用します）</strong>","</tbody></table></div><div class='fixed-note'><strong>Paper exclusion (applied)</strong>")+excluded+L("<p>焦点8比較も外部相手から自動除外します。その他の候補を選びたい場合は「任意の比較を選ぶ」に切り替えてください。</p></div></div>","<p>The eight focal comparisons are also excluded from external partners automatically. To select other comparisons, choose Choose your own comparisons.</p></div></div>");
}
function paperHeading(){
 if(S.mode!=="paper")return;
 $("title").textContent=nPaperMode()?L("N欠乏8比較（Fig.6・7）","Nitrogen deficiency: 8 comparisons (Fig. 6 & 7)"):pairMode()?L("既知ストレス関係5組（Fig.5）","Five known stress pairs (Fig. 5)"):L("固定BRによる処理間解析","Treatment relationships using fixed BRs");
 $("subtitle").textContent=nPaperMode()?L("論文と同じ比較・除外条件でFig.6・7を再現します。","Reproduce Fig. 6 and 7 using the same comparisons and exclusions as the paper."):pairMode()?L("論文に示した5組の処理間の関係を再現します。","Reproduce the relationships between the five treatment pairs in the paper."):L("タグ・キーワード・研究IDなどから関心のある比較を選びます。","Select comparisons of interest by tag, keyword, study ID or other criteria.");
 $("empty").innerHTML=nPaperMode()?L("<h2>論文のN欠乏解析を再現</h2><p>上の固定条件を確認し、解析を実行してください。Fig.6・7と全特徴順位を生成します。</p>","<h2>Reproduce the nitrogen-deficiency analysis</h2><p>Review the fixed conditions above and run the analysis to generate Fig. 6 and 7 and full feature rankings.</p>"):pairMode()?L("<h2>論文の既知ストレス5組を再現</h2><p>上の5組の条件を確認し、解析を実行してください。Fig.5と全特徴順位を生成します。</p>","<h2>Reproduce five known stress pairs</h2><p>Review the five pairs above and run the analysis to generate Fig. 5 and full feature rankings.</p>"):L("<h2>解析対象の比較を選択</h2><p>検索して任意の比較を選ぶか、論文の解析例を選択してください。</p>","<h2>Select comparisons to analyse</h2><p>Search and select comparisons of interest, or choose a paper example.</p>");
 $("runmode").textContent=L("論文準拠（固定54 BR）","Paper-conformant (54 fixed BRs)");
}
function updateSummary(){
 globalThis.CrossaLocale?.lock?.(S.running||exportBusy);
 const studies=new Set([...S.focus].map(id=>metaById.get(id)?.study)),ex=exclusionIds(),invalid=invalidExclusions();
 const ready=S.mode==="paper"||!!S.built&&!S.builderDirty;$("analysisActions").hidden=!ready;$("pendingCard").hidden=!ready;$("forceLabel").hidden=S.mode!=="paper";if(S.mode==="explore"){
  refreshBuildGuide();$("origin").disabled=S.running||exportBusy;
  const layers=[...$("layers").querySelectorAll("input:checked")].map(x=>x.value);
  $("altBackground").textContent=overallMode()?L("採用辺の端点比較が支持する全Fの和集合","Union of all F supported by endpoints of retained edges"):L("焦点比較の全支持Fの和集合","Union of all F supported by focal comparisons");
  $("minStudiesLabel").textContent=overallMode()?L("最低関与研究数（表示）","Minimum participating studies (display)"):L("最低相手研究数（表示）","Minimum partner studies (display)");
  $("minStudiesHelp").textContent=(overallMode()?L("採用辺の両端点に由来する","Hide BR/layer scopes where the number of participating"):L("外部相手の","Hide BR/layer scopes where the number of external partner"))+L("研究数がこの数未満のBR×関係層を非表示にします。0は制限なし。"," studies is below this value. 0 means no limit.");
  $("analysisOptionSummary").textContent=(layers.join(L("・",", "))||L("関係層未選択","No relationship layers selected"))+L(" / 上位 "," / Top ")+val("topK")+L(" 特徴 / "," features / ")+(val("background")==="dictionary"?L("全固定F辞書","Full fixed F dictionary"):overallMode()?L("端点支持Fの和集合","Union of endpoint-supported F"):L("焦点支持Fの和集合","Union of focal-supported F"));
  if(ready&&!overallMode())$("focalBRNotice").textContent=L("全 ","All ")+activeBRs().length+L(" 新規BRを自動で使用します。下で調べたい処理を選んでください。"," new BRs are included automatically. Select treatments below.");
 }
 renderPartnerSelection();
 const note=$("excludeNote");note.textContent=invalid.length?L("登録されていない比較ID：","Unknown comparison IDs: ")+invalid.join(", ")+L("。IDを修正してから実行してください。",". Correct these IDs before running analysis."):(ex.length?L("追加除外 ","Additional exclusions: ")+ex.length+L(" 比較："," comparisons: ")+ex.join(", "):L("追加除外：なし","No additional exclusions"))+(partnerLimited()?L("。AとBに共通する比較は両群から除外されます。",". Comparisons selected in both A and B are excluded from both groups."):L("。焦点比較は自動で外部相手から除外されます。",". Focal comparisons are automatically excluded from external partners."));note.classList.toggle("error",!!invalid.length);
 $("preset").disabled=S.running||exportBusy;
 let txt=pairMode()?L("論文Fig.5の5組（各組の両タグを持つ比較は除外）","Five pairs in Fig. 5 (comparisons carrying both tags excluded from each pair)"):nPaperMode()?L("論文Fig.6・7：固定8比較 / ","Fig. 6 & 7: 8 fixed comparisons / ")+studies.size+L("研究 · 追加除外 "," studies · Additional exclusions: ")+ex.length+L("比較（適用）"," comparisons (applied)"):S.mode==="paper"?L("固定54 BR ・焦点 ","54 fixed BRs · Focal: ")+S.focus.size+L(" 比較 / "," comparisons / ")+studies.size+L(" 研究 ・追加相手除外 "," studies · Additional exclusions: ")+ex.length+L(" 比較"," comparisons"):!S.built||S.builderDirty?L("まず条件を設定して新規BRを構築してください。","Set conditions and construct new BRs first."):(overallMode()?S.brs.size+" / "+S.built.catalog.length+L(" 新規BRを選択"," new BRs selected"):L("全 ","All ")+activeBRs().length+L(" 新規BR（自動） · 焦点 "," new BRs (automatic) · Focal: ")+S.focus.size+L(" 比較 / "," comparisons / ")+studies.size+L(" 研究"," studies"));
 if(partnerLimited()&&ready)txt=(S.mode==="paper"?L("固定54 BR","54 fixed BRs"):L("全 ","All ")+activeBRs().length+L(" 新規BR（自動）"," new BRs (automatic)"))+" · A "+effectiveFocusIds().length+" × B "+selectedPartnerIds().length+L(" 比較"," comparisons")+" · Fig. 5 + 6 + 7";
 $("runSummary").textContent=txt;$("pendingText").textContent=txt;$("run").disabled=!eligible();$("runTop").disabled=!eligible();
 let detail="";
 if(pairMode())detail=$("pairPreview").innerHTML;
 else if(nPaperMode())detail=nPaperDetails();
 else if(S.mode==="explore"&&(!S.built||S.builderDirty))detail=L("<p class='hint'>新しいBRを構築してから、調べたい対象を選択します。既存54 BRは利用しません。</p>","<p class='hint'>Construct new BRs, then select the comparisons to analyse. The original 54 BRs are not used.</p>");
 else if(overallMode()){
  detail=L("<p><b>選択BR：</b>","<p><b>Selected BRs: </b>")+esc([...S.brs].map(brname).join(", ")||L("未選択","None selected"))+"</p>";
 }else{
  const ids=effectiveFocusIds(),pair=partnerLimited(),b=selectedPartnerIds(),overlap=overlapIds();
  const brief=values=>values.slice(0,8).map(id=>{const r=metaById.get(id);return "<div>"+esc(r.id+" · "+metaLabel(r.treatment)+" vs "+metaLabel(r.control)+" · "+metaLabel(r.tissue)+" · "+r.study)+"</div>"}).join("")+(values.length>8?"<div>"+L("ほか ","Plus ")+(values.length-8)+L(" 比較（全件は左欄）"," comparisons (full list on the left)")+"</div>":"");
  detail=L("<p><b>解析目的：</b>","<p><b>Analysis purpose: </b>")+(pair?L("二つの比較群 A × B の関係（Fig. 5＋6・7）","Relationship between two groups A × B (Fig. 5 + 6 & 7)"):L("選択比較群と全外部比較の関係（Fig. 6・7）","Selected group versus all external comparisons (Fig. 6 & 7)"))+"</p>";
  detail+="<p><b>"+L("比較群A：","Group A: ")+"</b>"+ids.length+L(" 比較"," comparisons")+"</p><div class='tablewrap' style='padding:8px;font-size:12px'>"+brief(ids)+"</div>";
  if(pair){detail+="<p><b>"+L("比較群B：","Group B: ")+"</b>"+b.length+L(" 比較"," comparisons")+"</p><div class='tablewrap' style='padding:8px;font-size:12px'>"+brief(b)+"</div>";
   if(overlap.length)detail+="<p class='hint'><b>"+L("両群から除外する重複比較：","Overlaps excluded from both groups: ")+"</b>"+esc(overlap.join(", "))+"</p>";
  }else detail+=L("<p><b>外部相手：</b>全外部比較（相手比較の指定なし）</p>","<p><b>External partners: </b>All external comparisons (no restriction)</p>");
  detail+="<p class='hint'>"+L("追加の相手除外：","Additional partner exclusions: ")+esc(ex.join(", ")||L("なし","None"))+"</p>";
 }
 $("pendingDetail").innerHTML=detail;$("buildBR").disabled=S.running||exportBusy||S.mode!=="explore";
}
function markChanged(){if(!S.running){S.resultsDirty=!!S.current;status(S.current?L("条件変更後は、もう一度解析を実行してください。表示中は前回結果です。","Settings have changed. Run the analysis again; the displayed results are from the preceding run."):L("解析対象と条件を確認して実行してください。","Review the selected comparisons and settings, then run the analysis."));updateSummary()}}
function clearFocus(){S.focus.clear();$("exclude").value="";queryFields.forEach(f=>$(f).value="");$("candidates").checked=false;S.matches=[];S.page=0}
function paperPairPreview(){
 const rows=PAIRS.map(([a,b])=>{let A=new Set(filterComparisons(M,{tag:a}).map(x=>x.id)),B=new Set(filterComparisons(M,{tag:b}).map(x=>x.id));let both=[...A].filter(i=>B.has(i));return '<div>'+esc(a)+' × '+esc(b)+'：'+(A.size-both.length)+' / '+(B.size-both.length)+L(' 比較（両タグ除外 '," comparisons (both tags excluded: ")+both.length+'）</div>'});$("pairPreview").innerHTML=rows.join("");
}
function applyPreset(){
 if(S.running||exportBusy){$("preset").value=S.preset;return}const k=val("preset");clearFocus();clearPartners();S.preset=k;S.current=null;S.config=null;$("results").hidden=true;$("empty").hidden=false;
 if(k==="N_paper"){const q=M.presets.N_paper;S.focus=new Set(q.focus);nPaperPreview()}
 if(k==="Fig5")paperPairPreview();
 paperHeading();resetOrigin();renderSelection();markChanged();
}
function search(){S.matches=findComparisons(focusFilters());S.page=0;renderMatches()}
function renderMatches(){const len=S.matches.length,limit=20,pages=Math.max(1,Math.ceil(len/limit));S.page=Math.max(0,Math.min(S.page,pages-1));$("matchCount").textContent=len?ints(len)+L(" 比較候補 · "," matches · ")+ints(S.focus.size)+L(" 選択"," selected"):L("候補未選択または検索結果なし","No matches, or search not yet performed");
 $("selectMatches").textContent=len?L("候補 ","Add ")+ints(len)+L(" 件を追加"," matches"):L("候補を追加","Add matches");$("selectMatches").disabled=!len;
 $("matchTable").querySelector("tbody").innerHTML=S.matches.slice(S.page*limit,(S.page+1)*limit).map(r=>'<tr><td><input type="checkbox" class="compareCheck" data-id="'+esc(r.id)+'" '+(S.focus.has(r.id)?"checked":"")+' aria-label="'+esc(r.id)+'"></td><td><b>'+esc(r.id)+'</b><div class="small">'+esc(r.study)+'</div></td><td class="wrap">'+esc(metaLabel(r.treatment))+'<div class="small">vs '+esc(metaLabel(r.control))+' · '+esc(metaLabel(r.tissue))+'</div></td><td>'+ints(r.F_count)+'</td></tr>').join("");
 $("matchPage").textContent=(S.page+1)+" / "+pages;$("matchPrev").disabled=S.page===0;$("matchNext").disabled=S.page>=pages-1}
function renderSelection(){
 const studies=new Set([...S.focus].map(id=>metaById.get(id)?.study));$("selectedN").textContent=L("焦点比較 ","Focal comparisons: ")+S.focus.size+L(" 件（"," (")+studies.size+L(" 研究）"," studies)");
 $("selectedSummary").textContent=S.focus.size?L("選択比較と処理：下の一覧に表示。","Selected comparisons and treatments are listed below."):L("解析対象は未選択です。","No comparisons selected.");
 $("selection").innerHTML=[...S.focus].map(id=>{const r=metaById.get(id);return '<div class="chip" style="width:100%;display:flex;justify-content:space-between;gap:6px"><span><b>'+esc(id)+'</b> · '+esc(metaLabel(r?.treatment))+' vs '+esc(metaLabel(r?.control))+' · '+esc(metaLabel(r?.tissue))+'<br>'+esc(r?.study)+'</span><button data-remove="'+esc(id)+L('" aria-label="解除">×</button></div>',"\" aria-label=\"Remove\">×</button></div>")}).join("");
 renderMatches();updateSummary();
}

$("preset").onchange=applyPreset;
$("search").onclick=search;$("tag").onchange=search;
queryFields.forEach(k=>$(k).addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();search()}}));
$("candidates").onchange=search;$("matchPrev").onclick=()=>{S.page--;renderMatches()};$("matchNext").onclick=()=>{S.page++;renderMatches()};
$("matchTable").addEventListener("change",ev=>{if(!fixedPaperPreset()&&ev.target.classList.contains("compareCheck")){const id=ev.target.dataset.id;ev.target.checked?S.focus.add(id):S.focus.delete(id);renderSelection();markChanged()}});
$("selection").onclick=e=>{const k=e.target.dataset.remove;if(k&&!fixedPaperPreset()){S.focus.delete(k);renderSelection();markChanged()}};
$("selectMatches").onclick=()=>{if(fixedPaperPreset())return;if(S.matches.length===M.comparisons.length&&!confirm(L("全1,150比較を焦点にすると外部相手は残りません。追加しますか？","Selecting all 1,150 comparisons as focal leaves no external partners. Add all?")))return;for(const r of S.matches)S.focus.add(r.id);renderSelection();markChanged()};
$("clearSelection").onclick=()=>{if(fixedPaperPreset())return;S.focus.clear();renderSelection();markChanged()};
function showBR(){const terms=val("brSearch").toLowerCase().split(/[,，]+/).map(x=>x.trim()).filter(Boolean),catalog=S.built?.catalog||[];
 $("brList").innerHTML=catalog.filter(b=>!terms.length||terms.some(t=>(brname(b.index)+" "+b.id+" "+b.sources.join(" ")).toLowerCase().includes(t))).map(b=>'<label class="br-option"><input type="checkbox" value="'+b.index+'" '+(S.brs.has(b.index)?"checked":"")+'><b>'+brname(b.index)+'</b><span>'+b.nodes.length+L(' 比較 / '," comparisons / ")+b.studies+L(' 研究<br>'," studies<br>")+esc(b.sources.join(" · "))+'<br>D: '+ints(b.edgeCounts[0])+' · I+: '+ints(b.edgeCounts[1])+' · I0: '+ints(b.edgeCounts[2])+'</span></label>').join("");
 $("brCount").textContent=S.brs.size+L(" BR 選択"," BRs selected");
 $("buildOverview").hidden=!overallMode()||!S.built||S.builderDirty;
 $("catalogMainSummary").textContent=S.built?S.built.catalog.length+L(" BR / 選択 "," BRs / selected: ")+S.brs.size+L(" · 構築条件 "," · Construction ID: ")+S.built.run:"";
 $("catalogTable").querySelector("tbody").innerHTML=catalog.filter(b=>!terms.length||terms.some(t=>(brname(b.index)+" "+b.id+" "+b.sources.join(" ")).toLowerCase().includes(t))).map(b=>'<tr><td><input type="checkbox" data-newbr="'+b.index+'" '+(S.brs.has(b.index)?"checked":"")+'></td><td><b>'+brname(b.index)+'</b></td><td>'+b.nodes.length+'</td><td>'+b.studies+'</td><td>'+b.edgeCounts.map(ints).join(" / ")+'</td><td class="wrap">'+esc(b.sources.join(" · "))+' · C≥'+b.threshold+'</td><td><button class="mini-button" data-catalog="'+b.index+L('">一覧</button></td></tr>',"\">View</button></td></tr>")).join("");
 }
$("brSearch").oninput=showBR;$("brAll").onclick=()=>{S.brs=new Set((S.built?.catalog||[]).map(b=>b.index));showBR();markChanged()};$("brClear").onclick=()=>{S.brs.clear();showBR();markChanged()};
$("brList").onchange=e=>{if(e.target.type==="checkbox"){let n=Number(e.target.value);e.target.checked?S.brs.add(n):S.brs.delete(n);showBR();markChanged()}};
 $("catalogTable").onchange=e=>{if(e.target.dataset.newbr){const n=+e.target.dataset.newbr;e.target.checked?S.brs.add(n):S.brs.delete(n);showBR();markChanged()}};
 $("catalogTable").onclick=e=>{const i=e.target.dataset.catalog;if(!i||!S.built)return;const b=S.built.catalog.find(r=>r.index===+i);if(!b)return;S.catalogInspect=i;
 $("catalogDetail").innerHTML="<h3>"+brname(b.index)+L(" の構成比較（"," member comparisons (")+b.nodes.length+L("件）</h3><div class='tablewrap'><table><thead><tr><th>比較ID</th><th>研究</th><th>処理・対照</th><th>カテゴリー</th></tr></thead><tbody>",")</h3><div class='tablewrap'><table><thead><tr><th>Comparison ID</th><th>Study</th><th>Treatment / control</th><th>Category</th></tr></thead><tbody>")+b.nodes.map(i=>{const r=M.comparisons[i];return "<tr><td>"+esc(r.id)+"</td><td>"+esc(r.study)+"</td><td class='wrap'>"+esc(metaLabel(r.treatment)+" vs "+metaLabel(r.control))+"</td><td>"+esc(r.category)+"</td></tr>"}).join("")+"</tbody></table></div>"};
function resetOrigin(){const full=overallMode(),pair=pairMode(),fixed=fixedPaperPreset(),ready=S.mode==="paper"||!!S.built&&!S.builderDirty;
 $("comparisonCard").hidden=fixed||full||!ready;$("purposeCard").hidden=fixed||full||!ready;$("partnerCard").hidden=fixed||full||!ready||!partnerLimited();$("pairPreview").hidden=!pair;$("nPreview").hidden=!nPaperMode();$("presetHint").textContent=fixed?L("論文と同じ固定条件です。別の候補を調べる場合は「任意の比較を選ぶ」に変更してください。","Fixed conditions match the paper. To choose other comparisons, select Choose your own comparisons."):L("任意の比較を選ぶ場合は、下の検索・選択を利用します。","To choose your own comparisons, use the search and selection tools below.");$("exploreOptions").hidden=S.mode!=="explore"||!ready;$("buildOverview").hidden=!full||!ready;
 if(S.mode==="explore"){
  $("brSelectionPanel").hidden=!full||!ready;
  $("focalBRNotice").hidden=full||!ready;
  $("exploreAnalysisOptions").hidden=!ready;
 }
 updateSummary()}
function initPage(){const m=PAGE_MODE;S.current=null;S.config=null;clearFocus();S.preset="";$("preset").value="";E=m==="paper"?FROZEN:S.exploreEngine||FROZEN;
 $("results").hidden=true;$("empty").hidden=false;$("presetsBox").hidden=m!=="paper";$("buildPanel").hidden=m!=="explore";$("modeHint").textContent=m==="paper"?L("固定54 BRを用いて処理間の関係を解析します。BR構築条件・計算方法は変更しません。","Investigate treatment relationships using the 54 fixed BRs. BR construction and analysis methods remain fixed."):L("固定FからBRを新規構築し、関心のある処理間の関係を調べます。","Construct new BRs using fixed F and investigate relationships between treatments of interest.");
 $("title").textContent=m==="paper"?L("固定BRとの機能的関連","Functional associations using fixed BRs"):L("新しいBRを探索","Explore new BRs");$("subtitle").textContent=m==="paper"?L("タグ・キーワード・研究IDなどから関心のある比較を選択します。","Select comparisons of interest by tag, keyword or study ID."):L("類似度・Louvain resolution・統合条件を指定し、BRを再構築します。","Specify similarity, Louvain resolution and union conditions to construct new BRs.");$("runmode").textContent=m==="paper"?L("論文準拠","Paper-conformant"):L("自由探索","Exploration");
 $("empty").innerHTML=m==="paper"?L("<h2>解析対象の比較を選択</h2><p>検索して任意の比較を選ぶか、論文の解析例を選択してください。</p>","<h2>Select comparisons to analyse</h2><p>Search and select comparisons of interest, or choose a paper example.</p>"):L("<h2>まず新しいBRを構築</h2><p>左の設定を確認して「BRを構築」を押してください。構築完了後に解析したい処理を選択します。</p>","<h2>Construct new BRs first</h2><p>Review the settings on the left and select Construct BRs. When construction is complete, select treatments to analyse.</p>");
 if(m==="paper")paperHeading();resetOrigin();renderSelection();showBR();markChanged();
}
function explorationHeading(){
 if(S.mode!=="explore"||!S.built||S.builderDirty)return;
 const n=S.built.catalog.length;
 $("title").textContent=overallMode()?L("新規BRの機能的特徴","Functional features of new BRs"):L("新規BRによる処理間解析","Treatment relationships using new BRs");
 $("subtitle").textContent=overallMode()?L("調べたいBRを選択して全特徴を解析します。","Select BRs to inspect their full feature profiles."):L("全 ","All ")+n+L(" 新規BRを用いて、関心のある処理と外部比較との関係を解析します。"," new BRs are used to investigate the relationships between treatments of interest and external comparisons.");
 $("empty").innerHTML=overallMode()?L("<h2>調べたいBRを選択</h2><p>新規BRを選択して「解析を実行」を押してください。</p>","<h2>Select BRs to inspect</h2><p>Choose new BRs and select Run analysis.</p>"):L("<h2>関心のある処理を選択</h2><p>全 ","<h2>Select treatments of interest</h2><p>All ")+n+L(" 新規BRを自動で使用します。左の検索欄で実験比較を選んで解析を実行してください。</p>"," new BRs are included automatically. Search and select comparisons on the left, then run the analysis.</p>");
}
$("origin").onchange=()=>{if(S.mode!=="explore"||S.running||exportBusy)return;S.current=null;S.config=null;$("results").hidden=true;$("empty").hidden=false;explorationHeading();resetOrigin();showBR();markChanged()};
["topK","catK","background","minF","minStudies","minPrevalence","minDelta","force"].forEach(id=>$(id).addEventListener("change",markChanged));$("exclude").oninput=()=>{markChanged()};$("exclude").onchange=()=>{markChanged()};$("layers").onchange=markChanged;
const buildIds=["buildNetwork","dRes","iConfig","minShared","minJ","minStrict","minNodes","mergeBR","mergeJ","buildSeed","adoptMode","adoptC","adoptShared","adoptJ"];
function refreshBuildGuide(){
 if(S.mode!=="explore")return;
 const net=val("buildNetwork"),paper=val("adoptMode")==="paper",merge=net==="both"&&$("mergeBR").checked;
 const show=(k,v,inactive=false)=>{const el=$("help-"+k);el.textContent=L("現在：","Current: ")+v;el.classList.toggle("inactive",inactive)};
 const numText=(k,suffix="")=>val(k)?val(k)+suffix:L("未入力","Not entered");
 show("buildNetwork",({both:L("直接と間接の両方","Direct and indirect"),D:L("直接のみ","Direct only"),I:L("間接のみ","Indirect only")})[net]||L("未選択","None selected"));
 show("dRes",net==="I"?L("未使用（間接のみ）","Not used (indirect only)"):numText("dRes"),net==="I");
 show("iConfig",net==="D"?L("未使用（直接のみ）","Not used (direct only)"):numText("iConfig"),net==="D");
 show("minShared",net==="I"?L("未使用（間接のみ）","Not used (indirect only)"):numText("minShared"," F"),net==="I");
 show("minJ",net==="I"?L("未使用（間接のみ）","Not used (indirect only)"):numText("minJ"),net==="I");
 show("minStrict",numText("minStrict",L(" 比較"," comparisons")));
 show("minNodes",numText("minNodes",L(" 比較"," comparisons")));
 show("mergeBR",net!=="both"?L("未使用（両方を設定した場合のみ）","Not used (requires both networks)"):merge?L("オン","On"):L("オフ","Off"),!merge);
 show("mergeJ",merge?numText("mergeJ"):L("未使用（和集合追加なし）","Not used (union generation off)"),!merge);
 show("buildSeed",numText("buildSeed"));
 show("adoptMode",paper?L("論文規則","Paper rule"):L("任意のC閾値","Custom C threshold"));
 show("adoptC",paper?L("未使用（論文規則）","Not used (paper rule)"):numText("adoptC"),paper);
 show("adoptShared",numText("adoptShared"," F"));show("adoptJ",numText("adoptJ"));
 const e=$("buildHelpStatus");
 try{const c=buildConfig(),d=c.configs.filter(x=>x.kind==="D").length,i=c.configs.filter(x=>x.kind==="I").length;e.textContent=L("現在の構築設定：直接 ","Current construction settings: ")+d+L(" 組・間接 "," direct, ")+i+L(" 組 ／ 和集合追加 "," indirect / Union generation: ")+(c.merge?L("あり","On"):L("なし","None"))+L(" ／ 間接採択 "," / Indirect edge selection: ")+(paper?L("論文規則","Paper rule"):"C ≧ "+c.adoptC);e.classList.remove("error")}
 catch(err){e.textContent=L("設定を確認してください：","Check settings: ")+err.message;e.classList.add("error")}
}

function focusBuildGuide(key){
 if(S.mode!=="explore")return;
 const guide=$("parameterGuide"),body=$("parameterGuideBody");
 guide.open=true;
 for(const el of body.querySelectorAll(".param-row.is-focused"))el.classList.remove("is-focused");
 const row=$("help-"+key).closest?.(".param-row");if(!row)return;
 row.classList.add("is-focused");
 if(body.scrollHeight>body.clientHeight&&body.clientHeight&&row.getBoundingClientRect){
  body.scrollTop+=row.getBoundingClientRect().top-body.getBoundingClientRect().top-4;
 }
}
function buildDirty(){if(S.mode==="explore")$("parameterGuide").open=true;S.builderDirty=true;$("downloadCatalog").hidden=true;$("buildStatus").textContent=L("構築条件が変わりました。新しい条件でBRを構築してください。","Construction settings have changed. Construct BRs again with the new settings.");$("results").hidden=true;$("empty").hidden=false;$("empty").innerHTML=L("<h2>新しい条件でBRを構築</h2><p>左の構築条件を確認し、「BRを構築」を押してください。</p>","<h2>Construct BRs with the new settings</h2><p>Review the construction settings on the left, then select Construct BRs.</p>");resetOrigin();updateSummary()}
for(const id of buildIds){$(id).onfocus=()=>focusBuildGuide(id);$(id).oninput=refreshBuildGuide;$(id).onchange=()=>{if(id==="iConfig"&&val("iConfig")!=="0.4:0.7, 0.4:1.4, 0.3:1, 0.5:1"){$("adoptMode").value="custom";const c=Number(val("iConfig").split(":")[0]);if(Number.isFinite(c))$("adoptC").value=String(c)}buildDirty()};}
$("paperBuild").onclick=()=>{if(S.running)return;const defaults={buildNetwork:"both",dRes:"0.7, 1.4",iConfig:"0.4:0.7, 0.4:1.4, 0.3:1, 0.5:1",minShared:1,minJ:0,minStrict:1,minNodes:2,mergeJ:0.5,buildSeed:20261213,adoptMode:"paper",adoptC:.4,adoptShared:1,adoptJ:0};for(const [k,v] of Object.entries(defaults))$(k).value=String(v);$("mergeBR").checked=true;buildDirty()};
function buildConfig(){
 const check=(v,lo,hi,name)=>{if(!Number.isFinite(v)||v<lo||v>hi)throw Error(name+L(" の範囲: "," range: ")+lo+"–"+hi);return v};
 const number=(id,lo,hi,integer=false)=>{if(!val(id))throw Error(id+L("を入力してください",": enter a value"));const v=check(Number(val(id)),lo,hi,id);if(integer&&!Number.isInteger(v))throw Error(id+L("は整数"," must be an integer"));return v};
 let configs=[],net=val("buildNetwork");
 if(net!=="I")for(const token of val("dRes").split(/[,，]+/)){if(!token.trim())throw Error(L("直接resolutionを入力","Enter direct resolution"));configs.push({kind:"D",C:0,resolution:check(+token,.01,10,"resolution")})}
 if(net!=="D")for(const token of val("iConfig").split(/[,，]+/)){const a=token.split(":");if(a.length!==2||!a.every(x=>x.trim()))throw Error(L("C:resolution 形式で入力","Enter C:resolution"));configs.push({kind:"I",C:check(+a[0],0,1,"C"),resolution:check(+a[1],.01,10,"resolution")})}
 configs=[...new Map(configs.map(c=>[JSON.stringify(c),c])).values()];if(!configs.length||configs.length>20)throw Error(L("構築条件は1〜20組","Specify 1–20 construction settings"));
 return {configs,minShared:number("minShared",1,225090,true),minJ:number("minJ",0,1),minStrict:number("minStrict",1,1150,true),minNodes:number("minNodes",2,1150,true),merge:$("mergeBR").checked&&net==="both",mergeJ:number("mergeJ",0,1),adoption:val("adoptMode"),adoptC:number("adoptC",0,1),adoptShared:number("adoptShared",1,225090,true),adoptJ:number("adoptJ",0,1),seed:number("buildSeed",0,4294967295,true)}
}
$("buildBR").onclick=async()=>{if(S.running||exportBusy)return;let cfg;try{cfg=buildConfig()}catch(e){$("buildStatus").textContent=LM(e.message);return}
 S.running=true;S.cancel=false;S.builderDirty=true;for(const id of buildIds)$(id).disabled=true;$("buildCancel").hidden=false;$("downloadCatalog").hidden=true;$("results").hidden=true;$("empty").hidden=false;$("empty").innerHTML=L("<h2>BRを構築しています</h2><p>進捗は左の構築状況に表示されます。</p>","<h2>Constructing BRs</h2><p>Progress is shown on the left.</p>");resetOrigin();updateSummary();$("buildStatus").textContent=L("構築中…","Constructing…");
 try{const b=await BUILDER.build(cfg,msg=>$("buildStatus").textContent=LM(msg),()=>{if(S.cancel)throw Error(L("構築を中止しました","Construction cancelled"))});if(S.cancel)throw Error(L("中止","Cancelled"));S.built=b;S.exploreEngine=await FROZEN.forBuilt(b);E=S.exploreEngine;S.builderDirty=false;S.brs=new Set();S.catalogInspect=null;$("catalogDetail").innerHTML="";S.current=null;$("results").hidden=true;$("empty").hidden=false;
 $("buildStatus").textContent=b.catalog.length+L(" 個の新規BR構築完了 · "," new BRs constructed · ")+b.unassigned+L(" 比較が未所属"," unassigned comparisons");
 $("catalogSummary").textContent=b.catalog.length+L(" 個の新規BRを構築しました。関心のある処理を検索して選択するか、BRの特徴を確認できます。"," new BRs constructed. Search and select treatments of interest, or inspect BR features.");
 explorationHeading();
 $("downloadCatalog").hidden=false;$("parameterGuide").open=false;showBR();resetOrigin();
 }catch(e){console.error(e);$("buildStatus").textContent=LM(e.message);S.builderDirty=true;$("downloadCatalog").hidden=true;$("empty").innerHTML=L("<h2>BRの構築が完了していません</h2><p>左の構築状況を確認し、条件を見直してから再実行してください。</p>","<h2>BR construction is incomplete</h2><p>Review the construction status and settings on the left and try again.</p>");resetOrigin()}
 finally{S.running=false;for(const id of buildIds)$(id).disabled=false;$("buildCancel").hidden=true;updateSummary()}
};
$("downloadCatalog").onclick=()=>{if(!S.built||S.builderDirty)return;const b=S.built;download(new Blob([JSON.stringify({run:b.run,config:b.config,stats:b.stats,catalog:b.catalog.map(r=>({...r,comparisonIDs:r.nodes.map(i=>M.comparisons[i].id)})),edgeOffset:Array.from(b.edgeOffset),edgeColumns:["A_index","B_index","shared_F","adopt_I","adopt_D"],edges:Array.from(b.edges)},null,0)],{type:"application/json"}),"CROSSA_"+b.run+"_BR_catalog.json")};
function readConfig(){const paper=S.mode==="paper",overall=overallMode(),exclude=exclusionIds();
 const only=partnerLimited();
 const int=(id,min,max)=>Math.min(max,Math.max(min,Math.round(num(id,min))));
 const eq=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x)),p=paper&&M.presets[S.preset],valid=p&&eq([...S.focus],p.focus)&&eq([...new Set(exclude)],p.exclude)?S.preset:pairMode()?"Fig5":null;
 return {mode:S.mode,overall,focus:overall?[]:effectiveFocusIds(),focusRequestedIds:overall?[]:[...S.focus],analysisPurpose:pairMode()?"paper_fig5":overall?"whole_br":only?"two_groups":"external",overlapExcludedIds:overlapIds(),exclude:[...new Set(exclude)],preset:valid,forceRecompute:$("force").checked,brs:activeBRs(),layers:paper?LAYERS.slice():[...$("layers").querySelectorAll("input:checked")].map(n=>n.value),partnerIds:only?selectedPartnerIds():null,partnerRequestedIds:only?[...S.partnerSelected]:null,partnerFilters:null,background:paper?"dictionary":val("background"),top:paper?3:int("topK",1,30),catK:paper?12:int("catK",1,50),minF:paper?0:int("minF",0,225090),minStudies:paper?0:int("minStudies",0,303),minPrevalence:paper?null:num("minPrevalence",null),minDelta:paper?null:num("minDelta",null),dataset:M.dataset,BR_construction:paper?null:{run:S.built.run,settings:S.built.config,stats:S.built.stats,catalog:S.built.catalog},focusFilters:focusFilters()};}
$("buildCancel").onclick=()=>{S.cancel=true;$("buildStatus").textContent=L("構築を中止しています…","Cancelling construction…")};
$("cancel").onclick=()=>{S.cancel=true;status(L("中止を処理しています…","Cancelling…"))};
$("run").onclick=async()=>{if(!eligible())return;const c=readConfig();S.running=true;S.cancel=false;updateSummary();$("cancel").hidden=false;document.body.classList.add("busy");status(L("解析を準備中…","Preparing analysis…"));
 try{if(c.overall&&c.brs.length>30&&!confirm(L("多くの新規BRを再集計します。処理に時間・メモリを要します。続行しますか？","Aggregating many new BRs may require substantial time and memory. Continue?")))return;
  const check=()=>{if(S.cancel)throw Error(L("解析を中止しました","Analysis cancelled"))};
  let r=c.preset==="Fig5"?await FROZEN.queryPaperPairs(PAIRS,msg=>status(LM(msg)),check):await E.query(c,msg=>status(LM(msg)),check);if(c.analysisPurpose==="two_groups")r=await E.addPairSummary(r,c,msg=>status(LM(msg)),check);check();S.current=r;S.config=c;S.resultsDirty=false;S.visible=r.scopes.map((s,i)=>[s,i]).filter(([s])=>s.F>=c.minF&&s.partner_studies>=c.minStudies).map(([,i])=>i);if(r.customPair)S.visible.sort((a,b)=>Number(!!r.scopes[b].aggregate)-Number(!!r.scopes[a].aggregate));S.rankPage=0;S.rankRows=[];S.figures=[];status(L("解析完了 · ","Analysis complete · ")+LM(r.source));renderResults();
 }catch(err){console.error(err);status(LM(err.message||err),true)}
 finally{S.running=false;$("cancel").hidden=true;document.body.classList.remove("busy");updateSummary()}
};
$("runTop").onclick=()=>$("run").click();
function switchTab(t){S.tab=t;for(const b of document.querySelectorAll("[data-tab]"))b.classList.toggle("active",b.dataset.tab===t);for(const x of ["figures","rank","scopes","exports"])$("tab-"+x).hidden=t!==x;if(t==="rank"&&S.current)renderRank()}
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
function groupName(s){return s.aggregate?L("A × B（BR横断）","A × B (across BRs)"):s.pair_label||brname(s.BR_index)}
function scopeName(s){return groupName(s)+" / "+s.layer+" · "+ints(s.F)+" F"}
function renderResults(){
 const r=S.current,c=S.config,pair=r.kind==="paperPairs",nBR=new Set(r.edges.map(s=>s.BR_ID)).size,active=r.scopes.filter(s=>s.F>0).length,all=new Set();for(const x of r.evidence)for(const f of x)all.add(f);
 $("empty").hidden=true;$("results").hidden=false;$("runmode").textContent=c.mode==="paper"?L("論文準拠（固定54 BR）","Paper-conformant (54 fixed BRs)"):L("自由探索（新規BR）","Exploration (new BRs)");
 $("title").textContent=r.customPair?L("二つの比較群 A × B の関係","Relationship between two comparison groups A × B"):pair?L("既知ストレス関係5組（Fig.5）","Five known stress pairs (Fig. 5)"):c.preset==="N_paper"?L("N欠乏8比較（論文Fig.6・7）","Nitrogen deficiency: 8 comparisons (paper Fig. 6 & 7)"):c.overall?L("新規BRの機能的特徴","Functional features of new BRs"):L("選択した実験条件の機能的関連","Functional associations of selected experimental conditions");
 $("subtitle").textContent=LM(r.source)+" · "+(r.customPair?"A "+c.focus.length+" × B "+c.partnerIds.length+L(" 比較 · Fig. 5形式とBR別Fig. 6・7形式"," comparisons · Fig. 5 style and BR-specific Fig. 6 & 7 style"):pair?L("各処理集合間の採用ペアとFをBR横断で重複除去","Retained pairs and F deduplicated across BRs for each treatment pair"):c.overall?L("両端点の根拠Fを重複除去","Evidence F deduplicated across both endpoints"):L("焦点比較 ","Focal comparisons: ")+c.focus.length+L(" 件 → 外部比較"," → external comparisons"));
 const totalBR=c.mode==="paper"?54:c.BR_construction?.catalog.length||0;
 $("resultsStats").innerHTML=[[L("関連BR","Associated BRs"),nBR,(c.mode==="paper"?L("固定","Fixed: "):L("新規","New: "))+totalBR+L("中"," available")],[L("根拠のある集計範囲","Scopes with evidence"),active,L("全集計範囲 ","Total scopes: ")+r.scopes.length],[L("採用関係（延べ）","Retained relationships (rows)"),r.edges.length,L("BR間・D/I+の重複可","Overlap across BRs and D/I+ allowed")],[L("重複除去F","Unique evidence F"),all.size,L("全解析の和集合","Union across all analysis scopes")]].map(([a,b,d])=>'<div class="stat"><small>'+esc(a)+'</small><strong>'+ints(b)+'</strong><div class="sub">'+esc(d)+'</div></div>').join("");
 $("resultNotice").textContent=(!r.edges.length?L("採用関係がありません。生物学的関連が存在しないことを意味しません。 ","No retained relationships. This does not establish the absence of biological associations. "):"")+(r.scopes.length?L("順位背景：","Ranking background: ")+(r.background==="focal"&&r.backgroundF?(c.overall?L("端点支持Fの和集合（","Union of endpoint-supported F ("):L("焦点支持Fの和集合（","Union of focal-supported F ("))+ints(r.backgroundF)+L(" F）"," F)"):L("全固定F辞書（225,090 F）","Full fixed F dictionary (225,090 F)"))+L("。代表特徴は上位",". Representatives are the union of the top ")+c.top+L("特徴の和集合。灰色は根拠Fなし、淡黄色は0%。"," features per scope. Grey = no evidence F; pale yellow = 0%."):L("条件に該当する採用BR edgeがありません。生物学的関連が存在しないことを意味しません。","No retained BR edges meet these conditions. This does not establish the absence of biological associations."))+(S.visible.length!==r.scopes.length?L(" 表示条件により "," Displaying ")+S.visible.length+" / "+r.scopes.length+L(" 範囲を表示。"," scopes after applying display conditions."):"");
 const frows=ids=>ids.map(id=>{const x=metaById.get(id);return '<tr><td>'+esc(id)+'</td><td>'+esc(x?.study)+'</td><td class="wrap">'+esc(metaLabel(x?.treatment))+' vs '+esc(metaLabel(x?.control))+'</td><td>'+esc(metaLabel(x?.tissue))+'</td></tr>'}).join("");
 const ftable=ids=>L('<div class="tablewrap"><table><thead><tr><th>比較ID</th><th>研究</th><th>処理 / 対照</th><th>組織</th></tr></thead><tbody>',"<div class=\"tablewrap\"><table><thead><tr><th>Comparison ID</th><th>Study</th><th>Treatment / control</th><th>Tissue</th></tr></thead><tbody>")+frows(ids)+'</tbody></table></div>';
 let conditions=pair?r.pairSets.map(t=>'<details><summary>'+esc(t.A+' × '+t.B)+' · '+t.focus.length+' / '+t.partner.length+L(' 比較 · 両タグ除外 '," comparisons · Both tags excluded: ")+t.exclude_both.length+L('</summary><p><b>端点A</b></p>',"</summary><p><b>Endpoint A</b></p>")+ftable(t.focus)+L('<p><b>端点B</b></p>',"<p><b>Endpoint B</b></p>")+ftable(t.partner)+L('<p>両タグを持つ比較（除外）：',"<p>Comparisons carrying both tags (excluded): ")+esc(t.exclude_both.join(", ")||L("なし","None"))+'</p></details>').join(""):c.overall?L("<p>新規BR全体。両端点を同じ根拠集合として集計。</p>","<p>Whole new BRs. Evidence from both endpoints is pooled and deduplicated.</p>"):(r.customPair?L("<p><b>比較群A（有効比較）：</b>","<p><b>Group A (eligible comparisons): </b>"):L("<p><b>焦点比較：</b>","<p><b>Focal comparisons: </b>"))+c.focus.length+L("比較 / "," comparisons / ")+new Set(c.focus.map(id=>metaById.get(id)?.study)).size+L("研究</p>"," studies</p>")+ftable(c.focus)+L("<p><b>追加の相手除外：</b>","<p><b>Additional partner exclusions: </b>")+esc(c.exclude.join(", ")||L("なし","None"))+(r.customPair?L("（追加除外はBのみに適用）</p>"," (additional exclusions apply only to B)</p>"):L("（焦点比較は自動で相手から除外）</p>"," (focal comparisons automatically excluded)</p>"));
 conditions+=L('<p><b>対象BR：</b>',"<p><b>BRs: </b>")+esc(c.mode==="paper"?L("固定54 BR","54 fixed BRs"):c.overall?c.brs.map(brname).join(", "):L("全 ","All ")+c.brs.length+L(" 新規BR（自動選択）"," new BRs (automatic)"))+L(' · <b>関係層：</b>'," · <b>Relationship layers: </b>")+esc(c.layers.join(", "))+'</p>';
 if(!pair&&!c.overall){
  if(c.partnerIds!==null)conditions+=L('<details><summary>比較群B（有効比較）：',"<details><summary>Group B (eligible comparisons): ")+c.partnerIds.length+L(' 件</summary>',"</summary>")+ftable(c.partnerIds)+'</details>';
  else conditions+=L('<p><b>外部相手：</b>全外部比較（指定なし）</p>',"<p><b>External partners: </b>All external comparisons (no restriction)</p>");
 }
 if(r.customPair){conditions=L("<p><b>解析目的：</b>二つの比較群 A × B。Fig. 5形式ではBRを横断して採用ペア・根拠Fを重複除去し、Fig. 6・7形式では各BR・層を別々に集計します。</p>","<p><b>Analysis purpose:</b> two comparison groups A × B. Fig. 5-style results deduplicate retained pairs and evidence F across BRs; Fig. 6 & 7-style results aggregate each BR/layer separately.</p>")+conditions+L("<p><b>両群から除外した重複比較：</b>","<p><b>Overlaps excluded from both groups: </b>")+esc(c.overlapExcludedIds.join(", ")||L("なし","None"))+"</p>";}
 if(c.BR_construction)conditions+=L('<details><summary>BR構築条件：',"<details><summary>BR construction settings: ")+esc(c.BR_construction.run)+'</summary><pre style="white-space:pre-wrap">'+esc(JSON.stringify(c.BR_construction.settings,null,2))+'</pre></details>';
 $("resultConditions").innerHTML=conditions;
 const opt=S.visible.map(i=>'<option value="'+i+'">'+esc(scopeName(r.scopes[i]))+'</option>').join("");
 $("rankScope").innerHTML=opt+L('<option value="all">全表示範囲（名称検索）</option>',"<option value=\"all\">All displayed scopes (search by name)</option>");
 $("scopeDetail").innerHTML=opt;$("scopeTable").querySelector("tbody").innerHTML=S.visible.map(i=>{const s=r.scopes[i];return '<tr><td>'+esc(groupName(s))+'</td><td>'+s.layer+'</td>'+[s.F,s.focal_F,s.partner_F,s.pairs,s.partner_studies,s.partner_comparisons].map(x=>'<td>'+ints(x)+'</td>').join("")+'</tr>'}).join("");
 $("exportPairBR").hidden=!r.pairBR;$("exportPairUnique").hidden=!r.pairUniqueEdges;$("scopeEnd").disabled=pair;$("exportEndpoints").disabled=pair;$("exportCategories").disabled=pair;
 $("rankSearch").value="";$("rankKind").value="Gene";$("rankSort").value="rank";$("includeZero").checked=false;scopeDetail();renderFigures();switchTab("figures");
}
const warm=["#ffffcc","#ffeda0","#fed976","#feb24c","#fd8d3c","#fc4e2a","#e31a1c","#bd0026","#800026"];
function heatColor(value){if(value==null||!Number.isFinite(value))return "#e5e7e9";const x=Math.max(0,Math.min(8,value*8/100)),i=Math.floor(x),j=Math.min(8,i+1),t=x-i;
 const a=warm[i].match(/\w\w/g),b=warm[j].match(/\w\w/g);return "#"+a.map((s,k)=>Math.round(parseInt(s,16)*(1-t)+parseInt(b[k],16)*t).toString(16).padStart(2,"0")).join("")}
function wrapText(str,max=45){const words=String(str).split(" ");let out=[],line="";for(const w of words){if(line&&line.length+w.length+1>max){out.push(line);line=w}else line+=(line?" ":"")+w}if(line)out.push(line);return out.length?out:[""];}
const txt=(x,y,t,attrs="")=>'<text x="'+x+'" y="'+y+'" '+attrs+'>'+esc(t)+'</text>';
function makeSVG(panels){
 const colW=29,left=319,pad=16,legend=67;
 const n=Math.max(1,...panels.map(p=>p.cols.length)),width=left+n*colW+legend+pad;
 let y=20,body=['<rect width="100%" height="100%" fill="#fff"/>'];
 for(const p of panels){
  const labels=p.rows.map(r=>wrapText(r.label,44));const rowHs=labels.map(a=>Math.max(24,13*a.length+7)),nrow=p.rows.length;
  const headerY=y+29, startY=y+(p.binary?90:62), gridH=rowHs.reduce((a,b)=>a+b,0);
  body.push(txt(pad,y+2,p.letter,'font-weight="700" font-size="17"'),txt(pad+25,y+2,p.title,'font-weight="700" font-size="15"'));
  let i=0;while(i<p.cols.length){let b=p.cols[i].br,j=i+1;while(j<p.cols.length&&p.cols[j].br===b)j++;const x=left+(i+j)/2*colW;if(p.binary){body.push(txt(x,startY-7,brname(b),'font-weight="700" font-size="11" text-anchor="start" transform="rotate(-90 '+x+' '+(startY-7)+')"'))}else{body.push(txt(x,headerY,p.cols[i].ref?"":p.cols[i].group||brname(b),'font-weight="700" font-size="11" text-anchor="middle"'))}i=j}
  p.cols.forEach((c,i)=>body.push(txt(left+(i+.5)*colW,headerY+18,c.name,'font-size="11" text-anchor="middle" fill="#1a1a1a"')));
  let yy=startY;
  p.rows.forEach((r,ix)=>{
   const h=rowHs[ix],ls=labels[ix];if(r.geneSymbol){body.push('<text x="'+(left-9)+'" y="'+(yy+h/2+4)+'" text-anchor="end" font-size="11"><tspan font-style="italic">'+esc(r.geneSymbol)+'</tspan><tspan> ('+esc(r.geneID)+')</tspan></text>')}else{ls.forEach((l,j)=>body.push(txt(left-9,yy+h/2+(j-(ls.length-1)/2)*13+4,l,'text-anchor="end" font-size="11"')))};
   p.cols.forEach((c,i)=>{
    const v=r.values[i],marked=r.marks&&r.marks[i], x=left+i*colW, bg=p.binary?(v>0?"#b86b32":"#f1f0ec"):heatColor(v), ann=r.annotations?.[i], label=p.cols[i].ref?L("背景","Background"):((c.group||brname(c.br))+" "+c.name);
    body.push('<g '+(c.index==null?"":'data-scope="'+c.index+'"')+' '+(r.feature==null?"":'data-feature="'+r.feature+'"')+'><rect x="'+x+'" y="'+yy+'" width="'+colW+'" height="'+h+'" fill="'+bg+'" stroke="#fff" stroke-width=".7"><title>'+esc(r.label+" · "+label+" · "+(v==null?L("根拠なし","No evidence"):fmt(v,2)+"%")+(ann==null?"":" · "+ann))+'</title></rect>');
    if(marked)body.push('<rect x="'+(x+1.6)+'" y="'+(yy+1.6)+'" width="'+(colW-3.2)+'" height="'+(h-3.2)+'" fill="none" stroke="#252525" stroke-width="1.4"/>');
    if(v!=null&&ann!=null)body.push(txt(x+colW/2,yy+h/2+3,ann,'text-anchor="middle" font-size="9.2" fill="'+(v>64?"white":"#28231d")+'"'));
    body.push("</g>");
   });
   yy+=h;
  });
  if(!nrow)body.push(txt(left,startY+15,L("表示対象の特徴なし","No features to display"),'font-size="12" fill="#536965"'));
  const gx=left+p.cols.length*colW+12,gh=Math.max(40,gridH);if(!p.binary)for(let j=0;j<40;j++)body.push('<rect x="'+gx+'" y="'+(startY+j*gh/40)+'" width="10" height="'+(gh/40+.4)+'" fill="'+heatColor(100*(1-(j+.5)/40))+'"/>');
  if(!p.binary)[100,50,0].forEach(v=>body.push(txt(gx+14,startY+(1-v/100)*gh+4,v,'font-size="10"')));else{body.push('<rect x="'+gx+'" y="'+(startY+3)+'" width="10" height="10" fill="#b86b32"/>',txt(gx+14,startY+12,"Present",'font-size="10"'),'<rect x="'+gx+'" y="'+(startY+18)+'" width="10" height="10" fill="#f1f0ec"/>',txt(gx+14,startY+27,"Absent",'font-size="10"'))}
  if(!p.binary)body.push(txt(gx+5,startY+gh+16,"%",'font-size="10"'));
  let extra=0;if(p.denoms){extra=58;body.push(txt(left-9,yy+16,p.denomLabel||"Unique F",'text-anchor="end" font-size="11"'));p.denoms.forEach((v,i)=>{const x=left+(i+.5)*colW;body.push('<text x="'+x+'" y="'+(yy+8)+'" transform="rotate(90 '+x+' '+(yy+8)+')" font-size="10">'+esc(ints(v))+'</text>')})}
  y=startY+Math.max(gh,gridH)+extra+40;
 }
 const height=y+8;return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'" font-family="Arial,Helvetica,sans-serif" fill="#222">'+body.join("")+'</svg>';
}
function renderFigures(){
 const r=S.current,c=S.config,idx=S.visible.filter(i=>!r.scopes[i].aggregate),sc=idx.map(i=>r.scopes[i]);
 if(r.kind==="paperPairs"){drawFigureCards(makePairPanels(r,c,S.visible));return}const extra=r.customPair?makePairPanels(r,c,S.visible.filter(i=>r.scopes[i].aggregate)):[];const cols=idx.map(i=>({index:i,br:r.scopes[i].BR_index,name:r.scopes[i].layer}));
 if(!sc.length){if(extra.length){drawFigureCards(extra);return;}$("figureCards").innerHTML=L('<div class="empty">表示できるBR・層がありません。</div>',"<div class=\"empty\">No BR/layer scopes to display.</div>");return}
 const endpoint=new Map(r.endpoints.map(v=>[v.comparison_id+"__"+v.BR_ID+"__"+v.layer,v]));
 const ids=r.overall?[...new Set(r.endpoints.map(v=>v.comparison_id))].filter(id=>idx.some(i=>endpoint.has(id+"__"+r.scopes[i].BR_ID+"__"+r.scopes[i].layer))):r.focus;
 const rowsA=ids.map((id,k)=>{const meta=metaById.get(id),vs=sc.map(s=>endpoint.get(id+"__"+s.key)?.fraction_pct??null);return {label:(c.preset==="N_paper"&&ids.length===8?"N"+(k+1)+"  ":"")+id+"  "+metaLabel(meta.tissue)+" ("+ints(meta.F_count)+" F)",values:vs,annotations:vs.map(v=>v>0?fmt(v,1):null)}});
 const catSum=new Map(), catMap=new Map();for(const x of r.categories){if(!sc.some(s=>s.BR_ID===x.BR_ID&&s.layer===x.layer))continue;catSum.set(x.group,(catSum.get(x.group)||0)+x.partner_studies);catMap.set(x.group+"__"+x.BR_ID+"__"+x.layer,x.partner_studies)}
 const order=[...catSum.keys()].sort((a,b)=>catSum.get(b)-catSum.get(a)||(a<b?-1:a>b?1:0)).slice(0,c.catK);
 const rowsB=order.map(g=>{const n=sc.map(s=>catMap.get(g+"__"+s.key)||0),v=sc.map((s,i)=>s.partner_studies?100*n[i]/s.partner_studies:null);return {label:g,values:v,annotations:n.map(x=>x||null)}});
 const panels6=[{letter:"A",title:r.overall?"BR endpoint evidence / support F (%)":"Focal endpoint evidence / support F (%)",cols,rows:rowsA},{letter:"B",title:r.overall?"Endpoint study categories (%)":"Partner study categories (%)",cols,rows:rowsB,denoms:sc.map(s=>s.partner_studies),denomLabel:r.overall?"Endpoint studies":"Partner studies"}];
 const refCol={name:r.background==="focal"?(r.overall?"Endpoint F":"Focus F"):"All F",br:null,ref:true};
 function featurePanel(kind,letter,title){
  const u=E.topUnion(r,idx,kind,c.top,{minPrevalence:c.minPrevalence,minDelta:c.minDelta});const rows=u.union.map(i=>{
   const f=M.features[i],base=E.base(r,i),v=[base,...idx.map(s=>r.scopes[s].F?100*r.counts[s][i]/r.scopes[s].F:null)],marks=[false,...idx.map(s=>u.selected.get(s).has(i))];
   return {label:kind==="Gene"&&f.id!==f.name?f.name+" ("+f.id+")":f.name,geneSymbol:kind==="Gene"&&f.id!==f.name?f.name:null,geneID:f.id,feature:i,values:v,marks,annotations:v.map((x,j)=>j===0||marks[j]?fmt(x,1):null)}
  });
  return {letter,title,cols:[refCol,...cols],rows,denoms:kind==="Gene"?[r.background==="focal"&&r.backgroundF?r.backgroundF:M.F_count,...sc.map(s=>s.F)]:null};
 }
 const panels=[{name:"Figure_06",title:L("Fig. 6形式：BRと実験条件","Fig. 6 style: BRs and experimental conditions"),desc:L("A: 端点根拠F割合 · B: ","A: Endpoint evidence F fractions · B: Counts and fractions of ")+(r.overall?L("両端点研究","studies from both endpoints"):L("外部相手研究","external partner studies"))+L("のカテゴリー別研究数と割合"," by category"),svg:makeSVG(panels6)},{name:"Figure_07_AB",title:L("Fig. 7形式：GO・TF family","Fig. 7 style: GO & TF families"),desc:L("代表特徴を枠で表示。色は含有率（%）、順位は背景との差（pp）。","Representative features are outlined. Colour indicates prevalence (%); ranks use difference from background (pp)."),svg:makeSVG([featurePanel("GO","A","GO terms"),featurePanel("TF family","B","TF families")])},{name:"Figure_07_C",title:L("Fig. 7形式：個別遺伝子","Fig. 7 style: Individual genes"),desc:L("同一特徴を全BR・層で表示。各列の一意根拠F数を下部に表示。","The same features are shown across all BRs and layers. Unique evidence F counts are listed below each column."),svg:makeSVG([featurePanel("Gene","C","Individual genes")])}];
 drawFigureCards([...extra,...panels]);
}
function makePairPanels(r,c,idx){
 const sc=idx.map(i=>r.scopes[i]),custom=!!r.customPair,short=["Drought–Osm.","Drought–ABA","Salt–Osm.","JA–Blast","Drought–Heat"];
 const presence=new Map(r.pairBR.map(x=>[[x.pair_index,x.layer,x.BR_index].join("|"),x.edge_count]));
 const colsA=(custom?E.meta.BR.filter(b=>c.brs.includes(b.index)):M.BR).map(b=>({br:b.index,name:""}));const rowsA=sc.map(s=>({label:s.pair_label+" / "+s.layer,values:colsA.map(b=>presence.get([s.pair_index,s.layer,b.br].join("|"))?100:0),annotations:[]}));
 const prefix={name:r.background==="focal"?"Focus F":"All F",br:null,ref:true},cols=[prefix,...idx.map(i=>({index:i,br:r.scopes[i].BR_index,name:r.scopes[i].layer,group:custom?"A × B":short[r.scopes[i].pair_index]}))];
 function panel(kind,letter,title){const u=E.topUnion(r,idx,kind,custom?c.top:3,custom?{minPrevalence:c.minPrevalence,minDelta:c.minDelta}:{});return {letter,title,cols,denoms:kind==="Gene"?[r.background==="focal"&&r.backgroundF?r.backgroundF:M.F_count,...sc.map(s=>s.F)]:null,rows:u.union.map(i=>{const f=M.features[i],v=[E.base(r,i),...idx.map(s=>r.scopes[s].F?100*r.counts[s][i]/r.scopes[s].F:null)],mark=[false,...idx.map(s=>u.selected.get(s).has(i))];return {label:kind==="Gene"&&f.id!==f.name?f.name+" ("+f.id+")":f.name,geneSymbol:kind==="Gene"&&f.id!==f.name?f.name:null,geneID:f.id,feature:i,values:v,marks:mark,annotations:v.map((x,j)=>j===0||mark[j]?fmt(x,1):null)}})}}
 return [{name:"Figure_05_A",title:custom?L("Fig. 5 A形式：比較群A × Bの採用関係（全BR）","Fig. 5 A style: Retained A × B relationships across BRs"):L("Fig.5 A：54 BR中の採用関係","Fig. 5 A: Retained relationships across the 54 BRs"),desc:L("茶色：該当する処理間の採用辺が存在。灰色：なし。","Brown: retained edges exist for the treatment pair. Grey: no retained edge."),svg:makeSVG([{letter:"A",title:custom?"A × B relationships across BRs":"Known response relationships in the 54 BRs",cols:colsA,rows:rowsA,binary:true}])},{name:"Figure_05_BC",title:custom?L("Fig. 5 B・C形式：A × Bの機能的特徴（BR横断）","Fig. 5 B & C style: Functional features of A × B (across BRs)"):L("Fig.5 B・C：5組の関係を構成する特徴","Fig. 5 B & C: Features of the five treatment pairs"),desc:L("BR間で採用ペア・根拠Fを重複除去した各処理ペアのGO・TF・遺伝子。","GO, TF families and genes for each treatment pair after deduplicating retained pairs and evidence F across BRs."),svg:makeSVG([panel("GO","B","GO terms"),panel("TF family","","TF families"),panel("Gene","C","Individual genes")])}]
}
function drawFigureCards(panels){
 S.figures=panels;
 $("figureCards").innerHTML=panels.map((p,i)=>'<section class="card figure-card"><div class="figure-head"><div><h2>'+esc(p.title)+'</h2><p>'+esc(p.desc)+'</p></div><div class="row"><button class="mini-button" data-fit="'+i+L('">画面幅 / 原寸</button><button class="mini-button" data-svg="',"\">Fit / actual size</button><button class=\"mini-button\" data-svg=\"")+i+'">SVG</button><button class="mini-button" data-png="'+i+'">PNG</button></div></div><div id="figure-'+i+'" class="figure-scroll">'+p.svg+'</div></section>').join("");
}

$("figureCards").onclick=async ev=>{
 const b=ev.target.closest("button");if(b){if(b.dataset.fit!=null)$("figure-"+b.dataset.fit).classList.toggle("fit");
  if(b.dataset.svg!=null){const p=S.figures[+b.dataset.svg];download(new Blob([p.svg],{type:"image/svg+xml"}),filename(p.name+".svg"))}
  if(b.dataset.png!=null){try{const p=S.figures[+b.dataset.png];download(await svgPNG(p.svg),filename(p.name+".png"))}catch(e){status(LM(e.message),true)}}return}
 const g=ev.target.closest("g[data-scope]");if(g&&g.dataset.feature!=null){const f=M.features[+g.dataset.feature];$("rankScope").value=g.dataset.scope;$("rankKind").value=f.kind;$("rankSearch").value=f.id;S.rankPage=0;switchTab("rank")}
};
async function svgPNG(svg){
 const doc=new DOMParser().parseFromString(svg,"image/svg+xml").documentElement,w=+doc.getAttribute("width"),h=+doc.getAttribute("height");
 const url=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml;charset=utf-8"}));
 try{const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error(L("SVGをPNGに変換できません","Unable to convert SVG to PNG")));img.src=url});const scale=Math.min(3,Math.sqrt(18000000/(w*h)),16000/Math.max(w,h));const canvas=document.createElement("canvas");canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale);const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error(L("PNG書き出し失敗","PNG export failed"))),"image/png"))}finally{URL.revokeObjectURL(url)}
}
function scopeIndices(){return val("rankScope")==="all"?S.visible:val("rankScope")===""?[]:[+val("rankScope")]}
function renderRank(){
 if(!S.current)return;const r=S.current,c=S.config,k=val("rankKind"),inds=scopeIndices(),q=val("rankSearch").toLowerCase(),zero=$("includeZero").checked;
 if(inds.length>1){
  const matched=M.features.filter(f=>f.kind===k&&((f.id+" "+f.name).toLowerCase().includes(q))).length;
  if(!q||matched>1000){S.rankRows=[];$("rankTable").querySelector("tbody").innerHTML="";$("rankInfo").textContent=L("横断検索は遺伝子ID・名称等を入力して1,000特徴以内に絞ってください。全順位のダウンロードには制限がありません。","For cross-scope search, enter a gene ID or name to narrow the search to 1,000 features or fewer. Full ranking exports have no such limit.");$("rankPage").textContent="—";$("rankPrev").disabled=$("rankNext").disabled=true;return;}
 }
 let rows=[];for(const i of inds){const a=E.rank(r,i,k,c.top);for(const x of a){if(!zero&&!x.containing_F&&!x.selected_for_plot)continue;if(q&&!(x.id+" "+x.name).toLowerCase().includes(q))continue;if(c.minPrevalence!=null&&x.prevalence_pct<c.minPrevalence)continue;if(c.minDelta!=null&&x.delta_pp<c.minDelta)continue;rows.push(x)}}
 const by=val("rankSort");rows.sort((a,b)=>by==="id"?(a.id<b.id?-1:a.id>b.id?1:0):by==="rank"?a.rank-b.rank:b[by]-a[by]||a.rank-b.rank);
 S.rankRows=rows;const pages=Math.max(1,Math.ceil(rows.length/60));S.rankPage=Math.max(0,Math.min(S.rankPage,pages-1));
 $("rankInfo").textContent=ints(rows.length)+L(" 件（表示絞り込み後） · 順位は全特徴で計算済み"," rows after filtering · Ranks calculated across all features");
 $("rankTable").querySelector("tbody").innerHTML=rows.slice(S.rankPage*60,(S.rankPage+1)*60).map(x=>'<tr><td>'+esc(x.BR_index===0?L("A × B（BR横断）","A × B (across BRs)"):x.pair_label||brname(x.BR_index))+' / '+x.layer+'</td><td>'+ints(x.rank)+'</td><td><b>'+esc(x.id)+'</b><div class="small">'+(x.feature_class==="Gene"&&x.name!==x.id?'<i>'+esc(x.name)+'</i>':esc(x.name))+'</div></td><td>'+ints(x.containing_F)+' / '+ints(x.evidence_F)+'</td><td>'+fmt(x.prevalence_pct,2)+'</td><td>'+fmt(x.background_pct,2)+'</td><td>'+fmt(x.delta_pp,2)+'</td><td>'+fmt(x.dictionary_pct,2)+'</td><td>'+(x.selected_top3?'<span class="top-mark">TOP3</span>':x.selected_for_plot?"TOP "+c.top:"")+'</td></tr>').join("");
 $("rankPage").textContent=(S.rankPage+1)+" / "+pages;$("rankPrev").disabled=S.rankPage===0;$("rankNext").disabled=S.rankPage>=pages-1;
}
["rankScope","rankKind","rankSearch","rankSort","includeZero"].forEach(id=>$(id).addEventListener(id==="rankSearch"?"input":"change",()=>{S.rankPage=0;renderRank()}));
$("rankPrev").onclick=()=>{S.rankPage--;renderRank()};$("rankNext").onclick=()=>{S.rankPage++;renderRank()};
function scopeDetail(){const r=S.current,i=val("scopeDetail")===""?-1:+val("scopeDetail"),s=r?.scopes[i];$("scopeEnd").disabled=!s||s.pair_index!=null;$("scopeDetailText").textContent=s?scopeName(s)+" · "+ints(s.pairs)+L(" 採用ペア · "," retained pairs · ")+ints(s.partner_studies)+L(" 研究"," studies"):L("表示対象なし","Nothing to display")}
$("scopeDetail").onchange=scopeDetail;
function filename(n){return "CROSSA_"+(S.config?.preset||S.config?.mode||"query")+"_"+n}
function download(blob,name){const a=document.createElement("a"),url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
function cv(v){if(v==null)return "";if(typeof v==="number")return Number.isFinite(v)?String(v):"";if(typeof v==="boolean")return v?"true":"false";return '"'+String(v).replace(/"/g,'""')+'"'}
function csvText(rows,fields){const keys=fields||Object.keys(rows[0]||{});return keys.join(",")+"\n"+rows.map(r=>keys.map(k=>cv(r[k])).join(",")).join("\n")+(rows.length?"\n":"")}
const rankKeys=["scope_key","BR_index","pair_label","layer","feature_class","rank","id","name","containing_F","evidence_F","prevalence_pct","dictionary_pct","background_pct","delta_pp","selected_top3","selected_for_plot"];
const scopeKeys=["key","BR_ID","layer","BR_index","aggregate","pair_index","pair_label","BR_edge_rows","BR_count","focal_F","partner_F","intersection_F","F","pairs","partner_comparisons","partner_studies"];
const endpointKeys=["BR_ID","layer","comparison_id","evidence_F","support_F","fraction_pct"];
const edgeKeys=["BR_ID","pair_index","pair_label","layer","focus_id","partner_id","partner_study","partner_category"];
const catKeys=["BR_ID","layer","group","pairs","partner_comparisons","partner_studies","focus_comparisons","all_partner_studies"];
function csvDownload(name,rows,fields){download(new Blob([csvText(rows,fields)],{type:"text/csv;charset=utf-8"}),filename(name+".csv"))}
async function gzipChunks(gen){const enc=new TextEncoder();const readable=new ReadableStream({pull(controller){try{const n=gen.next();if(n.done)controller.close();else controller.enqueue(enc.encode(n.value))}catch(e){controller.error(e)}}});return new Response(readable.pipeThrough(new CompressionStream("gzip"))).blob()}
function* rankChunks(inds,kinds){yield rankKeys.join(",")+"\n";for(const i of inds)for(const k of kinds){const rows=E.rank(S.current,i,k,S.config.top);for(let j=0;j<rows.length;j+=3000)yield rows.slice(j,j+3000).map(r=>rankKeys.map(k=>cv(r[k])).join(",")).join("\n")+"\n"}}
function* evidenceChunks(inds){yield "scope_key,F_ID,F_index\n";for(const i of inds){const key=S.current.scopes[i].key,a=S.current.evidence[i];for(let j=0;j<a.length;j+=10000)yield Array.from(a.subarray(j,j+10000),f=>cv(key)+",RP"+String(f+1).padStart(6,"0")+","+f).join("\n")+"\n"}}
function settings(){return {software:"CROSSA Atlas v0.30",display_language:globalThis.CrossaLocale?.language||"ja",data:M.dataset,run_at:new Date().toISOString(),config:S.config,source:S.current.source,source_label:LM(S.current.source),focus:S.config.focus.map(id=>metaById.get(id)),exclude:S.config.exclude,pair_sets:S.current.pairSets||null,displayed_scopes:S.visible.map(i=>S.current.scopes[i].key),background_F:S.current.background==="focal"?S.current.backgroundF:M.F_count,ranking:"signed prevalence percentage-point difference; ties ascending feature ID; full feature class",warning:"Descriptive feature prevalence in unique F; not fold change or significance."}}
function allIndices(){return S.current.scopes.map((_,i)=>i)}
let exportBusy=false;
async function exportTask(fn){if(exportBusy||S.running)return;exportBusy=true;updateSummary();$("exportStatus").textContent=L("書き出し中…","Exporting…");try{await wait();await fn();$("exportStatus").textContent=L("書き出しを完了しました。","Export complete.")}catch(e){console.error(e);$("exportStatus").textContent=L("書き出し失敗: ","Export failed: ")+e.message;status(LM(e.message),true)}finally{exportBusy=false;updateSummary()}}
$("downloadFiltered").onclick=()=>csvDownload("rank_filtered",S.rankRows,rankKeys);
$("downloadScope").onclick=()=>exportTask(async()=>download(await gzipChunks(rankChunks(scopeIndices(),[val("rankKind")])),filename("rank_scope.csv.gz")));
$("exportAllGenes").onclick=()=>exportTask(async()=>download(await gzipChunks(rankChunks(allIndices(),["Gene"])),filename("all_gene_ranks.csv.gz")));
$("exportAllFeatures").onclick=()=>exportTask(async()=>download(await gzipChunks(rankChunks(allIndices(),CLASSES)),filename("all_feature_ranks.csv.gz")));
$("exportEvidence").onclick=()=>exportTask(async()=>download(await gzipChunks(evidenceChunks(allIndices())),filename("evidence_F.csv.gz")));
$("exportSettings").onclick=()=>download(new Blob([JSON.stringify(settings(),null,2)],{type:"application/json"}),filename("run_settings.json"));
$("exportScopes").onclick=()=>csvDownload("scopes",S.current.scopes,scopeKeys);$("exportEndpoints").onclick=()=>csvDownload("endpoint_fraction",S.current.endpoints,endpointKeys);$("exportCategories").onclick=()=>csvDownload("partner_categories",S.current.categories,catKeys);$("exportEdges").onclick=()=>csvDownload("edges",S.current.edges,edgeKeys);
function detailScope(){return val("scopeDetail")===""?null:S.current.scopes[+val("scopeDetail")]}
const uniqueEdgeKeys=["focus_id","partner_id","layer","partner_study","partner_category","BR_count","BR_IDs"];
 $("exportPairBR").onclick=()=>{if(S.current?.pairBR)csvDownload("Fig5_BR_by_pair",S.current.pairBR,["pair_index","A","B","layer","BR_index","BR_ID","edge_count"])};
 $("exportPairUnique").onclick=()=>{if(S.current?.pairUniqueEdges)csvDownload("Fig5_unique_pairs",S.current.pairUniqueEdges,uniqueEdgeKeys)};
$("scopeEdge").onclick=()=>{const s=detailScope();if(!s)return;if(s.aggregate){csvDownload("selected_unique_pairs",S.current.pairUniqueEdges.filter(x=>x.layer===s.layer),uniqueEdgeKeys);return}csvDownload("selected_edges",S.current.edges.filter(x=>(s.pair_index==null?x.BR_ID===s.BR_ID:x.pair_index===s.pair_index)&&x.layer===s.layer),edgeKeys)};
$("scopeEnd").onclick=()=>{const s=detailScope();if(s)csvDownload("selected_endpoint_fraction",S.current.endpoints.filter(x=>x.BR_ID===s.BR_ID&&x.layer===s.layer),endpointKeys)};
$("scopeF").onclick=()=>{const s=detailScope();if(s){const i=+val("scopeDetail"),parts=[...evidenceChunks([i])];download(new Blob(parts,{type:"text/csv"}),filename("selected_evidence_F.csv"))}};
const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=(n&1)?(0xedb88320^(n>>>1)):(n>>>1);return n>>>0});
function crc32(data){let n=0xffffffff;for(const v of data)n=crcTable[(n^v)&255]^(n>>>8);return(n^0xffffffff)>>>0}
async function makeZip(files){
 const encoder=new TextEncoder(),parts=[],central=[];let offset=0,cdSize=0;
 const hdr=(length,entries)=>{const b=new Uint8Array(length),d=new DataView(b.buffer);for(const [p,n,s] of entries){if(s===2)d.setUint16(p,n,true);else d.setUint32(p,n,true)}return b};
 for(const [name,b] of files){const n=encoder.encode(name),raw=typeof b==="string"?encoder.encode(b):new Uint8Array(await b.arrayBuffer()),crc=crc32(raw),size=raw.length;
  const h=hdr(30,[[0,0x04034b50,4],[4,20,2],[6,0x800,2],[14,crc,4],[18,size,4],[22,size,4],[26,n.length,2]]),c=hdr(46,[[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0x800,2],[16,crc,4],[20,size,4],[24,size,4],[28,n.length,2],[42,offset,4]]);
  parts.push(h,n,raw);central.push(c,n);offset+=h.length+n.length+size;cdSize+=c.length+n.length;
 }
 const end=hdr(22,[[0,0x06054b50,4],[8,files.length,2],[10,files.length,2],[12,cdSize,4],[16,offset,4]]);
 return new Blob([...parts,...central,end],{type:"application/zip"});
}
function* countsChunks(){yield "scope_key,feature_id,containing_F\n";for(let i=0;i<S.current.scopes.length;i++){const s=S.current.scopes[i],co=S.current.counts[i];for(let j=0;j<co.length;j+=5000)yield Array.from(co.subarray(j,j+5000),(v,k)=>cv(s.key)+","+cv(M.features[j+k].id)+","+v).join("\n")+"\n"}}
$("exportBundle").onclick=()=>exportTask(async()=>{
 const r=S.current;const files=[["run_settings.json",JSON.stringify(settings(),null,2)],["scopes.csv",csvText(r.scopes,scopeKeys)],["endpoint_fraction.csv",csvText(r.endpoints,endpointKeys)],["partner_categories.csv",csvText(r.categories,catKeys)],["edges.csv",csvText(r.edges,edgeKeys)],
 ["feature_catalog.csv",csvText(M.features,["id","name","kind","dictionary_count"])],["evidence_F.csv.gz",await gzipChunks(evidenceChunks(allIndices()))],["all_feature_counts.csv.gz",await gzipChunks(countsChunks())],[L("README_JA.txt","README_EN.txt"),L("固定F/BR解析。run_settings.jsonとscopes.csv、feature_catalog.csv、全特徴含有数から順位を再計算できます。全順位は画面より別途CSV.gz出力できます。","Fixed F/BR analysis. Rankings can be recalculated from run_settings.json, scopes.csv, feature_catalog.csv and the complete feature counts. Full rankings can also be exported as CSV.gz from the application.")]];
 if(r.pairBR)files.push(["Fig5_BR_by_pair.csv",csvText(r.pairBR,["pair_index","A","B","layer","BR_index","BR_ID","edge_count"])]);
 if(r.pairUniqueEdges)files.push(["Fig5_unique_pairs.csv",csvText(r.pairUniqueEdges,uniqueEdgeKeys)]);
 if(r.backgroundCounts)files.push(["custom_background.csv",csvText(M.features.map((f,i)=>({id:f.id,count:r.backgroundCounts[i]})),["id","count"])]);
 for(const p of S.figures)files.push([p.name+".svg",p.svg]);
 download(await makeZip(files),filename("analysis_reproducibility.zip"))
});
globalThis.crossaLanguageLocked=()=>S.running||exportBusy;
globalThis.crossaLanguageChanged=()=>{
 if(S.running||exportBusy)return;
 const hasResult=!!S.current&&!$("results").hidden, tab=S.tab, rankPage=S.rankPage;
 const saved=Object.fromEntries(["rankScope","rankKind","rankSort","rankSearch","scopeDetail"].map(id=>[id,$(id).value]));
 const zero=$("includeZero").checked;
 const fitted=S.figures.map((_,i)=>document.getElementById("figure-"+i)?.classList.contains("fit")||false);
 const opened=[...$("resultConditions").querySelectorAll("details")].map(x=>x.open);
 localizeMenus();
 if(nPaperMode())nPaperPreview();
 if(pairMode())paperPairPreview();
 if(S.mode==="paper"){
  paperHeading();
  $("modeHint").textContent=L("固定54 BRを用いて処理間の関係を解析します。BR構築条件・計算方法は変更しません。","Investigate treatment relationships using the 54 fixed BRs. BR construction and analysis methods remain fixed.");
 }else{
  $("modeHint").textContent=L("固定FからBRを新規構築し、関心のある処理間の関係を調べます。","Construct new BRs using fixed F and investigate relationships between treatments of interest.");
  if(S.built&&!S.builderDirty){
   const b=S.built;
   $("buildStatus").textContent=b.catalog.length+L(" 個の新規BR構築完了 · "," new BRs constructed · ")+b.unassigned+L(" 比較が未所属"," unassigned comparisons");
   $("catalogSummary").textContent=b.catalog.length+L(" 個の新規BRを構築しました。関心のある処理を検索して選択するか、BRの特徴を確認できます。"," new BRs constructed. Search and select treatments of interest, or inspect BR features.");
   explorationHeading();
  }else{
   $("title").textContent=L("新しいBRを探索","Explore new BRs");
   $("subtitle").textContent=L("類似度・Louvain resolution・統合条件を指定し、BRを再構築します。","Specify similarity, Louvain resolution and union conditions to construct new BRs.");
   $("runmode").textContent=L("自由探索","Exploration");
   $("buildStatus").textContent=L("条件を設定してBRを構築してください。","Set the parameters and construct BRs.");
   $("empty").innerHTML=L("<h2>まず新しいBRを構築</h2><p>左の設定を確認して「BRを構築」を押してください。</p>","<h2>Construct new BRs first</h2><p>Review the settings on the left and select Construct BRs.</p>");
  }
 }
 renderSelection();showBR();resetOrigin();
 if(S.catalogInspect&&S.built&&!S.builderDirty)$("catalogTable").onclick({target:{dataset:{catalog:S.catalogInspect}}});
 if(hasResult){
  renderResults();
  for(const [id,value] of Object.entries(saved))$(id).value=value;
  $("includeZero").checked=zero;S.rankPage=rankPage;scopeDetail();switchTab(tab);
  for(const [i,x] of [...$("resultConditions").querySelectorAll("details")].entries())x.open=!!opened[i];
  for(const [i,on] of fitted.entries())if(on)document.getElementById("figure-"+i)?.classList.add("fit");
  status(S.resultsDirty?L("条件変更後は、もう一度解析を実行してください。表示中は前回結果です。","Settings have changed. Run the analysis again; the displayed results are from the preceding run."):L("解析完了 · ","Analysis complete · ")+LM(S.current.source));
 }else status(L("解析対象と条件を確認して実行してください。","Review the selected comparisons and settings, then run the analysis."));
 $("exportStatus").textContent="";
};
initPage();$("startupStatus").hidden=true;
