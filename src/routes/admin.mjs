/** Route cổng quản trị Admin — CRUD thật, yêu cầu đăng nhập vai trò admin. */
import * as repo from '../repository.mjs';
import { sendHtml, sendJson, redirect } from '../http/utils.mjs';
import { createLoginCheck, localTarget, requireAdmin } from './account.mjs';
import { clearSessionCookie, hashPassword, newSessionToken, sessionCookie, sessionExpiry, validPassword, verifyPassword } from '../auth.mjs';
import { usesSecureCookies } from '../http/session.mjs';
import {
  renderAdminDashboard, renderAdminProducts, renderAdminProductCreate,
  renderAdminProductEdit, renderAdminCategories, renderAdminOrders,
  renderAdminOrderDetail, renderAdminPrintSlip, renderAdminCustomers,
  renderAdminCustomerDetail, renderAdminInventory, renderAdminCoupons,
  renderAdminFlashSale, renderAdminBanners, renderAdminBlog, renderAdminReviews,
  renderAdminReport, renderAdminVariants, renderAdminRoles, renderAdminSettings,
  renderAdminSupport, renderAdminUsers, renderAdminAudit, renderAdminLogin, renderAdminPasswordChange, setAdminUser,
} from '../views/admin.mjs';

/** Bọc handler: chặn nếu không phải admin. */
function guard(handler) {
  return (req, res) => {
    if (requireAdmin(req, res)) return;
    setAdminUser(req.user);
    return handler(req, res);
  };
}

function audit(req, action, entity, entityId, detail) {
  repo.logAudit({
    userId: req.user ? req.user.id : null,
    action, entity, entityId, detail,
  });
}

function readCoupon(body = {}) {
  const text = (key) => typeof body[key] === 'string' ? body[key].trim() : '';
  const code = text('code').toUpperCase();
  const title = text('title');
  const description = text('description');
  const validUntil = text('validUntil');
  const discountAmount = Number(body.discountAmount || 0);
  const discountPercent = body.discountPercent ? Number(body.discountPercent) : null;
  const minOrderValue = Number(body.minOrderValue || 0);
  const audience = text('audience') || 'all';
  const effect = text('effect') || 'order';
  const categoryLimit = text('categoryLimit') || 'Tất cả';
  if (!/^[A-Z0-9_-]{2,32}$/.test(code) || !title || title.length > 120 || description.length > 1000
    || !/^\d{4}-\d{2}-\d{2}$/.test(validUntil) || Number.isNaN(Date.parse(validUntil))
    || !Number.isSafeInteger(discountAmount) || discountAmount < 0 || (!discountAmount && !discountPercent)
    || (discountPercent !== null && (!Number.isFinite(discountPercent) || discountPercent <= 0 || discountPercent > 100))
    || !Number.isSafeInteger(minOrderValue) || minOrderValue < 0
    || !['order', 'shipping'].includes(effect) || !['all', 'first_order', 'gold'].includes(audience)
    || (categoryLimit !== 'Tất cả' && !repo.getCategoryBySlug(categoryLimit))) return null;
  return { code, title, description, validUntil, discountAmount, discountPercent, minOrderValue, audience, effect,
    categoryLimit, isActive: body.isActive === 'on' || body.isActive === true };
}

