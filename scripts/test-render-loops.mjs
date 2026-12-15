import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../app/src/main/assets/www/app.js', import.meta.url), 'utf8');

function launch(search, bundle = source, saved, pixels=512) {
  let writes = 0;
  const frames = [];
  const images = [];
  const storage = new Map();
  if (saved) storage.set('aod-kaleidoscope-state-v1', JSON.stringify(saved));
  const nodes = new Map();
  const draws = [];
  const dots = [];
  function node(id) {
    const context = new Proxy({}, {
      get: (_, key) => key === 'createRadialGradient' ? () => ({addColorStop(){}})
        : (x,y,r) => {
          if (key === 'drawImage') draws.push(id);
          if (key === 'arc' && id === 'ambient-canvas') dots.push([x,y,r]);
        }
    });
    return {
      set textContent(text) { writes++; this.text = String(text); },
      get textContent() { return this.text; },
      scrollIntoView(){}, removeAttribute(key){ delete this[key]; }, setAttribute(key,value){ this[key]=value; }, hidden: true, style: {setProperty(){}}, classList: {add(){}, remove(){}, toggle(){}},
      getContext: () => context, children: [],
      addEventListener(type, fn) { this[type] = fn; },
      insertBefore(item) { this.children.push(item); },
      append(...items) { this.children.push(...items); },
      querySelectorAll(selector) {
        return selector === 'canvas' ? this.children.map(button => button.children[0]) : this.children;
      }
    };
  }
  function get(id) {
    if (!nodes.has(id)) nodes.set(id, node(id));
    return nodes.get(id);
  }
  const api = {};
  runInNewContext(bundle + (bundle === source ? '\nObject.assign(api,{governor,cache,imageState,presets,state,resizeArt});' : ''), {
    api,
    document: {body: node(), getElementById: get, createElement: node, createTextNode: String},
    location: {search}, URLSearchParams, Image: class { constructor(){ images.push(this); } },
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) }, performance: {now: () => 0},
    window: {innerWidth:pixels, innerHeight:2400, devicePixelRatio:1, addEventListener(){}}, setInterval(){},
    requestAnimationFrame: fn => {frames.push(fn); return fn;},
    cancelAnimationFrame: fn => frames.splice(frames.indexOf(fn),1)
  });
  return {api, frames, dots, draws, get, images, storage, writes: () => writes};
}

const home = launch('?platform=android');
assert.equal(home.frames.length, 0);
const tiles = home.get('home-presets').children;
assert.equal(tiles.length, 25);
assert.equal(tiles[1]['aria-pressed'], 'true');
tiles[5].onclick();
assert.equal(home.get('home-name').textContent, 'Coral and indigo threads');
assert.equal(home.get('home-slices').textContent, '14 slices');
assert.equal(tiles[5]['aria-pressed'], 'true');
assert.equal(tiles[1]['aria-pressed'], 'false');
assert.equal(JSON.parse(home.storage.get('aod-kaleidoscope-state-v1')).selected, 5);
const beforeLoad = home.draws.filter(id => id === 'home-preview').length;
home.images[0].onload();
assert.equal(home.draws.filter(id => id === 'home-preview').length, beforeLoad);
home.images.at(-1).onload();
assert.equal(home.draws.filter(id => id === 'home-preview').length, 12 + 14 + 14);
assert.equal(home.frames.length, 0);
home.get('config-toggle').click();
assert.equal(home.frames.length, 0);
assert.equal(home.get('style-name').textContent, 'Coral and indigo threads');
home.get('next-seed').onclick();
assert.equal(home.get('seed-number').textContent, '2 / 5');
home.get('tab-motion').onclick();
home.frames.shift()(300);
assert.ok(home.draws.includes('editor-art'));
assert.equal(home.frames.length, 1);
home.get('tab-advanced').onclick();
assert.equal(home.frames.length, 0);
home.get('inspector-toggle').checked = true;
home.get('inspector-toggle').onchange();
assert.ok(home.draws.includes('source'));
home.get('x').oninput({target:{value:'316'}});
home.get('x').change();
assert.equal(JSON.parse(home.storage.get('aod-kaleidoscope-state-v1')).target[0],316);
home.get('tab-display').onclick();
assert.ok(home.get('source-slot').hidden);
home.get('tab-motion').onclick();
home.get('editor-back').onclick();
assert.equal(home.frames.length, 0);
assert.ok(home.get('editor').hidden);
home.get('config-toggle').click();
assert.equal(home.get('seed-number').textContent, '2 / 5');

