'use strict';
const $=s=>document.querySelector(s), canvas=$('canvas'), ctx=canvas.getContext('2d'),sky=new Image(),dialog=$('dialog'),pole=$('#pole'),flag=$('#flag'),car=$('#car');
sky.src='coast.png';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),marks=[75,220,365,510,655],keys=new Set(),visited=new Set();
let w,h,scale,road,dist=0,velocity=0,lane=0,now=0,startTime=0,mouse=null,active=false,stopped=-1,target=0,lock=false,previous=0,fade=0;
function resize(){
 w=innerWidth;h=innerHeight;scale=Math.min(devicePixelRatio,1.6);
 canvas.width=w*scale;canvas.height=h*scale;ctx.setTransform(scale,0,0,scale,0,0);
 road=Math.min(w*.64,h*1.1);
}
resize();addEventListener('resize',resize);
function polygon(color,...coords){
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(coords[0],coords[1]);
 for(let i=2;i<coords.length;i+=2)ctx.lineTo(coords[i],coords[i+1]);ctx.closePath();ctx.fill();
}
function center(p){return w*.5+road*.14*(1-p)*Math.sin(dist*.021+(1-p)*4)-lane*road*.24*p}
function palm(x,y,size,dir){
 ctx.save();ctx.translate(x,y);ctx.scale(size*dir,size);
 ctx.fillStyle='#221331';ctx.beginPath();ctx.ellipse(0,0,.115,.016,0,0,Math.PI*2);ctx.fill();
 polygon('#150e2b',-.027,0,.03,0,.12,-.61,.12,-.96,.1,-.96,.077,-.61);
 ctx.translate(.11,-.95);
 for(let j=0;j<11;j++){
 ctx.save();ctx.rotate(-2.9+j*.52);let r=.29+.12*Math.sin(j*7.6);
 ctx.fillStyle=j%2?'#1a1032':'#21113b';ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(r*.45,-.16,r,.07);
 for(let k=9;k>=0;k--){let t=k/10;ctx.lineTo(t*r,.07*t*t-.24*t*(1-t)+.069*(1-t));ctx.lineTo(t*r-.01,.07*t*t-.22*t*(1-t)+.039*(1-t))}
 ctx.fill();ctx.restore();
 }
 ctx.restore();
}
function draw(){
 const horizon=h*.49, depth=h-horizon;
 let sw=Math.max(w*1.09,h*1.13),sh=h*.585;
 if(sky.naturalWidth)ctx.drawImage(sky,(w-sw)/2-lane*w*.022,0,sw,sh);
 const ground=ctx.createLinearGradient(0,horizon,0,h);ground.addColorStop(0,'#ea817d');ground.addColorStop(.09,'#753864');ground.addColorStop(.38,'#341f4a');ground.addColorStop(1,'#110d25');
 ctx.fillStyle=ground;ctx.fillRect(0,horizon,w,depth);
 ctx.globalAlpha=fade;
 // Perspective projection along the causeway. Each strip is a slice of road.
 for(let j=0;j<114;j++){
 let p=j/114,t=(j+1)/114,x=center(p),u=center(t),y=horizon+p*depth,z=horizon+t*depth+1,b=p*road,c=t*road,d=dist+12/t-18;
 const strip=(l,r,col)=>polygon(col,x+l*b,y,x+r*b,y,u+r*c,z,u+l*c,z);
 strip(-1.13,1.13,'#241936');strip(-1,1,j%2?'#26203e':'#28203f');
 for(let sign of [-1,1]){
 strip(sign*.98,sign*1.035,Math.floor(d/4)%2?'#f57f78':'#ffdca9');
 strip(sign*.91,sign*.925,'#ebafab');
 if(Math.floor(d/7)%2)strip(sign*.331,sign*.35,'#f4d5ba');
 }
 }
 const haze=ctx.createLinearGradient(0,horizon,0,horizon+h*.105);haze.addColorStop(0,'#ffb983');haze.addColorStop(1,'#ff7d7500');ctx.fillStyle=haze;ctx.fillRect(0,horizon,w,h*.105);
 for(let n=Math.floor(dist/6)+32;n>=Math.floor(dist/6)-1;n--){
 let p=12/(n*6-dist+18);if(p<=0||p>1.15)continue;
 let x=center(p),y=horizon+p*depth;
 for(let sign of [-1,1]){
 let px=x+sign*road*1.11*p;ctx.fillStyle='#18112e';ctx.fillRect(px-4*p,y-h*.115*p,8*p,h*.115*p);ctx.fillStyle='#ffad7d';ctx.fillRect(px-4*p,y-h*.111*p,8*p,h*.035*p);
 if(n%4===0)palm(x+sign*road*1.39*p,y,h*1.24*p,-sign);
 }
 }
 ctx.globalAlpha=1;
 const cx=w/2+lane*road*.41,cy=h*(1-(w<=720?.21:.17)*fade-.15*(1-fade));
 const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.min(w*.4,h*.46));glow.addColorStop(0,'#fa45657a');glow.addColorStop(1,'#fa456500');ctx.fillStyle=glow;ctx.fillRect(0,h*.55,w,h*.45);
 car.style.left=cx+'px';
 if(!active)return;
 let gap=Math.abs(marks[target]-dist), p=12/(Math.max(0,gap)+24);
 let x=clamp(center(p)+road*p*1.08,w*.61,w*.95),y=horizon+p*depth;
 pole.style.left=x+'px';pole.style.height=Math.min(h*.42,340)+'px';pole.style.bottom=(h-y)+'px';
 pole.style.transform='scale('+clamp(.36+p*1.28,.48,1)+')';pole.style.opacity=gap>118?0:1;pole.style.visibility=gap>118?'hidden':'visible';
}
function track(){
 $('#track').innerHTML=stops.map((s,i)=>(i?'<b></b>':'')+'<i class="'+(visited.has(i)?'visited ':'')+(target===i?'here':'')+'"></i>').join('');
 flag.textContent=stops[target];
 $('#hint').textContent=stopped>=0?'Click '+stops[target]+' or press Enter':dist<2?(w<=720?'Hold ↑ or touch the road to drive':'Hold ↑ or click and hold the road to drive'):'Drive to '+stops[target];
}
function begin(){if(active)return;active=true;startTime=performance.now();document.body.classList.add('go');$('#hud').inert=false;track()}
function reset(){release();dist=velocity=lane=target=fade=0;stopped=-1;active=false;lock=false;visited.clear();previous=performance.now();document.body.classList.remove('go');$('#hud').inert=true;startTime=performance.now();track()}
function release(){keys.clear();mouse=null;velocity=0;lock=false;document.querySelectorAll('.active').forEach(b=>b.classList.remove('active'))}
function arrive(i){if(document.activeElement.tagName==='BUTTON')document.activeElement.blur();dist=marks[i];velocity=0;stopped=target=i;lock=true;track()}
function openPanel(i){
 release();if(i>=0){arrive(i);visited.add(i);track()}
 $('#title').textContent=i<0?'Choose a stop':i===0?'Quest · Projects':stops[i];
 $('#label').textContent=i<0?'UJJWAL YADAV   /   ROUTE':'CHECKPOINT 0'+(i+1)+'   /   05';
 $('#content').innerHTML=i<0?stops.map((s,j)=>'<button data-stop="'+j+'">0'+(j+1)+'　'+s+(j===0?' · Projects':'')+(visited.has(j)?'　✓':'')+'</button>').join('')+'<a download href="Ujjwal_Yadav_Portfolio.pdf">Portfolio PDF ↓</a>':panels[i];
 $('#resume').textContent=i===4?'Drive again ↻':'Continue driving →';$('#resume').onclick=()=>{dialog.close();if(i===4)reset()};
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
$('#content').onclick=e=>{if(e.target.dataset.stop!==undefined)openPanel(+e.target.dataset.stop)};
$('#route').onclick=()=>openPanel(-1);$('#close').onclick=()=>dialog.close();$('#reset').onclick=reset;flag.onclick=()=>openPanel(target);
dialog.onclose=()=>{release();if(stopped>=0&&stopped<4&&visited.has(stopped))$('#hint').textContent='Hold ↑ to continue to '+stops[stopped+1]};
const mapping={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'};
function key(e){return mapping[e.key.toLowerCase()]||e.key.toLowerCase()}
addEventListener('keydown',e=>{
 if(dialog.open||e.ctrlKey||e.altKey||e.metaKey)return;
 let k=key(e);
 if(k==='enter'&&!e.repeat&&document.activeElement.tagName!=='BUTTON'){active?openPanel(target):begin();return}
 if(!['w','a','s','d'].includes(k))return;e.preventDefault();begin();keys.add(k);
});
addEventListener('keyup',e=>keys.delete(key(e)));addEventListener('blur',release);
canvas.onpointerdown=e=>{begin();canvas.setPointerCapture(e.pointerId);mouse=e.clientX};
canvas.onpointermove=e=>{if(mouse!==null)mouse=e.clientX};
canvas.onlostpointercapture=()=>mouse=null;
document.querySelectorAll('[data-key]').forEach(b=>{
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);b.classList.add('active')};
 b.onlostpointercapture=()=>{keys.delete(b.dataset.key);b.classList.remove('active')};
});
let lastScene='';
function frame(time){
 let dt=clamp((time-previous)/1000,0,.05);previous=time;
 if(!active&&time-startTime>2800&&sky.complete&&car.complete)begin();
 if(active&&!dialog.open){
 fade=clamp((time-startTime)/950,0,1);
 let drive=Number(keys.has('w')||mouse!==null)-Number(keys.has('s'));
 if(!drive)lock=false;
 if(lock)drive=0;
 if(drive&&stopped!==-1&&!(stopped===4&&drive>0)){stopped=-1;track()}
 velocity+=(drive*36-velocity)*Math.min(1,dt*(drive?3.5:8));
 let steer=Number(keys.has('d'))-Number(keys.has('a'));
 lane=clamp(lane+(mouse===null?steer*1.7:(clamp(mouse/w*2-1,-1,1)-lane)*5)*dt,-1,1);
 let before=dist;dist=clamp(dist+velocity*dt,0,marks[4]);
 const hit=marks.findIndex(m=>(before<m&&dist>=m)||(before>m&&dist<=m));
 if(hit>=0)arrive(hit);
 if(stopped<0){
 let next=velocity<0?marks.findLastIndex(m=>m<dist):marks.findIndex(m=>m>dist);
 next=clamp(next,0,4);if(next!==target||before<2&&dist>=2||before>=2&&dist<2){target=next;track()}
 }
 }
 const scene=[w,h,sky.naturalWidth,dist.toFixed(3),lane.toFixed(4),fade,target,active].join('/');
 if(scene!==lastScene){draw();lastScene=scene}
 requestAnimationFrame(frame)
}
startTime=performance.now();requestAnimationFrame(frame);