export function registerAdminRoutes(router) {
  const checkLogin = createLoginCheck();
  const loginTarget = (value) => {
    const path = localTarget(value, '/admin');
    return path === '/admin' || (path.startsWith('/admin/') && !path.startsWith('/admin/dang-nhap')) ? path : '/admin';
  };

  router.get('/admin/dang-nhap', (req, res) => {
    const returnUrl = loginTarget(req.query.returnUrl);
    if (req.user?.role === 'admin') return redirect(res, returnUrl);
    sendHtml(res, renderAdminLogin({ returnUrl, changed: req.query.password === 'updated' }));
  });

  router.post('/admin/dang-nhap', (req, res) => {
    const returnUrl = loginTarget(req.body?.returnUrl);
    const { user, identifier, status, errorMessage } = checkLogin(req);
    if (!user || user.role !== 'admin') return sendHtml(res, renderAdminLogin({
      returnUrl, identifier, errorMessage: errorMessage || 'Tài khoản này không có quyền quản trị.',
    }), status || 403);
    const token = newSessionToken();
    repo.deleteSession(req.sessionToken, 'admin');
    repo.createSession(token, user.id, sessionExpiry(), 'admin');
    repo.purgeExpiredSessions();
    repo.logAudit({ userId: user.id, action: 'admin_login', entity: 'user', entityId: user.id });
    res.setHeader('Set-Cookie', sessionCookie(token, false, usesSecureCookies(req), true));
    redirect(res, returnUrl);
  });

  router.post('/admin/dang-xuat', guard((req, res) => {
    repo.deleteSession(req.sessionToken, 'admin');
    res.setHeader('Set-Cookie', clearSessionCookie(usesSecureCookies(req), true));
    redirect(res, '/admin/dang-nhap', 303);
  }));

  router.get('/admin/doi-mat-khau', guard((req, res) => sendHtml(res, renderAdminPasswordChange())));
  router.post('/admin/doi-mat-khau', guard((req, res) => {
    const { currentPassword, newPassword, confirmPassword } = req.body || {};
    if (!validPassword(newPassword) || newPassword !== confirmPassword) {
      return sendHtml(res, renderAdminPasswordChange('Mật khẩu mới cần 12–128 ký tự và phải khớp phần xác nhận.'), 400);
    }
    if (typeof currentPassword !== 'string' || currentPassword.length > 128
      || !verifyPassword(currentPassword, repo.getUserPasswordHash(req.user.id))) {
      return sendHtml(res, renderAdminPasswordChange('Mật khẩu hiện tại không đúng.'), 400);
    }
    repo.updateUserPassword(req.user.id, hashPassword(newPassword));
    audit(req, 'change_password', 'user', req.user.id);
    res.setHeader('Set-Cookie', clearSessionCookie(usesSecureCookies(req), true));
    redirect(res, '/admin/dang-nhap?password=updated', 303);
  }));

  /* ------------------------------------------------------------- dashboard */

  router.get('/admin', guard((req, res) => {
    const stats = repo.getDashboardStats();
    sendHtml(res, renderAdminDashboard({
      stats,
      recentOrders: repo.getOrders().slice(0, 8),
      topProducts: repo.getFeaturedProducts(),
      salesByCategory: repo.getSalesByCategory(),
    }));
  }));

  /* -------------------------------------------------------------- sản phẩm */

  router.getAny(['/admin/san-pham', '/admin/products'], guard((req, res) => {
    const category = (req.query.category || '').trim();
    const q = (req.query.q || '').trim();

    let products = repo.getAllProducts();
    if (category) {
      products = products.filter((p) => p.categorySlug.toLowerCase() === category.toLowerCase());
    }
    if (q) {
      const needle = q.toLowerCase();
      products = products.filter((p) =>
        p.name.toLowerCase().includes(needle) || p.brand.toLowerCase().includes(needle));
    }

    sendHtml(res, renderAdminProducts({
      products,
      categories: repo.getCategories(),
      selectedCategory: category || null,
      searchQuery: q || null,
      notice: req.query.saved === '1' ? 'Đã lưu sản phẩm thành công!' : null,
    }));
  }));

  router.getAny(['/admin/san-pham/them-moi', '/admin/products/create'], guard((req, res) => {
    sendHtml(res, renderAdminProductCreate({
      product: { inStock: true, totalStock: 50, imageUrl: '/images/products/speaker-mini.webp' },
      categories: repo.getCategories(),
    }));
  }));

  router.post('/admin/san-pham/them-moi', guard((req, res) => {
    const body = req.body || {};
    if (!body.name?.trim() || !body.price) {
      return sendHtml(res, renderAdminProductCreate({
        product: body,
        categories: repo.getCategories(),
        errorMessage: 'Vui lòng nhập Tên sản phẩm và Giá bán.',
      }), 400);
    }

    const product = repo.createProduct({
      name: body.name.trim(),
      categorySlug: body.categorySlug,
      brand: body.brand,
      price: body.price,
      originalPrice: body.originalPrice,
      imageUrl: body.imageUrl,
      totalStock: body.totalStock,
      shortDescription: body.shortDescription,
      description: body.description,
      badgeText: body.badgeText,
      isHotDeal: body.isHotDeal === 'on',
      isFeatured: body.isFeatured === 'on',
      isNewArrival: body.isNewArrival === 'on',
    });

    audit(req, 'create', 'product', product.id, product.name);
    redirect(res, '/admin/san-pham?saved=1');
  }));

  router.getAny(['/admin/san-pham/chinh-sua/:id', '/admin/products/edit/:id'], guard((req, res) => {
    const product = repo.getProductById(Number(req.params.id));
    if (!product) return notFound(res);

    sendHtml(res, renderAdminProductEdit({
      product,
      categories: repo.getCategories(),
    }));
  }));

  router.post('/admin/san-pham/chinh-sua/:id', guard((req, res) => {
    const id = Number(req.params.id);
    const body = req.body || {};

    if (!body.name?.trim() || !body.price) {
      const product = repo.getProductById(id);
      return sendHtml(res, renderAdminProductEdit({
        product: { ...product, ...body },
        categories: repo.getCategories(),
        errorMessage: 'Vui lòng nhập Tên sản phẩm và Giá bán.',
      }), 400);
    }

    const updated = repo.updateProduct(id, {
      name: body.name.trim(),
      categorySlug: body.categorySlug,
      brand: body.brand,
      price: body.price,
      originalPrice: body.originalPrice,
      imageUrl: body.imageUrl,
      totalStock: body.totalStock,
      shortDescription: body.shortDescription,
      description: body.description,
      badgeText: body.badgeText,
      isHotDeal: body.isHotDeal === 'on',
      isFeatured: body.isFeatured === 'on',
      isNewArrival: body.isNewArrival === 'on',
    });

    if (!updated) return notFound(res);
    audit(req, 'update', 'product', id, updated.name);
    redirect(res, '/admin/san-pham?saved=1');
  }));

  router.post('/admin/san-pham/xoa/:id', guard((req, res) => {
    const id = Number(req.params.id);
    const product = repo.getProductById(id);
    repo.deleteProduct(id);
    audit(req, 'delete', 'product', id, product ? product.name : null);
    redirect(res, '/admin/san-pham');
  }));

  router.post('/admin/san-pham/:id/nhap-kho', guard((req, res) => {
    const id = Number(req.params.id);
    const delta = Number(req.body?.delta);
    if (!Number.isSafeInteger(delta) || delta < 1 || delta > 1_000_000) {
      return sendHtml(res, renderAdminInventory(repo.getAllProducts(), 'Số lượng nhập kho phải là số nguyên dương.'), 400);
    }
    if (!repo.getProductById(id)) return notFound(res);
    repo.adjustStock(id, delta);
    audit(req, 'adjust_stock', 'product', id, `${delta > 0 ? '+' : ''}${delta}`);
    redirect(res, '/admin/ton-kho');
  }));

  router.getAny(
    ['/admin/san-pham/:productId/bien-the', '/admin/variants', '/admin/products/:productId?/variants'],
    guard((req, res) => {
      const productId = Number(req.params.productId) || 1;
      const product = repo.getProductById(productId) || repo.getAllProducts()[0];
      if (!product) return notFound(res);
      sendHtml(res, renderAdminVariants(product));
    }),
  );

  /* -------------------------------------------------------------- danh mục */

  router.getAny(['/admin/danh-muc', '/admin/categories'], guard((req, res) => {
    sendHtml(res, renderAdminCategories({
      categories: repo.getCategories(),
      notice: req.query.saved === '1' ? 'Đã lưu danh mục thành công!' : null,
      error: req.query.error === 'in_use' ? 'Không thể xoá: danh mục còn sản phẩm.' : null,
    }));
  }));

  router.post('/admin/danh-muc/them-moi', guard((req, res) => {
    const body = req.body || {};
    if (!body.name?.trim()) return redirect(res, '/admin/danh-muc');

    const cat = repo.createCategory({
      name: body.name.trim(),
      bgColorHex: body.bgColorHex,
      iconColorHex: body.iconColorHex,
      sortOrder: body.sortOrder,
      imageUrl: body.imageUrl,
    });
    audit(req, 'create', 'category', cat.id, body.name);
    redirect(res, '/admin/danh-muc?saved=1');
  }));

  router.post('/admin/danh-muc/chinh-sua/:id', guard((req, res) => {
    const id = Number(req.params.id);
    const body = req.body || {};
    repo.updateCategory(id, {
      name: body.name?.trim(),
      bgColorHex: body.bgColorHex,
      iconColorHex: body.iconColorHex,
      sortOrder: body.sortOrder,
      imageUrl: body.imageUrl,
    });
    audit(req, 'update', 'category', id, body.name);
    redirect(res, '/admin/danh-muc?saved=1');
  }));

  router.post('/admin/danh-muc/xoa/:id', guard((req, res) => {
    const id = Number(req.params.id);
    const ok = repo.deleteCategory(id);
    audit(req, 'delete', 'category', id, ok ? 'ok' : 'in_use');
    redirect(res, ok ? '/admin/danh-muc?saved=1' : '/admin/danh-muc?error=in_use');
  }));

  /* -------------------------------------------------------------- đơn hàng */

  router.getAny(['/admin/don-hang', '/admin/orders'], guard((req, res) => {
    const status = (req.query.status || '').trim();
    let orders = repo.getOrders();
    if (status) {
      orders = orders.filter((o) => o.status.toLowerCase() === status.toLowerCase());
    }
    sendHtml(res, renderAdminOrders({
      orders,
      selectedStatus: status || null,
      statuses: repo.ORDER_STATUSES,
      notice: req.query.saved === '1' ? 'Đã cập nhật đơn hàng!' : null,
    }));
  }));

  router.getAny(
    ['/admin/don-hang/chi-tiet/:id', '/admin/orders/detail/:id'],
    guard((req, res) => {
      const order = repo.getOrderById(Number(req.params.id));
      if (!order) return notFound(res);
      sendHtml(res, renderAdminOrderDetail({
        order,
        statuses: repo.ORDER_STATUSES,
        notice: req.query.saved === '1' ? 'Đã cập nhật đơn hàng!' : null,
      }));
    }),
  );

  router.post('/admin/don-hang/trang-thai/:id', guard((req, res) => {
    const id = Number(req.params.id);
    const status = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
    if (!repo.ORDER_STATUSES.includes(status)) return sendJson(res, { error: 'Trạng thái không hợp lệ.' }, 400);
    const order = repo.updateOrderStatus(id, status);
    if (!order) return notFound(res);
    if (order.status !== status) return sendHtml(res, renderAdminOrderDetail({
      order, statuses: repo.ORDER_STATUSES, notice: 'Đơn đã kết thúc nên trạng thái được giữ nguyên.',
    }), 409);
    audit(req, 'update_status', 'order', id, status);
    redirect(res, `/admin/don-hang/chi-tiet/${id}?saved=1`);
  }));

  router.post('/admin/don-hang/van-don/:id', guard((req, res) => {
    const id = Number(req.params.id);
    repo.updateOrderTracking(id, (req.body?.trackingNumber || '').trim());
    audit(req, 'update_tracking', 'order', id, req.body?.trackingNumber);
    redirect(res, `/admin/don-hang/chi-tiet/${id}?saved=1`);
  }));

  router.getAny(
    ['/admin/don-hang/in-phieu/:id', '/admin/orders/print-slip/:id'],
    guard((req, res) => {
      const order = repo.getOrderById(Number(req.params.id));
      if (!order) return notFound(res);
      sendHtml(res, renderAdminPrintSlip(order, repo.getSettings()));
    }),
  );

  /* ------------------------------------------------------------ khách hàng */

  router.getAny(['/admin/khach-hang', '/admin/customers'], guard((req, res) => {
    sendHtml(res, renderAdminCustomers({
      users: repo.listUsers(),
      orders: repo.getOrders(),
    }));
  }));

  router.getAny(
    ['/admin/khach-hang/:id', '/admin/khach-hang/detail/:id', '/admin/khach-hang/chi-tiet/:id',
      '/admin/customers/detail/:id'],
    guard((req, res) => {
      const user = repo.getUserById(Number(req.params.id));
      const orders = user ? repo.getUserOrders(user.id) : [];
      sendHtml(res, renderAdminCustomerDetail({ user, orders }));
    }),
  );

  router.post('/admin/khach-hang/dat-lai-mat-khau/:id', guard((req, res) => {
    const user = repo.getUserById(Number(req.params.id));
    if (!user || user.role !== 'customer' || user.status !== 'active') return notFound(res);
    const token = newSessionToken();
    repo.createPasswordReset(user.id, token);
    audit(req, 'issue_password_reset', 'user', user.id);
    sendHtml(res, renderAdminCustomerDetail({
      user, orders: repo.getUserOrders(user.id), resetLink: '/dat-lai-mat-khau?token=' + token,
    }), 200, { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
  }));

  router.post('/admin/khach-hang/khoa/:id', guard((req, res) => {
    const id = Number(req.params.id);
    const user = repo.getUserById(id);
    if (user && user.id !== req.user.id) {
      const next = user.status === 'active' ? 'locked' : 'active';
      repo.setUserStatus(id, next);
      audit(req, 'set_status', 'user', id, next);
    }
    redirect(res, '/admin/khach-hang');
  }));

  router.post('/admin/khach-hang/hang/:id', guard((req, res) => {
    const id = Number(req.params.id);
    const tier = req.body?.customerTier;
    if (!['standard', 'gold'].includes(tier)) return sendJson(res, { error: 'Hạng khách hàng không hợp lệ.' }, 400);
    if (!repo.setCustomerTier(id, tier)) return notFound(res);
    audit(req, 'update_tier', 'user', id, tier);
    redirect(res, '/admin/khach-hang/' + id, 303);
  }));

  /* --------------------------------------------------------------- tồn kho */

  router.getAny(['/admin/ton-kho', '/admin/inventory'], guard((req, res) => {
    sendHtml(res, renderAdminInventory(repo.getAllProducts()));
  }));

  /* ------------------------------------------------------------- khuyến mãi */

  const showCoupons = (res, { notice, error, editing } = {}, status = 200) => sendHtml(res, renderAdminCoupons({
    coupons: repo.getCoupons(), categories: repo.getCategories(), notice, error, editing,
  }), status);

  router.getAny(['/admin/khuyen-mai', '/admin/promotions'], guard((req, res) => {
    const editing = req.query.edit ? repo.getCouponById(Number(req.query.edit)) : null;
    if (req.query.edit && !editing) return notFound(res);
    return showCoupons(res, { editing, notice: req.query.saved === '1' ? 'Đã lưu voucher.' : '' });
  }));

  router.post('/admin/khuyen-mai/them-moi', guard((req, res) => {
    const input = readCoupon(req.body || {});
    if (!input) return showCoupons(res, { error: 'Vui lòng kiểm tra điều kiện, thời hạn và mức giảm.' }, 400);
    if (repo.getCouponByCode(input.code)) return showCoupons(res, { error: 'Mã voucher đã tồn tại.' }, 409);
    const coupon = repo.createCoupon(input);
    audit(req, 'create', 'coupon', coupon.id, coupon.code);
    redirect(res, '/admin/khuyen-mai?saved=1');
  }));

  router.post('/admin/khuyen-mai/chinh-sua/:id', guard((req, res) => {
    const id = Number(req.params.id);
    const editing = repo.getCouponById(id);
    if (!editing) return notFound(res);
    const input = readCoupon(req.body || {});
    if (!input) return showCoupons(res, { editing, error: 'Vui lòng kiểm tra điều kiện, thời hạn và mức giảm.' }, 400);
    const duplicate = repo.getCouponByCode(input.code);
    if (duplicate && duplicate.id !== id) return showCoupons(res, { editing, error: 'Mã voucher đã tồn tại.' }, 409);
    repo.updateCoupon(id, input);
    audit(req, 'update', 'coupon', id, input.code);
    redirect(res, '/admin/khuyen-mai?saved=1');
  }));

  router.post('/admin/khuyen-mai/xoa/:id', guard((req, res) => {
    const id = Number(req.params.id);
    if (!repo.getCouponById(id)) return notFound(res);
    repo.deleteCoupon(id);
    audit(req, 'delete', 'coupon', id, null);
    redirect(res, '/admin/khuyen-mai?saved=1');
  }));

  router.getAny(['/admin/flash-sale', '/admin/promotions/flash-sale'], guard((req, res) => {
    sendHtml(res, renderAdminFlashSale({
      deals: repo.getHotDeals(),
    }));
  }));

  /* ---------------------------------------------------------------- banner */

  router.getAny(['/admin/banner-cms', '/admin/banners'], guard((req, res) => {
    sendHtml(res, renderAdminBanners({
      banners: repo.getPromoBanners(),
      notice: req.query.saved === '1' ? 'Đã lưu banner!' : null,
    }));
  }));

  router.post('/admin/banner-cms/them-moi', guard((req, res) => {
    const id = repo.createBanner(req.body || {});
    audit(req, 'create', 'banner', id, req.body?.categoryTitle);
    redirect(res, '/admin/banner-cms?saved=1');
  }));

  router.post('/admin/banner-cms/chinh-sua/:id', guard((req, res) => {
    const id = Number(req.params.id);
    repo.updateBanner(id, req.body || {});
    audit(req, 'update', 'banner', id, req.body?.categoryTitle);
    redirect(res, '/admin/banner-cms?saved=1');
  }));

  router.post('/admin/banner-cms/xoa/:id', guard((req, res) => {
    const id = Number(req.params.id);
    repo.deleteBanner(id);
    audit(req, 'delete', 'banner', id, null);
    redirect(res, '/admin/banner-cms?saved=1');
  }));

  /* ------------------------------------------------------------------ blog */

  router.getAny(['/admin/bai-viet', '/admin/blog'], guard((req, res) => {
    sendHtml(res, renderAdminBlog({
      posts: repo.getBlogPosts(),
      notice: req.query.saved === '1' ? 'Đã lưu bài viết!' : null,
    }));
  }));

  router.post('/admin/bai-viet/them-moi', guard((req, res) => {
    const body = req.body || {};
    if (!body.title?.trim()) return redirect(res, '/admin/bai-viet');

    const post = repo.createBlogPost(body);
    audit(req, 'create', 'blog_post', post.id, body.title);
    redirect(res, '/admin/bai-viet?saved=1');
  }));

  router.post('/admin/bai-viet/chinh-sua/:id', guard((req, res) => {
    const id = Number(req.params.id);
    repo.updateBlogPost(id, req.body || {});
    audit(req, 'update', 'blog_post', id, req.body?.title);
    redirect(res, '/admin/bai-viet?saved=1');
  }));

  router.post('/admin/bai-viet/xoa/:id', guard((req, res) => {
    const id = Number(req.params.id);
    repo.deleteBlogPost(id);
    audit(req, 'delete', 'blog_post', id, null);
    redirect(res, '/admin/bai-viet?saved=1');
  }));

  /* -------------------------------------------------------------- đánh giá */

  router.getAny(['/admin/danh-gia', '/admin/reviews'], guard((req, res) => {
    const status = (req.query.status || '').trim();
    sendHtml(res, renderAdminReviews({
      reviews: repo.listReviews({ status: status || null }),
      currentStatus: status || null,
      notice: req.query.saved === '1' ? 'Đã cập nhật đánh giá!' : null,
    }));
  }));

  router.post('/admin/danh-gia/duyet/:id', guard((req, res) => {
    const id = Number(req.params.id);
    repo.setReviewStatus(id, 'approved');
    audit(req, 'approve', 'review', id, null);
    redirect(res, '/admin/danh-gia?saved=1');
  }));

  router.post('/admin/danh-gia/an/:id', guard((req, res) => {
    const id = Number(req.params.id);
    repo.setReviewStatus(id, 'hidden');
    audit(req, 'hide', 'review', id, null);
    redirect(res, '/admin/danh-gia?saved=1');
  }));

  router.post('/admin/danh-gia/xoa/:id', guard((req, res) => {
    const id = Number(req.params.id);
    repo.deleteReview(id);
    audit(req, 'delete', 'review', id, null);
    redirect(res, '/admin/danh-gia?saved=1');
  }));

  /* --------------------------------------------------------------- báo cáo */

  router.getAny(['/admin/bao-cao', '/admin/reports'], guard((req, res) => {
    sendHtml(res, renderAdminReport({
      products: repo.getAllProducts(),
      stats: repo.getDashboardStats(),
      salesByCategory: repo.getSalesByCategory(),
    }));
  }));

  /* -------------------------------------------------------------- hệ thống */

  router.getAny(['/admin/phan-quyen', '/admin/roles'], guard((req, res) => {
    sendHtml(res, renderAdminRoles({
      users: repo.listUsers(),
      notice: req.query.saved === '1' ? 'Đã cập nhật phân quyền!' : null,
    }));
  }));

  router.post('/admin/phan-quyen/vai-tro/:id', guard((req, res) => {
    const id = Number(req.params.id);
    const role = req.body?.role === 'admin' ? 'admin' : 'customer';
    if (id === req.user.id && role !== 'admin') return redirect(res, '/admin/phan-quyen');
    repo.setUserRole(id, role);
    audit(req, 'set_role', 'user', id, role);
    redirect(res, '/admin/phan-quyen?saved=1');
  }));

  router.getAny(['/admin/cai-dat', '/admin/settings'], guard((req, res) => {
    sendHtml(res, renderAdminSettings({
      settings: repo.getSettings(),
      notice: req.query.saved === '1' ? 'Đã lưu cấu hình hệ thống!' : null,
    }));
  }));

  router.post('/admin/cai-dat', guard((req, res) => {
    const body = req.body || {};
    repo.saveSettings({
      brand_name: body.brand_name,
      hotline: body.hotline,
      support_email: body.support_email,
      default_shipping_fee: body.default_shipping_fee,
      freeship_threshold: body.freeship_threshold,
      warehouse_address: body.warehouse_address,
      maintenance_mode: body.maintenance_mode === 'on' ? '1' : '0',
    });
    audit(req, 'update', 'settings', null, null);
    redirect(res, '/admin/cai-dat?saved=1');
  }));

  router.getAny(['/admin/ho-tro', '/admin/support'], guard((req, res) => {
    sendHtml(res, renderAdminSupport({
      messages: repo.listContactMessages(),
      notice: req.query.saved === '1' ? 'Đã cập nhật yêu cầu!' : null,
    }));
  }));

  router.post('/admin/ho-tro/trang-thai/:id', guard((req, res) => {
    const id = Number(req.params.id);
    repo.setContactStatus(id, (req.body?.status || 'resolved').trim());
    audit(req, 'update_status', 'contact', id, req.body?.status);
    redirect(res, '/admin/ho-tro?saved=1');
  }));

  router.get('/admin/nguoi-dung', guard((req, res) => {
    sendHtml(res, renderAdminUsers({ users: repo.listUsers() }));
  }));

  router.get('/admin/nhat-ky', guard((req, res) => {
    sendHtml(res, renderAdminAudit({ entries: repo.listAuditLog(200) }));
  }));
}

let notFoundHandler = (res) => {
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not Found');
};

export function setAdminNotFoundHandler(fn) {
  notFoundHandler = fn;
}

function notFound(res) {
  return notFoundHandler(res);
}
