/** Route storefront: trang chủ, catalog, PDP, giỏ hàng, thanh toán, blog, nội dung. */
import * as repo from '../repository.mjs';
import { toCatalogFilters, sendHtml, redirect } from '../http/utils.mjs';
import { cartIdentity } from '../http/session.mjs';
import { renderHome } from '../views/home.mjs';
import { renderCatalog, renderProductDetail } from '../views/catalog.mjs';
import {
  renderCart, renderCheckout, renderOrderSuccess, renderTracking,
  renderFlashSale, renderPromotionIndex, renderWishlist, renderCompare,
} from '../views/shop.mjs';
import {
  renderBlogIndex, renderBlogDetail, renderAbout, renderCareers, renderContact,
  renderFAQ, renderPaymentMethods, renderPrivacyPolicy, renderReturnPolicy,
  renderShippingPolicy, renderTerms, renderWarranty, renderStores,
} from '../views/content.mjs';
import { newOrderCode } from '../format.mjs';

import { requireLogin } from './account.mjs';

export function registerStorefrontRoutes(router) {
  /* ------------------------------------------------------------- trang chủ */

  router.get('/', (req, res) => {
    sendHtml(res, renderHome({
      categories: repo.getCategories(),
      trustBenefits: repo.getTrustBenefits(),
      promoBanners: repo.getPromoBanners(),
      hotDeals: repo.getHotDeals(),
      featuredProducts: repo.getFeaturedProducts(),
      newArrivals: repo.getNewArrivals(),
    }));
  });

  router.get('/privacy', (req, res) => redirect(res, '/chinh-sach/bao-mat'));

  /* --------------------------------------------------------------- catalog */

  const catalogIndex = (req, res) => {
    const filters = toCatalogFilters(req.query);
    sendHtml(res, renderCatalog({
      title: 'Tất cả sản phẩm',
      description: 'Khám phá hàng ngàn sản phẩm công nghệ, thời trang và đời sống cao cấp tại CutTayShop.',
      breadcrumbs: [
        { label: 'Trang chủ', url: '/' },
        { label: 'Sản phẩm', url: null },
      ],
      result: repo.getCatalog(filters),
      filter: filters,
      category: null,
      isSearch: false,
      searchQuery: null,
    }));
  };

  router.getAny(['/san-pham', '/danh-muc'], catalogIndex);

  router.get('/danh-muc/:slug', (req, res) => {
    const category = repo.getCategoryBySlug(req.params.slug);
    if (!category) return notFound(res);

    const filters = toCatalogFilters(req.query, { categorySlug: req.params.slug });

    sendHtml(res, renderCatalog({
      title: category.name,
      description: `Bộ sưu tập sản phẩm ngành hàng ${category.name} chính hãng, cập nhật xu hướng mới nhất 2026.`,
      breadcrumbs: [
        { label: 'Trang chủ', url: '/' },
        { label: 'Sản phẩm', url: '/san-pham' },
        { label: category.name, url: null },
      ],
      result: repo.getCatalog(filters),
      filter: filters,
      category,
      isSearch: false,
      searchQuery: null,
    }));
  });

  router.get('/san-pham/:slug', (req, res) => {
    const product = repo.getProductBySlug(req.params.slug);
    if (!product) return notFound(res);

    const breadcrumbs = [
      { label: 'Trang chủ', url: '/' },
      { label: 'Sản phẩm', url: '/san-pham' },
    ];
    if (product.categorySlug && product.categoryName) {
      breadcrumbs.push({ label: product.categoryName, url: `/danh-muc/${product.categorySlug}` });
    }
    breadcrumbs.push({ label: product.name, url: null });

    sendHtml(res, renderProductDetail({
      product,
      breadcrumbs,
      relatedProducts: repo.getRelatedProducts(product.id, 4),
      selectedVariant: product.variants[0] || null,
    }));
  });

  router.get('/tim-kiem', (req, res) => {
    const q = (req.query.q || '').trim();
    const filters = toCatalogFilters(req.query, { searchQuery: q });
    const result = repo.getCatalog(filters);

    const title = q ? `Kết quả tìm kiếm cho: "${q}"` : 'Tìm kiếm sản phẩm';
    const description = result.totalItems > 0
      ? `Tìm thấy ${result.totalItems.toLocaleString('en-US')} sản phẩm phù hợp với từ khóa của bạn.`
      : 'Không tìm thấy sản phẩm nào phù hợp. Bạn vui lòng thử lại với từ khóa khác.';

    sendHtml(res, renderCatalog({
      title,
      description,
      breadcrumbs: [
        { label: 'Trang chủ', url: '/' },
        { label: 'Tìm kiếm', url: null },
      ],
      result,
      filter: filters,
      category: null,
      isSearch: true,
      searchQuery: q,
    }));
  });

  /* ------------------------------------------------------------ giỏ hàng */

  router.get('/gio-hang', (req, res) => {
    const cart = repo.getCart(cartIdentity(req));
    const couponCode = (req.query.coupon || '').trim().slice(0, 64);
    sendHtml(res, renderCart({
      cart, couponCode,
      coupon: couponCode && cart.items.length ? repo.evaluateCartCoupon(cart, couponCode, req.user?.id) : null,
      suggestedProducts: repo.getFeaturedProducts(),
    }));
  });

  /* ------------------------------------------------------------ thanh toán */

  function checkoutPage(req, res, couponCode, fields = {}, error = '', status = 200) {
    const cart = repo.getCart(cartIdentity(req));
    const coupon = couponCode ? repo.evaluateCartCoupon(cart, couponCode, req.user.id) : null;
    sendHtml(res, renderCheckout({
      cart, user: req.user, fields, couponCode, savedAddress: repo.getAddresses(req.user.id)[0],
      shippingFee: cart.items.length ? repo.getShippingFee(cart.subtotal) : 0,
      discount: coupon?.discountAmount || 0,
      error: error || (coupon && !coupon.success ? coupon.message : ''),
    }), status);
  }

  router.get('/thanh-toan', (req, res) => {
    if (requireLogin(req, res)) return;
    checkoutPage(req, res, (req.query.coupon || '').trim().slice(0, 64));
  });

  router.post('/thanh-toan', (req, res) => {
    if (requireLogin(req, res)) return;
    const body = req.body || {};
    const get = (key) => typeof body[key] === 'string' ? body[key].trim() : '';
    const fields = {
      fullName: get('fullName'), phoneNumber: get('phoneNumber'),
      address: get('address'), note: get('note'),
    };
    const couponCode = get('couponCode').slice(0, 64);
    if (!fields.fullName || fields.fullName.length > 120 || !/^[0-9+ .()-]{7,25}$/.test(fields.phoneNumber)
      || !fields.address || fields.address.length > 300 || fields.note.length > 500) {
      return checkoutPage(req, res, couponCode, fields, 'Vui lòng kiểm tra thông tin người nhận và địa chỉ.', 400);
    }
    if (body.paymentMethod && body.paymentMethod !== 'cod') {
      return checkoutPage(req, res, couponCode, fields, 'Vui lòng chọn thanh toán khi nhận hàng.', 400);
    }

    const order = repo.createOrder({
      orderCode: newOrderCode(), userId: req.user.id, customerName: fields.fullName,
      phoneNumber: fields.phoneNumber, email: req.user.email, shippingAddress: fields.address,
      note: fields.note, couponCode,
    });
    if (order.error) return checkoutPage(req, res, couponCode, fields, order.error, 409);
    repo.logAudit({ userId: req.user.id, action: 'create_order', entity: 'order', entityId: order.id, detail: order.orderCode });
    redirect(res, '/dat-hang-thanh-cong?code=' + encodeURIComponent(order.orderCode), 303);
  });

  router.get('/dat-hang-thanh-cong', (req, res) => {
    if (requireLogin(req, res)) return;
    const order = repo.getOrderByCode(req.query.code, req.user.id);
    if (!order) return notFound(res);
    sendHtml(res, renderOrderSuccess({ order, recommendedProducts: repo.getFeaturedProducts() }));
  });

  router.get('/tra-cuu-don-hang', (req, res) => {
    if (requireLogin(req, res)) return;
    const code = (req.query.code || '').trim().slice(0, 64);
    const order = repo.getOrderByCode(code, req.user.id);
    sendHtml(res, renderTracking({
      queryCode: code, order, hasSearched: Boolean(code),
      errorMessage: code && !order ? 'Không tìm thấy mã đơn hàng trong tài khoản của bạn.' : '',
    }), code && !order ? 404 : 200);
  });

  router.post('/tra-cuu-don-hang', (req, res) => {
    if (requireLogin(req, res)) return;
    const code = typeof req.body?.queryCode === 'string' ? req.body.queryCode.trim().slice(0, 64) : '';
    if (!code) return sendHtml(res, renderTracking({ errorMessage: 'Vui lòng nhập mã đơn hàng cần tra cứu.' }), 400);
    redirect(res, '/tra-cuu-don-hang?code=' + encodeURIComponent(code), 303);
  });


  /* ------------------------------------------------------------- khuyến mãi */
  router.get('/flash-sale', (req, res) => {
    sendHtml(res, renderFlashSale({
      deals: repo.getHotDeals(),
      categories: repo.getCategories(),
    }));
  });

  router.getAny(['/khuyen-mai', '/deals'], (req, res) => {
    sendHtml(res, renderPromotionIndex({
      coupons: repo.getCoupons().filter(repo.isCurrentCoupon),
      hotDeals: repo.getHotDeals(),
      banners: repo.getPromoBanners(),
    }));
  });

  /* --------------------------------------------------------------- wishlist */

  router.get('/yeu-thich', (req, res) => {
    const saved = req.user ? repo.getWishlist(req.user.id) : [];
    sendHtml(res, renderWishlist({
      products: saved.length ? saved : repo.getFeaturedProducts(),
      savedCount: saved.length,
      isLoggedIn: !!req.user,
    }));
  });

  /* ---------------------------------------------------------------- so sánh */

  router.get('/so-sanh', (req, res) => {
    sendHtml(res, renderCompare(repo.getAllProducts()));
  });

  /* ------------------------------------------------------------------- blog */

  router.getAny(['/blog', '/tin-tuc'], (req, res) => {
    const chuDe = (req.query.chuDe || '').trim();
    const allPosts = repo.getBlogPosts();

    const posts = chuDe
      ? allPosts.filter((p) => p.categorySlug.toLowerCase() === chuDe.toLowerCase())
      : allPosts;

    sendHtml(res, renderBlogIndex({
      posts,
      featuredPost: allPosts[0] || null,
      currentCategory: chuDe || null,
      categories: [...new Set(allPosts.map((p) => p.category))],
    }));
  });

  router.get('/blog/chu-de/:slug', (req, res) => {
    redirect(res, `/blog?chuDe=${encodeURIComponent(req.params.slug)}`);
  });

  router.get('/blog/:slug', (req, res) => {
    const post = repo.getBlogPostBySlug(req.params.slug);
    if (!post) return notFound(res);

    const recent = repo.getBlogPosts().filter((p) => p.slug !== post.slug).slice(0, 3);
    const relatedProducts = post.relatedProductSlugs
      .map((slug) => repo.getProductBySlug(slug))
      .filter(Boolean);

    sendHtml(res, renderBlogDetail({ post, recentPosts: recent, relatedProducts }));
  });

  /* --------------------------------------------------------- trang nội dung */

  router.getAny(['/ve-chung-toi', '/gioi-thieu'], (req, res) => sendHtml(res, renderAbout()));
  router.get('/tuyen-dung', (req, res) => sendHtml(res, renderCareers()));

  router.get('/lien-he', (req, res) => sendHtml(res, renderContact({})));

  router.post('/lien-he', (req, res) => {
    const body = req.body || {};
    const fullName = (body.fullName || '').trim();
    const email = (body.email || '').trim();
    const message = (body.message || '').trim();

    if (!fullName || !email || !message) {
      return sendHtml(res, renderContact({
        errorMessage: 'Vui lòng nhập đầy đủ Họ tên, Email và Nội dung tin nhắn.',
      }), 400);
    }

    repo.createContactMessage({
      fullName,
      email,
      phone: (body.phone || '').trim(),
      message,
    });

    sendHtml(res, renderContact({
      successMessage: 'Cảm ơn bạn đã liên hệ! CutTayShop sẽ phản hồi trong vòng 24 giờ.',
    }));
  });

  router.getAny(['/faq', '/huong-dan-mua-hang'], (req, res) => sendHtml(res, renderFAQ()));

  router.getAny(['/chinh-sach/doi-tra', '/chinh-sach-doi-tra'], (req, res) => sendHtml(res, renderReturnPolicy()));

  router.getAny(
    ['/chinh-sach/giao-hang', '/chinh-sach-giao-hang', '/chinh-sach-van-chuyen'],
    (req, res) => sendHtml(res, renderShippingPolicy()),
  );

  router.getAny(
    ['/chinh-sach/bao-mat', '/chinh-sach-bao-mat', '/bao-mat'],
    (req, res) => sendHtml(res, renderPrivacyPolicy()),
  );

  router.getAny(['/chinh-sach/dieu-khoan', '/dieu-khoan'], (req, res) => sendHtml(res, renderTerms()));

  router.get('/chinh-sach-bao-hanh', (req, res) => sendHtml(res, renderWarranty()));
  router.get('/phuong-thuc-thanh-toan', (req, res) => sendHtml(res, renderPaymentMethods()));
  router.get('/he-thong-cua-hang', (req, res) => sendHtml(res, renderStores()));
}

/** Handler 404 dùng chung — được server gắn sau khi đăng ký route. */
let notFoundHandler = (res) => {
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not Found');
};

export function setNotFoundHandler(fn) {
  notFoundHandler = fn;
}

function notFound(res) {
  return notFoundHandler(res);
}
