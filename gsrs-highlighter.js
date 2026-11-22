/* GSRS Visuals — vanilla JavaScript. No network calls or persistent storage. */
(() => {
'use strict';
const key='__gsrsVisualsV1';
if(window[key]){window[key].refresh();return;}
const findScope=()=>Array.from(document.querySelectorAll('[data-testid="newrecords"]')).find(e=>!e.closest('[hidden],[aria-hidden="true"]')&&e.getClientRects().length);
let scope=findScope();
if(!scope){console.warn('[GSRS] New Records or Change Records not found.');return;}
const baseFields=[['Store Name','STORE NAME'],['Store Number','STORE NUMBER'],['PA Line 1','PA LINE1'],['PA City Name','PA CITY NAME'],['PA State Code','PA STATE CODE'],['Postal Code','PA POSTAL CODE'],['Area Code','PHONE AREA CODE'],['Phone Number','PHONE NUMBER']];
let fields=baseFields;
const disabledFields=new Set();
let selectingGreen=false;
const warned=new Set();
const warn=s=>{if(!warned.has(s)){warned.add(s);console.warn('[GSRS] '+s);}};
const header=s=>s.toUpperCase().replace(/^[\s\W_]*(RS|SL)(?=[\s\W_]|$)/,'').replace(/[^A-Z0-9]/g,'');
// Numeric segments lose leading zeros; punctuation/spacing/case are insignificant.
const norm=s=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[’']/g,'').replace(/[^A-Z0-9]+/g,' ').replace(/\d+/g,n=>n.replace(/^0+(?=\d)/,'')).trim();
const blank=s=>!s.replace(/[\s\u200b\ufeff]/g,'');
const words={STREET:'ST',ROAD:'RD',AVENUE:'AVE',BOULEVARD:'BLVD',DRIVE:'DR',LANE:'LN',COURT:'CT',CIRCLE:'CIR',TERRACE:'TER',PLACE:'PL',PARKWAY:'PKWY',HIGHWAY:'HWY',ROUTE:'RTE',MOUNT:'MT',FORT:'FT',CENTER:'CTR',CENTRE:'CTR',TRAIL:'TRL',TURNPIKE:'TPKE',EXPRESSWAY:'EXPY',JUNCTION:'JCT',SQUARE:'SQ',BUILDING:'BLDG',FLOOR:'FL',PARK:'PK',PIKE:'PKE',BYPASS:'BYP',PLAZA:'PLZ',CAUSEWAY:'CSWY',CAUSWAY:'CSWY',POINT:'PT',PORT:'PT',EXTENSION:'EXT',FREEWAY:'FWY',LAKE:'LK',CANYON:'CYN',HEIGHTS:'HTS',COUNTY:'CO',CTY:'CO',BUSINESS:'BUS',INTERSTATE:'I',FIRST:'1ST',SECOND:'2ND',THIRD:'3RD',FOURTH:'4TH',NORTH:'N',SOUTH:'S',EAST:'E',WEST:'W',NORTHEAST:'NE',NORTHWEST:'NW',SOUTHEAST:'SE',SOUTHWEST:'SW',APARTMENT:'UNIT',APT:'UNIT',SUITE:'UNIT',STE:'UNIT'};
const states='AL:ALABAMA|AK:ALASKA|AZ:ARIZONA|AR:ARKANSAS|CA:CALIFORNIA|CO:COLORADO|CT:CONNECTICUT|DE:DELAWARE|DC:DISTRICT OF COLUMBIA|FL:FLORIDA|GA:GEORGIA|HI:HAWAII|ID:IDAHO|IL:ILLINOIS|IN:INDIANA|IA:IOWA|KS:KANSAS|KY:KENTUCKY|LA:LOUISIANA|ME:MAINE|MD:MARYLAND|MA:MASSACHUSETTS|MI:MICHIGAN|MN:MINNESOTA|MS:MISSISSIPPI|MO:MISSOURI|MT:MONTANA|NE:NEBRASKA|NV:NEVADA|NH:NEW HAMPSHIRE|NJ:NEW JERSEY|NM:NEW MEXICO|NY:NEW YORK|NC:NORTH CAROLINA|ND:NORTH DAKOTA|OH:OHIO|OK:OKLAHOMA|OR:OREGON|PA:PENNSYLVANIA|RI:RHODE ISLAND|SC:SOUTH CAROLINA|SD:SOUTH DAKOTA|TN:TENNESSEE|TX:TEXAS|UT:UTAH|VT:VERMONT|VA:VIRGINIA|WA:WASHINGTON|WV:WEST VIRGINIA|WI:WISCONSIN|WY:WYOMING|PR:PUERTO RICO'.split('|').map(s=>s.split(':'));
function addressTokens(s){
 s=s.replace(/#/g,' UNIT ').replace(/(\d)(?!(?:st|nd|rd|th)\b)(?=[A-Za-z]{2})/gi,'$1 ').replace(/\//g,' FRACTION ').replace(/\bFARM\s+TO\s+MARKET\b/gi,'FM').replace(/\bRURAL\s+ROUTE\b/gi,'RR').replace(/\bSTATE\s+(HIGHWAY|HWY|ROUTE|RTE)\b/gi,'ST $1').replace(/&/g,' AND ');
 return norm(s).split(' ').map(w=>words[w]||w);
}
function addressKey(s){
 const tokens=addressTokens(s);
 // Move an unambiguous trailing direction across a named physical street.
 const unit=tokens.findIndex(w=>['UNIT','BLDG','FL'].includes(w)),end=unit<0?tokens.length:unit;
 if(end>=4&&['N','S','E','W','NE','NW','SE','SW'].includes(tokens[end-1])&&['ST','RD','DR','LN','AVE','PKWY','BLVD','CT','PL','TER'].includes(tokens[end-2])&&!tokens.some(w=>['HWY','RTE','RR','FM','I'].includes(w))&&/^\d+[A-Z]?$/.test(tokens[0])){
  tokens.splice(1,0,tokens.splice(end-1,1)[0]);
 }
 if(/^\d+$/.test(tokens[0])&&['N','S','E','W','NE','NW','SE','SW'].includes(tokens[1])&&['HWY','RTE'].includes(tokens[2])&&/^\d+$/.test(tokens[3])){const direction=tokens.splice(1,1)[0];tokens.splice(end-1,0,direction);}
 return tokens.join(' ');
}
const bannerAliases=[["AAFES","Army and Air Force Exchange Services"],["BDI","Bulk Data Importer"],["Billetins","Military Lodging"],["BPOE","Benevolent and Protective Order Of Elks"],["BW3","Buffalo Wild Wings"],["BYOB","Bring Your Own Booze"],["BYOB","Bring Your Own Bottle"],["CID","Client Information Delivery"],["DECA","Defense Commissary Agency"],["DPV","Delivery Point Validation"],["DSO","Date Of Store Opening"],["DSW","Data Specialist Workbench"],["FMI","Food Marketing Institute"],["FOE","Fraternal Order Of Eagles"],["FOP","Fraternal Order Of Police"],["FTE","Full Time Employee"],["HBC","Health and Beauty Care"],["HQ","Headquarters"],["IGA","Independent Grocers Alliance"],["IPC","Information Processing Center"],["IRT","Immediate Reports To"],["KOA","Kampgrounds of America"],["KOC","Knights Of Columbus"],["MFR","Mark for Review"],["MSW","Matching Specialist Workbench"],["NACDS","National Association of Chain and Drug Stores"],["NACS","National Association of Convenience Stores"],["NEXCOM","Navy Exchange Service Command"],["NGA","National Grocery Association"],["OGRDS","One Global Reference Data System"],["OTC","Over The Counter"],["OTM","One to Many"],["OUF","Outlet Updated Frequency"],["PHM","Potential Historical Match"],["PLU","Price Look Ups"],["POS","Point of Sale"],["PX","Army Exchange"],["QC","Quality Check"],["QC","Quality Control"],["RV","Recreational Vehicle"],["RX","Prescription"],["SLA","Service Level Agreement"],["SOP","Standard Operating Procedure"],["SOP","Standard Operating Proceedure"],["SOW","Statement Of Work"],["TDO","Trade Dimensions Operation"],["USPS","United States Postal Services"],["USPS","United States Postal Service"],["VFW","Veterans Of Foreign Wars"],["VSS","Verified Store Status Source"],["AL","American Legion"]];
function aliasBanner(s){
 let value=" "+norm(s.replace(/&/g," AND "))+" ";
 for(const [short,long] of bannerAliases)value=value.split(" "+norm(long)+" ").join(" "+norm(short)+" ");
 return value.replace(/\b(?:7|SEVEN)\s*(?:11|ELEVEN)\b/g,"7 ELEVEN").trim();
}
function bannerKey(s){
 return aliasBanner(s).replace(/\bMC\s+(?=[A-Z])/g,'MC').replace(/\b([A-Z]+) S\b/g,'$1S').replace(/ /g,'');
}
function bannerReviewKey(s){
 return norm(s.replace(/&/g,' AND ')).replace(/\b(ACCOUNTING|ADVERTISING|BILLING|CO|COMPANY|COS|DIST|DISTRIBUTION|DISTRIBUTOR|ENT|ENTERPRISES|HEADQUARTERS|HQ|INC|LLC|REGION|WAREHOUSE|WHSE)\b/g,' ').replace(/\bNO\s+B\s*W?\s*L?$/,'').replace(/\bNO\s+BWL$/,'').replace(/^THE\s+|\s+THE$/g,'').replace(/\s+/g,' ').trim();
}
function postal(s){
 const value=s.trim();
 const split=value.match(/^(\d{1,5})\s*-\s*(\d{4})$/);
 if(split)return split[1].padStart(5,'0')+split[2];
 if(/^\d{1,5}$/.test(value))return value.padStart(5,'0');
 if(/^\d{6,9}$/.test(value))return value.slice(0,-4).padStart(5,'0')+value.slice(-4);
 return null;
}
function canonical(s,f){let v=norm(s);if(f===0)return bannerKey(s);if(f===2)return addressKey(s);if(f===4){const state=states.find(([c,n])=>[c,n,c+' '+n].includes(v));if(state)v=state[0];}return v.replace(/ /g,'');}
function phone(s){
 let digits=s.replace(/(?:\bext(?:ension)?\.?|\bx|#)\s*\d+\s*$/i,'').replace(/\D/g,'');
 if(digits.length===11&&digits[0]==='1')digits=digits.slice(1);
 return {local:digits.length>=7?digits.slice(-7):digits,area:digits.length===10?digits.slice(0,3):''};
}
function addressParts(s){
 // Drop the house/range and business prefix before comparing the street itself.
 s=s.replace(/#/g,' UNIT ').replace(/(^|\s)(\d+)\s*[-–—]\s*\d+(?=\s|$)/,'$1$2');
 const tokens=addressTokens(s),start=tokens.findIndex(w=>/^\d+[A-Z]?$/.test(w));
 const rest=tokens.slice(start<0?0:start+1);
 const unit=rest.findIndex(w=>['UNIT','BLDG','FL'].includes(w));
 const street=unit<0?rest:rest.slice(0,unit);
 const types=new Set(['ST','RD','AVE','BLVD','DR','LN','CT','CIR','TER','PL','PKWY','HWY','RTE','ROUT','CTR','TRL','TPKE','EXPY','JCT','SQ','PKE','BYP','PLZ','CSWY','EXT','FWY']);
 const directions=new Set(['N','S','E','W','NE','NW','SE','SW']);
 // Remove only a suffix or route designator; Lane/Center/South can be street names.
 const core=street.slice();
 if(core.length>2&&directions.has(core[0]))core.shift();
 if(core.length>2&&directions.has(core[core.length-1])&&types.has(core[core.length-2]))core.pop();
 if(types.has(core[core.length-1]))core.pop();
 return core.filter((w,i)=>!(types.has(w)&&/^[0-9]+$/.test(core[i+1]||'')));
}
function eligibleStatus(value){return /^\s*\[(FO|NA|OP)\]/i.test(value);}
function nearStreetWord(a,b){
 if(!/^[A-Z]{4,}$/.test(a)||!/^[A-Z]{4,}$/.test(b)||Math.abs(a.length-b.length)>1)return false;
 if(a.length===b.length){
  const differences=[];for(let i=0;i<a.length;i++)if(a[i]!==b[i])differences.push(i);
  return differences.length===1||(differences.length===2&&differences[1]===differences[0]+1&&a[differences[0]]===b[differences[1]]&&a[differences[1]]===b[differences[0]]);
 }
 const short=a.length<b.length?a:b,long=a.length<b.length?b:a;
 let i=0;while(i<short.length&&short[i]===long[i])i++;
 return short.slice(i)===long.slice(i+1);
}
function comparisonText(s){
 return String(s??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
}
function compare(p,c,f,context={}){
 if(blank(p)||blank(c))return null;
 if(f===5){
  const a=postal(p),b=postal(c);
  if(!a||!b)return comparisonText(p)===comparisonText(c)?'exact':'none';
  if(a===b)return 'exact';
  return a.length!==b.length&&a.slice(0,5)===b.slice(0,5)?'exact':'none';
 }
 if(f>=7){
  const a=phone(p),b=phone(c);
  if(a.local.length!==7||b.local.length!==7||a.local!==b.local)return 'none';
  const expected=a.area||phone(context.parentArea||'').local;
  const area=String(context.childArea||'').replace(/\D/g,'')||b.area;
  return expected&&expected!==area?'partial':'exact';
 }
 const a=canonical(p,f),b=canonical(c,f);if(!a||!b)return null;if(a===b)return 'exact';
 // A shared street name is partial even when house, suite or direction differs.
 if(f===2){
  const a=addressParts(p),b=addressParts(c);
  if(!a.length||!b.length)return 'none';
  const small=a.length<=b.length?a:b,big=small===a?b:a;
  if(small.every(w=>big.includes(w)))return 'partial';
  // Only one alphabetic street word may differ; numeric route identities stay strict.
  if(a.length!==b.length)return 'none';
  const differences=a.map((word,i)=>word===b[i]?null:[word,b[i]]).filter(Boolean);
  return differences.length===1&&nearStreetWord(...differences[0])?'partial':'none';
 }
 if(f===0){const x=bannerReviewKey(p),y=bannerReviewKey(c);if(x&&y&&bannerKey(x)===bannerKey(y))return 'partial';}
 // Names/cities: conservative whole-word containment. No generic fuzzy scoring.
 if(f===0||f===3){const x=' '+comparisonText(p)+' ',y=' '+comparisonText(c)+' ';if(Math.min(a.length,b.length)>=3&&(x.includes(y)||y.includes(x)))return 'partial';}
 return 'none';
}
const style=document.createElement('style');
style.textContent=`
[data-gsrs-id],[data-gsrs-match="exact"]{background:#d5eadf!important;color:#254b38!important;box-shadow:inset 2px 0 #65967d!important}
[data-gsrs-match="partial"]{background:#f6f2e8!important;color:#62563b!important;box-shadow:inset 2px 0 #c2ad79!important}
#gsrs-visual-panel{all:initial;box-sizing:border-box;position:fixed;right:20px;bottom:20px;z-index:2147483647;width:380px;max-width:calc(100vw - 16px);max-height:calc(100dvh - 16px);display:flex;flex-direction:column;background:#fff;color:#25312e;border:1px solid #dfe5e1;border-radius:18px;box-shadow:0 16px 60px #18382b24;font:12px/1.5 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;text-align:left;overflow:hidden}
#gsrs-visual-panel *{box-sizing:border-box}
#gsrs-visual-panel [data-drag]{display:flex;align-items:center;gap:10px;padding:16px 18px;border-bottom:1px solid #edf0ed;cursor:grab;touch-action:none;user-select:none;flex-shrink:0}
#gsrs-visual-panel [data-drag]:active{cursor:grabbing}
#gsrs-visual-panel [data-drag] *{pointer-events:none}
#gsrs-visual-panel [data-drag] img{width:34px;height:34px;object-fit:contain;border-radius:8px}
#gsrs-visual-panel .gv-title{font-size:14px;font-weight:650;letter-spacing:-.02em}
#gsrs-visual-panel .gv-hint{font-size:10px;color:#738079}
#gsrs-visual-panel .gv-grip{margin-left:auto;color:#9ca7a0;font-size:20px}
#gsrs-visual-panel .gv-header{display:flex;align-items:center;gap:12px;padding:14px 16px;border-bottom:1px solid #edf0ed;flex-shrink:0}
#gsrs-visual-panel .gv-header [data-drag]{flex:1;min-width:0;padding:0;border:0;gap:10px}
#gsrs-visual-panel .gv-header [data-drag] img{width:30px;height:30px;flex-shrink:0}
#gsrs-visual-panel .gv-title{white-space:nowrap;font-size:13px;font-weight:600}
#gsrs-visual-panel .gv-hint{white-space:nowrap;font-size:10px}
#gsrs-visual-panel .gv-grip{display:none}
#gsrs-visual-panel[data-minimized]{width:288px;border-radius:12px;box-shadow:0 4px 18px #18382b18}
#gsrs-visual-panel[data-minimized] .gv-header{border-bottom:0;padding:12px}
#gsrs-visual-panel .gv-footer[hidden]{display:none}
#gsrs-visual-panel .gv-footer{display:flex;justify-content:flex-end;padding:10px 16px;border-top:1px solid #edf0ed;flex-shrink:0}
#gsrs-visual-panel button[data-toggle]{position:static;width:68px;height:32px;padding:0;flex-shrink:0;border-radius:6px}
#gsrs-visual-panel[data-minimized] .gv-body{display:none}
#gsrs-visual-panel[data-minimized] [data-drag]{border-bottom:0}
#gsrs-visual-panel .gv-body{padding:14px 18px 16px;overflow:auto;min-height:0}
#gsrs-visual-panel .gv-legend{display:flex;gap:15px;color:#69766f;font-size:11px;margin-bottom:12px}
#gsrs-visual-panel .gv-legend span:before{content:"";display:inline-block;width:6px;height:6px;border-radius:50%;margin-right:5px;background:var(--dot)}
#gsrs-visual-panel [data-summary]{color:#69766f;font-size:11px;margin-bottom:12px}
#gsrs-visual-panel table{border-collapse:collapse;width:100%;font:inherit;color:inherit;table-layout:auto}
#gsrs-visual-panel th,#gsrs-visual-panel td{padding:7px 3px;text-align:right;border:0;border-bottom:1px solid #edf0ed;background:#fff;color:#25312e;white-space:normal}
#gsrs-visual-panel th{font-size:10px;font-weight:500;color:#738079}
#gsrs-visual-panel th:first-child,#gsrs-visual-panel td:first-child{text-align:left}
#gsrs-visual-panel td:not(:first-child){font-variant-numeric:tabular-nums;font-weight:600}
#gsrs-visual-panel td:nth-child(2){color:#23815c}#gsrs-visual-panel td:nth-child(3){color:#b07b18}#gsrs-visual-panel td:nth-child(4){color:#738079}
#gsrs-visual-panel [data-status]{font-size:11px;color:#738079;margin:12px 0}
#gsrs-visual-panel .gv-actions{display:flex;gap:6px;flex-wrap:wrap}
#gsrs-visual-panel button{font:500 11px/1.4 system-ui,sans-serif;padding:8px 10px;border:1px solid #dfe5e1;border-radius:8px;background:#fff;color:#46554c;cursor:pointer;margin:0}
#gsrs-visual-panel button[data-refresh]{background:#263e32;color:#fff;border-color:#263e32}
#gsrs-visual-panel button[data-close]{margin-left:auto;color:#97615c}
#gsrs-visual-panel button:hover{filter:brightness(.95)}#gsrs-visual-panel button:disabled{opacity:.5;cursor:wait}
#gsrs-visual-panel :focus-visible{outline:2px solid #448667;outline-offset:-3px}
#gsrs-visual-panel .gv-footnote{font-size:10px;color:#929b95;margin-top:12px}
#gsrs-visual-panel .gv-window-controls{display:flex;gap:4px;flex-shrink:0}
#gsrs-visual-panel .gv-window-controls button{width:40px;height:40px;padding:0;display:grid;place-items:center;font:22px/1 system-ui,sans-serif;border-radius:6px;background:#f7f9f7;border-color:#e4e9e5}
#gsrs-visual-panel .gv-window-controls button[data-window-close]{color:#9e5049}
#gsrs-visual-panel .gv-window-controls button[data-window-close]:hover{background:#fce9e7}
#gsrs-visual-panel[data-minimized]{width:304px}
#gsrs-visual-panel .gv-header{gap:8px}
#gsrs-visual-panel .gv-hint{font-size:10px}
#gsrs-visual-panel[data-minimized]{width:272px}
#gsrs-visual-panel[data-minimized] .gv-header,#gsrs-visual-panel[data-minimized] [data-drag]{cursor:pointer}
#gsrs-visual-panel .gv-window-controls{gap:6px}
#gsrs-visual-panel .gv-window-controls button{width:30px;height:30px;border-radius:50%;font:21px/1 system-ui,sans-serif;border:1px solid #d9dedb;background:#f0f3f0;color:#546158}
#gsrs-visual-panel .gv-window-controls button[data-window-close]{background:#f6dcd8;border-color:#e8bdb6;color:#8b3c33}
#gsrs-visual-panel .gv-window-controls button[data-window-close]:hover{background:#edc5be}
#gsrs-visual-panel .gv-window-controls button[hidden]{display:none}
#gsrs-visual-panel .gv-window-controls button[data-window-close] svg{display:block;width:12px;height:12px;flex:none}
#gsrs-visual-panel .gv-window-controls button[data-window-close]{background:transparent;border:0;color:#59645d;box-shadow:none}
#gsrs-visual-panel .gv-window-controls button[data-window-close]:hover,#gsrs-visual-panel .gv-window-controls button[data-window-close]:focus-visible{background:#8b2525;color:#fff;filter:none}
#gsrs-visual-panel .gv-window-controls button[data-window-close]:hover path,#gsrs-visual-panel .gv-window-controls button[data-window-close]:focus-visible path{stroke-width:2.2}
#gsrs-visual-panel .gv-header{padding:12px 14px}
#gsrs-visual-panel .gv-field-label{display:flex;align-items:center;gap:8px;cursor:pointer;min-height:30px}
#gsrs-visual-panel .gv-field-label input{appearance:auto;width:16px;height:16px;margin:0;accent-color:#688b7b;flex-shrink:0;cursor:pointer}
#gsrs-visual-panel tr[data-disabled] td{color:#929b95;font-weight:400}
#gsrs-visual-panel .gv-options-hint{color:#69766f;font-size:11px;margin:0 0 8px}

`;
document.head.append(style);
const panel=document.createElement('aside');panel.id='gsrs-visual-panel';panel.setAttribute('aria-label','GSRS field comparison');
panel.innerHTML='<div data-drag tabindex="0" role="button" aria-label="Move GSRS Visuals. Drag or use arrow keys; Shift moves faster."><img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAUoSURBVFhHjVfdT1xFFOcfsU353M/7sbt3d6Egn4VKK5SwtLAUsRoSQ6oWbYNWaZTGYBVqE6m1Fm1ri6UJtSgtICFNY7QPJlYfePChsQ81EkhQ0UJZWPZnZu69e2fm3qXd5Je5c+bMOb9z5sy5d7M0Ta0sKg71hsNqbziq6qMTyJoJdi7qiPs2AfGbFQ4rA2XlhSgqDmF7sYbtdAwZc2vU1wSU6GMRs8+mk5brtlgQv1mECVEMRxSEI6oxOkFFJErWWR1zzoKVizZ4EFIGgRCz0a5oghCwSPC64pr+bK7b9cmcIWBmIBOsyHhHoo5dFjEgrhEbDhnIBMNx2pARJUNMdGCHuE4IaMgKheUnIJApxaxRcf54ZCQQiQYgyW4UuLbB5c6Gx5tryA3HJmwErGeSHV9IgickwR30Q9ZkRJwIOB0Bcd7eHsf4+BimvpvA8ePH4PXlZYichS4nzr0hCYdrn8ZE226Mte5Ca0UUsiZxexkCGle1eflbMTJyCeyv/fk43J5cmh07CYsYce7XZNSXhrHwSguWu1qBI8/hk1g18gN+hqhRAywB04gku9AYq8Py8r9YX1+lBO7e/Ql+qQAhkkrbdTScR1VoEYVGf6NtN/47FMf8yy2437kXtSUaFE3OTIA1QpCbtwVDQ2eo89XVh3Ts6elGfv7WTQm4gxLeqC1F6rX9WHo1jo3X29C3p4JGb9WAjYDYiFQoqgfFJRHMzf2BjY11pFJJPHhwH4VFQQSCPptjE25Vwpt1pbgQ34lzzTX4oKGS2gyF7bUi9AG2aegVT2qht7eHRp8wsjA4+BFy87eka4HCIOGS/Dj6YilmLzbizmd78PP5Bjxbq8GrSo7NSDgCq5hMhDQJiuLB7OyvAFJIJhP45+9FVFeXQVbcHAElKKO8NIjfh5uw9E0LVidaMXOyjso1h+iFIxBbMROVOxudnR2UQCKxTLNw9eowzQ5bCyT6z9+qwcqNVsyPNmPhWjNiuyLwKRKjxwe5aQ2wmwiJW7emqfO1tUdIJB5h774G+Pz5VEcKyKjfEcDclRjmR2J4+G0zznTXoMDv50haJGxHoNeASSCdWmOj15+HpqZ6JBIrlAD5zcxMocC9jeorqh/N+6rwTncjjh1pxKGOGoTDslF4lh0xyxmOgGdMn42CvHLlSz0LiRV6Kw68sB/Z2U+hPrYDF8Y/xNmvT+Di1CnEO5rg8zM1YtTJExNgiZiQFQ8qq0qwuLiAZHKNErnz4/dwuXPQd/owLk8O4NLNfgwMHaVFp5Gmw5293batE/KKPPtoNECbU/9An5GFZaSSSXx6fgBnR9/FF2PvY3jqJGLxWkiShyPPR66kiTl2QpYEl8KoikDQT6/mvXu/AakNbCTX8dfSnzh37T1cnuxHz4mDkGWv416eREYCdiXrtavPySu6q+ug3pzItUxt4IdfbuLjr95GeVURVNVnc64TsAI0ZZscgQ52IxuJ25OD27dnKAn9t4oDLzXB6y2wnKYd2r8dzMC4a2g5c8iCkFLyvbDzmQpcvz6K6elJnB48hWBQooXHOreCEu3qMlsfyLyBJxEtDEANeFHgyqZNyuXJoZVvZUnfbz0L0RvzDAREEgwZx3MVsiXYsOs5ZsCsAWdF1pipxxPhvxd5gpZd2h/SLyaHI2CdsdXPERKy8DjYA3IkwH8RpZ2Lo/CeMKMUZSJMGxYhXWa/BUzU3GYhO6KDtK6DjFtnM2wRUAZKy6J0kgnWP2cNxcY/YgrzmZUZOpyeI0Igfv8HMUsbjI7sLrgAAAAASUVORK5CYII=" alt=""><div><div class="gv-title">GSRS Visuals</div><div class="gv-hint">Field comparison</div></div><span class="gv-grip" aria-hidden="true">⠿</span></div><div class="gv-body"><div class="gv-legend"><span style="--dot:#65967d">Exact</span><span style="--dot:#c2ad79">Partial</span><span style="--dot:#aab1ad">No match</span></div><div data-summary></div><p class="gv-options-hint">Choose fields to compare. No match stays uncolored.</p><table><thead><tr><th>Field</th><th>Exact</th><th>Partial</th><th>No Match</th></tr></thead><tbody></tbody></table><div data-status role="status" aria-live="polite"></div><div class="gv-actions"><button data-select-green>Select all-green rows</button><button data-refresh>Recheck</button><button data-size>Show 100</button><button data-close>Remove</button></div><div class="gv-footnote">Current page · child values only · blanks excluded</div></div>';
panel.setAttribute('data-minimized','');
const headerBar=document.createElement('div');headerBar.className='gv-header';
headerBar.append(panel.querySelector('[data-drag]'));panel.prepend(headerBar);

const toggle=document.createElement('button');toggle.type='button';toggle.setAttribute('data-toggle','');toggle.setAttribute('aria-controls','gsrs-visual-details');toggle.setAttribute('aria-expanded','false');toggle.textContent='Expand';
panel.querySelector('.gv-body').id='gsrs-visual-details';
const windowControls=document.createElement('div');windowControls.className='gv-window-controls';windowControls.setAttribute('role','group');windowControls.setAttribute('aria-label','Window controls');
const closeControl=document.createElement('button');closeControl.type='button';closeControl.setAttribute('data-window-close','');closeControl.setAttribute('aria-label','Close GSRS Visuals and remove highlights');closeControl.title='Close GSRS Visuals and remove highlights';closeControl.innerHTML='<svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true" focusable="false"><path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';closeControl.onclick=()=>remove();
toggle.hidden=true;toggle.textContent='−';toggle.setAttribute('aria-label','Minimize GSRS Visuals');toggle.title='Minimize GSRS Visuals';
windowControls.append(toggle,closeControl);headerBar.append(windowControls);
let dockSide='right';
function dockPanel(){
 const r=panel.getBoundingClientRect();
 movePanel(dockSide==='left'?16:window.innerWidth-r.width-16,window.innerHeight-r.height-16);
}
function setMinimized(minimized,restoreFocus=false){
 const r=panel.getBoundingClientRect();dockSide=r.left+r.width/2<window.innerWidth/2?'left':'right';
 panel.toggleAttribute('data-minimized',minimized);
 toggle.setAttribute('aria-expanded',String(!minimized));toggle.textContent=minimized?'□':'−';toggle.setAttribute('aria-label',minimized?'Expand GSRS Visuals':'Minimize GSRS Visuals');toggle.title=minimized?'Expand GSRS Visuals':'Minimize GSRS Visuals';
 toggle.hidden=minimized;
 headerBar.setAttribute('aria-expanded',String(!minimized));
 panel.querySelector('[data-drag]').setAttribute('aria-label',minimized?'Open GSRS Visuals. Drag to move or press Enter to open.':'Move GSRS Visuals. Drag or use arrow keys.');
 dockPanel();
 if(restoreFocus)(minimized?panel.querySelector('[data-drag]'):toggle).focus({preventScroll:true});
}
toggle.addEventListener('click',()=>setMinimized(!panel.hasAttribute('data-minimized'),true));
const outsideClick=e=>{if(selectingGreen)return;if(!panel.contains(e.target)&&!panel.hasAttribute('data-minimized'))setMinimized(true);};
document.addEventListener('click',outsideClick);
panel.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hasAttribute('data-minimized')){e.preventDefault();setMinimized(true,true);}});
document.body.append(panel);
// Keep the handle reachable on small screens and after a viewport change.
const dragHandle=panel.querySelector('[data-drag]');
let drag=null,dragMoved=false;
headerBar.addEventListener('click',e=>{if(e.target.closest('button'))return;if(panel.hasAttribute('data-minimized')&&!dragMoved)setMinimized(false,true);});
headerBar.addEventListener('keydown',e=>{if(e.target.closest('button'))return;if(panel.hasAttribute('data-minimized')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();setMinimized(false,true);}});
function movePanel(x,y){
 const rect=panel.getBoundingClientRect();
 panel.style.left=Math.max(8,Math.min(x,window.innerWidth-rect.width-8))+'px';
 panel.style.top=Math.max(8,Math.min(y,window.innerHeight-rect.height-8))+'px';
 panel.style.right='auto';panel.style.bottom='auto';
}
function keepPanelVisible(){const r=panel.getBoundingClientRect();movePanel(r.left,r.top);}
dragHandle.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return;
 const r=panel.getBoundingClientRect();dragMoved=false;drag={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top,startX:e.clientX,startY:e.clientY};
 dragHandle.focus({preventScroll:true});dragHandle.setPointerCapture(e.pointerId);
});
const moveDrag=e=>{if(drag?.id===e.pointerId){if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>4)dragMoved=true;if(dragMoved)movePanel(e.clientX-drag.x,e.clientY-drag.y);}};
// Document listeners also cover browser contexts that release pointer capture.
document.addEventListener('pointermove',moveDrag);
const endDrag=()=>{drag=null;};
document.addEventListener('pointerup',endDrag);document.addEventListener('pointercancel',endDrag);
window.addEventListener('blur',endDrag);
dragHandle.addEventListener('keydown',e=>{
 const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]},d=directions[e.key];
 if(!d)return;e.preventDefault();const r=panel.getBoundingClientRect(),step=e.shiftKey?40:10;movePanel(r.left+d[0]*step,r.top+d[1]*step);
});
const onPanelResize=()=>{if(panel.hasAttribute('data-minimized'))dockPanel();else keepPanelVisible();};
window.addEventListener('resize',onPanelResize);
dockPanel();
const status=s=>panel.querySelector('[data-status]').textContent=s;
let stopped=false,timer,busy=false;
let greenCheckboxes=[];
const table=()=>scope.querySelector('[data-testid="newrecords-table"] table');
const blocks=c=>c?Array.from(c.children).filter(e=>e.classList.contains('childCellColor')):[];
function refresh(){
 greenCheckboxes=[];
 if(stopped)return;
 const active=findScope();
 if(!active){status('Open New Records or Change Records to compare fields.');return;}
 if(active!==scope){scope.querySelectorAll('[data-gsrs-match]').forEach(e=>e.removeAttribute('data-gsrs-match'));scope=active;}
 const t=table();if(!t){warn('Record comparison table unavailable.');status('New Records table unavailable.');return;}
 const heads=Array.from(t.querySelector('thead tr')?.children||[]);
 fields=heads.some(h=>header(h.textContent)==='PHONE')?[...baseFields,['Phone','PHONE']]:baseFields;
 const map=fields.map(([,n])=>{const found=heads.map((h,i)=>header(h.textContent)===header(n)?i:-1).filter(i=>i>=0);if(found.length!==1){warn('Missing or ambiguous header: '+n);return -1;}return found[0];});
 const statusHeaders=heads.map((h,i)=>header(h.textContent)==='STORESTATUS'?i:-1).filter(i=>i>=0);
 const statusIndex=statusHeaders.length===1?statusHeaders[0]:-1;
 const matchHeaders=heads.map((h,i)=>header(h.textContent)==='MATCH'?i:-1).filter(i=>i>=0);
 const matchIndex=matchHeaders.length===1?matchHeaders[0]:-1;
 const enabled=fields.map(([,name],i)=>disabledFields.has(name)?-1:i).filter(i=>i>=0);
 const counts=fields.map(()=>({exact:0,partial:0,none:0}));let candidates=0,skipped=0,excluded=0;
 t.querySelectorAll('[data-gsrs-match]').forEach(e=>e.removeAttribute('data-gsrs-match'));
 t.querySelectorAll('[data-gsrs-id]').forEach(e=>e.removeAttribute('data-gsrs-id'));
 const idColumns=heads.map((h,i)=>/^(RS|SL)[\s_]+ID$/i.test(h.textContent.trim())?i:-1).filter(i=>i>=0);
 const rows=t.querySelectorAll('tbody > tr.newRecordParent');
 rows.forEach(r=>{
  const cells=Array.from(r.children),n=Math.max(0,...cells.map(c=>blocks(c).length));candidates+=n;
  for(const i of idColumns){const id=cells[i]?.querySelector(".padding-10_1_5-margin");if(id&&/^\d{7}$/.test(id.textContent.trim()))id.setAttribute("data-gsrs-id","");}
  const statuses=blocks(cells[statusIndex]);
  const eligible=Array.from({length:n},(_,i)=>statuses.length===n&&eligibleStatus(statuses[i].textContent));
  excluded+=eligible.filter(value=>!value).length;
  const allGreen=eligible.map(value=>value&&enabled.length>0&&enabled.every(f=>map[f]>=0));
  // All banners are supported: compare against this record's own parent, never a hard-coded chain.
  if(!cells[map[0]]||blank(cells[map[0]].querySelector('.padding-10_1_5-margin')?.textContent||''))warn('Missing banner/store name; available fields still compared independently.');
  map.forEach((index,f)=>{if(index<0||disabledFields.has(fields[f][1]))return;const c=cells[index],p=c?.querySelector('.padding-10_1_5-margin'),children=blocks(c);
   if(!p||children.length!==n){allGreen.fill(false);warn('Incomplete child alignment for '+fields[f][0]+'; affected field skipped.');return;}
   children.forEach((b,childIndex)=>{
    if(!eligible[childIndex])return;
    const areaCell=cells[map[6]],areaChildren=blocks(areaCell);
    const context={parentArea:areaCell?.querySelector('.padding-10_1_5-margin')?.textContent||'',childArea:areaChildren.length===n?areaChildren[childIndex]?.textContent||'':''};
    const result=compare(p.textContent,b.textContent,f,context);if(result!=='exact')allGreen[childIndex]=false;if(!result){skipped++;return;}b.setAttribute('data-gsrs-match',result);counts[f][result]++;
   });
  });
  const matches=blocks(cells[matchIndex]);
  if(matches.length===n)allGreen.forEach((ok,i)=>{if(!ok)return;const inputs=matches[i].querySelectorAll('input[type=checkbox]');if(inputs.length===1)greenCheckboxes.push(inputs[0]);});
 });
 const body=panel.querySelector('tbody');
 const signature=fields.map(([,name])=>name).join('|');
 if(body.dataset.fields!==signature){
  body.dataset.fields=signature;
  body.replaceChildren(...fields.map(([label,name])=>{
   const row=document.createElement('tr'),cell=document.createElement('td'),control=document.createElement('label'),input=document.createElement('input');
   control.className='gv-field-label';input.type='checkbox';input.checked=!disabledFields.has(name);input.setAttribute('aria-label','Compare '+label);
   input.addEventListener('change',()=>{if(input.checked)disabledFields.delete(name);else disabledFields.add(name);refresh();});
   control.append(input,document.createTextNode(label));cell.append(control);row.append(cell);
   for(let j=0;j<3;j++)row.append(document.createElement('td'));
   return row;
  }));
 }
 fields.forEach(([,name],i)=>{const row=body.children[i],enabled=!disabledFields.has(name);row.toggleAttribute('data-disabled',!enabled);row.querySelector('input').checked=enabled;['exact','partial','none'].forEach((kind,j)=>row.children[j+1].textContent=enabled?counts[i][kind]:'—');});
 panel.querySelector('[data-summary]').textContent=`${rows.length} parents · ${candidates} children · ${excluded} excluded by status · ${skipped} blank comparisons skipped`;
 if(!busy)status(statusIndex<0?'Store status unavailable; highlights paused.':map.includes(-1)?'Some fields unavailable; see console warnings.':'Active on this page.');
 keepPanelVisible();
}
// Explicit one-time action: never select from observers or submit the page.
function selectGreen(){
 if(busy||stopped)return;
 refresh();const candidates=greenCheckboxes.slice();let selected=0;
 for(const input of candidates){
  if(stopped||!input.isConnected)continue;
  // Recheck in case a previous click changed data or the active screen.
  refresh();
  if(!greenCheckboxes.includes(input)||input.checked||input.disabled||input.closest('[aria-disabled="true"]'))continue;
  selectingGreen=true;try{input.click();if(input.checked)selected++;}finally{selectingGreen=false;}
 }
 refresh();status(selected+' all-green row'+(selected===1?'':'s')+' selected. Existing selections kept; nothing submitted.');
}
panel.querySelector('[data-select-green]').onclick=selectGreen;
// Relative XPath avoids repeated demo-simple-select IDs and unrelated pagination controls.
const xp=(path,root=scope)=>document.evaluate(path,root,null,XPathResult.FIRST_ORDERED_NODE_TYPE,null).singleNodeValue;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(check,timeout=8000){const end=Date.now()+timeout;while(!stopped&&Date.now()<end){const v=check();if(v)return v;await delay(100);}throw Error(stopped?'Stopped.':'Timed out waiting for page update.');}
async function show100(){
 if(busy||stopped)return;busy=true;const button=panel.querySelector('[data-size]');button.disabled=true;let watcher;
 try{
  const control=xp('.//*[@data-testid="rows-perpage"]//*[@role="button"]');
  if(!control)throw Error('Page-size dropdown not found.');
  if(control.textContent.trim()==='100'){status('Page size already 100.');return;}
  if(control.getAttribute('aria-disabled')==='true')throw Error('Page-size dropdown disabled.');
  status('Opening page-size menu…');
  // MUI opens on mousedown. Clicking its option triggers its own React change handler.
  control.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true,button:0}));control.click();
  const option=await wait(()=>xp('//*[@role="listbox"]//*[@role="option" and (@data-value="100" or normalize-space(.)="100")]',document),5000);
  let updated=false,last=performance.now();const before=table(),text=before?.textContent;
  watcher=new MutationObserver(records=>{if(records.some(r=>{
   const el=r.target.nodeType===1?r.target:r.target.parentElement;
   return el?.closest('[data-testid="newrecords-table"],[data-testid="pagination-count-information"]')||[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.matches?.('[data-testid="newrecords-table"]')||n.querySelector?.('[data-testid="newrecords-table"]')));
  })){updated=true;last=performance.now();}});
  watcher.observe(scope,{childList:true,subtree:true,characterData:true});
  status('Waiting for results to reload…');option.click();
  await wait(()=>{const t=table(),selected=xp('.//*[@data-testid="rows-perpage"]//*[@role="button"]');const loading=Array.from(scope.querySelectorAll('[role="progressbar"],.custom-loader')).some(e=>e.getClientRects().length);return selected?.textContent.trim()==='100'&&(updated||t!==before||t?.textContent!==text)&&t?.querySelector('tbody > tr.newRecordParent')&&!loading&&performance.now()-last>900;},30000);
  status('Page size set to 100; results updated.');
 }catch(e){warn(e.message);status(e.message+' Select 100 manually, then click Recheck.');}
 finally{watcher?.disconnect();busy=false;button.disabled=false;const message=panel.querySelector('[data-status]').textContent;refresh();status(message);}
}
const observer=new MutationObserver(()=>{if(busy||stopped)return;clearTimeout(timer);timer=setTimeout(refresh,300);});
observer.observe(scope,{childList:true,subtree:true,characterData:true});
function remove(){document.removeEventListener('click',outsideClick);window.removeEventListener('resize',onPanelResize);window.removeEventListener('blur',endDrag);document.removeEventListener('pointermove',moveDrag);document.removeEventListener('pointerup',endDrag);document.removeEventListener('pointercancel',endDrag);drag=null;stopped=true;clearTimeout(timer);observer.disconnect();scope.querySelectorAll('[data-gsrs-match]').forEach(e=>e.removeAttribute('data-gsrs-match'));document.querySelectorAll('[data-gsrs-id]').forEach(e=>e.removeAttribute('data-gsrs-id'));panel.remove();style.remove();delete window[key];}
panel.querySelector('[data-size]').onclick=show100;panel.querySelector('[data-refresh]').onclick=refresh;panel.querySelector('[data-close]').onclick=remove;
window[key]={refresh,remove};refresh();
})();
