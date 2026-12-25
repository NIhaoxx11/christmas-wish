/* Record just the scene layers. The capture canvas is never attached to the page. */
window.ChristmasRecorder = (() => {
 'use strict';
 const FPS=24, LIMIT=120000, INTERVAL=1000/FPS;
 const get=id=>document.getElementById(id), clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const displayTime=ms=>{const s=Math.floor(Math.max(0,ms)/1000);return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;};
 function fillRound(c,x,y,w,h,r,fill,stroke){
  if(w<=0||h<=0)return;
  r=Math.min(h/2,w/2,r);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
  if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke()}
 }
 function label(c,text,x,y,font,color,align='center',maxWidth=1e4){c.font=font;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(text,x,y,maxWidth);}
 function ready(img){return img?.complete&&img.naturalWidth>0;}
 function button(c,el,{active=false,caption}={}){
  if(!el||el.hidden)return;
  const b=el.getBoundingClientRect();if(!b.width||!b.height)return;
  fillRound(c,b.x,b.y,b.width,b.height,b.height/2,active?'#f7d7b8':'#191326da',active?'#ffc59180':'#c7abd640');
  label(c,caption||el.innerText.trim(),b.x+b.width/2,b.y+b.height/2+.5,'500 11px system-ui',active?'#2c172b':'#f8e5f5','center',Math.max(12,b.width-8));
 }
 function renderPage(c,canvas,w,h,photos,pointer,ms){
  const {width:W,height:H}=canvas;
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.fillStyle='#030207';c.fillRect(0,0,W,H);
  const scale=Math.min(W/w,H/h);c.setTransform(scale,0,0,scale,(W-w*scale)/2,(H-h*scale)/2);
  c.save();
  try{
   c.beginPath();c.rect(0,0,w,h);c.clip();
   for(const [id,opacity] of [['auroraBackdrop',.28],['sky',.68]]){
    const layer=get(id);if(layer?.width<=1)continue;
    c.globalAlpha=opacity;
    if(id==='auroraBackdrop'){
     const box=layer.getBoundingClientRect();c.drawImage(layer,box.x,box.y,box.width,box.height);
    }else c.drawImage(layer,0,0,w,h);
   }
   c.globalAlpha=1;
   const halo=c.createRadialGradient(w*.50,h*.44,0,w*.50,h*.44,Math.min(w,h)*.54);halo.addColorStop(0,'#28123346');halo.addColorStop(1,'#0d0a1600');c.fillStyle=halo;c.fillRect(0,0,w,h);
   for(const id of ['stage','spellFx']){const layer=get(id);if(layer?.width>1)c.drawImage(layer,0,0,w,h);}
   const fallback=get('fallback');if(!fallback.hidden)label(c,fallback.textContent,w/2,h/2,`${Math.min(h*.42,w*.44)}px system-ui`,'#fff1df');
   if(photos.length){
    c.imageSmoothingQuality='medium';
    for(const ph of photos.slice().sort((a,b)=>(a.pos?.z??0)-(b.pos?.z??0))){
     const p=ph.pos,im=ph.btn.firstElementChild;if(!p||!p.displayScale||!ready(im))continue;
     c.save();c.globalAlpha=p.faded?.35:1;c.translate(p.x,p.y);c.scale(p.displayScale,p.displayScale);c.rotate(ph.rot*Math.PI/180);
     fillRound(c,-29,-34,58,68,3,'#ffe8bf');c.drawImage(im,-25,-30,50,54);c.restore();
    }
    c.globalAlpha=1;
   }
   const shape=get('figureName'),title=document.querySelector('.masthead h1');
   const a=shape?.getBoundingClientRect(), b=title?.getBoundingClientRect();
   if(a?.height)label(c,shape.textContent,w*.5,a.y+a.height*.5,'550 9px system-ui','#e7cbed');
   if(b?.height){const font=getComputedStyle(title).fontSize;c.save();c.shadowColor='#ffc18c85';c.shadowBlur=9;label(c,title.textContent,w*.5,b.y+b.height*.55,`400 ${font} ChristmasScript, cursive`,'#ffecd9','center',w-10);c.restore();}
   if(document.body.dataset.spell==='true'){
    const spell=get('magicCaption').getBoundingClientRect();label(c,'Expecto Patronum',w/2,spell.y+13,'italic 22px Georgia','#d5e6ff');label(c,'呼 神 护 卫',w/2,spell.y+33,'9px system-ui','#d5e6ff');
   }
   for(const chip of document.querySelectorAll('[data-shape]'))button(c,chip,{active:chip.getAttribute('aria-pressed')==='true',caption:chip.textContent});
   for(const id of ['spell','santa','toggle','add','reset'])button(c,get(id),{active:id==='toggle'});
   const hint=get('tip');if(hint){const box=hint.getBoundingClientRect();if(box.height)label(c,hint.textContent,w*.5,box.y+box.height*.5,'9px system-ui','#c8adcc','center',w-16);}
   const dialog=get('lightbox'),photo=get('portrait');
   if(dialog.open){
    c.fillStyle='#090613ce';c.fillRect(0,0,w,h);
    const box=dialog.getBoundingClientRect();fillRound(c,box.x,box.y,box.width,box.height,15,'#211425','#84626a');
    const r=photo.getBoundingClientRect();if(ready(photo)&&r.width&&r.height){const s=Math.min(r.width/photo.naturalWidth,r.height/photo.naturalHeight),pw=photo.naturalWidth*s,ph=photo.naturalHeight*s;c.drawImage(photo,r.x+(r.width-pw)/2,r.y+(r.height-ph)/2,pw,ph);}
    const cap=get('photoCaption'), cr=cap.getBoundingClientRect();label(c,cap.textContent,cr.x,cr.y+cr.height*.5,'11px system-ui','#f7d2a0','left',cr.width);
    for(const id of ['prevPhoto','nextPhoto','closePhoto'])button(c,get(id));
   }
   const cursor=get('cursor');if(!cursor.hidden){const r=cursor.getBoundingClientRect();c.strokeStyle='#ffdfb3';c.lineWidth=1.6;c.beginPath();c.arc(r.x+r.width/2,r.y+r.height/2,10,0,Math.PI*2);c.stroke();}
   if(pointer&&ms-pointer.at<480){const q=clamp((ms-pointer.at)/480,0,1);c.save();c.globalAlpha=(1-q)*.87;c.strokeStyle='#ffe6b3';c.lineWidth=1.45;c.beginPath();c.arc(pointer.x,pointer.y,7+q*14,0,Math.PI*2);c.stroke();c.restore();}
  }finally{c.restore()}
 }
 // Verify a video handler and media bytes, including segmented MP4s produced by MediaRecorder.
 async function isMP4(blob){
  if(!blob||blob.size<180)return false;
  let ftyp=false,video=false,media=false;
  for(let offset=0,count=0;offset+8<=blob.size&&count<4000;count++){
   const header=new DataView(await blob.slice(offset,offset+16).arrayBuffer());
   const type=String.fromCharCode(...new Uint8Array(header.buffer,4,4));
   let size=header.getUint32(0),headSize=8;
   if(size===1){if(header.byteLength<16)return false;size=header.getUint32(8)*4294967296+header.getUint32(12);headSize=16;}else if(size===0)size=blob.size-offset;
   if(size<headSize||offset+size>blob.size)return false;
   if(type==='ftyp')ftyp=size>=headSize+8;
   if(type==='mdat'&&size>headSize+12)media=true;
   if(type==='moov'&&size<=4000000){
    const a=new Uint8Array(await blob.slice(offset+headSize,offset+size).arrayBuffer()),v=new DataView(a.buffer);
    for(let i=4;i+16<=a.length;i++){
     if(v.getUint32(i)===0x68646c72&&v.getUint32(i+12)===0x76696465&&v.getUint32(i-4)>=20){video=true;break;}
    }
   }
   if(ftyp&&video&&media)return true;
   offset+=size;
  }
  return false;
 }
 function deadline(work,ms){
  let timer;const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Video encoder timed out')),ms)});
  return Promise.race([work,timeout]).finally(()=>clearTimeout(timer));
 }
 function nativeRecorder(canvas,bitrate,onFault){
  if(!canvas.captureStream||typeof MediaRecorder!=='function')return null;
  const types=['video/mp4;codecs=avc1.42001f','video/mp4;codecs=avc1.42E01E','video/mp4;codecs=avc1','video/mp4'];
  for(const mimeType of types){
   if(MediaRecorder.isTypeSupported&&!MediaRecorder.isTypeSupported(mimeType))continue;
   let stream,rec;
   try{
    // A positive frame rate also works on implementations without requestFrame().
    stream=canvas.captureStream(FPS);
    if(!stream.getVideoTracks().length)throw Error('No canvas video track');
    rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:bitrate});
    const chunks=[];let problem=null,resolve,finished=false;
    const finish=new Promise(r=>{resolve=r});
    const done=()=>{if(finished)return;finished=true;stream.getTracks().forEach(t=>t.stop());resolve();};
    rec.addEventListener('dataavailable',e=>{if(e.data.size)chunks.push(e.data)});
    rec.addEventListener('stop',done,{once:true});
    rec.addEventListener('error',e=>{problem=e.error||Error('MediaRecorder error');onFault(problem);done()},{once:true});
    rec.start(1000);
    return {name:'native',add(){},cancel(){try{if(rec.state!=='inactive')rec.stop()}catch{}done()},async finish(){
     if(rec.state!=='inactive')rec.stop();
     const timer=setTimeout(done,5000);await finish;clearTimeout(timer);
     if(problem&&!chunks.length)throw problem;
     return new Blob(chunks,{type:'video/mp4'});
    }};
   }catch{try{if(rec&&rec.state!=='inactive')rec.stop()}catch{}stream?.getTracks().forEach(t=>t.stop());}
  }
  return null;
 }
 async function codecRecorder(canvas,bitrate,onFault){
  if(typeof VideoEncoder!=='function'||typeof VideoFrame!=='function'||!window.Mp4Muxer)return null;
  const {width,height}=canvas;
  const opts={width,height,bitrate,framerate:FPS,latencyMode:'realtime',avc:{format:'avc'}};
  for(const codec of ['avc1.42001f','avc1.420028','avc1.4d401f']){
   let encoder;try{
    const {supported,config}=await VideoEncoder.isConfigSupported({...opts,codec});if(!supported)continue;
    const target=new Mp4Muxer.ArrayBufferTarget(),mux=new Mp4Muxer.Muxer({target,video:{codec:'avc',width,height},fastStart:'in-memory'});
    let fault,first=-1,prev=-1,lastKey=-10000000;
    encoder=new VideoEncoder({output:(chunk,metadata)=>{if(fault)return;try{mux.addVideoChunk(chunk,metadata)}catch(e){fault=e;onFault(e)}},error:e=>{fault=e;onFault(e)}});
    encoder.configure(config);
    const dispose=()=>{try{if(encoder.state!=='closed')encoder.close()}catch{}};
    return {name:'webcodecs',cancel:dispose,add(ms){
     if(fault||encoder.state!=='configured'||encoder.encodeQueueSize>5)return;
     if(first<0)first=ms;const stamp=Math.max(prev+1,Math.round((ms-first)*1000));prev=stamp;
     // A CPU RGBA frame also works where canvas-backed VideoFrames stall in the encoder.
     const bytes=canvas.getContext('2d').getImageData(0,0,width,height).data;
     const frame=new VideoFrame(bytes,{format:'RGBA',codedWidth:width,codedHeight:height,timestamp:stamp,duration:Math.round(1000000/FPS)});
     try{const keyFrame=stamp-lastKey>=2000000;encoder.encode(frame,{keyFrame});if(keyFrame)lastKey=stamp;}finally{frame.close();}
    },async finish(){
     try{if(fault)throw fault;await encoder.flush();if(fault)throw fault;mux.finalize();return new Blob([target.buffer],{type:'video/mp4'});}finally{dispose();}
    }};
   }catch{try{if(encoder&&encoder.state!=='closed')encoder.close()}catch{}}
  }
  return null;
 }
 function setup({readViewport,getPhotos,notify}){
  const trigger=get('recordPage'),timeText=get('recordTime'),result=get('recordResult'),preview=get('recordVideo'),download=get('recordDownload'),Again=get('recordAgain'),close=get('recordClose'),message=get('recordMessage');
  let active=null, ending=null, phase='idle', saved=null, fileURL='', pointer=null, wallTimer=null, serial=0, preferCodec=false, informed=false;
  const nameFor=()=>{const d=new Date(),pad=n=>String(n).padStart(2,'0');return `christmas-wish-${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.mp4`;};
  function show(state){
   phase=state;trigger.dataset.record=state;trigger.setAttribute('aria-pressed',String(state==='recording'));
   const caption={idle:'录制页面',starting:'准备录制',recording:'停止录制',finalizing:'正在生成视频',ready:'查看录像'}[state];
   trigger.setAttribute('aria-label',caption);trigger.title=caption;get('recordLabel').textContent=state==='recording'?'停止':state==='idle'?'录制':state==='ready'?'录像':'稍候';
   trigger.disabled=state==='starting'||state==='finalizing';
   if(state!=='recording')timeText.textContent='';
  }
  function release(){
   preview.pause();preview.removeAttribute('src');preview.load();download.removeAttribute('href');download.hidden=true;
   if(fileURL)URL.revokeObjectURL(fileURL);saved=null;fileURL='';
  }
  function displayResult(){if(!document.hidden&&!result.open){if(result.showModal)result.showModal();else result.setAttribute('open','');}}
  function closeResult(){if(result.open){if(result.close)result.close();else result.removeAttribute('open');}}
  function dimensions(w,h){
   const capped=Math.min(1280/Math.max(w,h),Math.sqrt(921600/(w*h)),Math.max(1,Math.min(2.2,devicePixelRatio||1)),1.5);
   const even=n=>Math.max(2,Math.round(n/2)*2);return [even(w*capped),even(h*capped)];
  }
  async function start(){
   if(phase!=='idle'&&phase!=='ready')return;
   if(!(typeof MediaRecorder==='function'||typeof VideoEncoder==='function')){notify('此浏览器不能导出 MP4，请使用新版 Chrome、Edge 或 Safari');return;}
   if(document.hidden){notify('请先切回此页面再录制');return;}
   const {w,h}=readViewport();if(w<20||h<20){notify('画面尚未准备好，请再试一次');return;}
   const id=++serial;show('starting');
   const canvas=document.createElement('canvas');[canvas.width,canvas.height]=dimensions(w,h);
   const context=canvas.getContext('2d',{alpha:false});
   if(!context){notify('浏览器无法创建录制画布');show(saved?'ready':'idle');return;}
   const take={canvas,context,backend:null,started:0,next:0,deadline:0,count:0,clock:'',fault:null};
   const bitrate=Math.round(clamp(canvas.width*canvas.height*4.8,1300000,4600000));
   const fail=e=>{take.fault=e;if(active===take&&phase==='recording')void stop('录制中断，正在尝试保存');};
   let abandon=false;
   async function alternate(){
    return deadline(codecRecorder(canvas,bitrate,fail).then(backend=>{if(abandon||id!==serial){backend?.cancel();return null;}return backend;}),4500);
   }
   try{take.backend=preferCodec?(await alternate()||nativeRecorder(canvas,bitrate,fail)):(nativeRecorder(canvas,bitrate,fail)||await alternate());}catch(e){abandon=true;take.fault=e;}
   if(id!==serial){take.backend?.cancel();return;}
   if(!take.backend||take.fault||document.hidden){take.backend?.cancel();show(saved?'ready':'idle');notify(document.hidden?'请保持页面在前台再录制':'此浏览器无法编码 MP4，请换用新版 Chrome、Edge 或 Safari');return;}
   closeResult();
   const photo=get('lightbox');if(photo.open)photo.close();
   active=take;pointer=null;take.started=performance.now();take.next=take.started;take.deadline=take.started+LIMIT;
   if(!informed){notify('只录页面画面，包含显示的照片，不录声音');informed=true;}
   wallTimer=setTimeout(()=>void stop('录制已达到 2 分钟'),LIMIT);
   show('recording');timeText.textContent='00:00';
  }
  async function stop(reason=''){
   if(phase!=='recording'||!active)return;
   const take=active,id=serial;active=null;ending=take;clearTimeout(wallTimer);wallTimer=null;show('finalizing');
   try{
    if(take.count<2){take.backend.cancel();show(saved?'ready':'idle');notify(reason||'录制时间太短，请再试一次');if(saved)displayResult();return;}
    const clip=await deadline(take.backend.finish(),9000);
    if(id!==serial)return;
    if(!(await isMP4(clip)))throw Error('The encoder did not produce video in MP4');
    if(id!==serial)return;
    const nextURL=URL.createObjectURL(clip);release();saved=clip;fileURL=nextURL;
    preview.src=fileURL;download.href=fileURL;download.download=nameFor();download.hidden=false;
    message.textContent=reason?`${reason} · MP4，未录制声音`:'MP4 视频 · 未录制声音';
    show('ready');displayResult();
   }catch(err){
    take.backend.cancel();if(id!==serial)return;
    if(take.backend.name==='native')preferCodec=true;
    show(saved?'ready':'idle');notify('本段未能生成 MP4，请重新录制');if(saved)displayResult();console.warn('MP4 export failed',err);
   }finally{if(ending===take)ending=null;}
  }
  trigger.addEventListener('click',()=>{if(phase==='recording')void stop();else if(phase==='ready')displayResult();else if(phase==='idle')void start();});
  Again.addEventListener('click',()=>void start());
  close.addEventListener('click',closeResult);
  result.addEventListener('close',()=>preview.pause());
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden&&phase==='starting'){serial++;show(saved?'ready':'idle');}
   else if(document.hidden&&phase==='recording')void stop('切换页面后已停止录制');
   else if(!document.hidden&&phase==='ready')displayResult();
  });
  addEventListener('pagehide',()=>{
   serial++;active?.backend.cancel();ending?.backend.cancel();active=ending=null;
   clearTimeout(wallTimer);wallTimer=null;closeResult();if(saved)release();show('idle');
  });
  document.addEventListener('pointerdown',e=>{
   if(phase!=='recording'||e.target.closest?.('#pageRecord,#recordResult,#preview,#soundKit,#camera'))return;
   pointer={x:e.clientX,y:e.clientY,at:performance.now()};
  },{passive:true,capture:true});
  show('idle');
  return {frame(ms,w,h){
   const take=active;if(!take||phase!=='recording'||ms+1<take.next||!w||!h)return;
   if(ms>=take.deadline){void stop('录制已达到 2 分钟');return;}
   try{
    renderPage(take.context,take.canvas,w,h,getPhotos(),pointer,ms);take.backend.add(ms);take.count++;take.next+=INTERVAL*Math.max(1,Math.floor((ms-take.next)/INTERVAL)+1);
    const clock=displayTime(ms-take.started);if(clock!==take.clock){timeText.textContent=clock;take.clock=clock;}
   }catch(err){take.fault=err;void stop('录制中断，正在尝试保存');}
  }};
 }
 return {setup};
})();
