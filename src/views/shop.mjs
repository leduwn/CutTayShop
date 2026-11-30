/** Giỏ hàng, thanh toán, xác nhận đơn, tra cứu vận đơn, khuyến mãi. */
import { esc, n0, vnd, dmy, dmyhm } from '../format.mjs';
import { layout, breadcrumb, productCard, pageHeaderEditorial, emptyState } from './partials.mjs';

/* --------------------------------------------------------------- giỏ hàng */

export function renderCart(model) {
  const suggestions = model.suggestedProducts.slice(0, 4);
  const cart = model.cart || { items: [], subtotal: 0, count: 0 };
  const coupon = model.coupon;
  const checkout = coupon?.success ? '/thanh-toan?coupon=' + encodeURIComponent(coupon.code) : '/thanh-toan';

  const itemRows = cart.items.length
    ? cart.items.map((it) => `
        <div class="cart-item-card" data-cart-item="${it.id}">
          <div class="cart-item-img-wrap">
            <img src="${esc(it.imageUrl)}" alt="${esc(it.name)}" class="cart-item-img" width="100" height="100" />
          </div>
          <div class="cart-item-info">
            <div class="cart-item-brand">${esc(it.brand || '')}</div>
            <h2 class="cart-item-title"><a href="/san-pham/${esc(it.slug)}">${esc(it.name)}</a></h2>
            ${it.variantName ? `<div class="cart-item-variant">Biến thể: ${esc(it.variantName)}</div>` : ''}
            <div class="cart-item-price-row">
              <span class="cart-item-price">${n0(it.unitPrice)} ₫</span>
              ${it.originalPrice > it.unitPrice ? `<span class="cart-item-orig-price">${n0(it.originalPrice)} ₫</span>` : ''}
            </div>
          </div>
          <div class="cart-item-actions">
            <div class="qty-stepper">
              <button type="button" class="qty-btn" data-qty-minus data-item-id="${it.id}" aria-label="Giảm số lượng">-</button>
              <input type="number" class="qty-input" value="${it.quantity}" min="1" max="${it.totalStock || 99}" aria-label="Số lượng" readonly />
              <button type="button" class="qty-btn" data-qty-plus data-item-id="${it.id}" aria-label="Tăng số lượng">+</button>
            </div>
            <button type="button" class="btn-remove-item" data-remove-item="${it.id}" aria-label="Xóa sản phẩm">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
              <span>Xóa</span>
            </button>
          </div>
        </div>`).join('')
    : `<div class="cart-empty-state">
        <div class="cart-empty-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="9" cy="21" r="1"></circle>
            <circle cx="20" cy="21" r="1"></circle>
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
          </svg>
        </div>
        <h2>Giỏ hàng đang trống</h2>
        <a href="/san-pham" class="btn-pill btn-pill-primary">
          <span>Khám phá sản phẩm</span>
          <span aria-hidden="true">→</span>
        </a>
      </div>`;

  const body = `<div class="container-custom cart-page">
  <div class="cart-header-title">
    <h1 class="page-title">Giỏ hàng của bạn</h1>
    ${cart.count ? `<p data-cart-summary-text>${cart.count} sản phẩm trong giỏ</p>` : ''}
  </div>

  <div class="cart-layout-grid${cart.items.length ? '' : ' is-empty'}">
    <div id="cart-items-container" class="cart-main-col" data-cart-list>
${itemRows}
    </div>

    ${cart.items.length ? `<aside class="cart-sidebar-col" aria-labelledby="cart-summary-title">
      <div class="cart-summary-card">
        <h2 class="summary-card-title" id="cart-summary-title">Tóm tắt đơn hàng</h2>

        <div class="summary-rows-group">
          <div class="summary-row">
            <span class="summary-label">Tạm tính:</span>
            <span class="summary-val" data-cart-subtotal>${n0(cart.subtotal)} ₫</span>
          </div>
          <div class="summary-row">
            <span class="summary-label">Phí vận chuyển:</span>
            <span class="summary-val" data-cart-shipping>Tính khi thanh toán</span>
          </div>
        </div>

        <form class="summary-coupon-box" method="post" action="/api/v1/cart/apply-coupon" data-cart-coupon>
          <label for="cart-coupon-input">Mã giảm giá</label>
          <div class="coupon-input-group">
            <input type="text" class="coupon-field" id="cart-coupon-input" name="code" value="${esc(model.couponCode || '')}" placeholder="Nhập mã giảm giá" maxlength="64" required />
            <button type="submit" class="btn-apply-coupon">Áp dụng</button>
          </div>
          <p class="coupon-feedback" role="status" data-cart-coupon-feedback>${coupon?.success
            ? `Đã chọn ${esc(coupon.code)}, giảm ${n0(coupon.discountAmount)} ₫.`
            : esc(coupon?.message || '')}</p>
        </form>

        <a href="${esc(checkout)}" class="btn-pill btn-pill-primary btn-pill-lg checkout-btn">
          Tiến hành thanh toán →
        </a>
      </div>
    </aside>` : ''}
  </div>

  ${suggestions.length ? `<section class="cart-recommended-section" aria-labelledby="cart-recommended-title">
    <h2 class="section-title" id="cart-recommended-title">Có thể bạn cũng thích</h2>
    <div class="cart-recommended-grid">
${suggestions.map((p) => `      ${productCard(p)}`).join('\n')}
    </div>
  </section>` : ''}
</div>`;

  return layout({ title: 'Giỏ Hàng Mua Sắm — CutTayShop', body, active: 'cart' });
}

