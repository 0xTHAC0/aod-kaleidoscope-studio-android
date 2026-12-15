const W = 504, H = 1008;
const presets = [
  ['A','Crimson frost flora',12,['#ef4444','#fb7185','#fff','#fda4af']],
  ['B','Origin',12,['#f59e0b','#d97706','#93c5fd','#fef3c7']],
  ['C','Deep cobalt nebula',10,['#2563eb','#06b6d4','#93c5fd','#1d4ed8']],
  ['D','Turquoise fern filigree',12,['#10b981','#2dd4bf','#a7f3d0','#047857']],
  ['E','Glacial ice crystal',12,['#e2e8f0','#7dd3fc','#fff','#94a3b8']],
  ['F','Coral and indigo threads',14,['#f97316','#4f46e5','#fda4af','#818cf8']],
  ['G','Champagne silk mesh',16,['#f472b6','#fde68a','#ddd6fe','#fbcfe8']],
].map(([id,name,N,palette], index) => ({id,name,N,palette,seeds:[
  [252,260+index*11,25+index*7],[245,410+index*9,82+index*12],[265,580+index*7,145+index*9],[240,740-index*8,215+index*11],[255,330+index*15,305-index*8]
]}));
// Append only. Stored selections use the original numeric indices.
[
  ['H','Aurora Prism',12,'00ffd5',[[321,324,24],[313,180,36],[249,540,216],[217,612,276],[329,748,24]]],
  ['I','Liquid Sapphire',10,'154bff',[[248,311,37],[307,442,91],[192,527,146],[278,671,192],[155,759,264]]],
  ['J','Solar Flare',16,'ff8000',[[273,188,216],[201,332,264],[337,444,60],[193,628,264],[257,732,96]]],
  ['K','Neon Lotus',12,'ff258f',[[258,349,12],[303,456,53],[218,509,149],[253,716,201],[185,844,335]]],
  ['L','Emerald Cathedral',8,'47ffd6',[[251,299,45],[170,417,105],[294,564,176],[237,678,246],[339,833,310]]],
  ['M','Cosmic Glass',14,'6244ed',[[254,335,17],[316,467,93],[152,562,171],[247,652,249],[300,782,316]]],
  ['N','Diamond Frost',12,'87e7ff',[[237,319,32],[192,374,72],[277,581,125],[340,717,224],[206,861,302]]]
].forEach(([id,name,N,color,seeds])=>presets.push({id,name,N,seeds,vector:true,palette:['#'+color,'#fff','#102060','#23bfff']}));
// Case A vector editions reuse the original symmetry and palette. Each set of
// apertures samples the new artwork in the same logical coordinate space.
[
  ['O',[[246,176,15],[198,350,330],[354,440,210],[270,650,240],[198,848,345]]],
  ['P',[[222,140,60],[222,338,315],[342,560,225],[246,662,225],[150,752,45]]],
  ['Q',[[234,164,180],[294,338,180],[306,524,345],[318,698,180],[354,824,315]]],
  ['R',[[294,236,195],[318,362,315],[174,536,210],[210,710,165],[270,788,240]]],
  ['S',[[330,236,210],[318,386,330],[222,524,240],[150,626,15],[234,800,210]]],
  ['T',[[174,152,225],[234,362,315],[342,548,210],[222,698,45],[186,740,45]]],
  ['U',[[186,140,60],[198,290,345],[318,548,180],[258,686,45],[162,752,60]]]
].forEach(([id,seeds],index) => {
  const original = presets[index];
  presets.push({...original,id,seeds,vector:true,name:original.name + ' · Vector'});
});
// Procedural editions follow the texture presets so stored indices remain stable.
const ringPresets = [
  {id:'V',name:'Coral Tide',N:26,dots:15,R:29.56,theta:.00012,twist:.14,speed:1.2,
    min:1.21,max:6.59,mode:'sine',radial:true,palette:['#FF5E3A','#C4EBF1','#4DA6FF']},
  {id:'W',name:'Violet Pulse',N:14,dots:28,R:21.70,theta:.04533,twist:.05,speed:.9,
    min:1,max:9.5,mode:'linear',palette:['#9B5DE5','#C4B5FD','#FF5E5B']},
  {id:'X',name:'Lime Halo',N:10,dots:64,R:23.65,theta:.09947,twist:.015,speed:.7,
    min:1.41,max:9.5,mode:'cosine',palette:['#E9F5A3','#8CE99A']},
  {id:'Y',name:'Azure Spiral',N:14,dots:36,R:26.94,theta:.60403,twist:.08,speed:1.1,
    min:3.54,max:9.08,mode:'cosine',palette:['#7B61FF','#A5C8FF','#1E90FF']}
];

const ringLimit = 30;
const tau = Math.PI * 2;
const shades = 65;
for (const p of ringPresets) {
  p.seeds = [0,37,85,170,257].map(angle => [W/2,H/2,angle]);
  const channels = p.palette.map(hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)));
  p.ramp = Array.from({length:shades},(_,k) => {
    const t = k*(channels.length-1)/(shades-1);
    const i = Math.min(Math.floor(t),channels.length-2);
    const rgb = channels[i].map((v,j) => Math.round(v+(channels[i+1][j]-v)*(t-i)));
    return 'rgb('+rgb.join(',')+')';
  });
  p.directions = Array.from({length:p.dots},(_,i) =>
    [Math.cos(tau*i/p.dots),Math.sin(tau*i/p.dots)]);
  presets.push(p);
}

