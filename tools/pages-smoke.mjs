// Run against `pnpm pages:preview` or pass the actual Pages preview URL.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const base = process.argv[2] ?? 'http://127.0.0.1:8788';
const request = (pathname, options = {}) => fetch(new URL(pathname, base), {
  redirect: 'manual', signal: AbortSignal.timeout(15_000), ...options,
});
const responseFor = async (pathname) => {
  const response = await request(pathname);
  await response.arrayBuffer();
  return response;
};
const rules = fs.readFileSync('dist/_redirects', 'utf8').split(/\r?\n/)
  .map((line) => line.trim()).filter((line) => line && !line.startsWith('#'));
for (const line of rules) {
  const [source, destination, code] = line.split(/\s+/);
  const pathname = source.replace(/:\w+/g, 'legacy-test-item');
  const response = await responseFor(pathname);
  assert.equal(response.status, Number(code), `Redirect status: ${pathname}`);
  assert.equal(new URL(response.headers.get('location'), base).pathname,
    destination.replace(/:\w+/g, 'legacy-test-item'), `Redirect destination: ${pathname}`);
}
// Exact historical aliases only: no blanket recovery of unrelated routes.
// Require one redirect to a production canonical; preview retains its noindex header.
const verifiedExactAliases = [
  ['/product/banh-dau-xanh-ca-chep-vang/', '/danh-muc-san-pham/banh-dau-xanh-tet/'],
  ['/product/banh-dau-xanh-h24-vi-truyen-thong/', '/danh-muc-san-pham/banh-dau-xanh-truyen-thong/'],
  ['/product/banh-dau-xanh-h24-vi-hat-sen/', '/danh-muc-san-pham/banh-dau-xanh-trai-cay-truyen-thong/'],
  ['/shop-online-2/', '/san-pham/'],
  ['/shop-3/', '/san-pham/'],
  ['/banh-dau-xanh-tra-xanh/', '/danh-muc-san-pham/banh-dau-xanh-thuong-hang/'],
  ['/tag/banh-dau-xanh-o-ha-noi/', '/banh-dau-xanh-o-ha-noi/'],
  ['/tag/banh-dau-xanh-hai-duong-tai-tphcm/', '/banh-dau-xanh-hai-duong-tai-tphcm-dac-san-bac-ky-lam-nuc-long-sai-thanh/'],
  ['/tag/mua-banh-dau-xanh-o-sai-gon/', '/mua-banh-dau-xanh-o-sai-gon-nhanh-chong-so-huu-san-pham-chinh-goc-doc-dao/'],
  ['/category/dac-san-mien-bac/', '/banh-dau-xanh-hai-duong-dac-san-van-hoa-noi-tieng/'],
  ['/category/banh-dau-xanh/page/2/', '/category/banh-dau-xanh/'],
  ['/tag/lam-banh-dau-xanh-hai-duong/', '/lam-banh-dau-xanh-hai-duong-cong-thuc-bi-truyen-bat-mi-boi-nghe-nhan/'],
  ['/tag/gia-1-hop-banh-dau-xanh/', '/gia-1-hop-banh-dau-xanh-la-bao-nhieu-mua-o-dau-thi-uy-tin/'],
  ['/product-category/hot/', '/danh-muc-san-pham/hot/'],
  ['/profile-rong-vang-hoang-gia/', '/gioi-thieu/'],
];
for (const [source, destination] of verifiedExactAliases) {
  for (const variant of [source, source.slice(0, -1)]) {
    const redirect = await responseFor(variant);
    assert.equal(redirect.status, 308, variant);
    assert.equal(new URL(redirect.headers.get('location'), base).pathname, destination, variant);
    const target = await request(destination);
    assert.equal(target.status, 200, destination);
    const html = await target.text();
    assert(html.includes(`<link rel="canonical" href="https://rongvanghoanggia.com${destination}"`), destination);
    assert(!/<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html),
      `Canonical destination must not opt out of indexing: ${destination}`);
  }
}
const unmappedProductPaths = [
  '/product/legacy-test-never-existed/',
  '/product/banh-dau-xanh-h24-vi-hat-sen/typo/',
  '/tag/banh-dau-xanh-o-ha-noi/typo/',
  '/category/dac-san-mien-bac/typo/',
  '/shop-3/typo/',
  '/cart-2/',
  '/profile-',
  '/bot-',
  '/cau-chuyen-san-pham-banh-dau-xanh-rong-vang-',
  '/cdn-cgi/l/email-protection',
  '/tag/banh-dau-xanh-o-ha-noi/feed/',
  '/author/user/page/2/',
  '/features/elements/',
  '/blog-masonry-sidebar/',
  '/phieu-kiem-nghiem/',
  '/wp-content/uploads/2019/10/04-TU-CONG-BO-BANH-DAU-XANH-TRAI-CAY.pdf',
  '/wp-content/uploads/2024/01/02.-Banh-dau-tra-xanh.pdf',
];
for (const pathname of unmappedProductPaths) {
  const response = await responseFor(pathname);
  assert.equal(response.status, 404, `Unverified legacy URL must remain 404: ${pathname}`);
}
console.log(`Verified exact legacy aliases: ${verifiedExactAliases.length * 2} single-hop 308 to canonical 200, ${unmappedProductPaths.length} negative 404 controls.`);

