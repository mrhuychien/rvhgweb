import fs from 'node:fs';
import assert from 'node:assert/strict';
const m=JSON.parse(fs.readFileSync('public/_img/manifest.json','utf8'));
const cards=[
 ['hop-qua-tet-banh-dau-xanh','tet-family','Bánh đậu xanh, bộ trà sứ hoa lam'],
 ['mua-banh-dau-xanh-tet','tet-buy','Ba hộp quà đỏ thắt nơ vàng'],
 ['qua-tet-2027-dat-som','tet-early','Sổ tay còn trống, bút'],
 ['cach-chon-hop-qua-tet','tet-choose','Ba kiểu hộp quà đỏ'],
 ['qua-tet-doi-tac-nuoc-ngoai','tet-overseas','Hai người trao một hộp quà đỏ']
];
for(const [slug,name,alt] of cards){
 const src='/images/editorial/'+name+'.webp';
 const e=m[src];assert.equal(e.w,1672,slug);assert.equal(e.h,941,slug);
 assert(e.v.every(w=>w<=1672),slug);assert(e.v.includes(1672),slug);assert(fs.statSync('public'+src).size<=350*1024,slug);
 const html=fs.readFileSync('dist/'+slug+'/index.html','utf8');
 assert(html.includes('src="'+src+'"'),slug);
 assert(html.includes('data-source-width="1672"'),slug);
 assert(html.includes('data-source-height="941"'),slug);
 assert(html.includes('alt="'+alt),slug);
 assert(html.includes('Ảnh minh họa tạo bằng AI; không phải hình ảnh bao bì sản phẩm thực tế.'),slug);
 assert(html.includes('rel="canonical" href="https://rongvanghoanggia.com/'+slug+'/"'),slug);
 assert(!/"@type"\s*:\s*"Product"/.test(html),slug);
}
const b2b=fs.readFileSync('dist/gio-qua-tet-doanh-nghiep/index.html','utf8');
assert(b2b.includes('src="/images/legacy/hero-home.jpg"'));
assert(b2b.includes('href="tel:0973713350"'));
console.log('SEO P3 PASS: five optimized 1672×941 AI editorial covers, each ≤350KiB, native responsive variants, alt and disclosure, correct canonical; B2B real brand artwork and contact unaffected.');
