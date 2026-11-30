/** Cổng tài khoản khách hàng + Auth — port từ Views/Account & Views/Auth */
import { esc, n0, vnd, dmy, dmyhm } from '../format.mjs';
import { layout, accountNav, alert, breadcrumb } from './partials.mjs';

function accountShell(currentAction, inner) {
  return `<div class="container-custom" style="padding-top: 32px; padding-bottom: 80px;">
  <div class="account-portal-layout">
    <div class="account-sidebar-col">
      ${accountNav(currentAction)}
    </div>

    <div class="account-content-col">
${inner}
    </div>
  </div>
</div>`;
}

/* ------------------------------------------------------------ tổng quan */

export function renderAccountIndex(model) {
  const rows = model.recentOrders.map((order) => {
    const first = order.items[0];
    return `                <tr style="border-bottom: 1px solid var(--color-border);">
                  <td style="padding: 12px;"><strong>${esc(order.orderCode)}</strong></td>
                  <td style="padding: 12px;">${dmy(order.createdAt)}</td>
                  <td style="padding: 12px;">${esc(first ? first.productName : '')} (${order.items.length} món)</td>
                  <td style="padding: 12px;"><strong>${n0(order.totalAmount)} ₫</strong></td>
                  <td style="padding: 12px;"><span class="badge-capsule badge-mint">${esc(order.status)}</span></td>
                  <td style="padding: 12px;">
                    <a href="/tai-khoan/don-hang/${esc(order.orderCode)}" class="btn-pill btn-pill-secondary btn-sm">Chi tiết</a>
                  </td>
                </tr>`;
  }).join('\n');

  const inner = `      <div class="account-welcome-banner">
        <div>
          <h1 class="welcome-title">Xin chào, ${esc(model.customerName)}!</h1>
        </div>
      </div>

      <div class="account-metrics-grid" style="margin-top: 24px;">
        <div class="metric-card">
          <div class="metric-val">${model.orderCount}</div>
          <div class="metric-label">Tổng đơn hàng</div>
        </div>
        <div class="metric-card">
          <div class="metric-val">${model.voucherCount}</div>
          <div class="metric-label">Voucher khả dụng</div>
        </div>
      </div>

      <div class="account-section-card" style="margin-top: 28px;">
        <div class="section-card-header">
          <h2 class="card-title">Đơn hàng gần đây</h2>
          <a href="/tai-khoan/don-hang" class="view-all-link">Xem tất cả đơn hàng →</a>
        </div>

        <div class="orders-table-wrapper" style="overflow-x: auto; margin-top: 16px;">
          <table class="table-styled" style="width: 100%;">
            <thead>
              <tr style="text-align: left; background: var(--color-bg-secondary);">
                <th style="padding: 12px;">Mã đơn</th>
                <th style="padding: 12px;">Ngày đặt</th>
                <th style="padding: 12px;">Sản phẩm</th>
                <th style="padding: 12px;">Tổng tiền</th>
                <th style="padding: 12px;">Trạng thái</th>
                <th style="padding: 12px;">Thao tác</th>
              </tr>
            </thead>
            <tbody>
${rows}
            </tbody>
          </table>
        </div>
      </div>`;

  return layout({ title: 'Tổng Quan Tài Khoản — CutTayShop', body: accountShell('Index', inner) });
}

/* --------------------------------------------------------------- đơn hàng */