const selector = launch('?platform=android');
selector.get('config-toggle').click();
selector.get('tab-display').onclick();
assert.equal(selector.get('layout-orbital')['aria-pressed'], 'true');
for (const layout of ['bloom', 'infinite', 'orbital']) {
  selector.get('layout-' + layout).onclick();
  assert.equal(selector.get('layout-preview')['data-layout'], layout);
  assert.equal(selector.frames.length, 0);
  const saved = JSON.parse(selector.storage.get('aod-kaleidoscope-state-v1'));
  assert.equal(saved.layout, layout);
  for (const mode of ['ambient','dream']) {
    const page = launch('?platform=android&mode=' + mode, source, saved);
    assert.equal(page.get('ambient')['data-layout'], layout);
    assert.equal(page.frames.length, 1);
    assert.equal(page.get('ambient-canvas').width, 512);
  }
}
for (const saved of [{selected: 2}, {layout:'unknown'}]) {
  const page = launch('?platform=android&mode=dream', source, saved);
  assert.equal(page.get('ambient')['data-layout'], 'orbital');
}

for (const mode of ['ambient', 'dream']) {
  const {frames, draws} = launch('?platform=android&mode=' + mode);
  assert.equal(frames.length, 1);
  frames.shift()(300);
  assert.deepEqual([...new Set(draws)], ['ambient-canvas']);
  const count = draws.length;
  frames.shift()(316);
  assert.equal(draws.length, count);
  frames.shift()(334);
  assert.equal(draws.length, count * 2);
  assert.equal(frames.length, 1);
}

const web = launch('');
web.frames.shift()(300);
assert.ok(web.draws.includes('aod'));

// Compare steady-state work, excluding initial page construction.
function workload(bundle, mode) {
  const page = launch('?platform=android&mode=' + mode, bundle);
  if (mode === 'studio') page.get('config-toggle').click();
  page.draws.length = 0;
  const start = page.writes();
  for (let i = 1; i <= 600; i++) {
    for (const draw of page.frames.splice(0)) draw(i * 1000 / 60);
  }
  return {
    mode,
    thumbnailSlices: page.draws.filter(id => id === 'canvas').length,
    ambientSlices: page.draws.filter(id => id === 'ambient-canvas').length,
    textWrites: page.writes() - start
  };
}

for (const mode of ['home', 'studio', 'ambient', 'dream']) {
  const current = workload(source, mode);
  if (mode !== 'studio') {
    assert.equal(current.thumbnailSlices, 0);
    assert.equal(current.textWrites, 0);
  }
  if (process.argv[2]) {
    const previous = workload(readFileSync(process.argv[2], 'utf8'), mode);
    console.table({previous, current});
    assert.equal(current.ambientSlices, previous.ambientSlices);
    assert.ok(current.textWrites < previous.textWrites);
  }
}

const hd = launch('?platform=android', source, {selected:4,seed:0,target:[252,304,53]},1440);
assert.equal(hd.get('home-preview').width,1080);
assert.equal(hd.api.state.quality,'auto');
assert.equal(hd.api.state.selected,4);
const step = hd.api.governor('auto',1440,0);
let timestamp=0;
function interval(rate,windows=1) {
  let size;
  for(let i=0;i<windows;i++) {
    for(let j=1;j<=rate*5;j++) size=step(timestamp + j*1000/rate);
    timestamp+=5000;
  }
  return size;
}
assert.equal(interval(26,2),1080);
assert.equal(interval(26),768);
assert.equal(interval(26,5),768);
assert.equal(interval(26),512);
assert.equal(interval(30,5),512);
assert.equal(interval(30),768);
assert.equal(interval(30,12),1440);
assert.equal(interval(30,6),1440);
for (const [quality,expected] of [['auto',1080],['standard',512],['hd',1080],['ultra',1440]]) {
  const page=launch('?platform=android&mode=ambient',source,{quality},1440);
  assert.equal(page.get('ambient-canvas').width,expected);
  assert.equal(page.frames.length,1);
}
assert.equal(launch('?platform=android&mode=dream',source,{quality:'ultra'},820).get('ambient-canvas').width,768);
const rail=hd.get('home-presets').children;
for(let index=7;index<21;index++){
  const preset=hd.api.presets[index];
  assert.equal(preset.seeds.length,5);
  assert.match(readFileSync(new URL('../app/src/main/assets/www/assets/'+preset.id+'.svg',import.meta.url),'utf8'),/^<svg/);
  rail[index].onclick();
  const img=hd.images.at(-1);
  assert.equal(img.src,'assets/'+preset.id+'.svg');
  const width = index < 14 ? 2016 : 1440;
  img.naturalWidth=width;
  img.naturalHeight=width*2;
  assert.ok(readFileSync(new URL('../app/src/main/assets/www/previews/'+preset.id+'.png',import.meta.url)).length);
  img.onload();
  assert.ok(hd.api.cache.size<=2);
  assert.equal(hd.api.state.textures[index].width,width);
}
assert.equal(hd.api.imageState[7],'idle');
const cached = hd.api.state.textures[19];
const requests = hd.images.length;
rail[19].onclick();
assert.equal(hd.images.length,requests);
assert.equal(hd.api.state.textures[19],cached);