/* --------------------------------------------------------------- thanh toán */

export function renderCheckout({ cart, user, fields = {}, couponCode = '', shippingFee = 0, discount = 0, error = '', savedAddress } = {}) {
  const itemRows = cart.items.map((item) => `<div class="checkout-item-row">
    <img src="${esc(item.imageUrl)}" alt="" class="item-thumb" width="60" height="60" />
    <div class="item-meta">
      <div class="item-name">${esc(item.name)}</div>
      <div class="item-variant">${esc(item.variantName || 'Mặc định')} × ${item.quantity}</div>
    </div>
    <div class="item-price">${n0(item.lineTotal)} ₫</div>
  </div>`).join('');

  const body = `<div class="container-custom" style="padding-block: 32px 64px;">
    <h1 class="page-title">Xác nhận đơn hàng</h1>
    ${error ? `<div class="alert alert-warning" role="alert">${esc(error)}${couponCode ? ' <a href="/thanh-toan">Bỏ mã giảm giá</a>' : ''}</div>` : ''}
    ${cart.items.length ? `<form action="/thanh-toan" method="post" class="checkout-form-grid" style="margin-top: 24px;">
      <input type="hidden" name="couponCode" value="${esc(couponCode)}" />
      <input type="hidden" name="paymentMethod" value="cod" />
      <section class="checkout-card-section">
        <h2 class="checkout-section-title">Thông tin nhận hàng</h2>
        <div class="form-row-2">
          <label class="form-group">Tên người nhận
            <input name="fullName" class="form-control" autocomplete="name" maxlength="120" value="${esc(fields.fullName ?? savedAddress?.receiverName ?? user.fullName)}" required />
          </label>
          <label class="form-group">Điện thoại
            <input name="phoneNumber" type="tel" class="form-control" autocomplete="tel" maxlength="25" value="${esc(fields.phoneNumber ?? savedAddress?.phoneNumber ?? user.phoneNumber)}" required />
          </label>
        </div>
        <label class="form-group" style="margin-top: 16px;">Địa chỉ giao hàng đầy đủ
          <input name="address" class="form-control" autocomplete="street-address" maxlength="300" value="${esc(fields.address ?? savedAddress?.fullAddress ?? '')}" required />
        </label>
        <label class="form-group" style="margin-top: 16px;">Ghi chú giao hàng (tùy chọn)
          <textarea name="note" class="form-control" rows="2" maxlength="500">${esc(fields.note || '')}</textarea>
        </label>
        <p style="margin-top: 16px;">Giao hàng tiêu chuẩn · Thanh toán khi nhận hàng (COD)</p>
      </section>
      <section class="checkout-summary-card">
        <h2 class="summary-card-title">Đơn hàng của bạn</h2>
        <div class="order-items-preview">${itemRows}</div>
        <div class="summary-rows-group" style="margin-top: 20px;">
          <div class="summary-row"><span>Tạm tính</span><span>${n0(cart.subtotal)} ₫</span></div>
          <div class="summary-row"><span>Phí vận chuyển</span><span>${shippingFee ? n0(shippingFee) + ' ₫' : 'Miễn phí'}</span></div>
          ${discount ? `<div class="summary-row"><span>Mã ${esc(couponCode)}</span><span>−${n0(discount)} ₫</span></div>` : ''}
          <div class="summary-divider"></div>
          <div class="summary-row total-row"><span>Trả khi nhận hàng</span><span class="total-val">${n0(cart.subtotal + shippingFee - discount)} ₫</span></div>
        </div>
        <button type="submit" class="btn-pill btn-pill-primary btn-pill-lg" style="margin-top: 20px; width: 100%;">Đặt hàng</button>
      </section>
    </form>` : `<p style="margin-top: 24px;">Giỏ hàng đang trống. <a href="/san-pham">Khám phá sản phẩm</a></p>`}
  </div>`;
  return layout({ title: 'Thanh Toán Đơn Hàng — CutTayShop', body });
}