export function renderAccountOrders(orders, currentTab) {
  const tab = currentTab || 'all';
  const chip = (href, label, key) =>
    `<a href="${href}" class="filter-chip${tab === key ? ' active' : ''}">${label}</a>`;

  const cards = orders.map((order) => {
    const items = order.items.map((item) => `
                  <div style="display: flex; align-items: center; gap: 16px;">
                    <img src="${esc(item.imageUrl)}" alt="${esc(item.productName)}" style="width: 56px; height: 56px; object-fit: cover; border-radius: var(--radius-sm);" />
                    <div style="flex: 1;">
                      <a href="/san-pham/${esc(item.productSlug)}" style="font-weight: 600; color: var(--color-text-primary);">${esc(item.productName)}</a>
                      <div style="font-size: 0.8125rem; color: var(--color-text-secondary);">${esc(item.variantName || '')} • Số lượng: ${item.quantity}</div>
                    </div>
                    <div style="font-weight: 600;">${n0(item.totalPrice)} ₫</div>
                  </div>`).join('\n');

    return `            <div class="customer-order-card" style="border: 1px solid var(--color-border); border-radius: var(--radius-lg); padding: 20px; background: var(--color-bg-secondary);">
              <div class="order-card-top-bar" style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--color-border); padding-bottom: 12px; margin-bottom: 16px;">
                <div>
                  <span style="font-weight: 700;">Đơn hàng #${esc(order.orderCode)}</span>
                  <span class="text-muted" style="margin-left: 12px; font-size: 0.8125rem;">Ngày đặt: ${dmyhm(order.createdAt)}</span>
                </div>
                <span class="badge-capsule badge-mint">${esc(order.status)}</span>
              </div>

              <div class="order-items-list" style="display: flex; flex-direction: column; gap: 12px;">
${items}
              </div>

              <div class="order-card-bottom-bar" style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--color-border); padding-top: 16px; margin-top: 16px; flex-wrap: wrap; gap: 12px;">
                <div>
                  <span class="text-muted" style="font-size: 0.875rem;">Tổng thanh toán: </span>
                  <strong style="font-size: 1.125rem; color: var(--color-primary);">${n0(order.totalAmount)} ₫</strong>
                </div>
                <div style="display: flex; gap: 10px;">
                  <a href="/tra-cuu-don-hang?code=${encodeURIComponent(order.orderCode)}" class="btn-pill btn-pill-secondary btn-sm">Theo dõi vận chuyển</a>
                  <a href="/tai-khoan/don-hang/${esc(order.orderCode)}" class="btn-pill btn-pill-primary btn-sm">Xem chi tiết đơn</a>
                </div>
              </div>
            </div>`;
  }).join('\n');

  const inner = `      <div class="account-section-card">
        <h1 class="card-title" style="margin-bottom: 8px;">Đơn hàng của tôi</h1>
        <p class="text-muted" style="margin-bottom: 24px;">Theo dõi và kiểm tra trạng thái toàn bộ đơn hàng bạn đã mua.</p>

        <div class="filter-chips-row" style="margin-bottom: 24px;">
          ${chip('/tai-khoan/don-hang', `Tất cả đơn (${orders.length})`, 'all')}
          ${chip('/tai-khoan/don-hang?tab=dang-giao', 'Đang giao', 'dang-giao')}
          ${chip('/tai-khoan/don-hang?tab=da-giao', 'Đã giao', 'da-giao')}
          ${chip('/tai-khoan/don-hang?tab=da-huy', 'Đã hủy', 'da-huy')}
        </div>

        <div class="customer-orders-list" style="display: flex; flex-direction: column; gap: 20px;">
${cards}
        </div>
      </div>`;

  return layout({ title: 'Đơn Hàng Của Tôi — CutTayShop', body: accountShell('Orders', inner) });
}

