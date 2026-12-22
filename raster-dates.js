// GIBS WMS time dimensions: ISO days and inclusive daily/multi-day ranges.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RasterDates=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const DAY=86400000;
 function day(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return NaN;const n=Date.parse(value+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value?n/DAY:NaN;}
 function iso(n){return new Date(n*DAY).toISOString().slice(0,10);}
 function parse(value){return String(value||'').split(',').map(s=>{const [a,b,step,...extra]=s.trim().split('/');const start=day(a),end=b?day(b):start;const match=step&&/^P([1-9]\d*)D$/.exec(step);const stride=b?(match?Number(match[1]):NaN):1;return Number.isFinite(start)&&Number.isFinite(end)&&end>=start&&Number.isSafeInteger(stride)&&!extra.length?{start,end,stride}:null;}).filter(Boolean);}
 function resolve(ranges,requested,allowEarlier){const target=day(requested);if(!Number.isFinite(target))return null;let best=-Infinity;for(const {start,end,stride} of ranges){if(target<start)continue;const candidate=start+Math.floor((Math.min(target,end)-start)/stride)*stride;if((allowEarlier||candidate===target)&&candidate>best)best=candidate;}return Number.isFinite(best)?iso(best):null;}
 function readCapabilities(doc,ids){if(doc.getElementsByTagName('parsererror').length)throw Error('Invalid capabilities XML');const result={};for(const layer of Array.from(doc.getElementsByTagNameNS('*','Layer'))){const children=Array.from(layer.children);const name=children.find(n=>n.localName==='Name')?.textContent.trim();if(!ids.includes(name))continue;const raw=children.find(n=>(n.localName==='Dimension'||n.localName==='Extent')&&n.getAttribute('name')?.toLowerCase()==='time'&&n.textContent.trim())?.textContent;const ranges=parse(raw);if(ranges.length)result[name]=ranges;}return result;}
 return {parse,resolve,readCapabilities};
});