// Reuse scratch space across canvases. Group circles by shade for a bounded
// number of fills per frame, including the 64-dot rings.
const points = ringLimit * Math.max(...ringPresets.map(p => p.dots));
const circles = new Float32Array(points*3);
const nextDot = new Int16Array(points);
const firstDot = new Int16Array(shades);
function drawRings(c,w,h,p,count,x,y,angle,seconds,seed,bloom) {
  const phase = seconds * 1.5 * p.speed + seed * 1.35;
  const twist = p.twist + Math.sin(phase*.8)*.04;
  const rotation = p.theta + phase*.35 + angle*Math.PI/180;
  const gx = Math.cos(phase*.5), gy = Math.sin(phase*.5);
  const inner = p.R*.65;
  const shift = Math.sin(phase)*.45;
  firstDot.fill(-1);
  let index = 0;
  for (let i=0;i<count;i++) {
    const t = i/(count-1);
    const radius = inner+(105-inner)*t+Math.sin(t*tau-phase*1.8)*2.5;
    let factor;
    if (p.mode==='sine') factor = Math.max(0,Math.sin(t*Math.PI+shift));
    else if (p.mode==='linear') factor = Math.min(1,t*.75+(Math.sin(t*tau-phase*2)+1)*.15);
    else factor = (1-Math.cos(t*Math.PI-phase*1.5))*.5;
    const size = (p.min+(p.max-p.min)*factor)*.5;
    const cos = Math.cos(i*twist+rotation), sin = Math.sin(i*twist+rotation);
    for (let j=0;j<p.dots;j++) {
      const dir = p.directions[j];
      const u = dir[0]*cos-dir[1]*sin, v = dir[0]*sin+dir[1]*cos;
      // sin(2*angle - phase) using the already rotated unit vector.
      const color = p.radial ? t+.3*(u*gx+v*gy)*(v*gx-u*gy) : .5+radius*(u*gx-v*gy)/210;
      const shade = Math.round(Math.max(0,Math.min(1,color))*(shades-1));
      circles[index*3]=u*radius;
      circles[index*3+1]=v*radius;
      circles[index*3+2]=size;
      nextDot[index]=firstDot[shade];
      firstDot[shade]=index++;
    }
  }
  c.clearRect(0,0,w,h);
  c.save();
  c.translate(w*(.5+(x-W/2)/W*.25),h*(.5+(y-H/2)/H*.25));
  const scale = Math.min(w,h)*.47*bloom/112;
  c.scale(scale,scale);
  for (let k=0;k<shades;k++) {
    if (firstDot[k]<0) continue;
    c.fillStyle=p.ramp[k];
    c.beginPath();
    for (let j=firstDot[k];j>=0;j=nextDot[j]) {
      const px=circles[3*j], py=circles[3*j+1], r=circles[3*j+2];
      c.moveTo(px+r,py);
      c.arc(px,py,r,0,tau);
    }
    c.fill();
  }
  c.restore();
}

const $ = (id) => document.getElementById(id);
const dom = Object.fromEntries(['aod','source','screen','power','sleep','badge','clock','date','battery','subtitle','presets','seed','apply','upload','battery-toggle','clock-toggle','inspector-toggle','inspector','n','speed','x','y','theta','n-output','speed-output','x-output','y-output','theta-output','tele-n','tele-x','tele-y','tele-theta','inspector-title','toast','drop'].map(id=>[id,$(id)]));
const ctx = {aod:dom.aod.getContext('2d'), source:dom.source.getContext('2d')};
const state = {selected:1, seed:0, N:12, speed:1, x:252, y:398, theta:39.2, target:[252,398,39.2], start:[210,320,-15], wake:1, awake:true, dragging:false, elapsed:0, last:performance.now(), textures:[]};
const isAndroidApp = new URLSearchParams(location.search).get('platform') === 'android';