export function renderAccountOrderDetail(order) {
  const items = order.items.map((item) => `
              <tr style="border-bottom: 1px solid var(--color-border);">
                <td style="padding: 12px; display: flex; align-items: center; gap: 12px;">
                  <img src="${esc(item.imageUrl)}" alt="${esc(item.productName)}" style="width: 50px; height: 50px; object-fit: cover; border-radius: var(--radius-sm);" />
                  <div>
                    <a href="/san-pham/${esc(item.productSlug)}" style="font-weight: 600; color: var(--color-text-primary);">${esc(item.productName)}</a>
                    <div style="font-size: 0.8125rem; color: var(--color-text-muted);">${esc(item.variantName || '')}</div>
                  </div>
                </td>
                <td style="padding: 12px;">${n0(item.unitPrice)} ₫</td>
                <td style="padding: 12px;">${item.quantity}</td>
                <td style="padding: 12px; text-align: right; font-weight: 600;">${n0(item.totalPrice)} ₫</td>
              </tr>`).join('\n');

  const discountRow = order.discount > 0
    ? `<div style="display: flex; justify-content: space-between; margin-bottom: 8px; color: var(--color-danger);">
              <span>Giảm giá:</span>
              <span>-${n0(order.discount)} ₫</span>
            </div>`
    : '';

  const tracking = order.trackingNumber
    ? `<span style="font-size: 0.8125rem; color: var(--color-text-muted);">Mã vận đơn: ${esc(order.trackingNumber)}</span>`
    : '';

  const inner = `      <div class="account-section-card">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; flex-wrap: wrap; gap: 12px;">
          <div>
            <a href="/tai-khoan/don-hang" style="font-size: 0.875rem; color: var(--color-primary); font-weight: 600;">← Quay lại danh sách đơn hàng</a>
            <h1 class="card-title" style="margin-top: 8px;">Chi tiết đơn hàng #${esc(order.orderCode)}</h1>
            <span class="text-muted" style="font-size: 0.8125rem;">Đặt ngày: ${dmyhm(order.createdAt)}</span>
          </div>
          <span class="badge-capsule badge-mint" style="font-size: 0.9375rem;">${esc(order.status)}</span>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; margin-bottom: 32px;">
          <div style="padding: 16px; background: var(--color-bg-secondary); border-radius: var(--radius-md);">
            <div style="font-size: 0.8125rem; color: var(--color-text-muted); margin-bottom: 4px;">ĐỊA CHỈ NHẬN HÀNG</div>
            <strong>${esc(order.customerName)}</strong>
            <p style="margin: 4px 0; font-size: 0.875rem;">${esc(order.shippingAddress)}</p>
            <span style="font-size: 0.875rem; color: var(--color-text-secondary);">SĐT: ${esc(order.phoneNumber)}</span>
          </div>

          <div style="padding: 16px; background: var(--color-bg-secondary); border-radius: var(--radius-md);">
            <div style="font-size: 0.8125rem; color: var(--color-text-muted); margin-bottom: 4px;">HÌNH THỨC GIAO HÀNG &amp; THANH TOÁN</div>
            <p style="margin: 4px 0; font-size: 0.875rem;">🚚 ${esc(order.shippingMethod)}</p>
            <p style="margin: 4px 0; font-size: 0.875rem;">💳 ${esc(order.paymentMethod)}</p>
            ${tracking}
          </div>
        </div>

        <h3 style="font-size: 1.125rem; font-weight: 700; margin-bottom: 16px;">Danh sách kiện hàng</h3>
        <table class="table-styled" style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="background: var(--color-bg-secondary); text-align: left;">
              <th style="padding: 12px;">Sản phẩm</th>
              <th style="padding: 12px;">Đơn giá</th>
              <th style="padding: 12px;">Số lượng</th>
              <th style="padding: 12px; text-align: right;">Tạm tính</th>
            </tr>
          </thead>
          <tbody>
${items}
          </tbody>
        </table>

        <div style="max-width: 320px; margin-left: auto; margin-top: 24px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
            <span>Tạm tính:</span>
            <span>${n0(order.subtotal)} ₫</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
            <span>Phí vận chuyển:</span>
            <span>${n0(order.shippingFee)} ₫</span>
          </div>
          ${discountRow}
          <div style="border-top: 1px solid var(--color-border); padding-top: 12px; display: flex; justify-content: space-between; font-weight: 700; font-size: 1.125rem;">
            <span>Tổng cộng:</span>
            <span style="color: var(--color-primary);">${n0(order.totalAmount)} ₫</span>
          </div>
        </div>
      </div>`;

  return layout({
    title: `Chi Tiết Đơn Hàng #${order.orderCode} — CutTayShop`,
    body: accountShell('OrderDetail', inner),
  });
}

/* -------------------------------------------------------------- địa chỉ */

export function renderAccountAddresses(addresses, errorMessage) {
  const form = (address = {}) => `<form action="/tai-khoan/dia-chi" method="post" class="account-section-card" style="margin-top: 16px;">
    <input type="hidden" name="id" value="${address.id || ''}" />
    <h2 class="card-title">${address.id ? 'Chỉnh sửa địa chỉ' : 'Thêm địa chỉ'}</h2>
    <label class="form-group">Tên người nhận
      <input class="form-control" name="receiverName" autocomplete="name" value="${esc(address.receiverName || '')}" maxlength="120" required />
    </label>
    <label class="form-group">Điện thoại
      <input class="form-control" name="phoneNumber" type="tel" autocomplete="tel" value="${esc(address.phoneNumber || '')}" maxlength="25" required />
    </label>
    <label class="form-group">Địa chỉ đầy đủ
      <input class="form-control" name="fullAddress" autocomplete="street-address" value="${esc(address.fullAddress || '')}" maxlength="300" required />
    </label>
    <label class="form-group">Nhãn địa chỉ
      <input class="form-control" name="label" value="${esc(address.label || '')}" placeholder="Nhà riêng" maxlength="50" />
    </label>
    <button type="submit" class="btn-pill btn-pill-primary">Lưu địa chỉ</button>
    ${address.id ? '<button type="submit" name="action" value="delete" formnovalidate class="btn-pill btn-pill-secondary">Xóa địa chỉ</button>' : ''}
  </form>`;
  const inner = `<h1 class="card-title">Sổ địa chỉ nhận hàng</h1>
    ${errorMessage ? alert('danger', errorMessage) : ''}
    ${addresses.map(form).join('')}
    ${form()}`;
  return layout({ title: 'Sổ Địa Chỉ — CutTayShop', body: accountShell('Addresses', inner) });
}


