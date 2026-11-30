import * as repo from '../repository.mjs';
import { sendHtml, redirect } from '../http/utils.mjs';
import { usesSecureCookies } from '../http/session.mjs';
import {
  hashPassword, verifyPassword, newSessionToken, sessionExpiry, sessionCookie, clearSessionCookie,
  validEmail, validPassword,
} from '../auth.mjs';
import {
  renderAccountIndex, renderAccountOrders, renderAccountOrderDetail, renderAccountAddresses,
  renderAccountVouchers, renderAccountProfile, renderAccountChangePassword, renderAccountReviews,
  renderLogin, renderRegister, renderForgotPassword, renderResetPassword,
} from '../views/account.mjs';
import { render403, render404 } from '../views/errors.mjs';

const text = (value) => typeof value === 'string' ? value.trim() : '';

export function requireLogin(req, res) {
  if (req.user) return false;
  redirect(res, '/dang-nhap?returnUrl=' + encodeURIComponent(req.url));
  return true;
}

export function requireAdmin(req, res) {
  if (req.user?.role === 'admin') return false;
  if (!req.user) {
    redirect(res, '/admin/dang-nhap?returnUrl=' + encodeURIComponent(req.url));
    return true;
  }
  sendHtml(res, render403(), 403);
  return true;
}

export function localTarget(value, fallback) {
  const path = text(value);
  if (!path.startsWith('/') || path.startsWith('//') || /[\\\u0000-\u0020\u007f]/.test(path)) return fallback;
  return path;
}

export function createLoginCheck() {
  const loginAttempts = new Map();
  let loginWindowEnd = 0;
  return (req) => {
    const identifier = text(req.body?.identifier);
    const password = req.body?.password;
    const failure = (status, errorMessage) => ({ identifier, status, errorMessage });
    if (!validEmail(identifier) || typeof password !== 'string' || !password || password.length > 128) {
      return failure(400, 'Vui lòng nhập đúng email và mật khẩu.');
    }
    const now = Date.now();
    if (now >= loginWindowEnd) {
      loginAttempts.clear();
      loginWindowEnd = now + 60_000;
    }
    const ip = req.socket.remoteAddress;
    const attempts = loginAttempts.get(ip) ?? 0;
    if (attempts >= 15) return failure(429, 'Bạn đã thử nhiều lần. Vui lòng thử lại sau một phút.');
    loginAttempts.set(ip, attempts + 1);
    const user = repo.getUserByEmail(identifier);
    if (user?.status !== 'active' || !verifyPassword(password, user.password_hash)) {
      return failure(401, 'Email hoặc mật khẩu không đúng.');
    }
    return { user, identifier };
  };
}