function textureFor(preset, index) {
  const canvas=document.createElement('canvas'), c=canvas.getContext('2d'); canvas.width=W;canvas.height=H;
  c.fillStyle='#000';c.fillRect(0,0,W,H);c.globalCompositeOperation='lighter';
  for(let bundle=0;bundle<7;bundle++) for(let strand=0;strand<25;strand++){
    const fraction=strand/24-.5, col=preset.palette[bundle%preset.palette.length]; c.beginPath(); let ex=0,ey=0;
    for(let y=-40;y<H+40;y+=12){const t=y/H; const x=W/2+Math.sin(t*9+bundle*1.37+index)*122+Math.cos(t*17+strand*.29)*42+fraction*(78+Math.sin(t*15)*23); y<-30?c.moveTo(x,y):c.lineTo(x,y);ex=x;ey=y}
    c.strokeStyle=col;c.globalAlpha=.13+(1-Math.abs(fraction))*.33;c.lineWidth=1.1+(bundle%3===0?1.3:0);c.stroke();
    if(strand%3===0){c.globalAlpha=.75;c.fillStyle=preset.palette[(bundle+1)%preset.palette.length];c.beginPath();c.arc(ex,ey,2.4,0,Math.PI*2);c.fill()}
  }
  const glow=c.createRadialGradient(W*.5,H*.5,20,W*.5,H*.5,H*.65);glow.addColorStop(0,'rgba(255,255,255,.1)');glow.addColorStop(1,'rgba(0,0,0,0)');c.globalAlpha=1;c.fillStyle=glow;c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over';return canvas;
}
const tiers = [512,768,1080,1440];
const qualityModes = ['auto','standard','hd','ultra'];
state.quality = 'auto';
const params = new URLSearchParams(location.search);
const benchmarkQuality = params.get('benchmarkQuality');
function displayLimit() {
  const pixels = Math.round(Math.min(window.innerWidth,window.innerHeight) * (window.devicePixelRatio || 1));
  // WebView rounds the viewport to whole CSS pixels before applying DPR.
  const tolerance = Math.ceil(window.devicePixelRatio || 1);
  return tiers.filter(n => n <= pixels + tolerance).pop() || 512;
}
function desiredSize(mode = state.quality) {
  return Math.min(displayLimit(), {standard:512,auto:1080,hd:1080,ultra:1440}[mode]);
}
function governor(mode, limit, now) {
  let size = Math.min(desiredSize(mode),limit);
  let start = now, frames = 0, slow = 0, fast = 0, changed = -Infinity;
  return time => {
    if (mode !== 'auto') return size;
    frames++;
    const duration = time-start;
    if (duration < 5000) return size;
    const fps = frames*1000/duration;
    frames = 0;
    start = time;
    slow = fps < 27 ? slow+1 : 0;
    fast = fps >= 29.5 ? fast+duration : 0;
    if (time-changed >= 30000) {
      const index = tiers.indexOf(size);
      const next = slow >= 3 ? tiers[index-1] : fast >= 30000 ? tiers[index+1] : null;
      if (next && next <= limit) {
        size = next;
        changed = time;
        slow = fast = 0;
      }
    }
    return size;
  };
}
let allocationFailed = false;
function resizeArt(canvas,size) {
  if (allocationFailed) size = 512;
  if (canvas.width === size && canvas.height === size) return;
  try {
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context || context.isContextLost?.()) throw new Error('Canvas unavailable');
  } catch {
    allocationFailed = true;
    canvas.width = canvas.height = 512;
  }
}
const fallback = isAndroidApp ? textureFor(presets[1],1) : null;
state.textures = isAndroidApp ? presets.map(()=>fallback) : presets.map(textureFor);
let studioLoaded = false;
let refreshEditor;
let customRequest = 0;
const imageState = presets.map(() => 'idle');
const cache = new Set();
let pending;
function discard(index) {
  const old = state.textures[index];
  if (old !== fallback) old.width = old.height = 0;
  state.textures[index] = fallback;
  imageState[index] = 'idle';
  cache.delete(index);
}
function remember(index, texture) {
  if (isAndroidApp) {
    discard(index);
    cache.add(index);
    while (cache.size > 2) discard(cache.values().next().value);
  }
  state.textures[index] = texture;
  imageState[index] = 'loaded';
}
function normalizeImage(image) {
  // Keep 504 x 1008 logical coordinates for aperture, inspector and saved seeds.
  const width = !isAndroidApp || allocationFailed || desiredSize() === 512 ? W :
    Math.max(W,Math.min(image.naturalWidth || W, displayLimit() >= 1080 ? 2016 : 1440));
  function raster(w) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = w*2;
    // WebView's GPU SVG rasterizer leaves black bands across overlapping
    // gradients. Request a CPU backing only for this one-time SVG bake.
    const c = canvas.getContext('2d', {willReadFrequently: !!image.src?.endsWith('.svg')});
    c.fillStyle = '#000';
    c.fillRect(0,0,w,w*2);
    const scale = Math.min(w/image.naturalWidth,2*w/image.naturalHeight);
    const iw = image.naturalWidth*scale, ih = image.naturalHeight*scale;
    c.drawImage(image,(w-iw)/2,(2*w-ih)/2,iw,ih);
    // Lift shadow detail once at decode time, keeping the black background black.
    if (isAndroidApp && image.src?.endsWith('.png') && !image.src.startsWith('data:')) {
      c.globalCompositeOperation = 'screen';
      c.globalAlpha = .36;
      c.drawImage(image,(w-iw)/2,(2*w-ih)/2,iw,ih);
    }
    if (c.isContextLost?.()) throw new Error('Texture allocation failed');
    return canvas;
  }
  try { return raster(width); }
  catch {
    allocationFailed = true;
    try { return raster(W); } catch { return fallback; }
  }
}
function loadPresetImage(index) {
  if (pending && pending.index !== index) {
    imageState[pending.index] = 'idle';
    pending.image.removeAttribute?.('src');
    pending = null;
  }
  if (presets[index].dots) return;
  if (cache.has(index)) {
    cache.delete(index);
    cache.add(index);
    return;
  }
  if (imageState[index] !== 'idle') return;
  imageState[index] = 'loading';
  if (isAndroidApp && cache.size === 2) discard(cache.values().next().value);
  const image = new Image();
  pending = {index,image};
  image.onload = () => {
    if (pending?.image !== image) return;
    pending = null;
    if (state.customTexture && index === state.selected) return;
    remember(index,normalizeImage(image));
    if (studioLoaded && state.selected === index) paintHome();
  };
  image.onerror = () => {
    if (pending?.image !== image) return;
    pending = null;
    imageState[index] = 'fallback';
  };
  image.src = 'assets/' + presets[index].id + (presets[index].vector ? '.svg' : '.png');
}
function drawKaleidoscope(c,w,h,texture,N,x,y,theta,bloom=1){
  c.clearRect(0,0,w,h);const cx=w/2,cy=h/2,r=Math.min(w,h)*.47*bloom,slice=Math.PI*2/N,scale=r/112,angle=theta*Math.PI/180;c.save();c.translate(cx,cy);
  for(let i=0;i<N;i++){c.save();c.rotate(i*slice);if(i%2)c.scale(-1,1);c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-Math.PI/2-slice/2-.012,-Math.PI/2+slice/2+.012);c.closePath();c.clip();c.scale(scale,scale);c.rotate(-angle);c.drawImage(texture,-x,-y,W,H);c.restore()}
  const v=c.createRadialGradient(0,0,r*.71,0,0,r);v.addColorStop(0,'transparent');v.addColorStop(1,'rgba(0,0,0,.65)');c.fillStyle=v;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();c.restore();
}
function activeRings() {
  const p = presets[state.selected];
  return p.dots && !state.customTexture ? p : null;
}