/* -------------------------------------------------------------- voucher */

export function renderAccountVouchers(coupons) {
  const cards = coupons.map((coupon) => {
    const value = coupon.discountPercent != null
      ? `${coupon.discountPercent}%`
      : `${coupon.discountAmount / 1000}K`;

    return `            <div class="coupon-ticket-card" data-coupon-code="${esc(coupon.code)}">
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
                  <a href="/gio-hang?coupon=${encodeURIComponent(coupon.code)}" class="btn-pill btn-pill-primary btn-sm" style="margin-left: auto;">Dùng ngay</a>
                </div>
              </div>
            </div>`;
  }).join('\n');

  const inner = `      <div class="account-section-card">
        <h1 class="card-title" style="margin-bottom: 8px;">Ví mã giảm giá của tôi</h1>
        <p class="text-muted" style="margin-bottom: 24px;">Các voucher đang có hiệu lực trong tài khoản của bạn.</p>

        <div class="coupons-grid">
${cards || '<p>Bạn chưa có voucher phù hợp đang hiệu lực.</p>'}
        </div>
      </div>`;

  return layout({ title: 'Ví Voucher Của Tôi — CutTayShop', body: accountShell('Vouchers', inner) });
}

/* -------------------------------------------------------------- hội viên */

export function renderAccountProfile({ profile, successMessage, errorMessage }) {
  const success = successMessage ? alert('success', successMessage) : '';
  const error = errorMessage ? alert('danger', errorMessage) : '';

  const inner = `      <div class="account-section-card">
        <h1 class="card-title" style="margin-bottom: 8px;">Thông tin hồ sơ cá nhân</h1>
        <p class="text-muted" style="margin-bottom: 24px;">Cập nhật thông tin liên hệ của bạn.</p>

        ${success}
        ${error}

        <form action="/tai-khoan/ho-so" method="post" style="max-width: 600px;">
          <div class="form-group" style="margin-bottom: 16px;">
            <label class="form-label">Họ và tên</label>
            <input type="text" name="fullName" class="form-control" value="${esc(profile.fullName)}" required />
          </div>

          <div class="form-group" style="margin-bottom: 16px;">
            <label class="form-label">Số điện thoại</label>
            <input type="tel" name="phone" class="form-control" value="${esc(profile.phoneNumber)}" required />
          </div>

          <div class="form-group" style="margin-bottom: 16px;">
            <label class="form-label">Email</label>
            <input type="email" name="email" class="form-control" value="${esc(profile.email)}" readonly />
          </div>

          <div class="form-group" style="margin-bottom: 24px;">
            <label class="form-label">Ngày sinh</label>
            <input type="date" name="birthday" class="form-control" value="${esc(profile.birthday || '')}" />
          </div>

          <button type="submit" class="btn-pill btn-pill-primary btn-pill-lg">
            Lưu thay đổi →
          </button>
        </form>
      </div>`;

  return layout({ title: 'Hồ Sơ Cá Nhân — CutTayShop', body: accountShell('Profile', inner) });
}

/* -------------------------------------------------------------- đổi mật khẩu */