/* ---------------------------------------------------------- đặt hàng thành công */

export function renderOrderSuccess(model) {
  const o = model.order;
  const recommended = (model.recommendedProducts || []).slice(0, 4);

  const body = `<div class="container-custom" style="padding-top: 48px; padding-bottom: 80px;">
  <div class="order-success-card">
    <div class="success-icon-badge">
      <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
        <polyline points="22 4 12 14.01 9 11.01"></polyline>
      </svg>
    </div>

    <h1 class="success-title" style="margin-top: 16px;">Cảm ơn bạn đã đặt hàng!</h1>
    <p class="success-desc">
      Mã đơn hàng của bạn là <strong class="order-code-highlight">${esc(o.orderCode)}</strong>. Bạn có thể theo dõi đơn trong tài khoản.
    </p>

    <div class="receipt-summary-box">
      <div class="receipt-header-row">
        <span>Thông tin nhận hàng</span>
        <span class="badge-capsule badge-mint">${esc(o.status)}</span>
      </div>
      <div class="receipt-grid">
        <div class="receipt-item">
          <span class="label">Người nhận:</span>
          <strong>${esc(o.customerName)} (${esc(o.phoneNumber)})</strong>
        </div>
        <div class="receipt-item">
          <span class="label">Địa chỉ giao:</span>
          <span>${esc(o.shippingAddress)}</span>
        </div>
        <div class="receipt-item">
          <span class="label">Phương thức thanh toán:</span>
          <span>${esc(o.paymentMethod)}</span>
        </div>
        <div class="receipt-item">
          <span class="label">Tổng số tiền:</span>
          <strong class="receipt-total-price">${n0(o.totalAmount)} ₫</strong>
        </div>
      </div>
    </div>

    <div class="success-actions-row">
      <a href="/tra-cuu-don-hang?code=${encodeURIComponent(o.orderCode)}" class="btn-pill btn-pill-primary btn-pill-lg">
        Tra cứu hành trình đơn hàng →
      </a>
      <a href="/san-pham" class="btn-pill btn-pill-secondary btn-pill-lg">
        Tiếp tục mua sắm
      </a>
    </div>
  </div>

  <div style="margin-top: 64px;">
    <h2 class="section-title">Gợi ý sản phẩm cho bạn</h2>
    <div class="cart-recommended-grid">
${recommended.map((p) => `      ${productCard(p)}`).join('\n')}
    </div>
  </div>
</div>`;

  return layout({ title: 'Đặt Hàng Thành Công — CutTayShop', body });
}

/* ------------------------------------------------------------ tra cứu vận đơn */