function drawCurrent(c,w,h,texture,n,x,y,theta,bloom=1) {
  const p = activeRings();
  if (!p) return drawKaleidoscope(c,w,h,texture,n,x,y,theta,bloom);
  drawRings(c,w,h,p,n,x,y,state.target[2],state.elapsed,state.seed,bloom);
}

function drawSource(){
  const c=ctx.source, tex=state.textures[state.selected];c.clearRect(0,0,W,H);c.drawImage(tex,0,0,W,H);c.strokeStyle='#3b82f6';c.lineWidth=4;c.strokeRect(2,2,W-4,H-4);c.fillStyle='#2563eb';c.fillRect(0,0,71,28);c.fillStyle='white';c.font='500 15px JetBrains Mono';c.fillText('IMAGE',9,19);
  c.save();c.translate(state.x,state.y);c.rotate(state.theta*Math.PI/180);const r=112,slice=Math.PI*2/state.N;c.setLineDash([8,8]);c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=3;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();c.setLineDash([]);
  for(let i=0;i<state.N;i++){const a=i*slice-Math.PI/2;c.strokeStyle=i?'rgba(255,255,255,.28)':'#60a5fa';c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*r,Math.sin(a)*r);c.stroke()}
  c.fillStyle='rgba(59,130,246,.32)';c.strokeStyle='#60a5fa';c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-Math.PI/2-slice/2,-Math.PI/2+slice/2);c.closePath();c.fill();c.stroke();c.fillStyle='white';c.beginPath();c.arc(0,0,6,0,Math.PI*2);c.fill();c.restore();
}
function sync(){
  const p=presets[state.selected];dom.subtitle.textContent=`CASE A-${String(state.selected+1).padStart(2,'0')}: ${p.name} (${p.id}.${p.vector?"svg":"png"})`;dom['inspector-title'].textContent=`CASE A-${String(state.selected+1).padStart(2,'0')}: ${p.name.toUpperCase()}`;dom.badge.textContent=`${p.id}.${p.vector?"svg":"png"} · Seed ${state.seed+1}/5`;dom.seed.textContent=`Seed ${state.seed+1} / 5`;
  const rings = activeRings();
  dom.n.max = rings ? ringLimit : Math.max(20,state.N);
  $('count-label').textContent = rings ? 'Concentric rings' : 'Mirror symmetry slices';
  dom.n.value=state.N;
  dom['n-output'].textContent=rings ? String(state.N) : `${state.N} (${(360/state.N).toFixed(1)}°)`;dom['speed-output'].textContent=`${state.speed.toFixed(1)}×`;
  syncMotion();
}
function updateCoordinate(id, value, suffix = '') {
  const output = dom[id + '-output'];
  if (output.textContent !== value + suffix) {
    dom[id].value = value;
    output.textContent = value + suffix;
  }
}

