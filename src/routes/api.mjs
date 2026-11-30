/** API JSON — giỏ hàng, wishlist, tìm kiếm, voucher, đánh giá, AI (dữ liệu thật từ SQLite). */
import * as repo from '../repository.mjs';
import { sendJson } from '../http/utils.mjs';
import { cartIdentity } from '../http/session.mjs';
import { n0 } from '../format.mjs';
import { registerChatRoute } from './chat.mjs';

export function registerApiRoutes(router) {
  /* ------------------------------------------------------- gợi ý tìm kiếm */

  router.get('/Home/SearchSuggestions', (req, res) => {
    const q = (req.query.q || '').trim();
    const results = repo.searchProducts(q).slice(0, 5);

    sendJson(res, results.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: `${n0(p.price)}₫`,
      originalPrice: p.originalPrice > 0 ? `${n0(p.originalPrice)}₫` : null,
      imageUrl: p.imageUrl,
      categoryName: p.categoryName,
    })));
  });

  router.get('/api/v1/search/quick', (req, res) => {
    const q = (req.query.q || '').trim();
    if (!q) return sendJson(res, { products: [] });

    const products = repo.searchProducts(q).slice(0, 6).map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: p.price,
      originalPrice: p.originalPrice,
      imageUrl: p.imageUrl,
      categoryName: p.categoryName,
      rating: p.rating,
    }));

    sendJson(res, { products });
  });

  /* ------------------------------------------------------------------- cart */

  router.get('/api/v1/cart', (req, res) => {
    sendJson(res, repo.getCart(cartIdentity(req)));
  });

  router.post('/api/v1/cart/add', (req, res) => {
    const productId = Number(req.body?.productId);
    const variantId = req.body?.variantId ? Number(req.body.variantId) : null;
    const quantity = Number(req.body?.quantity ?? 1);

    if (!Number.isSafeInteger(productId) || productId < 1 || !Number.isSafeInteger(quantity) || quantity < 1
      || (variantId !== null && (!Number.isSafeInteger(variantId) || variantId < 1))) {
      return sendJson(res, { success: false, message: 'Thông tin sản phẩm không hợp lệ.' }, 400);
    }
    const product = repo.getProductById(productId);
    if (!product) {
      return sendJson(res, { success: false, message: 'Sản phẩm không tồn tại' }, 404);
    }

    const identity = cartIdentity(req);
    const existing = repo.getCart(identity).items.filter((item) => item.productId === productId)
      .reduce((count, item) => count + item.quantity, 0);
    if (!product.inStock || (variantId && !product.variants.some((variant) => variant.id === variantId && variant.inStock))
      || quantity + existing > product.totalStock) {
      return sendJson(res, { success: false, message: 'Sản phẩm hoặc số lượng này hiện không còn hàng.' }, 409);
    }
    const cart = repo.addCartItem({
      ...identity,
      productId,
      variantId,
      quantity,
    });

    sendJson(res, {
      success: true,
      message: `Đã thêm "${product.name}" vào giỏ hàng thành công!`,
      cart,
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        price: product.price,
        imageUrl: product.imageUrl,
      },
    });
  });

  router.post('/api/v1/cart/update', (req, res) => {
    const itemId = Number(req.body?.itemId);
    const quantity = Number(req.body?.quantity);

    if (!Number.isSafeInteger(itemId) || itemId < 1 || !Number.isSafeInteger(quantity) || quantity < 0) {
      return sendJson(res, { success: false, message: 'Tham số không hợp lệ' }, 400);
    }

    const identity = cartIdentity(req);
    const items = repo.getCart(identity).items;
    const item = items.find((row) => row.id === itemId);
    if (!item) return sendJson(res, { success: false, message: 'Không tìm thấy sản phẩm trong giỏ.' }, 404);
    const others = items.filter((row) => row.id !== itemId && row.productId === item.productId)
      .reduce((count, row) => count + row.quantity, 0);
    if (quantity > item.quantity && (quantity + others > item.totalStock || (item.variantId && !item.variantAvailable))) {
      return sendJson(res, { success: false, message: 'Số lượng trong kho không đủ.' }, 409);
    }
    const cart = repo.updateCartItem({ ...identity, itemId, quantity });
    sendJson(res, { success: true, cart });
  });

  router.post('/api/v1/cart/remove', (req, res) => {
    const itemId = Number(req.body?.itemId);
    if (!Number.isSafeInteger(itemId) || itemId < 1) return sendJson(res, { success: false, message: 'Thiếu itemId' }, 400);

    const cart = repo.removeCartItem({ ...cartIdentity(req), itemId });
    sendJson(res, { success: true, cart });
  });

  router.post('/api/v1/cart/apply-coupon', (req, res) => {
    const code = typeof req.body?.code === 'string' ? req.body.code.trim().slice(0, 64) : '';
    const cart = repo.getCart(cartIdentity(req));
    const result = repo.evaluateCartCoupon(cart, code, req.user?.id);
    sendJson(res, result, result.success ? 200 : 400);
  });

  /* --------------------------------------------------------------- wishlist */

  router.post('/api/v1/wishlist/toggle', (req, res) => {
    if (!req.user) {
      return sendJson(res, {
        success: false,
        requiresLogin: true,
        message: 'Vui lòng đăng nhập để lưu sản phẩm yêu thích',
      }, 401);
    }

    const productId = Number(req.body?.productId);
    const product = repo.getProductById(productId);
    if (!product) {
      return sendJson(res, { success: false, message: 'Sản phẩm không tồn tại' }, 404);
    }

    const result = repo.toggleWishlist(req.user.id, productId);
    sendJson(res, {
      success: true,
      added: result.added,
      productId: product.id,
      productName: product.name,
      message: result.added
        ? `Đã lưu "${product.name}" vào yêu thích`
        : `Đã bỏ "${product.name}" khỏi yêu thích`,
    });
  });

  router.get('/api/v1/wishlist', (req, res) => {
    if (!req.user) return sendJson(res, { products: [] });
    sendJson(res, {
      products: repo.getWishlist(req.user.id).map((p) => ({
        id: p.id, name: p.name, slug: p.slug, price: p.price, imageUrl: p.imageUrl,
      })),
    });
  });

  /* ---------------------------------------------------------------- reviews */

  router.post('/api/v1/reviews', (req, res) => {
    if (!req.user) {
      return sendJson(res, { success: false, requiresLogin: true, message: 'Vui lòng đăng nhập để đánh giá' }, 401);
    }

    const productId = Number(req.body?.productId);
    const rating = Number(req.body?.rating);
    const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
    if (!Number.isSafeInteger(productId) || productId < 1 || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return sendJson(res, { success: false, message: 'Vui lòng chọn từ 1 đến 5 sao.' }, 400);
    }

    if (!repo.getProductById(productId)) {
      return sendJson(res, { success: false, message: 'Sản phẩm không tồn tại' }, 404);
    }
    if (!repo.hasDeliveredProduct(req.user.id, productId)) {
      return sendJson(res, { success: false, message: 'Bạn có thể đánh giá sau khi đã nhận sản phẩm.' }, 403);
    }
    if (repo.hasProductReview(req.user.id, productId)) {
      return sendJson(res, { success: false, message: 'Bạn đã gửi đánh giá cho sản phẩm này.' }, 409);
    }
    if (comment.length < 5 || comment.length > 2000) {
      return sendJson(res, { success: false, message: 'Nội dung đánh giá cần từ 5 đến 2.000 ký tự.' }, 400);
    }

    repo.addReview({
      productId,
      userId: req.user.id,
      authorName: req.user.fullName,
      rating,
      comment,
    });

    sendJson(res, {
      success: true,
      message: 'Cảm ơn bạn! Đánh giá đang chờ kiểm duyệt trước khi hiển thị.',
    });
  });

  registerChatRoute(router);
}
