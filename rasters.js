// NASA GIBS WMS imagery, independent of point observations.
(()=>{
const endpoint='https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi';
const defs=[
['MODIS_Terra_Land_Surface_Temp_Day','Land surface temperature · MODIS Terra','Daytime surface skin temperature, not air or subsurface soil temperature.'],
['MODIS_Terra_NDVI_8Day','Vegetation index · MODIS Terra','Eight-day NDVI composite; choose an available composite date.'],
['MODIS_Aqua_L2_Sea_Surface_Temp_Day','Sea surface temperature · MODIS Aqua','Daytime ocean surface temperature; cloud gaps are possible.']
];
const date=$('rasterdate');date.max=today;date.value=new Date(Date.now()-3*86400000).toISOString().slice(0,10);
const states=[];
for(const [id,title,note] of defs){
 const panel=add($('rasters'),'section','','raster-panel');const label=add(panel,'label','');const check=document.createElement('input');check.type='checkbox';label.append(check,document.createTextNode(' '+title));add(panel,'p',note);const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='1';slider.step='.05';slider.value='.7';slider.setAttribute('aria-label',title+' opacity');panel.append(slider);const status=add(panel,'p','Disabled');status.setAttribute('role','status');const legend=add(panel,'a','Provider legend / metadata');legend.href='https://worldview.earthdata.nasa.gov/';legend.target='_blank';legend.rel='noopener noreferrer';const img=document.createElement('img');img.alt='Provider legend (if available)';img.hidden=true;img.className='raster-legend';panel.append(img);img.onerror=()=>{img.hidden=true;};
 let layer=null,version=0;
 function refresh(){const v=++version;if(layer&&viewer){viewer.imageryLayers.remove(layer);layer=null;}img.hidden=true;if(!check.checked){status.textContent='Disabled';return;}if(!viewer||!date.value||date.value>today){status.textContent='Globe or valid date unavailable';return;}try{const provider=new Cesium.WebMapServiceImageryProvider({url:endpoint,layers:id,parameters:{transparent:true,format:'image/png',version:'1.1.1',time:date.value},tilingScheme:new Cesium.GeographicTilingScheme(),credit:'NASA EOSDIS GIBS'});layer=viewer.imageryLayers.addImageryProvider(provider);layer.alpha=Number(slider.value);status.textContent='Requested '+date.value+' · availability not confirmed; blank tiles may indicate missing observations.';provider.errorEvent.addEventListener(()=>{if(v===version)status.textContent='Tile request failed or layer/date unavailable.';});img.src=endpoint+'?'+new URLSearchParams({service:'WMS',request:'GetLegendGraphic',version:'1.1.1',format:'image/png',layer:id});img.onload=()=>{if(v===version&&check.checked)img.hidden=false;};}catch(e){status.textContent='Overlay unavailable: '+e.message;}}
 check.onchange=refresh;slider.oninput=()=>{if(layer)layer.alpha=Number(slider.value);};states.push(refresh);
}
date.onchange=()=>states.forEach(f=>f());
})();