function syncMotion() {
  const theta = state.theta.toFixed(1);
  updateCoordinate('x', Math.round(state.x));
  updateCoordinate('y', Math.round(state.y));
  updateCoordinate('theta', theta, '°');
  if (dom.inspector.hidden) return;
  dom['tele-n'].textContent = state.N;
  dom['tele-x'].textContent = (state.x - W).toFixed(2);
  dom['tele-y'].textContent = (state.y - H).toFixed(2);
  dom['tele-theta'].textContent = theta + '°';
}
function setTarget(x,y,theta,animate=true){x=Math.max(60,Math.min(444,x));y=Math.max(80,Math.min(928,y));theta=(theta%360+360)%360;state.target=[x,y,theta];if(!animate){state.start=[x,y,theta];state.x=x;state.y=y;state.theta=theta}sync()}
function wake(random=true){const p=presets[state.selected];if(random){let n=Math.floor(Math.random()*5);if(n===state.seed)n=(n+1)%5;state.seed=n}const [x,y,t]=p.seeds[state.seed];state.start=[x+(Math.random()-.5)*90,y+(Math.random()-.5)*130,t-40];setTarget(x,y,t);state.awake=true;state.wake=.04;dom.sleep.style.opacity=0}
function choose(index){
  customRequest++;
  if (state.customTexture && index !== state.selected) {
    state.customTexture = null;
    if (isAndroidApp) discard(state.selected);
    else { imageState[state.selected]='idle'; state.textures[state.selected]=textureFor(presets[state.selected],state.selected); }
  }
  state.selected=index;state.seed=0;if(presets[index].dots)state.elapsed=0;state.N=presets[index].N;loadPresetImage(index);dom.presets.querySelectorAll('.preset').forEach((b,i)=>b.classList.toggle('active',i===index));wake(false);sync()}
function thumbnail(canvas,index,time){
  const p=presets[index],s=p.seeds[0];
  if (p.dots && !(index===state.selected && state.customTexture))
    return drawRings(canvas.getContext('2d'),112,112,p,p.N,...s,time,0,1);
  drawKaleidoscope(canvas.getContext('2d'),112,112,state.textures[index],index===state.selected?state.N:p.N,s[0]+Math.sin(time+index)*5,s[1],s[2]+time*4)}
