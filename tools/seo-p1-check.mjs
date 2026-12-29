import assert from 'node:assert/strict';
import fs from 'node:fs';
const body = (slug) => fs.readFileSync('dist/' + slug + 'index.html', 'utf8');
const hub = body('danh-muc-san-pham/banh-dau-xanh-thuong-hang/');
const sitemap = fs.readFileSync('dist/sitemap-0.xml','utf8');
const redirects = fs.readFileSync('dist/_redirects','utf8');
const cases = [
  ['banh-dau-tra-xanh-170g','Bánh đậu trà xanh 170g','tx170-WEB-300x300.jpg'],
  ['banh-dau-sau-rieng-170g','Bánh đậu sầu riêng 170g','sr170-web-300x300.jpg']
];
for (const [slug,name,img] of cases) {
  const html = body(slug+'/');
  assert(html.includes('<title>'+name+' | Rồng Vàng Hoàng Gia</title>'));
  assert(html.includes('rel="canonical" href="https://rongvanghoanggia.com/'+slug+'/"'));
  assert.equal([...html.matchAll(/<h1(?:\s|>)/g)].length,1);
  assert(html.match(new RegExp('<h1[^>]*>'+name+'</h1>')));
  assert(html.includes(img));
  assert(html.includes('href="/diem-ban-rong-vang-hoang-gia/"'));
  assert(html.includes('href="/danh-muc-san-pham/banh-dau-xanh-thuong-hang/"'));
  assert(hub.includes('href="/'+slug+'/"'));
  assert(sitemap.includes('https://rongvanghoanggia.com/'+slug+'/'));
  for (const suffix of ['','/']) assert(redirects.includes('/san-pham/'+slug+suffix+' /'+slug+'/ 308'));
  assert(!/"@type"\s*:\s*"Product"/.test(html));
  const article=html.match(/<article[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert(article);
  assert(!/GTIN|giá bán|còn hàng|OCOP|ít đường|matcha|thịt quả/i.test(article));
}
const storySlug='cau-chuyen-san-pham-rong-vang-hoang-gia-2/';
const story=body(storySlug);
assert(story.includes('rel="canonical" href="https://rongvanghoanggia.com/'+storySlug+'"'));
assert(story.includes('Câu chuyện bánh đậu xanh Xứ Đông: 30 năm gìn giữ vị quê hương'));
assert(story.includes('Câu chuyện bánh đậu xanh tiến vua – 30 năm Rồng Vàng Hoàng Gia'));
assert(story.includes('chưa đến 10 ngày'));
assert(story.includes('Bước ngoặt ở tuổi 38'));
assert(story.includes('Thẩm phán Tòa án Nhân dân tỉnh Hải Dương'));
assert(story.includes('Phải có một cái tên gánh lấy trách nhiệm'));
assert(story.includes('không phải công bố hạn sử dụng'));
assert(!story.includes('cau-chuyen-khai-dinh-1918.jpg'));
assert(story.includes('1997–2027'));
assert(story.includes('mốc pháp nhân'));
assert(story.includes('chưa xác định thời điểm chụp'));
assert(story.includes('Không gian trưng bày các dòng bánh đậu xanh'));
assert(!story.includes('đầu tiên, duy nhất'));
assert(body('').includes('href="/'+storySlug+'"'));
assert(sitemap.includes('https://rongvanghoanggia.com/'+storySlug));
console.log('SEO P1 OK: 2 SKU intros (name, weight, official image, canonical, CTA, no Product/unsupported claims), 4 old-path variants, category backlinks, sitemap, anniversary story existing canonical & homepage link.');
