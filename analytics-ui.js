/* Analytics user interface; all displayed numeric values come from the returned report. */
(function(){
'use strict';
const A=window.TerralogAnalytics,E=window.TerralogExtended,$=id=>document.getElementById(id);
const form=$('analysis-form'), out=$('analysis-output'), status=$('analysis-state');let polygon=null,active=null,last=null;
const el=(tag,text,cls)=>{const a=document.createElement(tag);if(text!==undefined)a.textContent=text;if(cls)a.className=cls;return a;};
const append=(parent,tag,text,cls)=>{const a=el(tag,text,cls);parent.append(a);return a;};
const number=(n,d=2)=>Number.isFinite(n)?n.toLocaleString('en-GB',{maximumFractionDigits:d}):'—';
const link=(parent,label,url)=>{const a=append(parent,'a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;};
const coordinates=['west','south','east','north'];
$('analysis-start').max=$('analysis-end').max=A.lastDate();$('ndvi-reference').max=new Date(Date.now()-32*86400000).toISOString().slice(0,10);
try{const params=new URLSearchParams(location.hash.slice(1));if(params.has('area')){polygon=A.region(JSON.parse(params.get('area')));const b=A.bounds(polygon);for(const k of coordinates)$(k).value=b[k];$('region-type').options[1].disabled=false;$('region-type').value='polygon';}}catch(e){$('region-message').textContent='The Atlas polygon could not be loaded: '+e.message;}
function regionMode(){const use=$('region-type').value==='polygon'&&polygon;$('rectangle-fields').hidden=!!use;coordinates.forEach(k=>$(k).disabled=!!use);$('region-description').textContent=use?'Using the exact polygon drawn in Atlas ('+polygon.length+' vertices).':'Coordinate rectangle, not an administrative boundary.';}
$('region-type').addEventListener('change',regionMode);regionMode();
function readRegion(){if($('region-type').value==='polygon'&&polygon)return polygon;return A.rectangle(...coordinates.map(k=>$(k).value===''?NaN:Number($(k).value)));}
function invalidate(){if(active){active.abort();active=null;}last=null;$('export-report').disabled=true;$('export-csv').disabled=true;$('export-pdf').disabled=true;$('run-analysis').disabled=false;$('cancel-analysis').hidden=true;$('report-context').replaceChildren();out.replaceChildren();const e=append(out,'div',undefined,'analytics-empty');append(e,'h3','Ready for a new report');append(e,'p','Run analysis to retrieve current provider results for these settings.');status.textContent='Inputs changed. Run a new analysis.';}
form.addEventListener('input',invalidate);
function card(parent,label,value,sub){const c=append(parent,'div',undefined,'analytics-kpi');append(c,'p',label,'analytics-kpi-label');append(c,'strong',value);append(c,'p',sub,'analytics-small');}
function section(parent,title,sub){const c=append(parent,'section',undefined,'analytics-section');append(c,'h3',title);if(sub)append(c,'p',sub,'analytics-small');return c;}
function displayState(s){return {'complete':'Complete response','partial':'Partial sample','no-data':'No usable values','no-grid-centres':'No grid centres in region','unavailable':'Provider unavailable','not-selected':'Not selected'}[s]||s;}
function chart(parent,series,key,label,unit,bars=false,caption='Gaps are not interpolated. Cell counts per day are shown below.'){
 const wrap=append(parent,'div',undefined,'analytics-chart');append(wrap,'h4',label);
 const canvas=append(wrap,'canvas');canvas.width=640;canvas.height=230;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',label+' '+unit+'; numerical values are listed in the table below.');
 const values=series.map(x=>x[key]);const finite=values.filter(Number.isFinite);if(!finite.length){canvas.hidden=true;append(wrap,'p','No values returned for this metric.');return;}
 const ctx=canvas.getContext('2d');if(!ctx){canvas.hidden=true;return;}const W=canvas.width,H=canvas.height,left=61,right=17,top=22,bottom=37,ww=W-left-right,hh=H-top-bottom;
 let lo=bars?0:Math.min(...finite),hi=Math.max(...finite);if(lo===hi){hi+=1;if(!bars)lo-=1;}if(!bars){const pad=Math.max(.2,(hi-lo)*.12);lo-=pad;hi+=pad;}
 const yy=v=>top+(hi-v)/(hi-lo)*hh,xx=i=>left+ww*(i+.5)/series.length;
 ctx.font='13px system-ui';ctx.textAlign='right';ctx.textBaseline='middle';for(let i=0;i<5;i++){const val=lo+(hi-lo)*i/4,y=yy(val);ctx.strokeStyle='#344650';ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(W-right,y);ctx.stroke();ctx.fillStyle='#b9cac8';ctx.fillText(number(val,1),left-8,y);}ctx.fillStyle='#b9cac8';ctx.textAlign='left';ctx.fillText(unit,8,11);
 if(bars){ctx.fillStyle='#68b7bc';const bw=Math.min(35,ww/series.length*.64);values.forEach((v,i)=>{if(Number.isFinite(v)){const y=yy(v);ctx.fillRect(xx(i)-bw/2,y,bw,Math.max(1,yy(0)-y));}});}
 else{ctx.strokeStyle='#8ed3bb';ctx.lineWidth=2.5;ctx.beginPath();let drawing=false;values.forEach((v,i)=>{if(!Number.isFinite(v)){drawing=false;return;}if(drawing)ctx.lineTo(xx(i),yy(v));else ctx.moveTo(xx(i),yy(v));drawing=true;});ctx.stroke();ctx.fillStyle='#8ed3bb';values.forEach((v,i)=>{if(Number.isFinite(v)){ctx.beginPath();ctx.arc(xx(i),yy(v),3,0,Math.PI*2);ctx.fill();}});}
 ctx.fillStyle='#b9cac8';ctx.textAlign='left';ctx.fillText(series[0].date,left,H-14);if(series.length>1){ctx.textAlign='right';ctx.fillText(series[series.length-1].date,W-right,H-14);}
 append(wrap,'p',caption,'analytics-small');
}
function makeTable(parent,headers,rows){const wrap=append(parent,'div',undefined,'analytics-table-wrap'),table=append(wrap,'table',undefined,'analytics-table'),head=append(append(table,'thead'),'tr');headers.forEach(h=>{append(head,'th',h).scope='col';});const body=append(table,'tbody');for(const r of rows){const row=append(body,'tr');r.forEach(v=>append(row,'td',String(v)));}}
function render(report){
 out.replaceChildren();const ctx=$('report-context');ctx.replaceChildren();const b=report.region.bounds,iv=report.interval;
 append(ctx,'p','Region: '+number(report.region.area_km2_approx,3)+' km² (spherical estimate) · '+iv.start+' to '+iv.end+' UTC · '+iv.days+' day(s)','analytics-context');
 append(ctx,'p','Bounds: '+[b.west,b.south,b.east,b.north].map(x=>number(x,5)).join(' / ')+' (W, S, E, N) · Retrieved '+report.retrieved_at_utc,'analytics-small');
 const cs=report.sources.climate,bs=report.sources.biodiversity,c=cs.result,g=bs.result,sample=report.method.sampling;
 const k=append(out,'div',undefined,'analytics-kpis');
 card(k,'Indexed GBIF records',g?number(g.record_count,0):'—',displayState(bs.status)+' · not species abundance');
 card(k,'Period mean temperature',c?.temperature_complete?number(c.temperature_period_mean_c,2)+' °C':'—',c?.temperature_complete?'Unweighted sampled cell-days':displayState(cs.status)+' · complete sample required');
 card(k,'Period precipitation',c?.precipitation_complete?number(c.precipitation_period_mean_total_mm,2)+' mm':'—',c?.precipitation_complete?'Mean accumulated depth per sampled grid cell':'Complete sample required');
 card(k,'ERA5 grid centres',cs.status==='not-selected'?'—':(c?.matched_cells??0)+' / '+sample.nodes.length,number(sample.eligible_count,0)+' eligible centres · not geographic coverage');
 const climate=section(out,'Climate time series','ERA5 · 2 m daily mean temperature and daily precipitation sums (UTC). '+displayState(cs.status)+'.');
 if(cs.status==='no-grid-centres')append(climate,'p','No native ERA5 0.25° grid centre lies within this region. Enlarge the area for climate analytics; no neighbouring point is substituted.','analytics-warning');
 else if(cs.status==='unavailable')append(climate,'p','No climate results: '+cs.error,'analytics-warning');
 if(c){append(climate,'p','Temperature: '+c.temperature_count+' / '+c.expected_cell_days+' valid cell-days. Precipitation: '+c.precipitation_count+' / '+c.expected_cell_days+' valid cell-days. '+(c.rejected.length?'Rejected responses: '+c.rejected.length+'.':'')+' Daily means use only available samples. Period totals are withheld when incomplete.','analytics-small');const charts=append(climate,'div',undefined,'analytics-charts');chart(charts,c.series,'temperature_mean_c','Daily mean temperature','°C');chart(charts,c.series,'precipitation_mean_mm','Mean daily precipitation depth','mm',true);
 const tableWrap=append(climate,'div',undefined,'analytics-table-wrap');const table=append(tableWrap,'table',undefined,'analytics-table');const tr=append(append(table,'thead'),'tr');['UTC date','Mean temp (°C)','Temp. cells','Mean rain (mm)','Rain cells'].forEach(x=>{const h=append(tr,'th',x);h.scope='col';});const body=append(table,'tbody');for(const r of c.series){const row=append(body,'tr');[r.date,number(r.temperature_mean_c),r.temperature_cells+'/'+sample.nodes.length,number(r.precipitation_mean_mm),r.precipitation_cells+'/'+sample.nodes.length].forEach(x=>append(row,'td',x));}}
 if(cs.request_url){const p=append(climate,'p',undefined,'analytics-small');link(p,'Weather data by Open-Meteo.com','https://open-meteo.com/');p.append(' · ');link(p,'ERA5 product DOI','https://doi.org/10.24381/cds.adbb2d47');p.append(' · ');link(p,'Original numeric API query',cs.request_url);p.append(' · ');link(p,'License',cs.license);}
 const bio=section(out,'Biodiversity records','GBIF · actual indexed occurrence record count for the selected polygon and event-date interval.');
 if(g)append(bio,'p',number(g.record_count,0)+' matching records. This is not a census of individuals or species richness. Multiple records may describe the same organism or event.');
 else append(bio,'p',displayState(bs.status)+(bs.error?': '+bs.error:'')+'.');
 if(bs.request_url){const p=append(bio,'p',undefined,'analytics-small');link(p,'GBIF occurrence API documentation',bs.documentation);p.append(' · ');link(p,'Original count query',bs.request_url);p.append(' · Live index, record licenses vary; cite a GBIF download for publication where appropriate.');}

 const ps=report.sources.population,ns=report.sources.ndvi,pr=ps.result,nr=ns.result;
 if(ps.status!=='not-selected'){
 const pop=section(out,'Population & annual trend','WorldPop · modelled population estimates, not official census counts. '+displayState(ps.status)+'.');
 if(ps.error)append(pop,'p',ps.error,'analytics-warning');
 if(pr){const k=append(pop,'div',undefined,'analytics-kpis'),r=pr.latest;card(k,'Estimated inhabitants',r?number(r.total_population,2):'—',r?'Reference year '+r.year:'No valid year');card(k,'Population density',r?number(r.population_density,2)+' people/km²':'—','WorldPop provider area: '+number(pr.area_km2,3)+' km²');card(k,'Change across requested years',pr.change_percent===null?'—':number(pr.change_percent,2)+'%',pr.change_people===null?'Both endpoints required':number(pr.change_people,2)+' estimated people · '+ps.request_body.from_year+'–'+ps.request_body.to_year);card(k,'Annual values returned',pr.valid_years+' / '+pr.requested_years,'No estimate interpolated');
 const series=pr.series.map(r=>({...r,date:String(r.year)}));chart(pop,series,'total_population','Estimated annual population','people',false,'Missing years are gaps; estimates are not census counts.');makeTable(pop,['Year','Estimated population','People/km²'],pr.series.map(r=>[r.year,number(r.total_population),number(r.population_density)]));}
 const line=append(pop,'p',undefined,'analytics-small');link(line,'WorldPop Global2 R2025A · DOI','https://doi.org/'+ps.doi);line.append(' · ');link(line,'API methodology',ps.method_url);line.append(' · ');link(line,'CC BY 4.0',ps.license);line.append(' · POST '+ps.request_url+' · distinct from the GPW Atlas imagery. Original body and response in JSON.');
 }
 if(ns.status!=='not-selected'){
 const nd=section(out,'Vegetation · NDVI','NASA Terra MODIS MOD13Q1 · 16-day composite; sampled pixel values only. '+displayState(ns.status)+'.');
 if(ns.error)append(nd,'p',ns.error,'analytics-warning');
 if(nr){append(nd,'p','Reference date '+nr.composite.reference+' · composite starts '+nr.composite.calendar_date+' ('+nr.composite.modis_date+'). Native grid is nominally 250 m.','analytics-small');const k=append(nd,'div',undefined,'analytics-kpis');card(k,'Mean sampled NDVI',number(nr.sample_mean,4),'Unweighted mean of valid distinct pixels; not a polygon average');card(k,'Valid unique pixels',nr.valid_unique_pixels+' / '+nr.unique_pixels,nr.returned_points+' / '+nr.requested_points+' locations returned a pixel');card(k,'Minimum sample',number(nr.sample_min,4),'Dimensionless NDVI');card(k,'Maximum sample',number(nr.sample_max,4),'Dimensionless NDVI');makeTable(nd,['Sample lon, lat','NDVI','Reliability','Pixel / status'],nr.samples.map(s=>[s.point.map(x=>number(x,6)).join(', '),s.pixel&&nr.valid_pixel_ids.includes(s.pixel.pixel_id)?number(s.pixel.ndvi,4):'—',s.pixel?.quality??'—',s.pixel?s.pixel.pixel_id+' · '+(nr.valid_pixel_ids.includes(s.pixel.pixel_id)?'valid (duplicates count once)':'excluded'):s.error||'unavailable']));}
 const p=append(nd,'p',undefined,'analytics-small');link(p,'ORNL DAAC MODIS service',ns.documentation);p.append(' · ');link(p,'MOD13Q1 product & QA',ns.product_documentation);p.append(' · Scale 0.0001; only reliability 0 retained. Sample points lie inside the selected polygon, but pixel footprints may extend beyond it. Exact requests, tile IDs, processing dates and raw values in JSON.');
 }
 const method=section(out,'Provenance & limitations','Research prototype · not independently validated. JSON includes exact geometry, provider URLs, raw responses, timestamps, algorithm and missing values.');
 append(method,'p','Report version '+report.software+' · '+report.schema+' · retrieved '+report.retrieved_at_utc+' · completed '+report.completed_at_utc);append(method,'p','Exact region (GeoJSON): '+JSON.stringify(report.region.geometry),'analytics-small');append(method,'p',report.method.description);for(const s of report.method.limitations)append(method,'p',s,'analytics-small');append(method,'p','Upstream dataset versions may change; the exported response provides a snapshot of the returned values for later inspection. No frozen upstream vintage or numeric uncertainty estimate is supplied.','analytics-small');
 status.textContent='Report generated · '+Object.entries(report.sources).filter(([,s])=>s.status!=='not-selected').map(([name,s])=>name+': '+displayState(s.status)).join(' · ')+'.';$('export-report').disabled=false;$('export-csv').disabled=!A.csv(report);$('export-pdf').disabled=false;
}
form.addEventListener('submit',async e=>{e.preventDefault();if(active)return;let v,start=$('analysis-start').value,end=$('analysis-end').value;
 try{v=readRegion();A.days(start,end);if(!['climate-enabled','biodiversity-enabled','population-enabled','ndvi-enabled'].some(id=>$(id).checked))throw Error('Choose at least one source.');}catch(err){status.textContent=err.message;return;}
 const ctrl=new AbortController();active=ctrl;last=null;$('run-analysis').disabled=true;$('cancel-analysis').hidden=false;$('export-report').disabled=$('export-csv').disabled=$('export-pdf').disabled=true;out.replaceChildren();$('report-context').replaceChildren();status.textContent='Retrieving numerical data from the selected providers…';const timeout=setTimeout(()=>ctrl.abort(),90000);
 try{const report=await E.analyze({vertices:v,start,end,climateEnabled:$('climate-enabled').checked,biodiversityEnabled:$('biodiversity-enabled').checked ,populationEnabled:$('population-enabled').checked,populationFrom:Number($('population-from').value),populationTo:Number($('population-to').value),ndviEnabled:$('ndvi-enabled').checked,ndviReference:$('ndvi-reference').value},fetch,ctrl.signal);if(active!==ctrl)return;last=report;render(report);}
 catch(err){if(active!==ctrl)return;status.textContent=ctrl.signal.aborted?'Request cancelled or timed out. Run again to retry.':'Analysis failed: '+err.message;}
 finally{clearTimeout(timeout);if(active===ctrl){active=null;$('run-analysis').disabled=false;$('cancel-analysis').hidden=true;}}
});
$('cancel-analysis').onclick=()=>{if(active)active.abort();};
function download(content,filename,type){const url=URL.createObjectURL(new Blob([content],{type})),a=el('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
$('export-report').onclick=()=>{if(last)download(JSON.stringify(last,null,2),'terralog-report-'+last.interval.start+'-'+last.interval.end+'.json','application/json');};
$('export-pdf').onclick=()=>{if(last)window.print();};
$('export-csv').onclick=()=>{if(last&&A.csv(last))download(A.csv(last),'terralog-era5-'+last.interval.start+'-'+last.interval.end+'.csv','text/csv;charset=utf-8');};
})();