function buildPresets(){presets.forEach((p,index)=>{const b=document.createElement('button'),can=document.createElement('canvas');b.className='preset';b.type='button';b.title=p.name;can.width=can.height=112;b.append(can,document.createTextNode(`${p.id}.${p.vector?"svg":"png"}`));b.onclick=()=>choose(index);dom.presets.append(b)})}
function updateClock(){if(!dom['clock-toggle'].checked){dom.clock.textContent='10:08';dom.date.textContent='Tuesday, September 24';return}const d=new Date();dom.clock.textContent=d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',hour12:false});dom.date.textContent=d.toLocaleDateString([], {weekday:'long',month:'long',day:'numeric'})}
function notice(text){dom.toast.textContent=text;dom.toast.classList.add('show');clearTimeout(notice.timer);notice.timer=setTimeout(()=>dom.toast.classList.remove('show'),2500)}
function advanceMotion(now) {
  const dt=Math.min((now-state.last)/1000,.1);
  state.last=now;
  state.elapsed+=dt*state.speed;
  state.wake=state.awake?Math.min(1,state.wake+dt*(.95+state.speed*.45)):Math.max(0,state.wake-dt*2.5);
  const ease=1-(1-state.wake)**3;
  const drift=state.dragging?0:1;
  state.x=state.start[0]+(state.target[0]-state.start[0])*ease+Math.sin(state.elapsed*.7)*5.5*drift;
  state.y=state.start[1]+(state.target[1]-state.start[1])*ease+Math.cos(state.elapsed*.55)*7.5*drift;
  state.theta=(state.start[2]+(state.target[2]-state.start[2])*ease+state.elapsed*5.5*drift+3600)%360;
  return ease;
}

function loop(now) {
  const ease = advanceMotion(now);
  if (!isAndroidApp) {
    drawCurrent(ctx.aod,560,560,state.textures[state.selected],state.N,state.x,state.y,state.theta,.42+.58*ease);
  }
  if (!activeRings() && dom['inspector-toggle'].checked && !dom.inspector.hidden) drawSource();
  if (!isAndroidApp || now - (state.thumbnailAt || 0) > 250) {
    state.thumbnailAt = now;
    dom.presets.querySelectorAll('canvas').forEach((can,i)=>thumbnail(can,i,state.elapsed));
  }
  if (!state.dragging) syncMotion();
  requestAnimationFrame(loop);
}
function toggle(){state.awake=!state.awake;if(state.awake)wake(true);else dom.sleep.style.opacity=1}
function upload(file){if(!file?.type.startsWith('image/'))return;const img=new Image();img.onload=()=>{state.textures[state.selected]=normalizeImage(img);wake(true);notice(`Loaded ${file.name}`)};img.src=URL.createObjectURL(file)}
buildPresets();choose(1);
dom.screen.onclick=toggle;dom.power.onclick=(e)=>{e.stopPropagation();toggle()};dom.seed.onclick=()=>wake(true);dom.apply.onclick=()=>{wake(true);notice(`Applied ${presets[state.selected].name}`)};dom.upload.onchange=e=>upload(e.target.files[0]);
dom['battery-toggle'].onchange=e=>dom.battery.hidden=!e.target.checked;dom['clock-toggle'].onchange=updateClock;dom['inspector-toggle'].onchange=e=>dom.inspector.hidden=!e.target.checked;dom.n.oninput=e=>{state.N=+e.target.value;sync()};dom.speed.oninput=e=>{state.speed=+e.target.value;sync()};dom.x.oninput=e=>setTarget(+e.target.value,state.target[1],state.target[2],false);dom.y.oninput=e=>setTarget(state.target[0],+e.target.value,state.target[2],false);dom.theta.oninput=e=>setTarget(state.target[0],state.target[1],+e.target.value,false);
function scrub(e){const r=dom.source.getBoundingClientRect();setTarget((e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H,state.target[2],false)}dom.source.onpointerdown=e=>{state.dragging=true;dom.source.setPointerCapture(e.pointerId);scrub(e)};dom.source.onpointermove=e=>{if(state.dragging)scrub(e)};dom.source.onpointerup=()=>state.dragging=false;dom.source.onwheel=e=>{e.preventDefault();setTarget(state.target[0],state.target[1],state.target[2]+e.deltaY*.08,false)};
window.addEventListener('dragover',e=>{e.preventDefault();dom.drop.classList.add('visible')});dom.drop.addEventListener('dragleave',()=>dom.drop.classList.remove('visible'));window.addEventListener('drop',e=>{e.preventDefault();dom.drop.classList.remove('visible');upload(e.dataTransfer.files[0])});

// Ambient-mode additions. They intentionally share the Studio renderer and state.
const ambientDom={root:$('ambient'),canvas:$('ambient-canvas'),clock:$('ambient-clock'),date:$('ambient-date'),battery:$('ambient-battery')};
const ambientCtx=ambientDom.canvas.getContext('2d'), STORAGE_KEY='aod-kaleidoscope-state-v1';
const layouts = ['bloom', 'orbital', 'infinite'];
state.layout = 'orbital';
function saveVisualState(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify({quality:state.quality,layout:state.layout,selected:state.selected,seed:state.seed,N:state.N,speed:state.speed,target:state.target,showBattery:!dom.battery.hidden,liveClock:dom['clock-toggle'].checked,showInspector:dom['inspector-toggle'].checked,customTexture:state.customTexture||null}))}catch{}}
function restoreVisualState(){try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY));if(!saved)return;if(qualityModes.includes(saved.quality))state.quality=saved.quality;if(layouts.includes(saved.layout))state.layout=saved.layout;chooseForAmbient(saved.selected??1);state.seed=saved.seed??0;state.N=saved.N??state.N;state.speed=saved.speed??1;setTarget(...(saved.target||presets[state.selected].seeds[state.seed]),false);dom['battery-toggle'].checked=saved.showBattery!==false;dom.battery.hidden=saved.showBattery===false;dom['clock-toggle'].checked=!!saved.liveClock;dom['inspector-toggle'].checked=saved.showInspector!==false;dom.inspector.hidden=saved.showInspector===false;if(saved.customTexture)receiveCustomTexture(saved.customTexture,false)}catch{}}
function receiveCustomTexture(url,persist=true){const index=state.selected, img=new Image();
  const request = ++customRequest;
  if (!persist) state.customTexture = url;
  img.onload=()=>{
  if(request !== customRequest || index !== state.selected)return;
  remember(index,normalizeImage(img));state.customTexture=url;sync();
  if (studioLoaded) paintHome();
  if (persist) {
    saveVisualState();
    notice('Custom texture applied');
  }
  };
  img.onerror = () => {
    if (request !== customRequest || persist) return;
    state.customTexture = null;
    imageState[index] = 'idle';
    loadPresetImage(index);
    if (studioLoaded) paintHome();
  };
  img.src = url;
}
window.receiveCustomTexture=receiveCustomTexture;
['n','speed','x','y','theta','battery-toggle','clock-toggle','inspector-toggle','seed'].forEach(id=>dom[id].addEventListener('change',saveVisualState));
const chooseForAmbient=choose;choose=(index)=>{chooseForAmbient(index);saveVisualState()};
function startAmbient(){const native=window.AODNative;if(native?.startAmbientPreview)native.startAmbientPreview();else location.search='?mode=ambient'}
function exitAmbient(){const native=window.AODNative;if(native?.exitAmbientPreview)native.exitAmbientPreview();else location.href=location.pathname}
function displayBattery(node) {
  let level;
  try { level = window.AODNative?.batteryLevel?.(); } catch {}
  const visible = !dom.battery.hidden && level != null && level !== '' && level >= 0 && level <= 100;
  node.textContent = visible ? level + '%' : '';
  node.style.setProperty('--charge', visible ? level + '%' : '0%');
}

