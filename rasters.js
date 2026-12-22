// NASA GIBS WMS imagery, independent of point observations.
(()=>{
 const endpoint='https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi';
 const definitions=[
 {id:'MODIS_Terra_Land_Surface_Temp_Day',title:'Land surface temperature · MODIS Terra',note:'Daytime surface skin temperature, not air or subsurface soil temperature.',bbox:'112,-44,153,-10',region:'Australia',example:'2026-11-25',snapshot:'2000-02-24/2000-04-25/P1D,2000-04-28/2000-08-06/P1D,2000-08-18/2001-06-15/P1D,2001-07-03/2002-03-19/P1D,2002-03-28/2003-12-16/P1D,2003-12-24/2008-12-20/P1D,2008-12-23/2016-02-18/P1D,2016-02-27/2022-10-10/P1D,2022-10-23/2026-12-02/P1D'},
 {id:'MODIS_Terra_NDVI_8Day',title:'Vegetation index · MODIS Terra',note:'Rolling eight-day NDVI composite. Clouds and other quality masks may leave gaps.',bbox:'112,-44,153,-10',region:'Australia',example:'2026-12-01',snapshot:'2025-02-12/2026-02-08/P1D,2026-02-10/2026-12-01/P1D'},
 {id:'MODIS_Aqua_L2_Sea_Surface_Temp_Day',title:'Sea surface temperature · MODIS Aqua',note:'Daytime ocean surface temperature; cloud gaps are possible.',bbox:'0,30,35,45',region:'Mediterranean',example:'2026-12-21',snapshot:'2002-07-04/2002-07-29/P1D,2002-08-06/2022-03-31/P1D,2022-04-15/2026-12-21/P1D'},
 {id:'TROPOMI_L2_Nitrogen_Dioxide_Tropospheric_Column',title:'Nitrogen dioxide (NO₂) · Sentinel-5P / TROPOMI',note:'Tropospheric vertical column (molecules/cm²), not ground-level concentration, exposure or emissions. Daily observations; clouds and missing coverage can leave gaps.',bbox:'-10,35,30,60',region:'Europe',example:'2026-12-15',snapshot:'2018-05-06/2023-08-06/P1D,2023-08-11/2024-12-03/P1D,2024-12-10/2026-12-22/P1D',legend:'https://gibs.earthdata.nasa.gov/legends/OMI_Nitrogen_Dioxide_Tropo_Column_H.png',credit:'Copernicus Sentinel-5P / ESA / KNMI · NASA EOSDIS GIBS'}
 ];
 // Fallback: exact WMS GetCapabilities time dimensions retrieved 2026-12-22.
 // Always label fallback dates separately from live provider metadata.
 const date=$('rasterdate'),fallback=$('rasterfallback'),metadata=$('rastermetadata');
 date.max=today;date.value=today;
 let live={},loading=null;
 const states=[];
 const url=params=>endpoint+'?'+new URLSearchParams(params);
 async function loadDates(){
   if(loading)return loading;
   metadata.textContent='Checking NASA dates…';
   loading=(async()=>{const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),12000);
      try{const response=await fetch(url({SERVICE:'WMS',REQUEST:'GetCapabilities',VERSION:'1.3.0'}),{signal:controller.signal});
        if(!response.ok)throw Error('HTTP '+response.status);
        live=RasterDates.readCapabilities(new DOMParser().parseFromString(await response.text(),'application/xml'),definitions.map(d=>d.id));
        if(!Object.keys(live).length)throw Error('No matching time dimensions');
        metadata.textContent='NASA date catalog loaded ('+Object.keys(live).length+'/'+definitions.length+' layers). Missing catalogs use the 2026-12-22 snapshot.';
      }catch{metadata.textContent='Live NASA date catalog unavailable. Using the dated 2026-12-22 snapshot; newer dates are not confirmed.';}
      finally{clearTimeout(timeout);states.forEach(s=>s.refresh());}
   })();return loading;
 }
 for(const def of definitions){
   const {id,title,note,bbox,region,snapshot}=def;
   const panel=add($('rasters'),'section','','raster-panel');
   const label=add(panel,'label','');const check=document.createElement('input');check.type='checkbox';label.append(check,document.createTextNode(' '+title));add(panel,'p',note);
   const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='1';slider.step='.05';slider.value='.7';slider.setAttribute('aria-label',title+' opacity');panel.append(slider);
   const status=add(panel,'p','Disabled');status.setAttribute('role','status');
   const providerLink=add(panel,'a','Open layer in NASA Worldview');providerLink.target='_blank';providerLink.rel='noopener noreferrer';
   if(def.legend){
     const details=add(panel,'details','','raster-legend-details');add(details,'summary','Legend · molecules/cm²');
     const legendLink=add(details,'a','Open NASA legend');legendLink.href=def.legend;legendLink.target='_blank';legendLink.rel='noopener noreferrer';
     const legendImage=document.createElement('img');legendImage.alt='NASA GIBS NO₂ color scale';legendImage.className='raster-legend';legendImage.loading='lazy';legendImage.hidden=true;details.append(legendImage);legendImage.onload=()=>{legendImage.hidden=false;};legendImage.onerror=()=>{legendImage.hidden=true;};
     details.ontoggle=()=>{if(details.open&&!legendImage.getAttribute('src'))legendImage.src=def.legend;};
   }
   const sample=add(panel,'button','Test image · '+region,'raster-sample-button');sample.type='button';
   const example=add(panel,'button','Use tested date · '+def.example,'raster-sample-button raster-example');example.type='button';example.title='Sets the common raster date and opens this layer; image sample was visually checked on 2026-12-22.';
   const sampleStatus=add(panel,'p','');sampleStatus.setAttribute('role','status');
   const image=document.createElement('img');image.alt=title+' · sample over '+region;image.hidden=true;image.className='raster-sample';panel.append(image);
   let layer=null,version=0,activeDate=null,lastSample=null,sampleVersion=0,source='';
   const snapshotRanges=RasterDates.parse(snapshot);
   function resolve(){const isLive=Object.hasOwn(live,id);source=isLive?'NASA date catalog':'2026-12-22 snapshot';return RasterDates.resolve(isLive?live[id]:snapshotRanges,date.value,fallback.checked);}
   function clearSample(){sampleVersion++;lastSample=null;image.hidden=true;image.removeAttribute('src');sampleStatus.textContent='';}
   function refresh(){
     const effective=resolve();providerLink.href='https://worldview.earthdata.nasa.gov/?l=Coastlines_15m,'+id+(effective?'&t='+effective:'');
     if(lastSample&&lastSample!==effective)clearSample();
     // A late metadata result must not unload a working map overlay if its date is unchanged.
     if(check.checked&&layer&&effective===activeDate){return;}
     const v=++version;if(layer&&viewer){viewer.imageryLayers.remove(layer);layer=null;}activeDate=null;
     if(!check.checked){status.textContent='Disabled'+(effective?' · available date '+effective:'');return;}
     if(!date.value||date.value>today){status.textContent='Select a valid date.';return;}
     if(!effective){status.textContent='No published date matches '+date.value+' ('+source+'). Choose an earlier date or enable date fallback.';return;}
     const timing='Requested '+date.value+' → using '+effective+' · '+source+'.';
     if(!viewer){status.textContent=timing+' Globe unavailable; test the image below.';return;}
     try{const provider=new Cesium.WebMapServiceImageryProvider({url:endpoint,layers:id,parameters:{transparent:true,format:'image/png',version:'1.1.1',time:effective},tilingScheme:new Cesium.GeographicTilingScheme(),credit:def.credit||'NASA EOSDIS GIBS'});
       layer=viewer.imageryLayers.addImageryProvider(provider);layer.alpha=Number(slider.value);activeDate=effective;
       status.textContent=timing+' Tiles requested; empty pixels may be clouds/no data.';
       provider.errorEvent.addEventListener(()=>{if(v===version)status.textContent=timing+' A tile request failed. Use the image test to isolate the provider.';});
     }catch(e){status.textContent=timing+' Overlay failed: '+e.message;}
   }
   check.onchange=()=>{refresh();if(check.checked)loadDates();};slider.oninput=()=>{if(layer)layer.alpha=Number(slider.value);};
   sample.onclick=async()=>{
      const v=++sampleVersion;lastSample=null;image.hidden=true;image.removeAttribute('src');sampleStatus.textContent='Checking available date…';
      await loadDates();if(v!==sampleVersion)return;
      const effective=resolve();if(!effective){sampleStatus.textContent='No matching date; change the raster date.';return;}
      lastSample=effective;sampleStatus.textContent='Requesting NASA image for '+effective+'…';
      image.onload=()=>{if(v!==sampleVersion)return;image.hidden=false;sampleStatus.textContent='Image received for '+effective+' ('+image.naturalWidth+' × '+image.naturalHeight+'). Inspect for data/cloud gaps. If blank, try the tested date. Globe rendering is not certified.';};
      image.onerror=()=>{if(v!==sampleVersion)return;image.hidden=true;sampleStatus.textContent='Image request failed for '+effective+'. Check the date, network or NASA endpoint.';};
      image.src=url({SERVICE:'WMS',VERSION:'1.1.1',REQUEST:'GetMap',LAYERS:id,STYLES:'',SRS:'EPSG:4326',BBOX:bbox,WIDTH:'384',HEIGHT:'256',FORMAT:'image/png',TRANSPARENT:'TRUE',TIME:effective});
   };
   example.onclick=()=>{date.value=def.example;check.checked=true;changed();sample.onclick();};
   states.push({refresh,clearSample});refresh();
 }
 function changed(){states.forEach(s=>{s.clearSample();s.refresh();});loadDates();}
 date.onchange=changed;fallback.onchange=changed;
 metadata.textContent='Dates are checked when a layer or image test is opened. Until then: 2026-12-22 snapshot.';
})();
