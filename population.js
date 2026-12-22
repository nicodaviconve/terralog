// Gridded Population of the World (GPWv4, UN-adjusted), static reference years.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PopulationRaster=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const endpoint='https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi';
 const years=Object.freeze(['2000','2005','2010','2015','2020']);
 const credit='CIESIN, Columbia University · NASA EOSDIS GIBS (GPWv4 UN-adjusted)';
 function layerId(year){if(!years.includes(String(year)))throw new RangeError('Choose a published GPW reference year.');return 'GPW_Population_Density_'+year;}
 function legendUrl(year){return 'https://gibs.earthdata.nasa.gov/legends/'+layerId(year)+'_H.png';}
 function worldviewUrl(year){return 'https://worldview.earthdata.nasa.gov/?l=Coastlines_15m,'+layerId(year);}
 function sampleUrl(year){return endpoint+'?'+new URLSearchParams({SERVICE:'WMS',VERSION:'1.1.1',REQUEST:'GetMap',LAYERS:layerId(year),STYLES:'',SRS:'EPSG:4326',BBOX:'-10,35,30,60',WIDTH:'384',HEIGHT:'256',FORMAT:'image/png',TRANSPARENT:'TRUE'});}
 function providerOptions(year){return {url:endpoint,layers:layerId(year),parameters:{transparent:true,format:'image/png',version:'1.1.1'},credit,enablePickFeatures:false};}
 return {years,layerId,legendUrl,worldviewUrl,sampleUrl,providerOptions};
});
if(typeof document!=='undefined'&&typeof PopulationRaster!=='undefined')(()=>{
 const api=PopulationRaster;
 const root=$('populationrasters');if(!root)return;
 const panel=add(root,'section','','raster-panel');
 const label=add(panel,'label','');const check=document.createElement('input');check.type='checkbox';check.id='population-check';label.append(check,document.createTextNode(' Population density · GPWv4'));
 add(panel,'p','UN-adjusted estimates in persons/km². Reference years 2000–2020, grid ≈ 1 km at the equator. Not live population; missing values are not zero.');
 const yearLabel=add(panel,'label','Reference year');yearLabel.htmlFor='population-year';
 const year=document.createElement('select');year.id='population-year';for(const value of api.years){const o=add(year,'option',value);o.value=value;}year.value='2020';panel.append(year);
 const opacity=document.createElement('input');opacity.type='range';opacity.min='0';opacity.max='1';opacity.step='.05';opacity.value='.7';opacity.setAttribute('aria-label','Population density opacity');panel.append(opacity);
 const status=add(panel,'p','Disabled · 2020');status.setAttribute('role','status');
 const info=add(panel,'a','Open layer in NASA Worldview');info.target='_blank';info.rel='noopener noreferrer';
 const details=add(panel,'details','','raster-legend-details');add(details,'summary','Legend · persons/km²');
 const legendLink=add(details,'a','Open NASA legend');legendLink.target='_blank';legendLink.rel='noopener noreferrer';
 const legend=document.createElement('img');legend.className='raster-legend';legend.alt='NASA GIBS GPW population density color scale';legend.hidden=true;details.append(legend);legend.onload=()=>{legend.hidden=false;};legend.onerror=()=>{legend.hidden=true;};
 const sample=add(panel,'button','Test image · Europe','raster-sample-button');sample.type='button';
 const sampleStatus=add(panel,'p','');sampleStatus.setAttribute('role','status');
 const image=document.createElement('img');image.className='raster-sample';image.alt='GPW population density sample over Europe';image.hidden=true;panel.append(image);
 let layer=null,generation=0,sampleGeneration=0;
 function setLinks(){info.href=api.worldviewUrl(year.value);legendLink.href=api.legendUrl(year.value);if(details.open&&legend.getAttribute('src')!==legendLink.href){legend.hidden=true;legend.src=legendLink.href;}}
 function clearSample(){sampleGeneration++;image.hidden=true;image.removeAttribute('src');sampleStatus.textContent='';}
 function refresh(){
   const v=++generation;setLinks();
   if(layer&&viewer)viewer.imageryLayers.remove(layer);layer=null;
   if(!check.checked){status.textContent='Disabled · '+year.value;return;}
   if(!viewer){status.textContent='Reference year '+year.value+' · globe unavailable. Test the image below.';return;}
   const selectedYear=year.value;
   try{const provider=new Cesium.WebMapServiceImageryProvider({...api.providerOptions(selectedYear),tilingScheme:new Cesium.GeographicTilingScheme()});
      layer=viewer.imageryLayers.addImageryProvider(provider);layer.alpha=Number(opacity.value);
      status.textContent='Reference year '+selectedYear+' · tiles requested. Estimates, not current counts.';
      provider.errorEvent.addEventListener(()=>{if(v===generation)status.textContent='Tile request failed for '+selectedYear+'. Test the image below.';});
   }catch(e){if(v===generation)status.textContent='Population overlay unavailable: '+e.message;}
 }
 check.onchange=refresh;year.onchange=()=>{clearSample();refresh();};opacity.oninput=()=>{if(layer)layer.alpha=Number(opacity.value);};details.ontoggle=setLinks;
 sample.onclick=()=>{clearSample();const v=sampleGeneration,selectedYear=year.value;sampleStatus.textContent='Requesting population image · '+selectedYear+'…';image.onload=()=>{if(v!==sampleGeneration)return;image.hidden=false;sampleStatus.textContent='Image received for '+selectedYear+' ('+image.naturalWidth+' × '+image.naturalHeight+'). Inspect coverage; this does not certify globe rendering.';};image.onerror=()=>{if(v!==sampleGeneration)return;image.hidden=true;sampleStatus.textContent='Image request failed for '+selectedYear+'. Check network or NASA endpoint.';};image.src=api.sampleUrl(selectedYear);};
 refresh();
})();