// Once baked, neither the output governor nor the frame loop reloads a vector.
for (let selected=14; selected<21; selected++) {
  for (const mode of ['ambient','dream']) {
    const page=launch('?platform=android&mode='+mode,source,{selected,quality:'auto'},1440);
    const img=page.images.at(-1);
    assert.equal(img.src,'assets/'+page.api.presets[selected].id+'.svg');
    img.naturalWidth=1440;
    img.naturalHeight=2880;
    page.draws.length=0;
    img.onload();
    assert.deepEqual(page.draws,['canvas']);
    const texture=page.api.state.textures[selected];
    const count=page.images.length;
    for(let frame=1;frame<=400;frame++) page.frames.shift()(frame*40);
    assert.equal(page.get('ambient-canvas').width,768);
    assert.equal(page.images.length,count);
    assert.equal(page.api.state.textures[selected],texture);
    assert.equal(page.draws.filter(id=>id==='canvas').length,1);
  }
}
hd.get('config-toggle').click();
hd.get('quality').value='standard';
hd.get('quality').onchange();
assert.equal(hd.get('editor-art').width,512);
assert.equal(JSON.parse(hd.storage.get('aod-kaleidoscope-state-v1')).quality,'standard');
const broken={getContext(){return null;}};
hd.api.resizeArt(broken,1080);
assert.equal(broken.width,512);

// Every saved preset and seed remains usable across the three ambient layouts.
for (const [selected,preset] of hd.api.presets.entries()) {
  for (const [seed,target] of preset.seeds.entries()) {
    for (const layout of ['orbital','bloom','infinite']) {
      const page = launch('?platform=android&mode=ambient',source,
        {layout,selected,seed,target,N:preset.N,speed:1,quality:'hd'},1080);
      assert.equal(page.api.state.selected,selected);
      assert.deepEqual(Array.from(page.api.state.target),Array.from(target));
      assert.equal(page.get('ambient')['data-layout'],layout);
      page.frames.shift()(50);
      assert.equal(page.draws.length,preset.dots ? 0 : preset.N);
      if (preset.dots) {
        assert.equal(page.dots.length,preset.N*preset.dots);
        assert.ok(page.dots.every(([x,y,r])=>Number.isFinite(x+y+r) && r>0));
      }
      assert.equal(page.frames.length,1);
    }
  }
}
const custom = launch('?platform=android', source,
  {customTexture:'file:///files/custom-texture',selected:2,quality:'hd'},1080);
const customImage = custom.images.find(img=>img.src==='file:///files/custom-texture');
customImage.naturalWidth=1200;
customImage.naturalHeight=2400;
customImage.onload();
assert.equal(custom.api.state.textures[2].width,1200);
assert.equal(custom.get('home-name').textContent,'Custom texture');
custom.get('home-presets').children[7].onclick();
assert.equal(custom.api.state.customTexture,null);
assert.equal(custom.api.cache.has(2),false);

// A whole-pixel WebView viewport can round the hardware width down slightly.
assert.equal(launch('?platform=android&mode=dream', source, {quality:'hd'},1079).get('ambient-canvas').width,1080);
const savedCustom = launch('?platform=android&mode=ambient',source,
  {selected:3,seed:2,N:12,target:[265,601,172],customTexture:'file:///files/custom-texture',quality:'standard'},1440);
assert.equal(savedCustom.get('ambient-canvas').width,512);
assert.equal(savedCustom.api.state.seed,2);
assert.deepEqual([...savedCustom.api.state.target],[265,601,172]);

const dreamAuto = launch('?platform=android&mode=dream&dreamQuality=auto',source,
  {quality:'standard',selected:16,layout:'infinite'},1080);
assert.equal(dreamAuto.api.state.quality,'auto');
assert.equal(dreamAuto.get('ambient-canvas').width,1080);
assert.equal(dreamAuto.api.state.selected,16);
assert.equal(JSON.parse(dreamAuto.storage.get('aod-kaleidoscope-state-v1')).quality,'standard');

// Procedural presets have no backing asset. They use the same pacing and
// speed control in both the activity and Android's screen saver.
for (const [offset,count] of [390,392,640,504].entries()) {
  const selected=21+offset;
  const picker=launch('?platform=android');
  const requests=picker.images.length;
  picker.get('home-presets').children[selected].onclick();
  assert.equal(picker.images.length,requests);
  assert.equal(picker.frames.length,0);
  assert.equal(picker.get('count-label').textContent,'Concentric rings');
  picker.get('home-presets').children[1].onclick();
  assert.equal(picker.get('count-label').textContent,'Mirror symmetry slices');
  for (const mode of ['ambient','dream']) {
    for (const speed of [0,1]) {
      const page=launch('?platform=android&mode='+mode,source,{selected,speed},1080);
      page.frames.shift()(50);
      assert.equal(page.dots.length,count);
      const first=page.dots.splice(0);
      page.frames.shift()(66);
      assert.equal(page.dots.length,0);
      page.frames.shift()(100);
      assert.equal(page.dots.length,count);
      if (speed) assert.notDeepEqual(page.dots,first);
      else assert.deepEqual(page.dots,first);
      assert.equal(page.api.cache.size,0);
    }
  }
}