// Historical product directory is restored with substantive navigation, not a soft-404.
const hotPath = '/danh-muc-san-pham/hot/';
const hot = await request(hotPath);
assert.equal(hot.status, 200, 'Historical product directory must return 200');
const hotHtml = await hot.text();
assert(hotHtml.includes(`<link rel="canonical" href="https://rongvanghoanggia.com${hotPath}"`));
assert(hotHtml.includes('Tra cứu sản phẩm từ danh mục trước đây'));
for (const name of ['Bánh đậu xanh H15', 'Bánh đậu xanh H24 truyền thống',
  'Bánh đậu xanh hương vị cốm H24', 'Bánh đậu xanh hương vị dừa H24',
  'Bánh đậu xanh hương vị khoai môn H24', 'Bánh đậu xanh hương vị sen H24',
  'Bánh đậu xanh thượng hạng', 'Bột đậu xanh dinh dưỡng', 'Chè đậu đen cốt dừa']) {
  assert(hotHtml.includes(name), `Historic index missing label: ${name}`);
}
for (const path of ['/danh-muc-san-pham/banh-dau-xanh-truyen-thong/',
  '/danh-muc-san-pham/banh-dau-xanh-trai-cay-truyen-thong/',
  '/danh-muc-san-pham/banh-dau-xanh-thuong-hang/', '/danh-muc-san-pham/bot-dau/']) {
  assert(hotHtml.includes(`href="${path}"`), path);
  assert.equal((await responseFor(path)).status, 200, path);
}
assert(fs.readFileSync('dist/sitemap-0.xml', 'utf8').includes(`https://rongvanghoanggia.com${hotPath}`));
const hotSlash = await responseFor(hotPath.slice(0, -1));
assert([301, 308].includes(hotSlash.status));
assert.equal(new URL(hotSlash.headers.get('location'), base).pathname, hotPath);

const articleDirectories = {
  "/category/banh-dau-xanh/": [
    "banh-dau-tra-xanh-mot-khuc-bien-tau-cua-huong-sac-va-tram-tu",
    "cau-chuyen-san-pham-banh-dau-sau-rieng-bang-hinh-anh",
    "cau-chuyen-san-pham-banh-dau-tra-xanh-bang-hinh-anh",
    "banh-dau-xanh-hai-duong-dac-san-van-hoa-noi-tieng",
    "banh-dau-xanh-hai-duong-mon-qua-bieu-y-nghia-cho-moi-dip-dac-biet",
    "5-cach-doc-dao-de-thuong-thuc-banh-dau-xanh-cach-thu-5-ban-co-nam-mo-cung-chua-chac-da-nghi-den",
    "loi-ich-suc-khoe-bat-ngo-tu-viec-an-banh-dau-xanh-moi-ngay",
    "banh-dau-xanh-hai-duong-huong-vi-truyen-thong-vuot-thoi-gian",
    "thong-cao-bao-chi-rong-vang-hoang-gia-banh-dau-xanh-duy-nhat-dat-ocop-5-sao-quoc-gia",
    "mua-banh-dau-xanh-o-sai-gon-nhanh-chong-so-huu-san-pham-chinh-goc-doc-dao",
    "banh-dau-xanh-tra-xanh-rong-vang-them-mot-nguyen-lieu-say-dam-ca-van-nguoi",
    "banh-dau-xanh-rong-vang-tiet-lo-cau-chuyen-lich-su",
    "lam-banh-dau-xanh-hai-duong-cong-thuc-bi-truyen-bat-mi-boi-nghe-nhan",
    "banh-dau-xanh-hai-duong-tai-tphcm-dac-san-bac-ky-lam-nuc-long-sai-thanh",
    "gia-1-hop-banh-dau-xanh-la-bao-nhieu-mua-o-dau-thi-uy-tin",
    "banh-dau-tra-xanh-hoang-gia",
    "banh-dau-xanh-o-ha-noi",
    "banh-dau-xanh-ngon-khong-phai-cu-ve-den-hai-duong-la-mua-duoc",
    "banh-dau-xanh-co-beo-khong-dap-tan-noi-am-anh"
  ],
  "/tag/banh-dau-xanh-ngon/": [
    "banh-dau-xanh-loai-nao-ngon",
    "banh-dau-xanh-ngon-khong-phai-cu-ve-den-hai-duong-la-mua-duoc",
    "5-cach-doc-dao-de-thuong-thuc-banh-dau-xanh-cach-thu-5-ban-co-nam-mo-cung-chua-chac-da-nghi-den",
    "banh-dau-tra-xanh-hoang-gia"
  ],
  "/tag/banh-dau-xanh-rong-vang/": [
    "banh-dau-xanh-rong-vang-tiet-lo-cau-chuyen-lich-su",
    "cau-chuyen-san-pham-rong-vang-hoang-gia-2",
    "thong-cao-bao-chi-rong-vang-hoang-gia-banh-dau-xanh-duy-nhat-dat-ocop-5-sao-quoc-gia",
    "banh-dau-tra-xanh-banh-dau-sau-rieng-rong-vang-hoang-gia-dat-ocop-5-sao-quoc-gia"
  ]
};
for (const [path, slugs] of Object.entries(articleDirectories)) {
  const response = await request(path);
  assert.equal(response.status, 200, path);
  const html = await response.text();
  assert(html.includes(`<link rel="canonical" href="https://rongvanghoanggia.com${path}"`), path);
  assert(html.includes('Chủ đề bài viết'), path);
  assert(fs.readFileSync('dist/sitemap-0.xml', 'utf8').includes(`https://rongvanghoanggia.com${path}`), path);
  for (const slug of slugs) {
    const target = `/${slug}/`;
    assert(html.includes(`href="${target}"`), `Historical directory missing ${target}`);
    assert.equal((await responseFor(target)).status, 200, target);
  }
  const normalized = await responseFor(path.slice(0, -1));
  assert([301, 308].includes(normalized.status), path);
  assert.equal(new URL(normalized.headers.get('location'), base).pathname, path);
}
console.log('Restored four historical directories with actual article/product navigation.');