export function renderAccountChangePassword({ successMessage, errorMessage }) {
  const success = successMessage ? alert('success', successMessage) : '';
  const error = errorMessage ? alert('danger', errorMessage) : '';

  const inner = `      <div class="account-section-card">
        <h1 class="card-title" style="margin-bottom: 8px;">Đổi mật khẩu tài khoản</h1>
        <p class="text-muted" style="margin-bottom: 24px;">Để bảo mật tài khoản, vui lòng không chia sẻ mật khẩu cho người khác.</p>

        ${success}
        ${error}

        <form action="/tai-khoan/doi-mat-khau" method="post" style="max-width: 500px;">
          <div class="form-group" style="margin-bottom: 16px;">
            <label class="form-label">Mật khẩu hiện tại <span class="required">*</span></label>
            <input type="password" name="currentPassword" class="form-control" autocomplete="current-password" maxlength="128" placeholder="••••••••" required />
          </div>

          <div class="form-group" style="margin-bottom: 16px;">
            <label class="form-label">Mật khẩu mới <span class="required">*</span></label>
            <input type="password" name="newPassword" class="form-control" autocomplete="new-password" minlength="12" maxlength="128" required />
          </div>

          <div class="form-group" style="margin-bottom: 24px;">
            <label class="form-label">Xác nhận mật khẩu mới <span class="required">*</span></label>
            <input type="password" name="confirmPassword" class="form-control" autocomplete="new-password" minlength="12" maxlength="128" required />
          </div>

          <button type="submit" class="btn-pill btn-pill-primary btn-pill-lg">
            Cập nhật mật khẩu →
          </button>
        </form>
      </div>`;

  return layout({ title: 'Đổi Mật Khẩu — CutTayShop', body: accountShell('ChangePassword', inner) });
}

/* -------------------------------------------------------------- đánh giá */

export function renderAccountReviews(products) {
  const rows = products.map((prod) => `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 16px; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-bg-secondary); flex-wrap: wrap; gap: 16px;">
              <div style="display: flex; align-items: center; gap: 16px;">
                <img src="${esc(prod.imageUrl)}" alt="${esc(prod.name)}" style="width: 60px; height: 60px; object-fit: cover; border-radius: var(--radius-sm);" />
                <div>
                  <a href="/san-pham/${esc(prod.slug)}" style="font-weight: 600; color: var(--color-text-primary);">${esc(prod.name)}</a>
                </div>
              </div>
              ${prod.reviewed ? '<span>Đã gửi đánh giá</span>' : `<form method="post" action="/api/v1/reviews" data-review-form style="width: 100%;">
                <input type="hidden" name="productId" value="${prod.id}" />
                <label>Điểm đánh giá
                  <select name="rating" class="form-control">
                    <option value="5">5 sao</option><option value="4">4 sao</option><option value="3">3 sao</option><option value="2">2 sao</option><option value="1">1 sao</option>
                  </select>
                </label>
                <label>Nội dung
                  <textarea name="comment" class="form-control" rows="3" minlength="5" maxlength="2000" required></textarea>
                </label>
                <button type="submit" class="btn-pill btn-pill-primary btn-sm">Gửi đánh giá</button>
                <p role="status" data-review-status></p>
              </form>`}
            </div>`).join('\n');

  const inner = `      <div class="account-section-card">
        <h1 class="card-title" style="margin-bottom: 8px;">Đánh giá sản phẩm</h1>
        <p class="text-muted" style="margin-bottom: 24px;">Sản phẩm từ các đơn đã giao của bạn.</p>

        <div class="reviews-products-list" style="display: flex; flex-direction: column; gap: 16px;">
${rows || '<p>Bạn chưa có sản phẩm nào đã nhận để đánh giá.</p>'}
        </div>
      </div>`;

  return layout({ title: 'Đánh Giá Của Tôi — CutTayShop', body: accountShell('Reviews', inner) });
}

/* ------------------------------------------------------------------- auth */

function authShell(title, inner) {
  return layout({
    title,
    body: `<div class="container-custom" style="padding-top: 48px; padding-bottom: 80px; max-width: 480px;">
  <div class="auth-card">
${inner}
  </div>
</div>`,
  });
}