export function renderTracking(model) {
  const extra = `<form action="/tra-cuu-don-hang" method="post" class="tracking-search-form">
        <div class="tracking-input-wrap">
          <input type="text"
                 name="queryCode"
                 class="tracking-input"
                 placeholder="Nhập mã đơn hàng"
                 value="${esc(model.queryCode || '')}"
                 required />
          <button type="submit" class="btn-pill btn-pill-primary tracking-btn">
            Tra cứu ngay →
          </button>
        </div>
      </form>`;

  let content = '';

  if (model.order) {
    const o = model.order;
    const steps = o.trackingHistory.map((step) => `
          <div class="timeline-step${step.isCompleted ? ' completed' : ''}${step.isCurrent ? ' current' : ''}">
            <div class="step-indicator">
              <span class="step-dot"></span>
              <span class="step-line"></span>
            </div>
            <div class="step-content">
              <div class="step-time">${dmyhm(step.timestamp)}</div>
              <h3 class="step-title">${esc(step.title)}</h3>
              <p class="step-desc">${esc(step.description)}</p>
            </div>
          </div>`).join('\n');

    const items = o.items.map((item) => `
            <div class="package-item-row">
              <img src="${esc(item.imageUrl)}" alt="${esc(item.productName)}" class="package-item-img" width="60" height="60" />
              <div class="package-item-info">
                <a href="/san-pham/${esc(item.productSlug)}" class="package-item-title">${esc(item.productName)}</a>
                <span class="package-item-variant">${esc(item.variantName || '')} × ${item.quantity}</span>
              </div>
              <div class="package-item-price">${n0(item.totalPrice)} ₫</div>
            </div>`).join('\n');

    content = `<div class="order-tracking-card">
      <div class="tracking-card-header">
        <div>
          <span class="tracking-code-title">Đơn hàng: <strong>${esc(o.orderCode)}</strong></span>
          <span class="text-muted" style="margin-left: 12px; font-size: 0.875rem;">Đặt ngày: ${dmyhm(o.createdAt)}</span>
        </div>
        <span class="badge-capsule badge-mint">${esc(o.status)}</span>
      </div>

      <div class="tracking-timeline">
${steps}
      </div>

      <div class="order-package-items" style="margin-top: 32px;">
        <h3 style="font-size: 1.125rem; font-weight: 700; margin-bottom: 16px;">Sản phẩm trong kiện hàng</h3>
        <div class="package-items-list">
${items}
        </div>
      </div>
    </div>`;
  } else if (!model.hasSearched) {
    content = `<p style="text-align: center;"><a href="/tai-khoan/don-hang">Xem đơn hàng của tôi</a></p>`;
  }

  const error = model.errorMessage
    ? `<div class="alert alert-warning" role="alert" style="max-width: 680px; margin: 0 auto 32px;">
      ${esc(model.errorMessage)}
    </div>`
    : '';

  const body = `${pageHeaderEditorial({
    badgeClass: 'badge-sky',
    badgeIcon: '📦',
    badgeText: 'Theo dõi hành trình kiện hàng',
    title: 'Tra Cứu Đơn Hàng',
    subtitle: 'Nhập mã đơn thuộc tài khoản của bạn để xem tiến độ giao hàng.',
    extra,
  })}

<div class="container-custom" style="padding-top: 32px; padding-bottom: 80px;">
  ${error}
  ${content}
</div>`;

  return layout({ title: 'Tra Cứu Đơn Hàng — CutTayShop', body });
}

/* --------------------------------------------------------------- flash sale */

export function renderFlashSale(model) {
  const chips = model.categories
    .map((cat) => `<a href="/danh-muc/${esc(cat.slug)}" class="filter-chip">${esc(cat.name)}</a>`)
    .join('\n    ');

  const body = `${pageHeaderEditorial({
    badgeClass: 'badge-peach',
    badgeIcon: '⚡',
    badgeText: 'Khung giờ vàng giảm sốc',
    title: 'Ưu đãi sản phẩm',
    subtitle: 'Xem các sản phẩm đang được giảm giá.',
  })}

<div class="container-custom" style="padding-top: 32px; padding-bottom: 64px;">
  <div class="filter-chips-row" style="margin-bottom: 28px;">
    <a href="/flash-sale" class="filter-chip active">Tất cả deal</a>
    ${chips}
  </div>

  <div class="product-grid">
${model.deals.map((p) => `    ${productCard(p)}`).join('\n')}
  </div>
</div>`;

  return layout({ title: 'Flash Sale Deal Giờ Vàng — CutTayShop', body, active: 'promo' });
}

/* --------------------------------------------------------------- khuyến mãi */

function couponTicket(coupon, { copyButton }) {
  const value = coupon.discountPercent != null
    ? `${coupon.discountPercent}%`
    : `${coupon.discountAmount / 1000}K`;

  const action = copyButton
    ? `<button type="button" class="btn-copy-coupon" data-copy="${esc(coupon.code)}">
                <span class="copy-code-text">${esc(coupon.code)}</span>
                <span class="copy-action-btn">Lưu mã</span>
              </button>`
    : `<a href="/gio-hang" class="btn-pill btn-pill-primary btn-sm" style="margin-left: auto;">Dùng ngay</a>`;

  return `<div class="coupon-ticket-card" data-coupon-code="${esc(coupon.code)}">
          <div class="ticket-left">
            <div class="ticket-type">VOUCHER</div>
            <div class="ticket-val"><span>${value}</span></div>
            <div class="ticket-off">GIẢM</div>
          </div>
          <div class="ticket-divider"></div>
          <div class="ticket-right">
            <h3 class="ticket-title">${esc(coupon.title)}</h3>
            <p class="ticket-desc">${esc(coupon.description)}</p>
            <div class="ticket-meta">
              <span class="ticket-hsd">HSD: ${dmy(coupon.validUntil)}</span>
              ${action}
            </div>
          </div>
        </div>`;
}

