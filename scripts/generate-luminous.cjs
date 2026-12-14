// Offline asset build only. Install @resvg/resvg-js for the small PNG previews.
const {Resvg} = require('@resvg/resvg-js');
const {writeFileSync} = require('node:fs');
const {resolve} = require('node:path');
const root = resolve(__dirname, '../app/src/main/assets/www');
const colors = [
  '170846 7635ff 00ffd5 64f9ff', '050d54 154bff 03d6ff cfffff',
  '480414 d81104 ff8000 fff693', '290435 a507c6 ff258f ffb9eb',
  '022c32 008b77 47ffd6 ffe287', '140854 6244ed 38ecff ffa6fa',
  '041a41 1777c7 87e7ff ffffff'
];
for (const [k,palette] of colors.entries()) {
  const id='HIJKLMN'[k];
  const [dark,mid,light,edge]=palette.split(' ').map(c=>'#'+c);
  let seed=724+k;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const stops=cs=>cs.map((color,i)=>`<stop offset="${i/(cs.length-1)}" stop-color="${color}"/>`).join('');
  let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="2016" height="4032" viewBox="0 0 504 1008">
<defs>
<linearGradient id="silk" x2="100%" y2="30%">${stops([dark,mid,light,edge,mid,dark])}</linearGradient>
<linearGradient id="fire" x2="15%" y2="100%">${stops([edge,light,mid,dark,light])}</linearGradient>
<radialGradient id="glow"><stop stop-color="white"/><stop offset=".16" stop-color="${edge}"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient>
<radialGradient id="base">${stops([mid,dark,'#01010a'])}</radialGradient>
</defs><rect width="504" height="1008" fill="url(#base)"/>`;
  function path(d,fill,stroke,width,opacity=1) {
    svg+=`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}"/>\n`;
  }
  function group(x,y,a,fn) {
    svg+=`<g transform="translate(${x} ${y}) rotate(${a})">`;
    fn();svg+='</g>';
  }
  for(let y=-60;y<1120;y+=100) for(let x=-70;x<630;x+=104) {
    const i=Math.round(y/100)+Math.round(x/104);
    group(x+(i%2)*16,y,Math.round(random()*65)-32,()=>{
      switch(k) {
        case 0:
          path('M-94 80 Q-30 -50 75 -86 Q-4 -32 -32 83Z','url(#silk)',edge,.5,.7);
          for(let n=0;n<13;n++) path(`M-86 ${65+n*4} Q${-35+n*5} -85 88 -68`,'none',n%4?light:edge,.65,.65);
          break;
        case 1:
          for(let n=0;n<5;n++) group(0,0,72*n,()=>{
            path('M0 0L-26 -48 6 -91 28 -36Z','url(#fire)',light,.6,.86);
            path('M0 0L6 -91 19 -39Z','url(#silk)',edge,.5,.84);
          });
          break;
        case 2:
          for(let n=0;n<29;n++) path(`M-66 84 C${-80+n*6} -80 15 ${90-n*4} 72 -89`,'none',n%6?'url(#silk)':edge,n%5?.8:2,.9);
          break;
        case 3:
          for(let n=0;n<7;n++) group(0,0,n*51,()=>{
            path('M0 0 Q-37 -32 0 -83 Q39 -36 0 0','url(#fire)',edge,1,.83);
            path('M0 -5 Q-18 -25 0 -60 Q20 -27 0 -5','url(#silk)',light,.8);
          });
          break;
        case 4:
          path('M0 -92L65 0 0 92 -65 0Z','url(#silk)',edge,1.6,.65);
          for(let n=0;n<4;n++) group(0,0,n*90,()=>{
            path('M0 0 C-62 -34 0 -52 0 -87 C0 -42 48 -29 0 0Z',dark,edge,1.3);
            path('M0 -7 C-40 -29 5 -46 0 -62 Q29 -21 0 -7','url(#fire)',light,1);
          });
          break;
        case 5:
          path('M-74 -42L27 -89 86 18 12 64 -67 43Z','url(#silk)',edge,.9,.6);
          path('M-74 -42L86 18 12 64 27 -89 -67 43Z','url(#fire)',light,1,.7);
          path('M-68 44L13 65 86 18','none',edge,2);
          break;
        case 6:
          for(let n=0;n<6;n++) group(0,0,n*60,()=>{
            path('M0 0L-6 -29 0 -84 6 -29Z','url(#fire)',light,.6);
            for(let j=12;j<60;j+=8) path(`M-16 ${-j-16}L0 -${j} 16 ${-j-16}`,'none',edge,1.3);
          });
      }
    });
  }
  for(let i=0;i<480;i++){
    const x=Math.floor(random()*504),y=Math.floor(random()*1008),r=1+Math.floor(random()**4*15);
    svg+=`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#glow)"/>`;
  }
  svg+='</svg>';
  writeFileSync(root+'/assets/'+id+'.svg',svg);
  const preview=new Resvg(svg,{fitTo:{mode:'width',value:256}}).render();
  writeFileSync(root+'/previews/'+id+'.png',preview.asPng());
}
