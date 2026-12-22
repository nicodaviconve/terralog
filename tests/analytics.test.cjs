const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('../analytics-core.js');
const NOW=Date.parse('2026-12-22T12:00:00Z');
const v=A.rectangle(11.5,45.25,12,45.75);
const dates=['2024-06-01','2024-06-02','2024-06-03'];
function point(lon,lat,t,p,ds=dates){return {longitude:lon,latitude:lat,utc_offset_seconds:0,daily_units:{temperature_2m_mean:'°C',precipitation_sum:'mm'},daily:{time:ds,temperature_2m_mean:t,precipitation_sum:p}};}
test('rectangle is normalized to counterclockwise ring and exact WKT',()=>{
 assert.deepEqual(A.region([...v].reverse()),[v[0],v[1],v[2],v[3]]);
 assert.equal(A.wkt(v),'POLYGON((11.5000000 45.2500000,12.0000000 45.2500000,12.0000000 45.7500000,11.5000000 45.7500000,11.5000000 45.2500000))');
 assert.equal(A.geometry(v).coordinates[0].length,5);
});
test('reject invalid, self-crossing and antimeridian polygons',()=>{
 assert.throws(()=>A.rectangle(179,1,-179,2));assert.throws(()=>A.rectangle(-179,1,179,2));
 assert.throws(()=>A.region([[0,0],[1,1],[0,1],[1,0]]));
 assert.throws(()=>A.region([[0,0],[0,0],[1,1]]));
 assert.throws(()=>A.rectangle(NaN,1,2,3));
});
test('grid nodes on valid boundary are included and ordered',()=>{
 const g=A.grid(v);assert.equal(g.eligible_count,9);assert.equal(g.nodes.length,9);assert.deepEqual(g.nodes[0],[11.5,45.25]);assert.deepEqual(g.nodes[8],[12,45.75]);
});
test('tiny polygon without a native node does not substitute a point',()=>{const g=A.grid(A.rectangle(11.76,45.26,11.79,45.29));assert.equal(g.eligible_count,0);assert.equal(g.nodes.length,0);});
test('large grid is capped and deterministic',()=>{const v=A.rectangle(10,40,20,50),g=A.grid(v);assert.equal(g.eligible_count,1681);assert.equal(g.nodes.length,25);assert.equal(new Set(g.nodes.map(String)).size,25);assert.deepEqual(A.grid(v),g);assert.ok(g.nodes.every(p=>A.inside(p,v)));});
test('concave polygon excludes outside grid centres',()=>{const r=A.region([[0,0],[1,0],[1,.25],[.25,.25],[.25,1],[0,1]]);const g=A.grid(r);assert.ok(g.nodes.every(p=>A.inside(p,r)));assert.ok(!g.nodes.some(p=>p[0]===.75&&p[1]===.75));});
test('dates honor leap years, order, archive delay and max period',()=>{assert.equal(A.days('2024-02-28','2024-03-01',NOW).length,3);assert.throws(()=>A.days('2023-02-29','2023-03-01',NOW));assert.throws(()=>A.days('2024-01-01','2024-02-01',NOW));assert.throws(()=>A.days('2026-12-16','2026-12-16',NOW));assert.throws(()=>A.days('2024-03-02','2024-03-01',NOW));});
test('requests use pinned model, UTC, native cells, no elevation correction and count-only GBIF',()=>{const q=A.urls(v,A.grid(v),dates[0],dates[2]);const c=new URL(q.climate),g=new URL(q.gbif);assert.equal(c.searchParams.get('models'),'era5');assert.equal(c.searchParams.get('timezone'),'GMT');assert.equal(c.searchParams.get('cell_selection'),'nearest');assert.equal(c.searchParams.get('elevation'),'nan,nan,nan,nan,nan,nan,nan,nan,nan');assert.equal(g.searchParams.get('limit'),'0');assert.equal(g.searchParams.get('eventDate'),dates[0]+','+dates[2]);assert.equal(g.searchParams.get('geometry'),A.wkt(v));});
test('explicit real response regression from observed ERA5 endpoint sample; calculated independently',()=>{
 // Two provider grid centres observed in direct test, 2024-06-01 to 03. Not production fallback data.
 const nodes=[[11.75,45.5],[12,45.5]],raw=[point(11.75,45.5,[18.3,20.2,19.6],[.3,4.6,.6]),point(12,45.5,[18.4,20.3,19.5],[0,3.8,1.6])];
 const result=A.summarizeClimate(raw,nodes,dates);
 assert.equal(result.matched_cells,2);assert.equal(result.temperature_count,6);assert.equal(result.precipitation_count,6);
 assert.ok(Math.abs(result.temperature_period_mean_c-19.3833333333333)<1e-10);
 assert.ok(Math.abs(result.precipitation_period_mean_total_mm-5.45)<1e-10);
 assert.ok(Math.abs(result.series[0].temperature_mean_c-18.35)<1e-10);assert.equal(result.series[0].temperature_min_daily_mean_c,18.3);
});
test('null and invalid values are missing; a real zero is retained',()=>{const nodes=[[0,0],[.25,0]],raw=[point(0,0,[0,null,5],[0,null,-1]),point(.25,0,[2,4,6],[1,2,3])];const r=A.summarizeClimate(raw,nodes,dates);assert.equal(r.series[0].temperature_mean_c,1);assert.equal(r.series[0].precipitation_mean_mm,.5);assert.equal(r.series[1].temperature_cells,1);assert.equal(r.temperature_period_mean_c,null);assert.equal(r.precipitation_period_mean_total_mm,null);assert.equal(r.precipitation_count,4);});
test('missing dates, coordinate mismatch, duplicates, wrong units cannot boost coverage',()=>{const nodes=[[0,0],[.25,0]],a=point(0,0,[2],[0],[dates[0]]),b=point(.25,0,[4,5,6],[1,2,3]);b.daily_units.precipitation_sum='inch';const r=A.summarizeClimate([a,a,point(1,1,[1,1,1],[1,1,1]),b],nodes,dates);assert.equal(r.matched_cells,1);assert.equal(r.rejected.length,3);assert.equal(r.temperature_count,1);assert.equal(r.series[1].temperature_mean_c,null);assert.equal(r.precipitation_period_mean_total_mm,null);});
test('GBIF distinguishes zero count from missing value',()=>{assert.deepEqual(A.summarizeGBIF({count:0}),{record_count:0});assert.throws(()=>A.summarizeGBIF({count:null}));assert.throws(()=>A.summarizeGBIF({count:-1}));});
test('one grid cell and single day response works as object',()=>{const r=A.summarizeClimate(point(0,0,[3],[0],[dates[0]]),[[0,0]],[dates[0]]);assert.equal(r.temperature_period_mean_c,3);assert.equal(r.precipitation_period_mean_total_mm,0);});
test('report keeps provider failures isolated and exports provenance, with no manufactured numbers',async()=>{const fake=async url=>url.includes('gbif.org')?{ok:true,json:async()=>({count:0})}:{ok:false,status:503};const r=await A.analyze({vertices:v,start:dates[0],end:dates[2]},fake,undefined,NOW);assert.equal(r.sources.climate.status,'unavailable');assert.equal(r.sources.climate.result,null);assert.equal(r.sources.biodiversity.result.record_count,0);assert.equal(r.region.geometry.type,'Polygon');assert.equal(r.retrieved_at_utc,new Date(NOW).toISOString());assert.equal(A.csv(r),null);});
test('raw response and full daily series export, no selected source means no request',async()=>{const raw=point(0,0,[3],[0],[dates[0]]);let count=0;const r=await A.analyze({vertices:A.rectangle(-.1,-.1,.1,.1),start:dates[0],end:dates[0],biodiversityEnabled:false},async()=>{count++;return {ok:true,json:async()=>raw};},undefined,NOW);assert.equal(count,1);assert.equal(r.sources.climate.status,'complete');assert.deepEqual(r.sources.climate.raw,raw);assert.equal(r.sources.biodiversity.status,'not-selected');assert.match(A.csv(r),/2024-06-01,3,3,3,1,0,1,1/);});
test('no grid centres means no climate HTTP request',async()=>{const r=await A.analyze({vertices:A.rectangle(11.76,45.26,11.79,45.29),start:dates[0],end:dates[0],biodiversityEnabled:false},()=>{throw Error('must not fetch')},undefined,NOW);assert.equal(r.sources.climate.status,'no-grid-centres');assert.equal(r.sources.climate.request_url,null);});
