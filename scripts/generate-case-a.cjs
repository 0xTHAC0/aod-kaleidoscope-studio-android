// Deterministic vector masters. Run with Node; @resvg/resvg-js is only needed for previews.
const fs=require('node:fs'), path=require('node:path');
const out=path.resolve(__dirname,'../artwork/case-a');
fs.mkdirSync(out,{recursive:true});
const names=['Crimson Frost Flora','Origin','Deep Cobalt Nebula','Turquoise Fern Filigree','Glacial Ice Crystal','Coral and Indigo Coral-Reef','Champagne Silk Mandala'];
const palettes=[
 ['8d001e','ff1534','ff7663','ffc7c0','fff7fb'],
 ['702407','ec6c21','ffbe62','a9dcff','fffceb'],
 ['041367','0841cd','018fff','29e6ff','b5f6ff'],
 ['004e55','00afab','40f9dc','9cfbc1','d4fff7'],
 ['133657','659ec6','aaeaff','f0fbff','ffffff'],
 ['102282','456bff','f92f12','ff7956','fff0af'],
 ['994e60','f09787','ffdcab','d7b3ff','fff5dd']
];
const {sin,cos,PI,pow}=Math, r=v=>+v.toFixed(2);
let seed,svg,p;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function jitter(){return rand()*2-1}
const color=v=>typeof v==='number'?'#'+p[v]:v;
const pt=([x,y])=>r(x)+' '+r(y);
function group(name,f){svg+='<g id="'+name+'">\n';f();svg+='</g>\n'}
function line(d,c,w,a,fill='none'){
 svg+='<path d="'+d+'" fill="'+color(fill)+'" stroke="'+color(c)+'" stroke-width="'+r(w)+'" opacity="'+r(a)+'"/>\n';
}
function curve(ps){
 let d='M'+pt(ps[0]);
 for(let i=1;i<ps.length;i++){
  const a=ps[i-2]||ps[0],b=ps[i-1],c=ps[i],e=ps[i+1]||c;
  d+='C'+pt(b.map((v,j)=>v+(c[j]-a[j])/6))+' '+pt(c.map((v,j)=>v-(e[j]-b[j])/6))+' '+pt(c);
 }
 return d;
}
function sample(n,f){return Array.from({length:n+1},(_,j)=>f(j/n))}
function bead([x,y],size,c=4){
 svg+='<circle cx="'+r(x)+'" cy="'+r(y)+'" r="'+r(size*6)+'" fill="url(#halo)"/><circle cx="'+r(x)+'" cy="'+r(y)+'" r="'+r(size)+'" fill="'+color(c)+'"/>\n';
}
function light(d,c,w,a){
 for(const [m,l] of [[13,.045],[6,.1],[2.5,.26],[1,1]])line(d,c,w*m,a*l);
}
function filament(k){
 const silk=k===0, weave=k===6, hot=k===5;
 const bands=silk?[0,1,2,4]:weave?[3,1,2,4,3]:hot?[0,2,1,3]:[1,3,2,1,3];
 bands.forEach((col,b)=>group('stream-'+(b+1),()=>{
  const phase=[.4,2.5,1.6,4.4,5.4][b], freq=weave?18:hot?13:15;
  function pos(t,u,z=0){
   const a=t*freq+phase, y=t*1130-62;
   const sweep=sin(t*12.8+1.1);
   const x=252+104*sweep+sin(a)*54+cos(t*29+b)*18;
   const width=(weave?83:silk?58:33)*(cos(t*20+phase)+.24*sin(t*7));
   return [x+width*u+z*sin(a*1.3)+u*u*14*cos(31*t),y+u*27*sin(a)+z*cos(a)];
  }
  if(silk||weave){
   const strips=silk?48:16;
   for(let i=0;i<strips;i++){
    const u=i*2/strips-1;
    const shape=sample(34,t=>pos(t,u)).concat(sample(34,t=>pos(1-t,u+2/strips+.009)));
    line(curve(shape)+'Z',col,.18,silk?.19+.22*pow(cos(4*u),4):.05,'url(#g'+col+')');
   }
  }
  const count=weave?59:silk?34:31;
  for(let i=0;i<count;i++){
   const u=2*i/(count-1)-1,z=jitter()*(silk?2:weave?8:17);
   const start=(weave||silk)?0:rand()*.32,end=(weave||silk)?1:1-rand()*.32;
   const ps=sample(32,t=>pos(start+(end-start)*t,u,z));
   const d=curve(ps);
   if(i%9===0)light(d,col,1.35,.6);
   line(d,'url(#g'+col+')',weave?.6+rand()*.65:rand()*1.9+.45,.35+rand()*.6);
   if(!weave&&!silk){
    bead(ps[0],1+rand()*2);bead(ps.at(-1),rand()*2+.5);
    if(!hot)for(let j=0;j<9;j++)bead(pos(rand(),u,z),rand()**2*2+.3);
   }
  }
  if(silk)for(let j=0;j<260;j++){
   const t=rand(),u=j%2?1:-1;
   line(curve([pos(t,u),pos(t+.005,u*1.08),pos(t+rand()*.024,u*(1+rand()*.48),jitter()*6)]),col,.35+rand()*.85,.19+rand()*.42);
  }
  for(let j=0;j<6;j++){
   const u=jitter()*1.8,z=jitter()*46;
   light(curve(sample(38,t=>pos(t,u,z))),col,rand()+.4,.36);
  }
 }));
}
function petals(){
 for(let i=0;i<11;i++)group('plume-'+i,()=>{
  const y=62+i*91,x=252+sin(i*1.72)*84;
  for(let j=0;j<7;j++){
   const a=j*PI*2/7+i*.51+jitter()*.3,L=65+rand()*99,w=rand()*31+20,twist=jitter()*65;
   const pos=(t,u)=>{
    const d=L*t+u*sin(t*PI)*30+sin(12*t)*u*6;
    const v=sin(t*PI)*twist+w*u*pow(Math.max(0,sin(t*PI)),.62)*(1+.26*sin(15*t+u*3));
    return [x+d*cos(a)-v*sin(a),y+d*sin(a)+v*cos(a)];
   };
   const shape=sample(18,t=>pos(t,-1)).concat(sample(18,t=>pos(1-t,1)));
   line(curve(shape)+'Z',2,.65,.45,'url(#cloud)');
   for(let h=0;h<21;h++){
    const u=h/10-1;
    line(curve(sample(18,t=>pos(t,u))),h%9===0?3:2,.55+rand(),.1+.33*u*u);
   }
   light(curve(sample(20,t=>pos(t,.92))),j%3?2:3,1,.64);
  }
 });
}
function botanical(ice){
 for(let b=0;b<5;b++)group('frond-'+b,()=>{
  const sign=b%2?1:-1,base=1100-b*185,angle=b*2.07;
  const stem=t=>[246+sign*104*sin(angle+4.6*t)+40*cos(4*t),base-t*480];
  const d=curve(sample(28,stem));
  light(d,2,4,.65);line(d,4,1.1,.94);
  for(let i=0;i<20;i++)for(const side of [-1,1]){
   const t=i/21+.015*(side+1),[x,y]=stem(t),[nx,ny]=stem(t+.01);
   const a=Math.atan2(ny-y,nx-x)+side*(1.12-.48*t+jitter()*.12);
   const L=(55+83*sin(t*PI))*(1-.6*t)*(1+jitter()*.19);
   const pos=(u,v)=>[x+L*(cos(a)*u-sin(a)*v),y+L*(sin(a)*u+cos(a)*v)];
   if(ice){
    for(let n=0;n<5;n++){
     const len=.6+rand()*.69, tilt=jitter()*.26, m=tilt*.4;
     const root=pos(0,0),tip=pos(len,tilt),left=pos(len*.48,m-.065),right=pos(len*.57,m+.049);
     line('M'+pt(root)+'L'+pt(left)+' '+pt(tip)+' '+pt(right)+'Z',3,.75,.68,'url(#g1)');
     line('M'+pt(left)+'L'+pt(right)+' '+pt(tip)+'Z',2,.52,.54,'url(#g3)');
     line('M'+pt(root)+'L'+pt(tip),4,.85,.84);
     if(n===1)bead(tip,rand()*1.7);
    }
   }else{
    const spine=u=>pos(u,-side*.19*u*u);
    line(curve(sample(8,spine)),3,1.6,.86);
    for(let n=0;n<11;n++)for(const q of [-1,1]){
     const u=n/12, h=q*(.05+.1*sin(PI*u))*(1-.56*u),v=-side*.19*u*u;
     const tip=pos(u+.18,v+h),start=spine(u);
     const leaf='M'+pt(start)+'Q'+pt(pos(u+.02,v+h*1.15))+' '+pt(tip)+'Q'+pt(pos(u+.13,v))+' '+pt(start)+'Z';
     line(leaf,2,.44,.87,'url(#g1)');
     line('M'+pt(start)+'L'+pt(tip),3,.47,.63);
    }
    bead(spine(1),1.45,3);
   }
  }
  if(!ice){
   const [x,y]=stem(1);
   const spiral=sample(62,t=>[x+sign*48*(1-t)*sin(t*13),y-48+48*(1-t)*cos(t*13)]);
   light(curve(spiral),2,2,.92);
   spiral.forEach((point,n)=>{if(n%2===0)bead(point,1.8-n*.019,3)});
  }
 });
}
for(let k=0;k<7;k++){
 seed=3141+k*37;p=palettes[k];
 const key='A-0'+(k+1);
 svg='<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="2880" viewBox="0 0 504 1008" stroke-linecap="round" stroke-linejoin="round">\n<defs>\n';
 for(let n=0;n<5;n++){
  svg+='<linearGradient id="g'+n+'" x1="0" y1="0" x2="0.28" y2="1">';
  [0,n,n,4,n,0,n,4,n,n,0].forEach((c,j)=>svg+='<stop offset="'+j/10+'" stop-color="'+color(c)+'"/>');
  svg+='</linearGradient>\n';
 }
 svg+='<radialGradient id="halo"><stop stop-color="'+color(4)+'"/><stop offset=".23" stop-color="'+color(2)+'" stop-opacity=".5"/><stop offset="1" stop-color="'+color(2)+'" stop-opacity="0"/></radialGradient>\n';
 svg+='<radialGradient id="cloud"><stop stop-color="#000824" stop-opacity=".2"/><stop offset=".75" stop-color="#0044fb"/><stop offset="1" stop-color="#59e7ff"/></radialGradient></defs>\n<rect width="504" height="1008" fill="#000000"/>\n';
 if(k===2)petals();else if(k===3||k===4)botanical(k===4);else filament(k);
 group('dust',()=>{
  for(let i=0;i<300;i++){
   const y=rand()*1008,x=252+sin(y*.013)*84+jitter()*141;
   bead([x,y],.25+rand()**4*1.55,i%2?3:4);
  }
 });
 svg+='</svg>\n';
 const name=key+'-'+names[k].toLowerCase().replaceAll(' ','-');
 fs.writeFileSync(path.join(out,name+'.svg'),svg);
 if(process.argv.includes('--android')){
  const {Resvg}=require('@resvg/resvg-js');
  const root=path.resolve(__dirname,'../app/src/main/assets/www');
  const id='OPQRSTU'[k];
  fs.writeFileSync(path.join(root,'assets',id+'.svg'),svg);
  const preview=new Resvg(svg,{fitTo:{mode:'width',value:256}}).render();
  fs.writeFileSync(path.join(root,'previews',id+'.png'),preview.asPng());
 }
 if(process.argv.includes('--preview')){
  const {Resvg}=require('@resvg/resvg-js');
  fs.writeFileSync(path.join(out,key+'.png'),new Resvg(svg,{fitTo:{mode:'width',value:300}}).render().asPng());
 }
}