export function renderPromotionIndex(model) {
  const campaigns = model.banners.map((banner) => `
        <div class="campaign-banner-card" style="background-color: ${esc(banner.bgColorHex)};">
          <div class="campaign-info">
            <span class="campaign-cat">${esc(banner.categoryTitle)}</span>
            <h3 class="campaign-headline">${esc(banner.promoLabel)} <strong>${esc(banner.highlightNumber)}</strong></h3>
            <a href="${esc(banner.ctaLink)}" class="btn-pill btn-pill-primary">${esc(banner.ctaText)}</a>
          </div>
          <div class="campaign-visual">
            <img src="${esc(banner.imageUrl)}" alt="${esc(banner.categoryTitle)}" width="160" height="160" loading="lazy" />
          </div>
        </div>`).join('\n');

  const body = `${pageHeaderEditorial({
    badgeClass: 'badge-mint',
    badgeIcon: '🎁',
    badgeText: 'Tiết kiệm tối đa cùng CutTayShop',
    title: 'Kho Voucher & Ưu Đãi Đặc Quyền',
    subtitle: 'Thu thập các mã giảm giá hấp dẫn, miễn phí vận chuyển và ưu đãi đặc quyền theo ngành hàng.',
  })}

<div class="container-custom" style="padding-top: 32px; padding-bottom: 64px;">
  <div class="promo-section-block">
    <div class="section-title-wrap">
      <h2 class="section-title">Mã Giảm Giá Sẵn Sàng Lưu</h2>
      <p class="section-desc">Nhấn vào mã để sao chép và tự động áp dụng tại giỏ hàng của bạn.</p>
    </div>

    <div class="coupons-grid">
${model.coupons.map((c) => `      ${couponTicket(c, { copyButton: true })}`).join('\n')}
    </div>
  </div>

  <div class="promo-section-block" style="margin-top: 48px;">
    <div class="section-title-wrap">
      <h2 class="section-title">Chiến Dịch Nổi Bật</h2>
    </div>
    <div class="promo-campaign-grid">
${campaigns}
    </div>
  </div>

  <div class="promo-section-block" style="margin-top: 48px;">
    <div class="section-title-wrap" style="display: flex; justify-content: space-between; align-items: flex-end;">
      <div>
        <h2 class="section-title">Deal Hot Đang Diễn Ra</h2>
        <p class="section-desc">Giá ưu đãi trực tiếp không cần nhập mã.</p>
      </div>
      <a href="/flash-sale" class="btn-pill btn-pill-secondary">Xem tất cả flash sale →</a>
    </div>

    <div class="product-grid" style="margin-top: 24px;">
${model.hotDeals.map((p) => `      ${productCard(p)}`).join('\n')}
    </div>
  </div>
</div>`;

  return layout({ title: 'Trung Tâm Khuyến Mãi & Voucher — CutTayShop', body, active: 'promo' });
}

/* ----------------------------------------------------------------- wishlist */