function ambientClock() {
  const now = new Date();
  ambientDom.clock.textContent = now.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', hour12:false});
  ambientDom.date.textContent = now.toLocaleDateString([], {weekday:'long', month:'long', day:'numeric'});
  displayBattery(ambientDom.battery);
}
function beginAmbient(mode) {
  restoreVisualState();
  if (mode === "dream" && params.get("dreamQuality") === "auto") state.quality = "auto";
  if (qualityModes.includes(benchmarkQuality)) state.quality = benchmarkQuality;
  document.body.classList.add('ambient-active');
  const {root,canvas} = ambientDom;
  root.hidden = false;
  root.classList.toggle('dream',mode === 'dream');
  let adapt;
  let changes = 0;
  function resize(size) {
    const before = canvas.width;
    resizeArt(canvas,size);
    if (before !== canvas.width) {
      changes++;
      if (benchmarkQuality) window.AODNative?.resolution?.(canvas.width,changes);
    }
  }
  function reset() {
    adapt = governor(state.quality,displayLimit(),performance.now());
    resize(desiredSize());
  }
  if (isAndroidApp) {
    root.setAttribute('data-layout',state.layout);
    reset();
    canvas.addEventListener('contextlost', e => { e.preventDefault(); allocationFailed=true; });
    window.addEventListener('resize',reset);
    document.addEventListener?.('visibilitychange',()=>{
      if (!document.hidden) reset();
    });
    if (benchmarkQuality) {
      window.benchReset = () => {
        reset();
        changes = 0;
        window.AODNative?.resolution?.(canvas.width,changes);
      };
    }
  }
  ambientClock();
  setInterval(ambientClock,60000);
  if (mode !== 'dream') root.addEventListener('click',exitAmbient,{once:true});
  let lastRender = 0;
  function render(now) {
    if (now-lastRender > 33) {
      lastRender=now;
      if (adapt) resize(adapt(now));
      advanceMotion(now);
      const dx=Math.sin(state.elapsed*.09)*8, dy=Math.cos(state.elapsed*.07)*8;
      drawCurrent(ambientCtx,canvas.width,canvas.height,state.textures[state.selected],
        state.N,state.x+dx,state.y+dy,state.theta,.92);
    }
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
}
dom.apply.addEventListener('click',startAmbient);
dom.upload.addEventListener('change',e=>{const file=e.target.files?.[0];if(window.AODNative?.pickTexture){window.AODNative.pickTexture();e.target.value=''}else if(file){const reader=new FileReader();reader.onload=()=>receiveCustomTexture(reader.result);reader.readAsDataURL(file)}});
if(['ambient','dream'].includes(new URLSearchParams(location.search).get('mode')))beginAmbient(new URLSearchParams(location.search).get('mode'));else restoreVisualState();
function paintHome() {
  Array.from($('home-presets').children).forEach((button, i) =>
    button.setAttribute('aria-pressed', String(i === state.selected && !state.customTexture)));
  if (!$('editor').hidden) return refreshEditor();
  const canvas = $('home-preview');
  resizeArt(canvas,desiredSize());
  drawCurrent(canvas.getContext('2d'), canvas.width, canvas.height,
    state.textures[state.selected], state.N, ...state.target);
  $('home-name').textContent = state.customTexture ? 'Custom texture' : presets[state.selected].name;
  $('home-slices').textContent = activeRings() ? state.N + ' rings · ' + activeRings().dots + ' dots per ring' : state.N + ' slices';
}

function setupHome() {
  studioLoaded = true;
  $('android-home').hidden = false;
  const rail = $('home-presets');
  const buttons = presets.map((preset, index) => {
    const button = document.createElement('button');
    const tile = document.createElement('canvas');
    tile.width = tile.height = 128;
    button.setAttribute('aria-label', preset.name);
    button.append(tile);
    rail.append(button);
    if (preset.dots) {
      drawRings(tile.getContext('2d'),128,128,preset,preset.N,...preset.seeds[0],0,0,1);
    } else {
      const image = new Image();
      image.onload = () => {
        if (studioLoaded) drawKaleidoscope(tile.getContext('2d'), 128, 128,
          image, preset.N, ...preset.seeds[0], 1.35);
      };
      image.src = 'previews/' + preset.id + (preset.vector ? '.png' : '.jpg');
    }
    button.onclick = () => {
      if (index === state.selected && !state.customTexture) return;
      if (state.customTexture && index === state.selected) {
        state.customTexture = null;
        discard(index);
      }
      choose(index);
      select();
    };
    return button;
  });
  function select() {
    buttons[state.selected].scrollIntoView({inline:'center', block:'nearest'});
    paintHome();
  }
  select();
  setupEditor(rail, select);
  $('android-start').addEventListener('click', startAmbient);
}

function setupEditor(rail, select) {
  sync();
  const editor = $('editor'), sheet = $('sheet'), art = $('editor-art');
  const tabs = ['style', 'motion', 'display', 'advanced'];
  let adaptMotion;
  let tab = '', frame = null, lastDraw = 0;
  const rows = {
    motion: ['n','speed'],
    display: ['battery-toggle','clock-toggle'],
    advanced: ['inspector-toggle','x','y','theta']
  };
  for (const [name, ids] of Object.entries(rows)) {
    for (const id of ids) $('panel-' + name).append($('row-' + id));
  }
  $('source-slot').append(dom.source);
  function render() {
    if (!tab) return;
    resizeArt(art,desiredSize());
    $('row-inspector-toggle').hidden = !!activeRings();
    const inspect = !activeRings() && tab === 'advanced' && dom['inspector-toggle'].checked;
    $('source-slot').hidden = $('result-label').hidden = !inspect;
    if (tab === 'style') {
      $('style-name').textContent = state.customTexture ? 'Custom texture' : presets[state.selected].name;
      $('seed-number').textContent = (state.seed + 1) + ' / 5';
    }
    [state.x, state.y, state.theta] = state.target;
    syncMotion();
    if (inspect) drawSource();
    drawCurrent(art.getContext('2d'),art.width,art.height,state.textures[state.selected],state.N,...state.target);
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    if (tab === 'motion' && state.speed > 0) {
      state.last = performance.now();
      adaptMotion = governor(state.quality, displayLimit(), state.last);
      frame = requestAnimationFrame(animate);
    }
  }
  function animate(now) {
    if (now - lastDraw >= 33) {
      lastDraw = now;
      resizeArt(art,adaptMotion(now));
      advanceMotion(now);
      drawCurrent(art.getContext('2d'),art.width,art.height,state.textures[state.selected],state.N,state.x,state.y,state.theta);
    }
    frame = requestAnimationFrame(animate);
  }
  if (window.AODNative?.chargingEnabled) {
    const monitor = $('charging-toggle');
    $('charging-row').hidden = false;
    window.refreshChargingMonitor = () => { monitor.checked = window.AODNative.chargingEnabled(); };
    window.refreshChargingMonitor();
    monitor.onchange = () => window.AODNative.setChargingEnabled(monitor.checked);
  }
  const quality = $('quality');
  quality.value = state.quality;
  quality.onchange = () => {
    state.quality = quality.value;
    if (pending) {
      imageState[pending.index]='idle';
      pending.image.removeAttribute?.('src');
      pending = null;
    }
    saveVisualState();
    for (const index of cache) discard(index);
    if (state.customTexture) receiveCustomTexture(state.customTexture,false);
    else loadPresetImage(state.selected);
    render();
  };
  function sampleDisplay() {
    $('layout-preview').setAttribute('data-layout', state.layout);
    for (const id of layouts) {
      $('layout-' + id).setAttribute('aria-pressed', String(id === state.layout));
    }
    updateClock();
    $('sample-clock').textContent = dom.clock.textContent;
    $('sample-date').textContent = dom.date.textContent;
    displayBattery($('sample-battery'));
  }
  for (const id of layouts) {
    $('layout-' + id).onclick = () => {
      state.layout = id;
      saveVisualState();
      sampleDisplay();
    };
  }
  for (const id of ['battery-toggle','clock-toggle']) {
    dom[id].addEventListener('change', sampleDisplay);
  }
  function show(name) {
    if (name === 'display') sampleDisplay();
    else $('layout-preview').removeAttribute('data-layout');
    tab = name;
    for (const id of tabs) {
      $('tab-' + id).setAttribute('aria-pressed',String(id === name));
      $('panel-' + id).hidden = id !== name;
    }
    $('editor-body').scrollTop = 0;
    if (name === 'style') rail.children[state.selected].scrollIntoView({inline:'center',block:'nearest'});
    render();
  }
  for (const name of tabs) $('tab-' + name).onclick = () => show(name);
  function expand(value) {
    sheet.classList.toggle('expanded', value);
    $('sheet-handle').setAttribute('aria-expanded', String(value));
    $('sheet-handle').setAttribute('aria-label', value ? 'Collapse controls' : 'Expand controls');
  }
  const handle = $('sheet-handle');
  let startY, dragged;
  handle.onpointerdown = e => {
    startY = e.clientY;
    dragged = false;
    handle.setPointerCapture(e.pointerId);
  };
  handle.onpointerup = e => {
    dragged = Math.abs(startY - e.clientY) > 12;
    if (dragged) expand(startY > e.clientY);
  };
  handle.onclick = e => {
    if (!dragged || !e.detail) expand(!sheet.classList.contains('expanded'));
  };
  $('config-toggle').addEventListener('click', () => {
    document.body.classList.add('configuration-open');
    editor.hidden = false;
    $('rail-slot').append(rail);
    window.AODNative?.setEditing?.(true);
    expand(false);
    show('style');
  });
  window.closeEditor = () => {
    if (!tab) return;
    tab = '';
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    editor.hidden = true;
    document.body.classList.remove('configuration-open');
    $('android-home').insertBefore(rail, $('android-start'));
    window.AODNative?.setEditing?.(false);
    select();
  };
  $('editor-back').onclick = window.closeEditor;
  $('editor-play').onclick = startAmbient;
  $('import-texture').onclick = () => window.AODNative?.pickTexture ? window.AODNative.pickTexture() : dom.upload.click();
  for (const [id, delta] of [['previous-seed',-1],['next-seed',1]]) {
    $(id).onclick = () => {
      const seeds = presets[state.selected].seeds;
      state.seed = (state.seed + delta + seeds.length) % seeds.length;
      setTarget(...seeds[state.seed], false);
      saveVisualState();
      render();
    };
  }
  for (const id of ['n','speed','x','y','theta']) dom[id].addEventListener('input', render);
  dom['inspector-toggle'].onchange = render;
  dom.source.addEventListener('pointerdown',render);
  dom.source.addEventListener('pointermove',() => { if (state.dragging) render(); });
  dom.source.onpointerup = dom.source.onpointercancel = () => {
    state.dragging = false;
    saveVisualState();
  };
  dom.source.addEventListener('wheel', () => {render();saveVisualState();});
  refreshEditor = render;
}

if (isAndroidApp) {
  document.body.classList.add('android-app');
  dom.inspector.hidden = true;
  dom.speed.value = state.speed;
  if (ambientDom.root.hidden) {
    setupHome();
    saveVisualState();
  }
}

// The Android home screen is static. Preview and Dream own their frame loop.
if (!isAndroidApp && ambientDom.root.hidden) {
  updateClock();
  setInterval(updateClock, 1000);
  requestAnimationFrame(loop);
}
