// Run with Node and @resvg/resvg-js 2.6.2 to regenerate the launcher and store artwork.
const {mkdirSync,writeFileSync}=require('node:fs');
const path=require('node:path');
const {Resvg}=require('@resvg/resvg-js');
const write=(file,data)=>{
  const target=path.resolve(__dirname,'..',file);
  mkdirSync(path.dirname(target),{recursive:true});
  writeFileSync(target,data);
};
const res='app/src/main/res/';
const ns='xmlns:android="http://schemas.android.com/apk/res/android"';
const bg='#090D24';
const hues=[
  ['#B8FEFF','#31EEFF','#008CFB','#2551CA'],
  ['#E1DEFF','#AD96FF','#6948FF','#4532B9'],
  ['#FFE5FB','#FF87D8','#E92CA9','#9022B6'],
  ['#FFEBCB','#FFBE66','#FF605D','#DC246A'],
  ['#FFE5FB','#FF87D8','#E92CA9','#9022B6'],
  ['#E1DEFF','#AD96FF','#6948FF','#4532B9'],
  ['#C1EBFF','#62CFFF','#3475FF','#3937DA'],
  ['#BEFFFA','#2EFADA','#00A8CE','#1554CF']
];
const facets=[],mono=[];
function polygon(turn,points){
  const a=turn*Math.PI/4;
  return 'M'+points.map(([x,y])=>[54+x*Math.cos(a)-y*Math.sin(a),54+x*Math.sin(a)+y*Math.cos(a)].map(n=>+n.toFixed(2)).join(',')).join('L')+'Z';
}
hues.forEach(([light,bright,mid,dark],i)=>{
  const tip=[0,-31], left=[-5.6,-15], right=[5.6,-15], ridge=[0,-10],root=[0,-6.3];
  const add=(color,...points)=>facets.push([color,polygon(i,points)]);
  add(mid,tip,left,root,right);
  add(bright,tip,left,ridge);
  add(light,tip,[-1.2,-16],ridge);
  add(dark,right,root,ridge);
  add(light,left,ridge,root);
  const ray=[[0,-23],[-1.65,-19],[0,-16],[1.65,-19]];
  facets.push([bright,polygon(i+.5,ray)]);
  mono.push(['#FFFFFF',polygon(i,[tip,left,root,right])],['#FFFFFF',polygon(i+.5,ray)]);
});
const gem=['#FFFFFF',polygon(0,[[0,-5],[1.6,-1.6],[5,0],[1.6,1.6],[0,5],[-1.6,1.6],[-5,0],[-1.6,-1.6]])];
facets.push(gem);
mono.push(gem);
function vector(name,paths,root=res){
  write(root+'drawable/'+name+'.xml','<vector '+ns+' android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">\n'+
    paths.map(([color,d])=>'    <path android:fillColor="'+color+'" android:pathData="'+d+'"/>').join('\n')+'\n</vector>\n');
}
vector('ic_prism',facets);
vector('ic_prism_mono',mono);
write(res+'values/icon.xml','<resources><color name="icon_background">'+bg+'</color></resources>\n');
for(const api of [26,33]){
  write(res+'mipmap-anydpi-v'+api+'/ic_launcher.xml','<adaptive-icon '+ns+'>\n    <background android:drawable="@color/icon_background"/>\n    <foreground android:drawable="@drawable/ic_prism"/>\n'+
    (api===33?'    <monochrome android:drawable="@drawable/ic_prism_mono"/>\n':'')+'</adaptive-icon>\n');
}
const art=(paths,tint)=>paths.map(([c,d])=>'<path fill="'+(tint||c)+'" d="'+d+'"/>').join('');
const svg=(size,content)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="15 15 78 78">'+content+'</svg>';
const icon=(r,theme=false)=>'<rect x="15" y="15" width="78" height="78" rx="'+r+'" fill="'+(theme?'#D1E8FF':bg)+'"/>'+(theme?art(mono,'#193959'):art(facets));
const png=data=>new Resvg(data).render().asPng();
const densities={mdpi:48,hdpi:72,xhdpi:96,xxhdpi:144,xxxhdpi:192};
for(const [density,size] of Object.entries(densities)){
  write(res+'mipmap-'+density+'/ic_launcher.png',png(svg(size,icon(39))));
}
// The benchmark build overrides only the foreground and legacy launcher PNGs.
const benchRoot='app/src/benchmark/res/';
const amber=['#FFF2C2','#FFC141','#FF7224','#B93217'];
const bench=facets.map(([c,d],i)=>[c==='#FFFFFF'?c:amber[hues[Math.floor(i/6)].indexOf(c)],d]);
vector('ic_prism',bench,benchRoot);
const benchIcon=icon(39).replace(art(facets),art(bench));
for(const [density,size] of Object.entries(densities)){
  write(benchRoot+'mipmap-'+density+'/ic_launcher.png',png(svg(size,benchIcon)));
}
const master=svg(512,icon(0));
write('artwork/icons/prism.svg',master);
write('artwork/icons/play-store.png',png(master));
const board='<svg xmlns="http://www.w3.org/2000/svg" width="960" height="260"><rect width="960" height="260" fill="#22273C"/>'+
  [39,18,18,39].map((r,i)=>'<g transform="translate('+(120+i*240)+' 130) scale(2.55) translate(-54 -54)">'+(i===2?benchIcon:icon(r,i===3))+'</g>').join('')+'</svg>';
write('artwork/icons/preview.png',png(board));