export function renderWishlist({ saved, suggestions, isLoggedIn }) {
  const hasSaved = saved.length > 0;
  const cards = (products, isSaved) => `<div class="wishlist-grid">
    ${products.map((product) => productCard(product, { wishlist: true, saved: isSaved })).join('\n')}
  </div>`;

  const empty = `<section class="wishlist-state" aria-labelledby="wishlist-state-heading">
    <div class="wishlist-state-copy">
      <h2 id="wishlist-state-heading">${isLoggedIn ? 'Danh sách của bạn đang trống' : 'Lưu lại những món bạn thích'}</h2>
      <p>${isLoggedIn
        ? 'Bấm vào biểu tượng trái tim trên sản phẩm để lưu và xem lại ở đây.'
        : 'Đăng nhập để lưu sản phẩm vào tài khoản và tìm lại chúng khi cần.'}</p>
      <div class="wishlist-state-actions">
        ${isLoggedIn ? '' : '<a class="btn-pill btn-pill-primary" href="/dang-nhap?returnUrl=%2Fyeu-thich">Đăng nhập</a>'}
        <a class="btn-pill ${isLoggedIn ? 'btn-pill-primary' : 'btn-pill-secondary'}" href="/san-pham">Khám phá sản phẩm</a>
      </div>
    </div>
    <div class="wishlist-art" aria-hidden="true">
      <img class="wishlist-art-headphones" src="/images/compositions/hero/headphones-cutout.webp" alt="" width="691" height="659" />
      <img class="wishlist-art-watch" src="/images/compositions/promos/smartwatch-cutout.webp" alt="" />
    </div>
  </section>
  ${suggestions.length ? `<section class="wishlist-suggestions" aria-labelledby="wishlist-suggestions-heading">
    <h2 id="wishlist-suggestions-heading" class="section-title">Gợi ý cho bạn</h2>
    ${cards(suggestions, false)}
  </section>` : ''}`;

  const body = `<div class="container-custom wishlist-page">
    <nav class="wishlist-breadcrumb" aria-label="Đường dẫn">
      <a href="/">Trang chủ</a><span aria-hidden="true">/</span><span aria-current="page">Yêu thích</span>
    </nav>
    <div class="wishlist-heading">
      <div>
        <h1 id="wishlist-heading">Sản phẩm yêu thích</h1>
        ${hasSaved ? `<p>${saved.length} sản phẩm đã lưu</p>` : ''}
      </div>
      ${hasSaved ? '<a class="btn-pill btn-pill-secondary" href="/gio-hang">Xem giỏ hàng</a>' : ''}
    </div>
    ${hasSaved ? `<section class="wishlist-saved" aria-labelledby="wishlist-heading">${cards(saved, true)}</section>` : empty}
  </div>`;

  return layout({ title: 'Sản phẩm yêu thích', body, active: 'wishlist' });
}

/* ------------------------------------------------------------------ so sánh */

export function renderCompare(products) {
  const list = products.slice(0, 3);

  const headerCells = list.map((p) => `
            <th style="min-width: 260px;">
              <div class="compare-prod-card">
                <img src="${esc(p.imageUrl)}" alt="${esc(p.name)}" class="compare-img" width="120" height="120" />
                <h3 class="compare-prod-name"><a href="/san-pham/${esc(p.slug)}">${esc(p.name)}</a></h3>
                <div class="compare-price">${n0(p.price)} ₫</div>
                <button type="button" class="btn-pill btn-pill-primary btn-sm btn-block" data-add-to-cart="${p.id}" style="margin-top: 8px;">
                  Thêm vào giỏ
                </button>
              </div>
            </th>`).join('');

  const row = (label, cellFn) => `        <tr>
          <td class="compare-row-label">${label}</td>
${list.map((p) => `          <td>${cellFn(p)}</td>`).join('\n')}
        </tr>`;

  const body = `${pageHeaderEditorial({
    badgeClass: 'badge-sky',
    badgeIcon: '⚖️',
    badgeText: 'Đưa ra quyết định mua sắm thông thái',
    title: 'So Sánh Sản Phẩm',
    subtitle: 'Đặt cạnh nhau để so sánh chi tiết tính năng, thông số kỹ thuật, giá thành và đánh giá thực tế.',
  })}

<div class="container-custom" style="padding-top: 32px; padding-bottom: 64px;">
  <div class="compare-table-wrapper" style="overflow-x: auto;">
    <table class="compare-table">
      <thead>
        <tr>
          <th style="min-width: 180px;">Tiêu chí so sánh</th>${headerCells}
        </tr>
      </thead>
      <tbody>
${row('Thương hiệu', (p) => `<strong>${esc(p.brand)}</strong>`)}
${row('Ngành hàng', (p) => `<a href="/danh-muc/${esc(p.categorySlug)}">${esc(p.categoryName)}</a>`)}
${row('Đánh giá', (p) => `<span class="rating-badge">★ ${p.rating}</span>
              <span class="text-muted" style="font-size: 0.8rem;">(${p.reviewCount} nhận xét)</span>`)}
${row('Tình trạng', (p) => (p.inStock
    ? '<span class="stock-status in-stock">● Còn hàng</span>'
    : '<span class="stock-status out-of-stock">● Hết hàng tạm thời</span>'))}
${row('Mô tả tóm tắt', (p) => `<span style="font-size: 0.875rem; color: var(--color-text-secondary); line-height: 1.5;">${esc(p.shortDescription)}</span>`)}
      </tbody>
    </table>
  </div>
</div>`;

  return layout({ title: 'So Sánh Sản Phẩm — CutTayShop', body });
}
