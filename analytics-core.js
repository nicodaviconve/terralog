/* TERRALOG Analytics 0.8-dev — numerical research prototype. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TerralogAnalytics=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const STEP=.25,MAX_NODES=25,MAX_DAYS=31,METHOD='era5-grid-centre-sample-v1';
const WEATHER='https://archive-api.open-meteo.com/v1/archive',GBIF='https://api.gbif.org/v1/occurrence/search';
const T='temperature_2m_mean',P='precipitation_sum';
const SOURCE={climate:{provider:'ECMWF / Copernicus Climate Change Service (ERA5), via Open-Meteo',product:'ERA5 hourly data on single levels, daily aggregations via Open-Meteo',doi:'10.24381/cds.adbb2d47',documentation:'https://open-meteo.com/en/docs/historical-weather-api',license:'https://open-meteo.com/en/license',terms:'https://open-meteo.com/en/terms',type:'Reanalysis, not direct observations',resolution_degrees:STEP,vintage:'Provider response does not specify a frozen product version. Raw returned values retained in report.'},biodiversity:{provider:'GBIF',documentation:'https://techdocs.gbif.org/en/openapi/v1/occurrence',type:'Indexed occurrence records, not abundance or species richness',license:'Record-specific licenses; count only, no record redistribution. For publication use a citable GBIF download or other appropriate citation.',vintage:'Live index; count may change when records are indexed or corrected.'}};
function cross(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
function on(a,b,p){return Math.abs(cross(a,b,p))<1e-10&&p[0]>=Math.min(a[0],b[0])-1e-9&&p[0]<=Math.max(a[0],b[0])+1e-9&&p[1]>=Math.min(a[1],b[1])-1e-9&&p[1]<=Math.max(a[1],b[1])+1e-9;}
function intersects(a,b,c,d){const x=cross(a,b,c),y=cross(a,b,d),u=cross(c,d,a),v=cross(c,d,b);return (x*y<0&&u*v<0)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);}
function signed(v){let s=0;for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length];s+=a[0]*b[1]-b[0]*a[1];}return s/2;}
function bounds(v){return {west:Math.min(...v.map(p=>p[0])),south:Math.min(...v.map(p=>p[1])),east:Math.max(...v.map(p=>p[0])),north:Math.max(...v.map(p=>p[1]))};}
function region(input){if(!Array.isArray(input)||input.length<3||input.length>65)throw Error('Use 3–64 polygon vertices.');
 let v=input.map(p=>{if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||Math.abs(p[0])>180||Math.abs(p[1])>=89.9)throw Error('Invalid longitude or latitude. Polar regions are not supported.');return p.map(n=>Math.round(n*1e7)/1e7);});
 if(v[0].every((n,i)=>n===v[v.length-1][i]))v.pop();
 if(v.length<3||v.length>64||new Set(v.map(p=>p.join(','))).size!==v.length)throw Error('Use 3–64 distinct vertices.');
 const b=bounds(v);if(b.east-b.west>=180||b.east===b.west||b.north===b.south)throw Error('Antimeridian-crossing or empty regions are unsupported.');
 for(let i=0;i<v.length;i++)for(let j=i+2;j<v.length;j++){if(i===0&&j===v.length-1)continue;if(intersects(v[i],v[(i+1)%v.length],v[j],v[(j+1)%v.length]))throw Error('Polygon edges must not cross.');}
 const s=signed(v);if(Math.abs(s)<1e-12)throw Error('Region has zero area.');if(s<0)v.reverse();
 return v;
}
function rectangle(w,s,e,n){if(![w,s,e,n].every(Number.isFinite)||w>=e||s>=n)throw Error('Enter valid west, south, east and north bounds.');return region([[w,s],[e,s],[e,n],[w,n]]);}
function inside(p,v){let hit=false;for(let i=0,j=v.length-1;i<v.length;j=i++){const a=v[j],b=v[i];if(on(a,b,p))return true;if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
function grid(v){const b=bounds(v),eligible=[];for(let i=Math.ceil(b.south/STEP);i<=Math.floor(b.north/STEP);i++)for(let j=Math.ceil(b.west/STEP);j<=Math.floor(b.east/STEP);j++){const p=[j*STEP,i*STEP];if(p[0]===180)continue;if(inside(p,v))eligible.push(p);}
 const count=eligible.length;const nodes=count<=MAX_NODES?eligible:Array.from({length:MAX_NODES},(_,i)=>eligible[Math.floor((i+.5)*count/MAX_NODES)]);return {eligible_count:count,nodes,method:METHOD,step_degrees:STEP,cap:MAX_NODES};}
function iso(d){return d.toISOString().slice(0,10);}
function parsed(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return NaN;const n=Date.parse(s+'T00:00:00Z');return Number.isFinite(n)&&iso(new Date(n))===s?n:NaN;}
const DAY=86400000;
function lastDate(now=Date.now()){return iso(new Date(now-7*DAY));}
function days(start,end,now=Date.now()){const a=parsed(start),b=parsed(end);if(!Number.isFinite(a)||!Number.isFinite(b)||a>b||start<'1940-01-01'||end>lastDate(now))throw Error('Choose a valid historical interval, from 1940 to at least 7 days ago.');const n=(b-a)/DAY+1;if(n>MAX_DAYS)throw Error('Choose at most 31 days per report.');return Array.from({length:n},(_,i)=>iso(new Date(a+i*DAY)));}
function closed(v){return [...v,v[0]];}
function wkt(v){return 'POLYGON(('+closed(v).map(p=>p.map(x=>x.toFixed(7)).join(' ')).join(',')+'))';}
function area(v){let s=0;const r=Math.PI/180,R=6371008.8;for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length];s+=(b[0]-a[0])*r*(2+Math.sin(a[1]*r)+Math.sin(b[1]*r));}return Math.abs(s)*R*R/2;}
function geometry(v){return {type:'Polygon',coordinates:[closed(v)]};}
function urls(v,sampling,start,end){const gbif=GBIF+'?'+new URLSearchParams({geometry:wkt(v),eventDate:start+','+end,hasCoordinate:'true',limit:'0'});
 const nodes=sampling.nodes;const climate=nodes.length?WEATHER+'?'+new URLSearchParams({latitude:nodes.map(p=>p[1]).join(','),longitude:nodes.map(p=>p[0]).join(','),start_date:start,end_date:end,daily:T+','+P,models:'era5',timezone:'GMT',cell_selection:'nearest',elevation:nodes.map(()=> 'nan').join(','),temperature_unit:'celsius',precipitation_unit:'mm'}):null;return {gbif,climate};}
function avg(v){return v.length?v.reduce((s,n)=>s+n,0)/v.length:null;}
function cleanValue(v,key){return typeof v==='number'&&Number.isFinite(v)&&(key!==P||v>=0)?v:null;}
function summarizeClimate(raw,nodes,dateList){
 const rows=Array.isArray(raw)?raw:raw&&typeof raw==='object'?[raw]:[];
 const accepted=new Map(),rejected=[];
 for(let i=0;i<rows.length;i++){const d=rows[i];if(!d||!Number.isFinite(d.latitude)||!Number.isFinite(d.longitude)||d.utc_offset_seconds!==0||d.daily_units?.[T]!=='°C'||d.daily_units?.[P]!=='mm'||!Array.isArray(d.daily?.time)||!Array.isArray(d.daily?.[T])||!Array.isArray(d.daily?.[P])||d.daily[T].length!==d.daily.time.length||d.daily[P].length!==d.daily.time.length||new Set(d.daily.time).size!==d.daily.time.length){rejected.push({index:i,reason:'Missing or inconsistent coordinates, units, UTC dates or values'});continue;}
  const idx=nodes.findIndex(p=>Math.abs(p[0]-d.longitude)<.001&&Math.abs(p[1]-d.latitude)<.001);
  if(idx<0){rejected.push({index:i,reason:'Returned grid location does not match a requested centre'});continue;}
  if(accepted.has(idx)){rejected.push({index:i,reason:'Duplicate returned grid location'});continue;}
  accepted.set(idx,d);
 }
 const series=dateList.map(date=>{const t=[],p=[];for(const d of accepted.values()){const j=d.daily.time.indexOf(date);if(j<0)continue;const a=cleanValue(d.daily[T][j],T),b=cleanValue(d.daily[P][j],P);if(a!==null)t.push(a);if(b!==null)p.push(b);}
 return {date,temperature_mean_c:avg(t),temperature_min_daily_mean_c:t.length?Math.min(...t):null,temperature_max_daily_mean_c:t.length?Math.max(...t):null,temperature_cells:t.length,precipitation_mean_mm:avg(p),precipitation_cells:p.length};});
 const expected=nodes.length*dateList.length;
 const temperature_count=series.reduce((s,r)=>s+r.temperature_cells,0),precipitation_count=series.reduce((s,r)=>s+r.precipitation_cells,0);
 const temperature_complete=expected>0&&temperature_count===expected,precipitation_complete=expected>0&&precipitation_count===expected;
 return {expected_cell_days:expected,matched_cells:accepted.size,temperature_count,precipitation_count,temperature_complete,precipitation_complete,temperature_period_mean_c:temperature_complete?avg(series.map(r=>r.temperature_mean_c)):null,precipitation_period_mean_total_mm:precipitation_complete?series.reduce((s,r)=>s+r.precipitation_mean_mm,0):null,series,rejected,matched_grid_centres:[...accepted.keys()].map(i=>nodes[i])};
}
function summarizeGBIF(raw){if(!Number.isSafeInteger(raw?.count)||raw.count<0)throw Error('GBIF did not return a valid record count.');return {record_count:raw.count};}
async function request(fetcher,url,signal){const response=await fetcher(url,{signal,headers:{Accept:'application/json'}});if(!response.ok)throw Error('Provider HTTP '+response.status);const data=await response.json();if(data?.error)throw Error(String(data.reason||'Provider returned an error'));return data;}
async function analyze({vertices,start,end,climateEnabled=true,biodiversityEnabled=true,allowEmpty=false},fetcher,signal,now=Date.now()){
 if(!climateEnabled&&!biodiversityEnabled&&!allowEmpty)throw Error('Choose at least one data source.');
 const v=region(vertices),dateList=days(start,end,now),sampling=grid(v),query=urls(v,sampling,start,end);
 const report={schema:'terralog.analytics.report.v1',software:'Terralog 0.8-dev',retrieved_at_utc:new Date(now).toISOString(),region:{geometry:geometry(v),bounds:bounds(v),area_km2_approx:area(v)/1e6},interval:{start,end,timezone:'UTC',days:dateList.length},method:{id:METHOD,description:'Select native 0.25 degree ERA5 grid centres inside polygon, ordered south-to-north then west-to-east. When over 25, select evenly spaced ranks. Unweighted sample statistics; not a zonal area-weighted mean. No raster image pixels used. No interpolation or substitution. Period metrics require all requested cell-days.',sampling,limitations:['Grid cell footprint can extend outside the polygon. Equal weights are not equal spatial areas. Sampling count is not geographic coverage.','No uncertainty estimate is supplied by the queried API; statistics are experimental.','GBIF records are not a complete biodiversity census and may include duplicates; search is against a changing index.','No independent scientific validation or frozen upstream dataset version is implied.']},sources:{climate:{...SOURCE.climate,request_url:climateEnabled?query.climate:null,status:climateEnabled?(query.climate?'pending':'no-grid-centres'):'not-selected',raw:null,result:null},biodiversity:{...SOURCE.biodiversity,request_url:biodiversityEnabled?query.gbif:null,status:biodiversityEnabled?'pending':'not-selected',raw:null,result:null}}};
 await Promise.all(Object.entries(report.sources).filter(([,s])=>s.status==='pending').map(async ([name,s])=>{try{s.raw=await request(fetcher,s.request_url,signal);s.result=name==='climate'?summarizeClimate(s.raw,sampling.nodes,dateList):summarizeGBIF(s.raw);s.status=name==='climate'?s.result.temperature_complete&&s.result.precipitation_complete?'complete':s.result.temperature_count||s.result.precipitation_count?'partial':'no-data':'complete';}catch(e){if(signal?.aborted)throw e;s.status='unavailable';s.error=e.message||String(e);}}));
 report.completed_at_utc=new Date().toISOString();return report;
}
function csv(report){const c=report.sources.climate.result;if(!c)return null;const keys=['date','temperature_mean_c','temperature_min_daily_mean_c','temperature_max_daily_mean_c','temperature_cells','precipitation_mean_mm','precipitation_cells'];return [keys.join(',')+',requested_cells',...c.series.map(r=>keys.map(k=>r[k]??'').join(',')+','+report.method.sampling.nodes.length)].join('\r\n')+'\r\n';}
return {STEP,MAX_NODES,MAX_DAYS,SOURCE,region,rectangle,bounds,inside,grid,lastDate,days,wkt,area,geometry,urls,summarizeClimate,summarizeGBIF,analyze,csv};
});
