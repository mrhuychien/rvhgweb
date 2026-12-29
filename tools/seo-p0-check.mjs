// Run after build. Uses generated HTML and a fake GA queue, never networking.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const page = (route) => fs.readFileSync(path.join('dist', route, 'index.html'), 'utf8');
const home = page('');
assert.equal([...home.matchAll(/<h1(?:\s|>)/g)].length, 1);
assert(home.match(/<h1[^>]*>Bánh đậu xanh Hải Dương/));
assert(home.includes('<title>Bánh đậu xanh Hải Dương chính hãng | Rồng Vàng Hoàng Gia</title>'));
assert(home.includes('rel="canonical" href="https://rongvanghoanggia.com/"'));
for (const route of ['danh-muc-san-pham/banh-dau-xanh-tet', 'gio-qua-tet-doanh-nghiep', 'diem-ban-rong-vang-hoang-gia']) {
  assert(home.includes('href="/' + route + '/"'));
  assert(page(route).length > 100);
}
const b2bSource = fs.readFileSync('src/content/posts/gio-qua-tet-doanh-nghiep.md', 'utf8');
const b2bContact = b2bSource.match(/Tư vấn quà Tết doanh nghiệp:[^\n]*\(tel:(\d{10})\)/)?.[1];
assert(b2bContact, 'verified B2B contact exists');
assert(page('gio-qua-tet-doanh-nghiep').includes('href="tel:' + b2bContact + '"'));
assert(!home.includes(b2bContact));
const htmlFiles = [];
function walk(directory) {
  for (const entry of fs.readdirSync(directory, {withFileTypes:true})) {
    const name=path.join(directory,entry.name);
    if (entry.isDirectory()) walk(name);
    else if (name.endsWith('.html')) htmlFiles.push(name);
  }
}
walk('dist');
assert.deepEqual(htmlFiles.filter(f=>fs.readFileSync(f,'utf8').includes(b2bContact)), ['dist/gio-qua-tet-doanh-nghiep/index.html']);
for (const route of ['botdx-carot', 'botdx-matcha', 'botdx-rauma', 'botdx-suadua', 'bdx-rauma-khongduong']) {
  const html = page(route);
  const schemas = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)].flatMap(m=>[JSON.parse(m[1])].flat());
  assert(!schemas.some(s=>s['@type']==='Product'), route + ': no unverified offers/reviews');
  assert(html.includes('href="/diem-ban-rong-vang-hoang-gia/"'), route);
  assert(!html.includes('href="https://shopee.vn/"'), route);
}
const bots = fs.readFileSync('dist/robots.txt','utf8');
assert.match(bots,/User-agent: GPTBot[\s\S]*?Disallow: \/\n/);
assert.match(bots,/User-agent: OAI-SearchBot[\s\S]*?Allow: \/\nDisallow: \/admin\//);
assert(fs.existsSync('dist/sitemap-index.xml'));
const script = [...home.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(x=>x.includes('__rvhgIntentBound'));
assert(script, 'analytics script exists');
let listener, listeners = 0;
class Element {
  constructor(href, flags={}) { this.href = href; this.flags=flags; }
  closest() { return this; }
  getAttribute(key) { return key==='href' ? this.href : this.flags[key]??null; }
}
const dataLayer = [];
const context = {
  window: {location: {origin:'https://rongvanghoanggia.com'}, dataLayer},
  dataLayer, URL, Element,
  document: {addEventListener(type, fn) {assert.equal(type,'click'); listener=fn; listeners++;}},
};
vm.runInNewContext(script, context);
vm.runInNewContext(script, context);
assert.equal(listeners,1);
for (const href of ['tel:0900000000','https://zalo.me/example','https://www.google.com/maps/search/?query=test','/diem-ban-rong-vang-hoang-gia/','/gio-qua-tet-doanh-nghiep/','/san-pham/','https://other.test/?email=not-sent']) listener({target:new Element(href)});
listener({target:new Element('/catalog.pdf', {'data-rvhg-event':'download_catalog'})});
listener({target:new Element('https://retailer.test', {'data-rvhg-event':'click_retailer'})});
assert.deepEqual(dataLayer.filter(a=>a[0]==='event').map(a=>Array.from(a)), [
  ['event','click_hotline'],['event','click_zalo'],['event','click_map'],['event','click_point_of_sale'],['event','click_b2b'],['event','download_catalog'],['event','click_retailer']
]);
console.log('SEO P0 OK: homepage title/H1/canonical, 3 hub CTAs, B2B contact scope, 6 unqualified Product objects withheld, robots/sitemap, 7 synthetic click intents (no PII; no duplicate listeners).');