const pages = ['/', '/gioi-thieu/', '/san-pham/', '/tin-tuc/', '/lien-he/', '/cong-bo/',
  '/danh-muc-san-pham/banh-dau-xanh-thuong-hang/', '/botdx-carot/', '/admin/',
  '/admin/config.yml', '/robots.txt', '/sitemap-index.xml', '/sitemap-0.xml', '/llms.txt', '/llms-full.txt'];
for (const pathname of pages) {
  const response = await responseFor(pathname);
  assert.equal(response.status, 200, `Page: ${pathname}`);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff', pathname);
  assert.equal(response.headers.get('x-frame-options'), 'SAMEORIGIN', pathname);
  assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin', pathname);
  assert(!response.headers.get('cache-control')?.includes('immutable'), `HTML/text must not be immutable: ${pathname}`);
  if (new URL(base).hostname.endsWith('.pages.dev')) {
    assert(response.headers.get('x-robots-tag')?.includes('noindex'), `Preview must not be indexed: ${pathname}`);
  }
}
const missing = await request('/cloudflare-migration-missing-page/');
assert.equal(missing.status, 404, 'Missing paths must return 404, not the home page');
const missingHtml = await missing.text();
assert(missingHtml.includes('404'), 'Custom 404 content');
assert(/<meta[^>]+name="robots"[^>]+content="noindex,nofollow"/i.test(missingHtml), '404 must remain noindex');
assert(missingHtml.includes('Bạn đang cần tìm gì?'), '404 should offer helpful navigation');
for (const path of ['/diem-ban-rong-vang-hoang-gia/', '/gio-qua-tet-doanh-nghiep/',
  '/ban-tu-cong-bo-rong-vang-hoang-gia/']) {
  assert(missingHtml.includes(`href="${path}"`), `404 fallback link: ${path}`);
  assert.equal((await responseFor(path)).status, 200, path);
}
const slash = await responseFor('/gioi-thieu');
assert([301, 308].includes(slash.status), 'Existing HTML paths must gain a trailing slash');
assert.equal(new URL(slash.headers.get('location'), base).pathname, '/gioi-thieu/');

const astro = fs.readdirSync('dist/_astro').filter((name) => /\.(css|js)$/.test(name)).map((name) => `/_astro/${name}`);
const assets = ['/images/legacy/hero-home.jpg', '/og-default.png', '/fonts/be-vietnam-pro-400-latin.woff2',
  '/favicon.svg', ...astro];
for (const pathname of assets) {
  const response = await responseFor(pathname);
  assert.equal(response.status, 200, pathname);
  assert.equal(response.headers.get('cache-control'), 'public, max-age=31536000, immutable', pathname);
}
const pdf = await responseFor('/cong-bo/01-banh-dau-xanh.pdf');
assert.equal(pdf.status, 200);
assert.equal(pdf.headers.get('cache-control'), 'public, max-age=2592000');
assert.equal(pdf.headers.get('content-disposition'), 'inline');
const legacy = await fetch(new URL('/san-pham/banh-dau-tra-xanh/index.html', base), { signal: AbortSignal.timeout(15_000) });
await legacy.arrayBuffer();
assert.equal(legacy.status, 200, 'Legacy index.html redirect chain must terminate');
assert.equal(new URL(legacy.url).pathname, '/danh-muc-san-pham/banh-dau-xanh-thuong-hang/');
console.log(`Pages HTTP smoke OK: ${rules.length} redirect variants, ${pages.length} routes, ${assets.length} cache checks, PDF headers, 404, slash normalization and legacy redirect chain.`);
