const test=require('node:test');
const assert=require('node:assert/strict');
const {parse,resolve}=require('../raster-dates.js');
const terra=parse('2022-10-23/2026-12-02/P1D');
const ndvi=parse('2025-02-12/2026-02-08/P1D,2026-02-10/2026-12-01/P1D');
const aqua=parse('2022-04-15/2026-12-21/P1D');
test('Terra fallback to last available day',()=>assert.equal(resolve(terra,'2026-12-19',true),'2026-12-02'));
test('NDVI fallback to last available day',()=>assert.equal(resolve(ndvi,'2026-12-19',true),'2026-12-01'));
test('Aqua keeps a valid requested date',()=>assert.equal(resolve(aqua,'2026-12-19',true),'2026-12-19'));
test('exact unavailable date is not silently shifted',()=>assert.equal(resolve(terra,'2026-12-19',false),null));
test('gap in observations respected',()=>{assert.equal(resolve(ndvi,'2026-02-09',false),null);assert.equal(resolve(ndvi,'2026-02-09',true),'2026-02-08');});
test('date before coverage not available',()=>assert.equal(resolve(ndvi,'2025-02-11',true),null));
test('multi-day cadence respected',()=>{const r=parse('2026-01-01/2026-01-31/P8D');assert.equal(resolve(r,'2026-01-10',true),'2026-01-09');assert.equal(resolve(r,'2026-01-10',false),null);});
test('single dates and invalid inputs',()=>{const r=parse('2026-02-30,invalid,2026-02-28');assert.equal(r.length,1);assert.equal(resolve(r,'2026-02-30',true),null);assert.equal(resolve(r,'2026-03-01',true),'2026-02-28');});
test('all latest dates for reference day',()=>assert.deepEqual([terra,ndvi,aqua].map(r=>resolve(r,'2026-12-22',true)),['2026-12-02','2026-12-01','2026-12-21']));

test('capabilities lookup uses exact layer ID and ignores an empty Dimension',()=>{
const {readCapabilities}=require('../raster-dates.js');
const node=(localName,textContent,attrs={})=>({localName,textContent,getAttribute:name=>attrs[name],children:[]});
const layer=(name,raw)=>({children:[node('Name',name),node('Dimension','',{name:'time'}),node('Extent',raw,{name:'time'})]});
const layers=[layer('LST_TES','2026-12-22'),layer('LST','2026-11-25/2026-12-02/P1D')];
const fakeDoc={getElementsByTagName:()=>[],getElementsByTagNameNS:()=>layers};
assert.equal(resolve(readCapabilities(fakeDoc,['LST']).LST,'2026-12-22',true),'2026-12-02');
});
