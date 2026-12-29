import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const manifest = JSON.parse(fs.readFileSync('public/_img/manifest.json','utf8'));
function attrs(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
}
// Every configured hero/cover source in the public content collection has
// actual source dimensions in the generated manifest.
const expected = new Map();
for(const dir of ['src/content/posts','src/content/pages','src/content/product-categories']) {
  for(const filename of fs.readdirSync(dir).filter(f=>/\.mdx?$/.test(f))) {
    const raw=fs.readFileSync(path.join(dir,filename),'utf8');
    const src=raw.match(/^(?:cover|heroImage):\s*['"]?([^'"\n]+)['"]?/m)?.[1];
    if(!src) continue;
    const e=manifest[src]??manifest[decodeURI(src)];
    assert(e?.w>0 && e?.h>0,filename+': missing actual source dimensions '+src);
    expected.set(filename,{src,w:e.w,h:e.h});
  }
}
const rows=[];
for(const file of fs.readdirSync('dist',{recursive:true}).filter(f=>f.endsWith('index.html'))) {
  const html=fs.readFileSync(path.join('dist',file),'utf8');
  for(const match of html.matchAll(/(<div[^>]*class="rvhg-hero-media[^"]*"[^>]*>)\s*(<img[^>]*>)/g)){
    const div=attrs(match[1]),img=attrs(match[2]);
    const e=manifest[img.src]??manifest[decodeURI(img.src)];
    assert(e?.w>0 && e?.h>0,file);
    assert.equal(Number(div['data-source-width']),e.w,file);
    assert.equal(Number(div['data-source-height']),e.h,file);
    assert.equal(Number(img.width),e.w,file);
    assert.equal(Number(img.height),e.h,file);
    const cap=Number(div.style.match(/--hero-max:(\d+)px/)?.[1]);
    assert(cap>0 && cap<=e.w && cap<=1200,file+': native width cap');
    assert(cap*e.h/e.w<=1000.1,file+': height cap');
    assert(img.sizes?.endsWith(cap+'px'),file+': sizes matches cap');
    if(e.w<640)assert(div.class.includes('rvhg-hero-media--small'),file+': compact thumbnail');
    if(img.srcset)for(const candidate of img.srcset.split(', ')){
      const w=Number(candidate.match(/ (\d+)w$/)?.[1]);
      assert(w>0&&w<=e.w,file+': source variant must never upscale');
    }
    rows.push({route:'/'+file.replace(/index\.html$/,''),image:img.src,source:e.w+'×'+e.h,cap,compact:e.w<640});
  }
}
assert.equal(rows.length,expected.size,'all configured hero/cover sources rendered with native constraints');
const b2b=rows.find(r=>r.route==='/gio-qua-tet-doanh-nghiep/');
assert(b2b?.image==='/images/legacy/hero-home.jpg','B2B real brand asset rather than 300px thumbnail');
assert.equal(b2b.source,'1672×941');
assert(b2b.cap>=1000);
for(const route of ['banh-dau-tra-xanh-170g','banh-dau-sau-rieng-170g']){
 const html=fs.readFileSync('dist/'+route+'/index.html','utf8');
 const picture=[...html.matchAll(/<img[^>]*>/g)].map(m=>attrs(m[0])).find(i=>/170.*300x300/i.test(i.src??''));
 assert(picture&&Number(picture.width)===300&&Number(picture.height)===300,route+' 300px packshot stays native');
}
if(process.env.RVHG_IMAGE_REPORT)fs.writeFileSync(process.env.RVHG_IMAGE_REPORT,JSON.stringify(rows,null,2));
console.log(`SEO P2 image check PASS — ${rows.length}/${expected.size} heroes have actual source dimensions/cap, ${rows.filter(r=>r.compact).length} compact editorial thumbnails, B2B authentic existing brand image 1672×941, no upsampling in hero srcsets, 2 SKU packshots native.`);