export function renderLogin({ errorMessage, registerSuccess, successMessage, returnUrl, identifier } = {}) {
  return authShell('Đăng nhập — CutTayShop', `<div class="auth-card-header">
    <h1 class="auth-title">Chào mừng trở lại!</h1>
    <p class="auth-subtitle">Đăng nhập để quản lý tài khoản và theo dõi đơn hàng.</p>
  </div>
  ${registerSuccess ? alert('success', registerSuccess) : ''}
  ${successMessage ? alert('success', successMessage) : ''}
  ${errorMessage ? alert('danger', errorMessage) : ''}
  <form action="/dang-nhap" method="post">
    <input type="hidden" name="returnUrl" value="${esc(returnUrl || '')}" />
    <div class="form-group" style="margin-bottom: 16px;">
      <label class="form-label" for="login-email">Email</label>
      <input id="login-email" name="identifier" class="form-control" type="email" autocomplete="username" value="${esc(identifier || '')}" maxlength="254" required />
    </div>
    <div class="form-group" style="margin-bottom: 16px;">
      <label class="form-label" for="login-password">Mật khẩu</label>
      <input id="login-password" name="password" class="form-control" type="password" autocomplete="current-password" maxlength="128" required />
    </div>
    <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-bottom: 20px;">
      <label><input type="checkbox" name="rememberMe" value="true" /> Ghi nhớ đăng nhập</label>
      <a href="/quen-mat-khau" style="color: var(--color-primary);">Quên mật khẩu?</a>
    </div>
    <button type="submit" class="btn-pill btn-pill-primary btn-pill-lg" style="width: 100%;">Đăng nhập</button>
  </form>
  <p style="text-align: center; margin-top: 24px;">
    Chưa có tài khoản? <a href="/dang-ky" style="color: var(--color-primary); font-weight: 600;">Đăng ký</a>
  </p>`);
}

export function renderRegister({ errors = {}, values = {} } = {}) {
  const field = (name, label, type, autocomplete, constraints) => `<div class="form-group" style="margin-bottom: 16px;">
    <label class="form-label" for="register-${name}">${label}</label>
    <input id="register-${name}" name="${name}" type="${type}" class="form-control" autocomplete="${autocomplete}" ${constraints}${type === 'password' ? '' : ` value="${esc(values[name] || '')}"`} required />
    ${errors[name] ? `<span class="field-validation-error">${esc(errors[name])}</span>` : ''}
  </div>`;

  return authShell('Đăng ký — CutTayShop', `<div class="auth-card-header">
    <h1 class="auth-title">Tạo tài khoản CutTayShop</h1>
  </div>
  <form action="/dang-ky" method="post">
    ${field('fullName', 'Họ và tên', 'text', 'name', 'maxlength="120"')}
    ${field('email', 'Email', 'email', 'email', 'maxlength="254"')}
    ${field('phoneNumber', 'Số điện thoại', 'tel', 'tel', 'maxlength="25"')}
    ${field('password', 'Mật khẩu (từ 12 ký tự)', 'password', 'new-password', 'minlength="12" maxlength="128"')}
    ${field('confirmPassword', 'Xác nhận mật khẩu', 'password', 'new-password', 'minlength="12" maxlength="128"')}
    <button type="submit" class="btn-pill btn-pill-primary btn-pill-lg" style="width: 100%;">Đăng ký</button>
  </form>
  <p style="text-align: center; margin-top: 24px;">Đã có tài khoản? <a href="/dang-nhap">Đăng nhập</a></p>`);
}

export function renderForgotPassword() {
  return authShell('Khôi phục mật khẩu — CutTayShop', `<div class="auth-card-header">
    <h1 class="auth-title">Quên mật khẩu?</h1>
    <p class="auth-subtitle">Liên hệ cửa hàng và cung cấp email tài khoản. Quản trị viên sẽ xác minh yêu cầu trước khi cấp liên kết đặt lại dùng một lần.</p>
  </div>
  <a href="/lien-he" class="btn-pill btn-pill-primary">Liên hệ hỗ trợ</a>
  <a href="/dang-nhap" class="btn-pill btn-pill-secondary">Quay lại đăng nhập</a>`);
}

export function renderResetPassword({ token, errorMessage } = {}) {
  return authShell('Đặt lại mật khẩu — CutTayShop', `<div class="auth-card-header">
    <h1 class="auth-title">Đặt lại mật khẩu</h1>
  </div>
  ${errorMessage ? alert('danger', errorMessage) : ''}
  ${token ? `<form method="post" action="/dat-lai-mat-khau">
    <input type="hidden" name="token" value="${esc(token)}" />
    <label class="form-group">Mật khẩu mới
      <input name="newPassword" class="form-control" type="password" autocomplete="new-password" minlength="12" maxlength="128" required />
    </label>
    <label class="form-group">Xác nhận mật khẩu
      <input name="confirmPassword" class="form-control" type="password" autocomplete="new-password" minlength="12" maxlength="128" required />
    </label>
    <button type="submit" class="btn-pill btn-pill-primary">Đặt lại mật khẩu</button>
  </form>` : `<p>Liên kết đã hết hạn hoặc đã được dùng.</p><a href="/quen-mat-khau">Yêu cầu hỗ trợ</a>`}`);
}