export function registerAccountRoutes(router) {
  const checkLogin = createLoginCheck();

  router.get('/tai-khoan', (req, res) => {
    if (requireLogin(req, res)) return;
    const orders = repo.getUserOrders(req.user.id);
    const coupons = repo.getAvailableCoupons(req.user.id);
    sendHtml(res, renderAccountIndex({
      customerName: req.user.fullName,
      orderCount: orders.length,
      voucherCount: coupons.length,
      recentOrders: orders.slice(0, 5),
      vouchers: coupons,
    }));
  });

  router.get('/tai-khoan/ho-so', (req, res) => {
    if (requireLogin(req, res)) return;
    sendHtml(res, renderAccountProfile({ profile: req.user }));
  });

  router.post('/tai-khoan/ho-so', (req, res) => {
    if (requireLogin(req, res)) return;
    const body = req.body || {};
    const fullName = text(body.fullName);
    const phoneNumber = text(body.phone);
    const birthday = text(body.birthday);
    if (!fullName || fullName.length > 120 || !/^[0-9+ .()-]{7,25}$/.test(phoneNumber)
      || (birthday && !/^\d{4}-\d{2}-\d{2}$/.test(birthday))) {
      return sendHtml(res, renderAccountProfile({ profile: req.user, errorMessage: 'Vui lòng kiểm tra họ tên, số điện thoại và ngày sinh.' }), 400);
    }
    repo.updateUserProfile(req.user.id, { fullName, phoneNumber, email: req.user.email, birthday: birthday || null });
    sendHtml(res, renderAccountProfile({
      profile: repo.getUserById(req.user.id), successMessage: 'Đã cập nhật hồ sơ.',
    }));
  });

  router.get('/tai-khoan/dia-chi', (req, res) => {
    if (requireLogin(req, res)) return;
    sendHtml(res, renderAccountAddresses(repo.getAddresses(req.user.id)));
  });

  router.post('/tai-khoan/dia-chi', (req, res) => {
    if (requireLogin(req, res)) return;
    const body = req.body || {};
    const id = Number(body.id || 0);
    const addresses = repo.getAddresses(req.user.id);
    if (id && !addresses.some((address) => address.id === id)) return sendHtml(res, render404(), 404);
    if (body.action === 'delete' && id) {
      repo.deleteAddress(req.user.id, id);
      return redirect(res, '/tai-khoan/dia-chi');
    }
    const receiverName = text(body.receiverName);
    const phoneNumber = text(body.phoneNumber);
    const fullAddress = text(body.fullAddress);
    const label = text(body.label) || 'Nhà riêng';
    if (!receiverName || receiverName.length > 120 || !/^[0-9+ .()-]{7,25}$/.test(phoneNumber)
      || !fullAddress || fullAddress.length > 300 || label.length > 50) {
      return sendHtml(res, renderAccountAddresses(addresses, 'Vui lòng kiểm tra thông tin địa chỉ.'), 400);
    }
    repo.saveAddress(req.user.id, id, { receiverName, phoneNumber, fullAddress, label });
    redirect(res, '/tai-khoan/dia-chi');
  });

  router.get('/tai-khoan/don-hang', (req, res) => {
    if (requireLogin(req, res)) return;
    sendHtml(res, renderAccountOrders(repo.getUserOrders(req.user.id), req.query.tab || 'all'));
  });

  router.get('/tai-khoan/don-hang/:code', (req, res) => {
    if (requireLogin(req, res)) return;
    const order = repo.getOrderByCode(req.params.code, req.user.id);
    sendHtml(res, order ? renderAccountOrderDetail(order) : render404(), order ? 200 : 404);
  });

  router.get('/tai-khoan/cuttayshop-plus', (req, res) => {
    if (requireLogin(req, res)) return;
    redirect(res, '/tai-khoan');
  });

  router.get('/tai-khoan/ma-giam-gia', (req, res) => {
    if (requireLogin(req, res)) return;
    sendHtml(res, renderAccountVouchers(repo.getAvailableCoupons(req.user.id)));
  });

  router.get('/tai-khoan/doi-mat-khau', (req, res) => {
    if (requireLogin(req, res)) return;
    sendHtml(res, renderAccountChangePassword({}));
  });

  router.post('/tai-khoan/doi-mat-khau', (req, res) => {
    if (requireLogin(req, res)) return;
    const { currentPassword, newPassword, confirmPassword } = req.body || {};
    if (!validPassword(newPassword) || newPassword !== confirmPassword) {
      return sendHtml(res, renderAccountChangePassword({ errorMessage: 'Mật khẩu mới cần 12–128 ký tự và phải khớp phần xác nhận.' }), 400);
    }
    if (typeof currentPassword !== 'string' || currentPassword.length > 128
      || !verifyPassword(currentPassword, repo.getUserPasswordHash(req.user.id))) {
      return sendHtml(res, renderAccountChangePassword({ errorMessage: 'Mật khẩu hiện tại không đúng.' }), 400);
    }
    repo.updateUserPassword(req.user.id, hashPassword(newPassword));
    repo.logAudit({ userId: req.user.id, action: 'change_password', entity: 'user', entityId: req.user.id });
    res.setHeader('Set-Cookie', clearSessionCookie(usesSecureCookies(req)));
    redirect(res, '/dang-nhap?password=updated');
  });

  router.get('/tai-khoan/danh-gia', (req, res) => {
    if (requireLogin(req, res)) return;
    const products = new Map();
    for (const order of repo.getUserOrders(req.user.id)) {
      if (order.status !== 'Đã giao') continue;
      for (const item of order.items) products.set(item.productId, {
        id: item.productId, imageUrl: item.imageUrl, name: item.productName, slug: item.productSlug,
        reviewed: repo.hasProductReview(req.user.id, item.productId),
      });
    }
    sendHtml(res, renderAccountReviews([...products.values()]));
  });

  router.get('/dang-nhap', (req, res) => {
    if (req.user) return redirect(res, '/tai-khoan');
    sendHtml(res, renderLogin({
      returnUrl: localTarget(req.query.returnUrl, ''),
      registerSuccess: req.query.registered === '1' ? 'Đã tạo tài khoản. Bạn có thể đăng nhập.' : null,
      successMessage: req.query.password === 'updated' ? 'Đã đổi mật khẩu. Hãy đăng nhập bằng mật khẩu mới.' : null,
    }));
  });

  router.post('/dang-nhap', (req, res) => {
    const body = req.body || {};
    const returnUrl = localTarget(body.returnUrl, '');
    const { user, identifier, status, errorMessage } = checkLogin(req);
    if (!user) return sendHtml(res, renderLogin({ identifier, returnUrl, errorMessage }), status);
    if (user.role !== 'customer') return redirect(res, '/admin/dang-nhap', 303);

    const remember = body.rememberMe === 'true';
    const token = newSessionToken();
    repo.deleteSession(req.sessionToken);
    repo.createSession(token, user.id, sessionExpiry(remember));
    repo.purgeExpiredSessions();
    repo.mergeGuestCart(req.guestKey, user.id);
    repo.logAudit({ userId: user.id, action: 'login', entity: 'user', entityId: user.id });
    const cookies = res.getHeader('Set-Cookie') || [];
    res.setHeader('Set-Cookie', [...cookies, sessionCookie(token, remember, usesSecureCookies(req))]);
    redirect(res, returnUrl || '/tai-khoan');
  });

  router.get('/dang-ky', (req, res) => {
    if (req.user) return redirect(res, '/tai-khoan');
    sendHtml(res, renderRegister());
  });

  router.post('/dang-ky', (req, res) => {
    if (req.user) return redirect(res, '/tai-khoan');
    const body = req.body || {};
    const values = { fullName: text(body.fullName), email: text(body.email).toLowerCase(), phoneNumber: text(body.phoneNumber) };
    const errors = {};
    if (!values.fullName || values.fullName.length > 120) errors.fullName = 'Vui lòng nhập họ và tên tối đa 120 ký tự.';
    if (!validEmail(values.email)) errors.email = 'Email không hợp lệ.';
    else if (repo.getUserByEmail(values.email)) errors.email = 'Email này đã được sử dụng.';
    if (!/^[0-9+ .()-]{7,25}$/.test(values.phoneNumber)) errors.phoneNumber = 'Số điện thoại không hợp lệ.';
    if (!validPassword(body.password)) errors.password = 'Mật khẩu cần 12–128 ký tự.';
    if (body.password !== body.confirmPassword) errors.confirmPassword = 'Mật khẩu xác nhận không khớp.';
    if (Object.keys(errors).length) return sendHtml(res, renderRegister({ values, errors }), 400);

    const user = repo.createUser({ ...values, passwordHash: hashPassword(body.password) });
    repo.logAudit({ userId: user.id, action: 'register', entity: 'user', entityId: user.id });
    redirect(res, '/dang-nhap?registered=1');
  });

  router.get('/quen-mat-khau', (req, res) => sendHtml(res, renderForgotPassword()));

  router.get('/dat-lai-mat-khau', (req, res) => {
    const token = req.query.token;
    const valid = repo.getPasswordResetUser(token);
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store');
    sendHtml(res, renderResetPassword({ token: valid ? token : null }), valid ? 200 : 400, { 'Cache-Control': 'no-store' });
  });

  router.post('/dat-lai-mat-khau', (req, res) => {
    res.setHeader('Referrer-Policy', 'no-referrer');
    const { token, newPassword, confirmPassword } = req.body || {};
    const userId = repo.getPasswordResetUser(token);
    const showError = (model) => sendHtml(res, renderResetPassword(model), 400, { 'Cache-Control': 'no-store' });
    if (!userId) return showError({});
    if (!validPassword(newPassword) || newPassword !== confirmPassword) {
      return showError({ token, errorMessage: 'Mật khẩu cần 12–128 ký tự và phải khớp phần xác nhận.' });
    }
    if (!repo.updateUserPassword(userId, hashPassword(newPassword), token)) {
      return showError({});
    }
    repo.logAudit({ userId, action: 'reset_password', entity: 'user', entityId: userId });
    res.setHeader('Set-Cookie', clearSessionCookie(usesSecureCookies(req)));
    redirect(res, '/dang-nhap?password=updated');
  });

  router.get('/xac-minh-email', (req, res) => sendHtml(res, render404(), 404));
  router.get('/dang-nhap-google', (req, res) => sendHtml(res, render404(), 404));

  router.post('/dang-xuat', (req, res) => {
    repo.deleteSession(req.sessionToken);
    res.setHeader('Set-Cookie', clearSessionCookie(usesSecureCookies(req)));
    redirect(res, '/');
  });
}
