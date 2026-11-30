# Tài liệu ôn bảo vệ CutTayShop

Sổ tay môn Phát triển phần mềm dành cho Nguyễn Tấn Dũng, Nguyễn Như Tùng Dương và Lê Hải Dương. Mỗi chương đi từ khái niệm đến luồng chạy, giải thích code và chỉ vị trí để mở khi demo. Cuối tài liệu có câu hỏi và câu trả lời riêng cho từng thành viên.

Mã nguồn tham chiếu ở [commit 1224921](https://github.com/leduwn/CutTayShop/commit/122492178e617e010018338d7b8e14bfbad3d0a1). Bấm tên tệp để mở đúng đoạn. Dấu … trong ví dụ biểu thị các dòng đã lược.

## Mục lục

- [Kiến thức chung](#kiến-thức-chung)
  - [Kiến trúc và cách đọc mã nguồn](#kiến-trúc-và-cách-đọc-mã-nguồn)
- [Nguyễn Tấn Dũng](#nguyễn-tấn-dũng)
  - [Phân tích yêu cầu và sơ đồ Use Case](#phân-tích-yêu-cầu-và-sơ-đồ-use-case)
  - [Mô hình dữ liệu ERD và dữ liệu khởi tạo](#mô-hình-dữ-liệu-erd-và-dữ-liệu-khởi-tạo)
  - [CRUD sản phẩm danh mục và tồn kho](#crud-sản-phẩm-danh-mục-và-tồn-kho)
  - [Nghiệp vụ quản trị đơn hàng và doanh thu](#nghiệp-vụ-quản-trị-đơn-hàng-và-doanh-thu)
  - [Voucher nội dung đánh giá và cài đặt](#voucher-nội-dung-đánh-giá-và-cài-đặt)
- [Nguyễn Như Tùng Dương](#nguyễn-như-tùng-dương)
  - [Đăng ký và kiểm tra dữ liệu phía server](#đăng-ký-và-kiểm-tra-dữ-liệu-phía-server)
  - [Đăng nhập phiên đăng xuất và phân quyền](#đăng-nhập-phiên-đăng-xuất-và-phân-quyền)
  - [Tìm kiếm lọc sắp xếp và phân trang](#tìm-kiếm-lọc-sắp-xếp-và-phân-trang)
  - [API giỏ hàng voucher và đặt đơn COD](#api-giỏ-hàng-voucher-và-đặt-đơn-cod)
  - [API chatbot AI và dữ liệu danh mục](#api-chatbot-ai-và-dữ-liệu-danh-mục)
- [Lê Hải Dương](#lê-hải-dương)
  - [Giao diện chung thanh điều hướng và trang chủ](#giao-diện-chung-thanh-điều-hướng-và-trang-chủ)
  - [Giao diện danh sách và chi tiết sản phẩm](#giao-diện-danh-sách-và-chi-tiết-sản-phẩm)
  - [Giao diện giỏ hàng và danh sách yêu thích](#giao-diện-giỏ-hàng-và-danh-sách-yêu-thích)
  - [Hộp thoại chatbot và giao diện quản trị](#hộp-thoại-chatbot-và-giao-diện-quản-trị)
  - [Bố cục responsive và chế độ sáng tối](#bố-cục-responsive-và-chế-độ-sáng-tối)
  - [JavaScript DOM kiểm tra form và gọi API](#javascript-dom-kiểm-tra-form-và-gọi-api)
- [Câu hỏi bảo vệ và kịch bản demo](#câu-hỏi-bảo-vệ-và-kịch-bản-demo)
  - [Câu hỏi bảo vệ cho Nguyễn Tấn Dũng](#câu-hỏi-bảo-vệ-cho-nguyễn-tấn-dũng)
  - [Câu hỏi bảo vệ cho Nguyễn Như Tùng Dương](#câu-hỏi-bảo-vệ-cho-nguyễn-như-tùng-dương)
  - [Câu hỏi bảo vệ cho Lê Hải Dương](#câu-hỏi-bảo-vệ-cho-lê-hải-dương)
  - [Kịch bản demo và cách tự ôn](#kịch-bản-demo-và-cách-tự-ôn)

## Kiến thức chung

### Kiến trúc và cách đọc mã nguồn

CutTayShop là website bán hàng dùng Node.js, SQLite và JavaScript thuần. Khi mở một trang, server trả HTML đã dựng từ dữ liệu. Khi bấm nút tăng số lượng hoặc gửi chatbot, JavaScript trên trình duyệt gọi API và cập nhật phần cần thay đổi.

~~~text
Mở trang     → Router → Repository → SQLite → View → HTML
Bấm nút      → DOM event → fetch() → API → JSON → cập nhật DOM
Quản trị    → Phiên admin → Route nghiệp vụ → SQLite → HTML hoặc chuyển trang
~~~

#### Tìm đúng nơi theo câu hỏi

| Câu hỏi | Tệp cần mở | Đọc từ đâu |
| --- | --- | --- |
| Website nhận request ở đâu? | server.mjs · src/http/router.mjs | Khởi tạo server, định tuyến theo phương thức và đường dẫn. |
| Ai quyết định dữ liệu lấy thế nào? | src/routes/ · src/repository.mjs | Route điều phối. Repository truy vấn và xử lý nghiệp vụ. |
| Dữ liệu nằm ở đâu? | src/db.mjs · data/seed.json | Schema, migration, dữ liệu khởi tạo và tệp SQLite lúc chạy. |
| HTML, bố cục và thao tác ở đâu? | src/views/ · public/css/ · public/js/ | View dựng HTML. CSS định dạng. JS bắt sự kiện và cập nhật. |

#### Một route dựng HTML

[src/routes/storefront.mjs · dòng 23-32](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/storefront.mjs#L23-L32)

~~~js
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
~~~

Đọc từ ngoài vào trong. router.get chọn GET /. Repository chuẩn bị các nhóm dữ liệu. renderHome nhận một object, dựng HTML. sendHtml gắn kiểu nội dung text/html để trình duyệt hiển thị.

**Tự kiểm tra.** Đổi từ GET trang chủ sang POST tăng số lượng thì kết quả cần đọc là HTML hay JSON? Mở Network và xem Content-Type của từng request.

[Luồng xử lý request](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/server.mjs#L51-L104)

## Nguyễn Tấn Dũng

### Phân tích yêu cầu và sơ đồ Use Case

**Phân tích yêu cầu** trả lời ai dùng hệ thống, họ muốn làm gì, điều kiện để thực hiện và kết quả mong đợi. **Use Case** diễn tả mục tiêu nhìn từ phía người dùng. Một nút hoặc một màn hình có thể chỉ là một bước trong Use Case.

| Tác nhân | Mục tiêu chính | Điều kiện hoặc kết quả |
| --- | --- | --- |
| Khách chưa đăng nhập | Duyệt, tìm, lọc sản phẩm, dùng chatbot, thêm vào giỏ | Giỏ khách được nhận diện bằng cookie. Đăng nhập để lưu yêu thích hoặc đặt hàng. |
| Khách đã đăng nhập | Quản lý tài khoản, lưu yêu thích, đặt và theo dõi đơn | Đơn và danh sách lưu gắn với tài khoản. Có luồng gửi đánh giá được kiểm tra điều kiện. |
| Quản trị viên | Quản lý danh mục, hàng, đơn, voucher và nội dung | Route kiểm tra phiên và vai trò admin. Thao tác liên quan được ghi nhật ký. |
| Dịch vụ AI Vilao | Sinh câu trả lời hỗ trợ mua sắm | Server CutTayShop gọi dịch vụ bằng cấu hình riêng. |

#### Vẽ lại sơ đồ từ mục tiêu

~~~text
Khách ── Duyệt hàng / Tìm kiếm / Dùng chatbot / Thêm giỏ
Khách có tài khoản ── Lưu yêu thích / Đặt hàng / Xem đơn của mình
Quản trị viên ── Quản lý sản phẩm / Cập nhật đơn / Xem doanh thu
Hỏi chatbot ── CutTayShop ── Dịch vụ AI Vilao
~~~

#### Viết đặc tả cho Use Case đặt hàng

**Điều kiện trước.** Khách có phiên đăng nhập và đã chọn sản phẩm. **Luồng chính.** Nhập thông tin nhận hàng, chọn COD, bấm đặt hàng. Server kiểm tra giỏ, mã giảm giá và tồn kho, sau đó tạo đơn và trả đường dẫn xác nhận.

**Luồng thay thế.** Chưa đăng nhập thì chuyển đến đăng nhập. Form thiếu dữ liệu thì hiển thị lỗi. Tồn kho thay đổi thì giữ giỏ để khách kiểm tra và thử lại.

**Liên kết Use Case với mã.** GET /thanh-toan mở form. POST /thanh-toan nhận dữ liệu. createOrder thực hiện nghiệp vụ. Trong UML, include diễn tả hành vi bắt buộc được dùng chung, còn extend diễn tả hành vi bổ sung theo điều kiện. Ví dụ, kiểm tra tồn là bước bắt buộc của đặt hàng, áp voucher phát sinh khi có mã.

[Use Case đặt hàng trong mã nguồn](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/storefront.mjs#L150-L179)

### Mô hình dữ liệu ERD và dữ liệu khởi tạo

**ERD** mô tả bảng, thuộc tính và quan hệ. **PK** định danh một dòng. **FK** ràng buộc dòng liên quan trong bảng khác. **1–N** nghĩa là một bản ghi cha có thể có nhiều bản ghi con. Quan hệ N–N được biểu diễn qua bảng nối.

| Quan hệ | Cột nối | Ý nghĩa trong CutTayShop |
| --- | --- | --- |
| Danh mục 1–N sản phẩm | categories.slug ↔ products.category_slug | Quan hệ theo slug. Rule chặn xóa được thực thi trong repository. |
| Sản phẩm 1–N biến thể | product_variants.product_id | Các lựa chọn của sản phẩm, mỗi biến thể có giá và trạng thái riêng. |
| Đơn 1–N dòng hàng | order_items.order_id | Mỗi dòng lưu bản chụp tên, ảnh, giá và số lượng lúc đặt. |
| Giỏ 1–N dòng giỏ | cart_items.cart_id | Mỗi dòng lưu sản phẩm, biến thể nếu có và số lượng. |
| Người dùng N–N sản phẩm | wishlist.user_id + product_id | Bảng nối dùng khóa chính ghép để tránh lưu trùng. |

#### Đọc khóa chính ghép trong bảng Yêu thích

[src/db.mjs · dòng 265-270](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/db.mjs#L265-L270)

~~~sql
CREATE TABLE IF NOT EXISTS wishlist (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, product_id)
);
~~~

Một cặp user_id và product_id chỉ xuất hiện một lần. Hai cột REFERENCES là khóa ngoại. ON DELETE CASCADE tự dọn dòng Yêu thích khi bản ghi cha bị xóa. Schema bật PRAGMA foreign_keys để SQLite thực thi ràng buộc.

Toàn bộ thông tin tài khoản, phiên, voucher, bài viết, banner, đánh giá, cài đặt và nhật ký có các bảng riêng. Với sản phẩm thuộc đơn đã đặt, order_items lưu tên và đơn giá tại thời điểm mua để lịch sử vẫn đọc được khi danh mục thay đổi.

#### Seed và migration

Schema dựng bảng khi cần. Migration cập nhật cấu trúc cho dữ liệu cũ. seed(db) đọc dữ liệu mẫu ban đầu để khởi tạo danh mục. getDb() dùng cờ catalog_initialized để kiểm soát việc nạp, nên dữ liệu quản trị được lưu trong SQLite sau các lần khởi động. data/seed.json là nguồn khởi tạo.

[Khởi tạo SQLite và điều kiện nạp seed](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/db.mjs#L475-L501)

[Voucher và đơn hàng trong schema](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/db.mjs#L149-L190)

### CRUD sản phẩm danh mục và tồn kho

**CRUD** là Create, Read, Update và Delete. Với sản phẩm, form thêm hoặc sửa gửi POST đến route quản trị. Route kiểm tra quyền và dữ liệu, gọi repository, ghi nhật ký rồi chuyển về danh sách. GET chỉ dùng để hiển thị danh sách hoặc form.

| Thao tác | Điểm mở code | Nơi dữ liệu thay đổi |
| --- | --- | --- |
| Thêm hoặc sửa sản phẩm | POST /admin/san-pham/them-moi và /chinh-sua/:id | createProduct hoặc updateProduct lưu tên, giá, ảnh, mô tả và thuộc tính khác. |
| Xóa sản phẩm | POST /admin/san-pham/xoa/:id | deleteProduct thực thi DELETE với ID. |
| Xóa danh mục | POST /admin/danh-muc/xoa/:id | deleteCategory chỉ xóa khi không có sản phẩm tham chiếu slug. |
| Nhập kho | POST /admin/san-pham/:id/nhap-kho | Route yêu cầu số nguyên dương. adjustStock cộng vào tồn. |

#### Một điều kiện bảo vệ dữ liệu

[src/repository.mjs · dòng 1133-1136](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/repository.mjs#L1133-L1136)

~~~js
export function deleteCategory(id) {
  return Boolean(db().prepare(`DELETE FROM categories WHERE id = ?
    AND NOT EXISTS (SELECT 1 FROM products WHERE category_slug = categories.slug COLLATE NOCASE)`).run(id).changes);
}
~~~

Toán tử NOT EXISTS làm câu DELETE chỉ khớp danh mục chưa có sản phẩm. COLLATE NOCASE so sánh slug không phân biệt hoa thường. changes cho biết số dòng thay đổi. Khi kết quả là false, route chuyển về trang quản lý với thông báo danh mục đang được sử dụng.

#### Điều gì xảy ra khi nhập kho

[src/repository.mjs · dòng 1092-1096](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/repository.mjs#L1092-L1096)

~~~js
export function adjustStock(id, delta) {
  db().prepare('UPDATE products SET total_stock = MAX(0, total_stock + ?) WHERE id = ?')
    .run(Number(delta) || 0, id);
  return getProductById(id);
}
~~~

Ví dụ tồn 8, nhập thêm 5 thì còn 13. Câu UPDATE dùng giá trị tồn hiện tại ngay trong SQLite. Từ route, chuỗi nhập liệu được chuyển sang số rồi kiểm tra trước khi gọi repository. Tham số ? được bind qua .run() để tách giá trị khỏi câu SQL.

[Hai route thêm và sửa sản phẩm](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/admin.mjs#L150-L222)

[Nhập tồn kho và ghi nhật ký](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/admin.mjs#L232-L242)

### Nghiệp vụ quản trị đơn hàng và doanh thu

Admin xem đơn, cập nhật trạng thái, mã vận đơn và in phiếu đóng gói. Route đổi trạng thái kiểm tra giá trị trong ORDER_STATUSES. Repository dùng transaction để thay đổi trạng thái và bước theo dõi. Đơn đã giao hoặc đã hủy được giữ ở trạng thái kết thúc. Khi hủy một đơn đang xử lý, tồn kho được cộng lại.

[src/repository.mjs · dòng 1179-1189](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/repository.mjs#L1179-L1189)

~~~js
const order = getOrderById(id);
if (!order || order.status === status || ['Đã hủy', 'Đã giao'].includes(order.status)) {
  d.exec('COMMIT');
  return order;
}
const now = new Date().toISOString().slice(0, 19);
d.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(status, now, id);
if (status === 'Đã hủy') {
  const restore = d.prepare('UPDATE products SET total_stock = total_stock + ?, sold_count = MAX(0, sold_count - ?) WHERE id = ?');
  for (const item of order.items) restore.run(item.quantity, item.quantity, item.productId);
}
~~~

**Vì sao cần lưu lịch sử?** Bảng orders giữ trạng thái hiện tại. order_tracking_steps giữ các mốc đã diễn ra. Repository hạ cờ is_current của bước cũ rồi thêm một bước mới để giao diện theo dõi biết mốc hiện tại.

#### Công thức và điều kiện thống kê

[src/repository.mjs · dòng 1284-1285,1290-1292,1296-1297](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/repository.mjs#L1284-L1297)

~~~js
const revenueToday = d.prepare(`SELECT COALESCE(SUM(subtotal + shipping_fee - discount), 0) AS v
  FROM orders WHERE archived = 0 AND date(COALESCE(updated_at, created_at), '+7 hours') = ? AND status = 'Đã giao'`).get(today).v;
// …
const totalOrders = d.prepare('SELECT COUNT(*) AS n FROM orders WHERE archived = 0').get().n;
const totalCustomers = d.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'customer' AND password_hash <> ''").get().n;
const lowStock = d.prepare('SELECT COUNT(*) AS n FROM products WHERE total_stock <= 10').get().n;
// …
const totalRevenue = d.prepare(`SELECT COALESCE(SUM(subtotal + shipping_fee - discount), 0) AS v
  FROM orders WHERE archived = 0 AND status = 'Đã giao'`).get().v;
~~~

**Doanh thu.** Cộng tạm tính và phí giao hàng rồi trừ giảm giá cho các đơn Đã giao chưa lưu trữ. Doanh thu hôm nay xét ngày cập nhật, dùng ngày tạo nếu không có ngày cập nhật, theo giờ Việt Nam. COALESCE đưa kết quả về 0 nếu chưa có đơn thỏa điều kiện.

**Tổng đơn và cảnh báo kho.** Tổng đơn đếm đơn chưa lưu trữ với mọi trạng thái. Khách hàng đếm tài khoản có role customer và đã có hash mật khẩu. Cảnh báo đếm sản phẩm có total_stock ≤ 10, kể cả hết hàng.

**Ví dụ.** Một đơn đã giao có tạm tính 300.000 ₫, phí 30.000 ₫ và giảm 20.000 ₫ thì góp 310.000 ₫ vào doanh thu. Một đơn mới đặt góp vào số đơn nhưng chưa góp vào doanh thu.

[Route cập nhật trạng thái đơn](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/admin.mjs#L329-L340)

[Route báo cáo](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/admin.mjs#L557-L565)

[Tổng hợp theo danh mục](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/repository.mjs#L1305-L1316)

### Voucher nội dung đánh giá và cài đặt

Các module quản trị dùng chung trình tự **form → route có guard → kiểm tra → repository → phản hồi**. Các form thao tác hiển thị dữ liệu hiện tại và thông báo lỗi hoặc kết quả. Admin có thể mở trang nhật ký để xem người thao tác, thời điểm và thực thể.

| Module | Dữ liệu lưu | Nghiệp vụ cần giải thích |
| --- | --- | --- |
| Voucher | coupons | Mã, hạn, điều kiện áp dụng, đối tượng, giá trị giảm và trạng thái. Mã trùng bị từ chối. |
| Banner và blog | promo_banners · blog_posts | Thêm, sửa hoặc xóa nội dung trong admin. Storefront đọc dữ liệu khi dựng trang. |
| Đánh giá | product_reviews | Khách đủ điều kiện gửi đánh giá. Admin duyệt, ẩn hoặc xóa. Repository cập nhật lại điểm sản phẩm. |
| Cài đặt | settings | Tên, liên hệ, phí giao, ngưỡng miễn phí và trạng thái bảo trì. |
| Nhật ký | audit_log | Ghi mã người thao tác, action, entity, entityId và chi tiết. |

#### Đọc một route có ghi nhật ký

[src/routes/admin.mjs · dòng 426-433](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/admin.mjs#L426-L433)

~~~js
router.post('/admin/khuyen-mai/them-moi', guard((req, res) => {
  const input = readCoupon(req.body || {});
  if (!input) return showCoupons(res, { error: 'Vui lòng kiểm tra điều kiện, thời hạn và mức giảm.' }, 400);
  if (repo.getCouponByCode(input.code)) return showCoupons(res, { error: 'Mã voucher đã tồn tại.' }, 409);
  const coupon = repo.createCoupon(input);
  audit(req, 'create', 'coupon', coupon.id, coupon.code);
  redirect(res, '/admin/khuyen-mai?saved=1');
}));
~~~

readCoupon chuẩn hóa dữ liệu và kiểm tra quy tắc. Nhánh 400 hiển thị lỗi đầu vào. Nhánh 409 báo mã đã tồn tại. Khi thành công, createCoupon ghi dữ liệu, audit ghi thao tác, redirect đưa quản trị viên về trang danh sách.

#### Chế độ bảo trì

Cài đặt lưu maintenance_mode thành 1 hoặc 0. server.mjs đọc giá trị này trước khi xử lý nghiệp vụ. Khi bật, storefront trả 503 và API trả phản hồi lỗi. Nhánh admin vẫn mở để quản trị viên có thể tắt bảo trì.

[Lưu cấu hình cửa hàng](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/admin.mjs#L590-L602)

[Áp dụng chế độ bảo trì](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/server.mjs#L82-L88)

[Ghi và đọc nhật ký](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/repository.mjs#L972-L987)

## Nguyễn Như Tùng Dương

### Đăng ký và kiểm tra dữ liệu phía server

GET /dang-ky dựng form. POST /dang-ky đọc dữ liệu, chuẩn hóa và kiểm tra. Server trim tên, chuẩn hóa email về chữ thường và giữ điện thoại ở dạng chuỗi để giữ số 0 đầu. Khi có lỗi, route dựng lại form với HTTP 400 và thông báo từng trường.

[src/routes/account.mjs · dòng 221-233](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/account.mjs#L221-L233)

~~~js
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
~~~

**Đọc theo thứ tự.** values giữ dữ liệu được phép điền lại. errors là object, mỗi key ứng với một trường. validEmail kiểm tra định dạng. Server tra email trùng, kiểm tra độ dài mật khẩu 12–128 ký tự và hai ô mật khẩu có khớp. Chỉ khi hợp lệ mới gọi createUser, ghi audit rồi chuyển đến đăng nhập.

#### Mật khẩu được lưu như thế nào

[src/auth.mjs · dòng 20-24](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/auth.mjs#L20-L24)

~~~js
export function hashPassword(plain) {
  const salt = randomBytes(16);
  const hash = scryptSync(String(plain), salt, KEY_LEN);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}
~~~

scrypt là hàm dẫn xuất khóa dùng để băm mật khẩu. Salt ngẫu nhiên 16 byte làm cho hai tài khoản có cùng mật khẩu vẫn có chuỗi hash khác nhau. Khi đăng nhập, hệ thống đọc salt trong chuỗi lưu, tính lại giá trị từ mật khẩu vừa nhập rồi so sánh. Email dùng để tra tài khoản, mật khẩu dùng để xác minh.

#### Kiểm tra quyền sở hữu dữ liệu

Trang hồ sơ và địa chỉ lấy ID từ req.user của phiên hiện tại. Trang chi tiết đơn của khách tìm đơn theo mã và ID khách. Đây là kiểm tra quyền trên từng dữ liệu sau khi đã xác thực danh tính.

[Hồ sơ và địa chỉ khách](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/account.mjs#L82-L128)

[Tra cứu đơn thuộc tài khoản](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/account.mjs#L130-L139)

[Xác minh hash mật khẩu](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/auth.mjs#L26-L37)

### Đăng nhập phiên đăng xuất và phân quyền

**Xác thực** là xác định người dùng là ai. **Phân quyền** là kiểm tra họ được làm gì. CutTayShop xác minh mật khẩu, tạo token phiên ngẫu nhiên, lưu digest token trong SQLite và gửi cookie. Ở request sau, server đọc cookie và tra phiên để gắn req.user. Phiên hết hạn hoặc tài khoản bị khóa sẽ không được xác thực.

[src/routes/account.mjs · dòng 197-209](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/account.mjs#L197-L209)

~~~js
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
~~~

**Đọc đoạn code.** checkLogin trả người dùng hoặc lỗi. Sau khi xác định role là customer, server xóa phiên cũ, tạo phiên mới có hạn, gộp giỏ khách và gắn cookie. rememberMe ảnh hưởng hạn phiên, mật khẩu vẫn chỉ được dùng ở lúc xác thực.

#### Cổng quản trị và quá trình đăng xuất

[src/routes/account.mjs · dòng 23-31](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/account.mjs#L23-L31)

~~~js
export function requireAdmin(req, res) {
  if (req.user?.role === 'admin') return false;
  if (!req.user) {
    redirect(res, '/admin/dang-nhap?returnUrl=' + encodeURIComponent(req.url));
    return true;
  }
  sendHtml(res, render403(), 403);
  return true;
}
~~~

**Session scope.** Route /admin đọc phiên admin riêng. Phiên customer dùng cho các route khách. Nếu chưa xác thực trong phiên hiện tại thì chuyển tới trang đăng nhập tương ứng. Nếu đã có người dùng nhưng vai trò không đạt thì trả 403. Mọi route thay đổi dữ liệu quản trị đi qua guard.

**Logout.** Form dùng POST. Server xóa bản ghi phiên và yêu cầu trình duyệt xóa cookie. Nhờ vậy, phiên được thu hồi ngay cả khi trình duyệt vẫn giữ token cũ.

**Cookie.** HttpOnly hạn chế JavaScript đọc token. SameSite giúp giảm việc cookie đi cùng request khác site. Secure được thêm khi server xác định cấu hình HTTPS phù hợp. Khi thầy hỏi về bảo mật, giải thích vai trò từng lớp và giới hạn của nó.

[Cách chọn phạm vi phiên](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/http/session.mjs#L25-L44)

[Token, thời hạn và cookie](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/auth.mjs#L39-L75)

[Đăng nhập và đăng xuất admin](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/admin.mjs#L69-L88)

### Tìm kiếm lọc sắp xếp và phân trang

**HTTP API** là giao diện để phần mềm trao đổi dữ liệu qua HTTP. Với JSON API, client nhận dữ liệu để tự cập nhật DOM. Trong CutTayShop, trang tìm kiếm và danh sách chính trả HTML. API gợi ý tìm kiếm trả JSON. Đây là hai luồng cùng dùng dữ liệu sản phẩm.

| Yêu cầu | Phản hồi | Khi dùng |
| --- | --- | --- |
| GET /san-pham | HTML | Mở danh sách, lọc, sắp xếp và phân trang theo query. |
| GET /tim-kiem?q=tai+nghe | HTML | Gửi form tìm kiếm và mở trang kết quả. |
| GET /api/v1/search/quick?q=tai+nghe | JSON | Gợi ý nhanh ngay dưới ô tìm kiếm. |
| GET /Home/SearchSuggestions | JSON | Điểm tìm gợi ý tương thích dùng trong mã giao diện. |

#### Đọc luồng phân trang trong repository

[src/repository.mjs · dòng 341-352](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/repository.mjs#L341-L352)

~~~js
const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
const orderSql = SORT_SQL[String(filters.sortBy || 'popular').toLowerCase()] || SORT_SQL.popular;

const { n: totalItems } = db().prepare(`SELECT COUNT(*) AS n FROM products ${whereSql}`).get(...params);

const page = Number(filters.page) > 0 ? Number(filters.page) : 1;
const pageSize = Number(filters.pageSize) > 0 ? Number(filters.pageSize) : 12;

const products = db()
  .prepare(`SELECT * FROM products ${whereSql} ORDER BY ${orderSql} LIMIT ? OFFSET ?`)
  .all(...params, pageSize, (page - 1) * pageSize)
  .map(mapProduct);
~~~

where chứa các điều kiện được xây dựng theo bộ lọc. params chứa giá trị bind vào dấu ?. SORT_SQL ánh xạ khóa sắp xếp đã định nghĩa sang mệnh đề ORDER BY. Server đếm tổng theo cùng bộ lọc rồi lấy đúng một trang bằng LIMIT và OFFSET.

**Ví dụ.** Mỗi trang 12 sản phẩm. Trang 3 có OFFSET = (3 − 1) × 12 = 24, nghĩa là bỏ qua 24 kết quả đầu. Nếu có 29 kết quả thì tổng là ceil(29 ÷ 12) = 3 trang.

**Từ khóa tiếng Việt.** Dữ liệu tìm kiếm được chuẩn hóa về chữ thường và bỏ dấu ở pipeline tìm kiếm. Khi trình bày, phân biệt ô gợi ý nhanh với trang kết quả có lọc và phân trang.

[Chuyển query sang bộ lọc](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/http/utils.mjs#L96-L114)

[Hai API gợi ý](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/api.mjs#L11-L43)

[Tìm kiếm và điều kiện danh mục](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/repository.mjs#L285-L318)

### API giỏ hàng voucher và đặt đơn COD

Giỏ của khách đã đăng nhập gắn userId. Với khách vãng lai, cookie mang khóa phiên khách và giỏ vẫn nằm ở SQLite. Client gửi định danh và số lượng. Server tra giá, trạng thái sản phẩm và tồn kho rồi trả lại giỏ đã tính.

| Request | Dữ liệu quan trọng | Kết quả |
| --- | --- | --- |
| GET /api/v1/cart | Phiên hiện tại | Danh sách dòng hàng, số món và tạm tính. |
| POST /api/v1/cart/add | productId · quantity · variantId | Kiểm tra hàng và trả giỏ mới. |
| POST /api/v1/cart/update hoặc /remove | itemId · quantity với update | Xác minh dòng thuộc giỏ hiện tại rồi cập nhật. |
| POST /api/v1/cart/apply-coupon | code | Kiểm tra hạn, hạng khách, giá trị đủ điều kiện và mức giảm. |
| POST /thanh-toan | Form nhận hàng, mã nếu có | Xác thực rồi đặt đơn COD. Thành công chuyển hướng 303. |

#### Kiểm tra tồn trong giao dịch

[src/repository.mjs · dòng 482-495](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/repository.mjs#L482-L495)

~~~js
d.exec('BEGIN IMMEDIATE');
try {
  const cart = getCart({ userId });
  const coupon = couponCode ? evaluateCartCoupon(cart, couponCode, userId) : null;
  const fail = (message) => { d.exec('ROLLBACK'); return { error: message }; };
  if (!cart.items.length) return fail('Giỏ hàng đang trống.');
  if (coupon && !coupon.success) return fail(coupon.message);

  const reserve = d.prepare('UPDATE products SET total_stock = total_stock - ?, sold_count = sold_count + ? WHERE id = ? AND in_stock = 1 AND total_stock >= ?');
  for (const item of cart.items) {
    if (!Number.isSafeInteger(item.quantity) || item.quantity < 1
      || (item.variantId && !item.variantAvailable)
      || !reserve.run(item.quantity, item.quantity, item.productId, item.quantity).changes) {
      return fail(`Số lượng còn lại của “${item.name}” đã thay đổi. Vui lòng kiểm tra giỏ hàng.`);
~~~

BEGIN IMMEDIATE bắt đầu transaction ghi. Câu UPDATE có điều kiện total_stock >= số lượng cần bán, nhằm tránh trừ quá tồn. Kiểm tra số dòng thay đổi giúp phát hiện trường hợp dữ liệu đã thay đổi. Nếu lỗi, ROLLBACK hoàn tác các cập nhật đã làm trong transaction. Khi thành công, repository ghi đơn và các dòng, tạo mốc theo dõi, xóa giỏ rồi COMMIT.

**Voucher.** Server kiểm tra mã và đối tượng áp dụng. Với giới hạn danh mục, chỉ cộng giá trị dòng đủ điều kiện. Giảm tiền hàng hoặc phí giao được tính theo loại voucher và bị giới hạn bởi cơ sở tính giảm. Mã được kiểm tra lại khi đặt đơn.

[Các API giỏ và voucher](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/api.mjs#L46-L127)

[Route thanh toán](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/storefront.mjs#L155-L179)

[Tính voucher](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/repository.mjs#L424-L448)

### API chatbot AI và dữ liệu danh mục

Trình duyệt gửi { message, history } đến POST /api/v1/ai/chat. Server kiểm tra câu hỏi, cấu hình và giới hạn tốc độ, rồi lấy tối đa 40 sản phẩm từ danh mục để làm ngữ cảnh. Dữ liệu gửi mô hình gồm tên, giá, mô tả ngắn, giảm giá và tình trạng hàng của các sản phẩm được chọn.

~~~text
Trình duyệt → API CutTayShop → SQLite và dịch vụ Vilao → JSON trả về
~~~

#### Chỗ server gọi dịch vụ AI

[src/routes/chat.mjs · dòng 61-75](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/chat.mjs#L61-L75)

~~~js
const response = await fetch(`${baseUrl}/chat/completions`, {
  method: 'POST',
  redirect: 'error',
  headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
  signal: AbortSignal.timeout(20_000),
  body: JSON.stringify({
    model,
    thinking: { type: 'disabled' },
    max_tokens: 450,
    messages: [
      { role: 'system', content: `${SYSTEM_PROMPT}\nDanh mục công khai (JSON): ${JSON.stringify(catalog)}` },
      ...recentMessages,
      { role: 'user', content: message },
    ],
  }),
~~~

apiKey, baseUrl và model được đọc từ biến môi trường. Request tới dịch vụ bên ngoài là POST JSON có system prompt, lịch sử ngắn và câu hỏi mới. AbortSignal.timeout giới hạn thời gian chờ. Template system prompt yêu cầu trả lời tiếng Việt, dựa trên ngữ cảnh và chỉ đề xuất ID sản phẩm có thật.

#### Từ kết quả AI đến dữ liệu trả về

Khi có dòng SAN_PHAM, server tách các ID, bỏ trùng và đối chiếu danh mục đã đọc. API trả reply và tối đa ba gợi ý có tên, slug, giá, ảnh thực tế. Nội dung văn bản vẫn có thể sai. Giá ghi vào giỏ hoặc đơn do logic bán hàng tính từ SQLite.

| Mã phản hồi | Khi gặp | Giao diện có thể làm gì |
| --- | --- | --- |
| 400 | Câu hỏi trống hoặc dài hơn 1.200 ký tự | Hiện lỗi nhập liệu. |
| 429 | Vượt số yêu cầu được cho phép theo địa chỉ kết nối | Báo thử lại sau. |
| 503 | Thiếu cấu hình hoặc dịch vụ không phản hồi đúng | Hiện thông báo và giữ liên kết hỗ trợ. |

**Giới hạn hiện tại.** Backend giữ tối đa sáu tin nhắn gần nhất do client gửi và chỉ nhận role user hoặc assistant. Rate limit giữ trong bộ nhớ tiến trình, nên khi khởi động lại bộ đếm được dựng mới.

[Kiểm tra request và tạo ngữ cảnh](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/chat.mjs#L16-L52)

[Xử lý kết quả và lỗi dịch vụ](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/routes/chat.mjs#L76-L101)

## Lê Hải Dương

### Giao diện chung thanh điều hướng và trang chủ

**UI** là các thành phần nhìn thấy và dùng được như thẻ, nút, form và menu. **UX** là cách các thành phần đó giúp người dùng đạt mục tiêu. Ví dụ, nút Mua ngay dẫn đến danh sách, ô tìm kiếm có gợi ý và giỏ trống có đường quay lại mua sắm. Dựng giao diện là chuyển cấu trúc đó thành HTML, CSS và hành vi JavaScript.

#### Layout dùng lại trên toàn cửa hàng

[src/views/partials.mjs · dòng 288-303](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/views/partials.mjs#L288-L303)

~~~html
<body>
  ${header({ active })}

  <main role="main" style="flex: 1;">
    ${body}
  </main>

  ${footer()}
  ${bottomNav(active)}
  ${aiWidget()}

  <script src="/js/cart-api.js"></script>
  <script src="/js/scroll-reveal.js"></script>
  <script src="/js/homepage-motion.js"></script>
  <script src="/js/homepage.js"></script>
  <script src="/js/store-interactions.js"></script>
~~~

layout() trả một chuỗi HTML. header({ active }) dựng thanh điều hướng, body là nội dung riêng của trang. footer, bottomNav và aiWidget dùng lại trên các trang khách hàng. Phần đầu tài liệu nạp CSS chung và khai báo viewport để độ rộng trên điện thoại tính đúng.

**HTML có ngữ nghĩa.** header và nav cho biết vùng đầu trang và khu điều hướng. main chứa nội dung chính. Liên kết a dùng để chuyển trang. button dùng để thực hiện thao tác như đổi theme hoặc mở chat. aria-label giúp mô tả nút chỉ có biểu tượng.

#### Ô tìm kiếm và các khối trên trang chủ

[src/views/partials.mjs · dòng 28-34](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/views/partials.mjs#L28-L34)

~~~html
<form class="search-pill-form" action="/tim-kiem" method="get" role="search">
  <input type="search"
         name="q"
         class="search-pill-input"
         placeholder="Tìm kiếm tai nghe, mũ lưỡi trai, đồng hồ..."
         autocomplete="off"
         aria-label="Tìm kiếm sản phẩm" />
~~~

action chỉ nơi nhận yêu cầu, method là GET, name=q đặt tên tham số trong URL. Khi gõ, JavaScript có thể gọi API gợi ý với debounce. Debounce đợi người dùng ngừng gõ trong một khoảng ngắn trước khi gửi request.

Trang chủ tổ chức hero, banner, danh mục, flash sale, sản phẩm nổi bật và hàng mới. renderHome lấy từng mảng model, dùng map() để tạo các khối HTML. Cùng một thẻ sản phẩm được dùng ở nhiều khu vực, nên thay cấu trúc hoặc định dạng thẻ chỉ cần sửa một nơi.

**Cách chỉ trên màn hình.** Mở trang chủ, chỉ nút Mua ngay, sau đó mở Elements và tìm header-nav, hero-grid và data-product-id để nối UI về tên class trong code.

[Flash sale và các lưới sản phẩm](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/views/home.mjs#L194-L253)

### Giao diện danh sách và chi tiết sản phẩm

Trang danh sách hiển thị bộ lọc, sắp xếp, danh sách thẻ và liên kết phân trang. Trên điện thoại, nút lọc mở drawer. Trang chi tiết hiển thị bộ ảnh, mô tả, lựa chọn biến thể, số lượng và các nút mua.

#### Dựng thẻ và trạng thái theo dữ liệu

[src/views/catalog.mjs · dòng 37-40,42-45,47-49](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/views/catalog.mjs#L37-L49)

~~~js
  const grid = model.result.products.length
    ? `<div class="catalog-grid">
${model.result.products.map((p) => `          ${productCard(p)}`).join('\n')}
        </div>
// …
        ${pagination({
          currentPage: model.result.currentPage,
          totalPages: model.result.totalPages,
          baseUrl,
// …
    : emptyState({
      title: 'Không tìm thấy sản phẩm phù hợp',
      description: 'Hãy thử điều chỉnh lại bộ lọc giá, thương hiệu hoặc tìm kiếm bằng từ khóa khác.',
~~~

Toán tử điều kiện kiểm tra mảng có sản phẩm hay không. Nếu có, map gọi productCard cho mỗi phần tử và pagination nhận số trang. Nếu rỗng, emptyState tạo thông báo. Fallback giúp người dùng biết vì sao khung nội dung không có sản phẩm.

#### Chọn biến thể bằng JavaScript

[public/js/catalog.js · dòng 76-82,85-90](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/public/js/catalog.js#L76-L90)

~~~js
variantPills.forEach(pill => {
  pill.addEventListener('click', () => {
    const parentGroup = pill.closest('.pdp-option-group');
    if (parentGroup) {
      parentGroup.querySelectorAll('.pdp-variant-pill').forEach(p => p.classList.remove('is-selected'));
    }
    pill.classList.add('is-selected');
// …
    const variantPrice = pill.getAttribute('data-variant-price');
    if (variantPrice && priceDisplay) {
      const num = Number(variantPrice);
      if (!isNaN(num)) {
        priceDisplay.textContent = num.toLocaleString('vi-VN') + '₫';
      }
~~~

querySelectorAll lấy các nút biến thể. Khi bấm, code bỏ is-selected khỏi các nút cùng nhóm rồi thêm class cho nút vừa chọn. data-variant-price được lấy từ HTML. Sau khi chuyển về số, textContent cập nhật giá hiển thị. Khi thêm vào giỏ, JS đọc data-variant-id của biến thể đang chọn.

**Dữ liệu nên nhớ.** data-variant-price giúp giao diện hiển thị nhanh. Giá được dùng trong giỏ do backend đọc từ dữ liệu biến thể. data-product-id gắn ID vào thẻ để xử lý click. esc() chuyển ký tự đặc biệt thành dạng an toàn để trình duyệt hiển thị trong HTML.

**Tự kiểm tra.** Trong Elements, tìm nút có is-selected. Chọn biến thể khác rồi xem class chuyển sang nút mới. Sau đó xem Network để tìm variantId được gửi đi.

[HTML của thẻ sản phẩm](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/views/partials.mjs#L368-L437)

[Đọc biến thể và số lượng lúc thêm](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/public/js/cart-api.js#L198-L207)

### Giao diện giỏ hàng và danh sách yêu thích

Giỏ hàng hiện các dòng sản phẩm, số lượng, tổng tiền và form voucher. Khi tăng hoặc giảm, client dùng một event listener ở document để nhận click của các nút. Phần này gọi là **event delegation**. closest() tìm nút cha phù hợp kể cả khi click vào biểu tượng bên trong.

[public/js/cart-api.js · dòng 245-247,250-254,257-258,262-264](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/public/js/cart-api.js#L245-L264)

~~~js
document.addEventListener('click', async (e) => {
  const minus = e.target.closest('[data-qty-minus]');
  const plus = e.target.closest('[data-qty-plus]');
// …
  if (minus || plus) {
    const btn = minus || plus;
    const itemId = Number(btn.dataset.itemId);
    const card = btn.closest('.cart-item-card');
    const input = card && card.querySelector('.qty-input');
// …
    const next = Number(input.value) + (plus ? 1 : -1);
    if (next < 1 || (plus && next > Number(input.max))) return;
// …
      const result = await updateItem(itemId, next);
      if (!result.success) throw new Error('Cart update failed');
      input.value = result.cart.items.find((item) => item.id === itemId).quantity;
~~~

Code nhận ID dòng giỏ từ dataset, tìm ô số lượng và tính giá trị kế tiếp. Dòng giới hạn kiểm tra tối thiểu và max. Trong thời gian chờ, nút tạm khóa. updateItem gửi API và cập nhật tổng, sau đó số trong ô được lấy từ response. catch báo lỗi, finally mở lại nút.

#### Bản thiết kế lại trang Yêu thích

[public/css/storefront-pages.css · dòng 1556-1560,1612-1616](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/public/css/storefront-pages.css#L1556-L1616)

~~~css
.wishlist-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(10px, 2vw, 24px);
}
/* … */
@media (min-width: 992px) {
  .wishlist-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
~~~

Lỗi bố cục cũ xuất phát từ vùng chứa thẻ chưa có display: grid. Thẻ chiếm gần hết chiều ngang và ảnh vuông phóng theo. Wishlist dùng grid riêng. Trạng thái khách hiện nút đăng nhập quay lại trang, tài khoản chưa lưu thì có gợi ý, tài khoản đã lưu thấy danh sách của mình.

**Một lỗi sự kiện riêng.** Hiệu ứng tim từng gọi stopPropagation(). Sự kiện dừng trước listener dùng chung ở document. Sau khi bỏ chặn, tim vẫn có hiệu ứng và API lưu được gọi. Khi lưu hoặc bỏ trên /yeu-thich, trang tải lại để server dựng trạng thái hiện tại.

**Tự kiểm tra.** Bỏ món cuối và xem trang có chuyển về danh sách trống hay không.

[Giao diện giỏ và tổng tiền](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/views/shop.mjs#L7-L109)

[Ba trạng thái Yêu thích](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/views/shop.mjs#L447-L488)

[Hiệu ứng nút tim](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/public/js/homepage-motion.js#L199-L208)

### Hộp thoại chatbot và giao diện quản trị

Widget chat có nút mở, hộp thoại đặt tên, vùng hội thoại role=log, form nhập và câu hỏi gợi ý. JavaScript điều khiển is-open và aria-expanded. Khi mở, ô nhập nhận focus. Nút đóng đưa focus trở lại nút mở. Cả nút gửi lẫn chip đều dẫn tới sendQuestion().

#### Luồng gửi và nhận của hộp thoại

[public/js/homepage.js · dòng 193-199,202-208,223-227](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/public/js/homepage.js#L193-L227)

~~~js
async function sendQuestion(text) {
  const message = text.trim();
  if (!message || sendButton.disabled) return;
  sendButton.disabled = true;
  for (const chip of chips) chip.disabled = true;
  addMessage(message, 'user');
  const answer = addMessage('Đang trả lời…', 'bot');
// …
    const response = await fetch('/api/v1/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history }),
    });
    const data = await response.json();
    answer.textContent = data.reply;
// …
    answer.textContent = 'Không kết nối được với trợ lý AI. Vui lòng thử lại hoặc dùng mục Hỗ trợ bên dưới.';
  } finally {
    sendButton.disabled = false;
    for (const chip of chips) chip.disabled = false;
    aiBody.scrollTop = aiBody.scrollHeight;
~~~

trim() loại khoảng trắng thừa. Nút và chip bị khóa khi request đang chạy. addMessage dựng phần tử và đặt textContent. Khi có JSON, answer.textContent thay dòng chờ bằng nội dung thật. catch báo lỗi mạng. finally mở lại nút để có thể thử lần nữa.

**Vì sao dùng textContent?** Tin nhắn người dùng và AI được hiển thị dưới dạng văn bản. Các liên kết sản phẩm được tạo bằng createElement('a'), URL được ghép từ slug đã mã hóa và chữ hiển thị được đặt riêng.

#### Admin dùng một layout chuyên biệt

[src/views/admin.mjs · dòng 131-136](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/views/admin.mjs#L131-L136)

~~~js
function setMenuOpen(open) {
  menu.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
  (open ? close : toggle).focus();
}
toggle.addEventListener('click', () => setMenuOpen(!menu.classList.contains('open')));
~~~

Các trang admin truyền title, body và activeKey vào adminLayout. Sidebar sinh từ MENU và đánh dấu mục đang mở bằng aria-current. Dashboard dựng chỉ số từ model của route. Trên điện thoại, JS chuyển focus khi mở hoặc đóng menu. Hộp in đơn dùng trang riêng, CSS A4 và window.print().

[HTML hộp thoại chat](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/views/partials.mjs#L205-L255)

[Layout và mục đang mở](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/views/admin.mjs#L41-L59)

[CSS và nút in A4](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/views/admin.mjs#L687-L713)

### Bố cục responsive và chế độ sáng tối

**Responsive** là cùng một giao diện có thể thích ứng theo chiều rộng và cách tương tác. CSS Grid dùng cho bố cục có hàng cột. Flexbox dùng để sắp các thành phần theo một chiều như nút, biểu tượng và nhãn. Media query chỉ áp dụng nhóm quy tắc khi đạt điều kiện.

[public/css/storefront-pages.css · dòng 339-350](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/public/css/storefront-pages.css#L339-L350)

~~~css
.cart-layout-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 24px;
  margin-top: 24px;
}

@media (min-width: 992px) {
  .cart-layout-grid:not(.is-empty) {
    grid-template-columns: minmax(0, 2fr) minmax(320px, 1fr);
  }
}
~~~

Giỏ dùng một cột theo mặc định. Từ 992px, giỏ có hàng dùng hai cột. minmax(0, 2fr) cho vùng hàng co được, còn cột tóm tắt có tối thiểu 320px. Ảnh thẻ dùng aspect-ratio và object-fit để giữ khung đều. Menu điện thoại giảm bớt lựa chọn ở đầu trang và dùng thanh điều hướng dưới.

#### Theme là lựa chọn hiển thị

[public/js/theme-toggle.js · dòng 24-31,59-64](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/public/js/theme-toggle.js#L24-L64)

~~~js
function applyTheme(theme) {
  if (theme === 'dark') {
    root.setAttribute('data-theme', 'dark');
  } else {
    root.removeAttribute('data-theme');
  }
  updateToggleButtons(theme);
}
// …
    btn.addEventListener('click', () => {
      const currentTheme = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
      localStorage.setItem(THEME_KEY, newTheme);
      applyTheme(newTheme);
    });
~~~

Script đọc lựa chọn từ ?theme= hợp lệ, từ localStorage hoặc từ tùy chọn hệ điều hành. applyTheme gắn data-theme="dark" lên html hoặc bỏ thuộc tính để về sáng. CSS khai báo lại biến màu cho phần tử có theme tối, nên cùng một thẻ vẫn dùng chung class.

**Giải thích bằng ví dụ.** Nếu CSS của một thẻ dùng var(--color-surface), đổi biến này cho theme tối sẽ đổi nền mọi thẻ dùng nó. CSS không phải sao chép nguyên khối giao diện.

**Tự kiểm tra.** Xem độ rộng 390px và 1440px, để ý chữ dài, nút có dễ bấm và trang có tràn ngang hay không. Đổi theme, tải lại, rồi kiểm tra màu nền và nhãn của nút.

[Biến màu chế độ tối](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/public/css/design-system.css#L91-L116)

[Thứ tự ưu tiên theme](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/public/js/theme-toggle.js#L6-L31)

### JavaScript DOM kiểm tra form và gọi API

**DOM** là cây phần tử mà trình duyệt tạo từ HTML. querySelector tìm phần tử, classList đổi trạng thái CSS, textContent đổi chữ, dataset đọc dữ liệu gắn trên thẻ. DOMContentLoaded được dùng để gắn listener khi các phần tử đã sẵn sàng.

#### Kiểm tra form và phản hồi cho người dùng

[public/js/cart-api.js · dòng 139-142,145-152](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/public/js/cart-api.js#L139-L152)

~~~js
couponForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const code = couponForm.elements.code.value.trim();
  const button = couponForm.querySelector('button');
// …
  if (!code) {
    feedback.textContent = 'Vui lòng nhập mã giảm giá.';
    return;
  }
  button.disabled = true;
  checkout.href = '/thanh-toan';
  try {
    const result = await api.post(couponForm.getAttribute('action'), { code });
~~~

preventDefault ngăn trình duyệt gửi form theo hành vi mặc định. trim() giúp phát hiện mã chỉ có khoảng trắng. Nút bị khóa trong khi kiểm tra. Phản hồi được hiển thị trong vùng có role=status. Khi hợp lệ, code gắn mã vào đường dẫn checkout. Nếu tổng giỏ thay đổi, khách được nhắc kiểm tra lại mã.

Các trường đăng ký dùng required, type="email", minlength và maxlength để trình duyệt báo lỗi nhanh. Server kiểm tra lại trùng email, xác nhận mật khẩu và các quy tắc khác. Hai lớp này giúp phản hồi nhanh và giữ dữ liệu đúng.

#### API gửi gì và DOM nhận gì

[public/js/cart-api.js · dòng 102-109](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/public/js/cart-api.js#L102-L109)

~~~js
async function updateItem(itemId, quantity) {
  const result = await api.post('/api/v1/cart/update', { itemId, quantity });
  if (result.success) {
    updateBadges(result.cart);
    renderCartTotals(result.cart);
  }
  return result;
}
~~~

API JSON dùng Content-Type để báo định dạng dữ liệu gửi, JSON.stringify chuyển object thành chuỗi, resp.json hoặc res.json đọc dữ liệu trả về. await tạm dừng phần tiếp theo của hàm async cho tới khi có dữ liệu. fetch có thể trả một HTTP lỗi, nên ứng dụng cần kiểm tra response.ok hoặc cờ success trong JSON trước khi áp dụng thay đổi.

**Cách debug.** Elements để xem class và thuộc tính. Network để xem URL, method, body và JSON. Console để xem lỗi JavaScript. Nếu click không phát request, kiểm tra selector, listener và sự kiện lan truyền trước.

[HTML form đăng ký](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/src/views/account.mjs#L462-L479)

[Áp dụng phản hồi voucher](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/public/js/cart-api.js#L153-L161)

## Câu hỏi bảo vệ và kịch bản demo

### Câu hỏi bảo vệ cho Nguyễn Tấn Dũng

**1. Sơ đồ Use Case và ERD khác nhau ở điểm nào?**

Use Case mô tả tác nhân và mục tiêu của họ, ví dụ khách đặt hàng. ERD mô tả cách lưu dữ liệu cho mục tiêu đó, như orders liên kết 1–N với order_items.

**2. Khi nào dùng khóa chính ghép?**

Khi một bộ cột cùng định danh bản ghi. wishlist dùng user_id và product_id. Khách có thể lưu nhiều sản phẩm, và mỗi sản phẩm có thể được nhiều khách lưu, nhưng một khách chỉ lưu mỗi sản phẩm một lần.

**3. Tại sao tên sản phẩm và giá vẫn được lưu trong order_items?**

Đó là dữ liệu tại thời điểm mua. Khi admin đổi giá hoặc tên trong danh mục, đơn cũ vẫn cần thể hiện thông tin đã chốt với khách.

**4. Nếu admin xóa danh mục còn sản phẩm thì điều gì xảy ra?**

Điều kiện NOT EXISTS trong câu DELETE khiến SQLite không xóa dòng nào. Route đọc kết quả và chuyển về danh mục với lỗi đang được sử dụng.

**5. Thêm mới hoặc sửa sản phẩm đi qua những bước nào?**

Admin gửi form. Guard kiểm tra phiên và role. Route đọc, kiểm tra tham số, gọi repository lưu vào SQLite, ghi audit rồi chuyển về trang quản lý.

**6. Đơn hủy có được tính vào doanh thu không?**

Không góp vào doanh thu vì chỉ đơn Đã giao chưa lưu trữ được tính. Hủy đơn đang xử lý hoàn lại tồn kho. Tổng đơn vẫn có thể bao gồm đơn hủy chưa lưu trữ.

**7. Vì sao doanh thu hôm nay khác tổng tiền các đơn đặt hôm nay?**

Doanh thu hôm nay xét đơn đã giao theo ngày cập nhật, dùng ngày tạo nếu chưa có ngày cập nhật, theo múi giờ Việt Nam. Số đơn hôm nay xét ngày tạo bất kể trạng thái.

**8. Seed có làm mất dữ liệu khi khởi động lại không?**

getDb dùng cờ catalog_initialized để kiểm soát seed. Khởi động bình thường mở lại SQLite hiện có. Lệnh reset database là thao tác riêng, phù hợp với dữ liệu thử.

**9. Vì sao cửa hàng bảo trì nhưng admin vẫn vào được?**

server.mjs áp dụng chế độ bảo trì cho storefront và API khách. Route admin vẫn mở để quản trị viên chỉnh cài đặt, trong đó có việc tắt bảo trì.

**Bài nói 30 giây.** Em phụ trách hiểu yêu cầu, mô hình dữ liệu và luồng quản trị. Em sẽ chỉ một yêu cầu từ Use Case đến route và SQL, ví dụ xóa danh mục đang có sản phẩm, rồi giải thích cách Dashboard tính doanh thu.

### Câu hỏi bảo vệ cho Nguyễn Như Tùng Dương

**1. Xác thực khác phân quyền ở đâu?**

Xác thực dùng thông tin đăng nhập và phiên để xác định ai đang gửi request. Phân quyền kiểm tra vai trò hoặc quyền sở hữu dữ liệu để quyết định họ được làm gì.

**2. Mật khẩu được lưu thế nào và khôi phục ra sao?**

Server lưu chuỗi hash scrypt với salt để kiểm chứng mật khẩu. Đặt lại mật khẩu tạo hash mới sau khi xác minh token đặt lại. Admin có luồng tạo đường dẫn đặt lại cho khách.

**3. Đăng xuất chỉ xóa cookie là đủ chưa?**

Hệ thống xóa cả cookie ở trình duyệt và bản ghi phiên phía server. Bước xóa phiên giúp token cũ không còn xác thực được.

**4. GET và POST khác nhau thế nào ở đây?**

GET đọc dữ liệu, ví dụ lấy giỏ hoặc mở trang tìm kiếm. POST dùng cho gửi form và cập nhật trạng thái như thêm vào giỏ, đăng ký hoặc đặt đơn. AI cũng dùng POST để gửi JSON câu hỏi.

**5. 400 403 404 và 409 dùng khi nào?**

400 cho đầu vào không hợp lệ, 403 cho quyền không đạt, 404 khi tài nguyên không tồn tại hoặc không tìm thấy trong phạm vi yêu cầu, 409 khi dữ liệu xung đột với trạng thái hiện tại như tồn kho không đủ. API yêu thích dùng 401 nếu chưa đăng nhập.

**6. Trang 3 ở kích thước 12 cần OFFSET bao nhiêu?**

OFFSET là (3 − 1) × 12 = 24, LIMIT là 12. COUNT theo cùng bộ lọc cho biết có bao nhiêu trang.

**7. Hai người mua cùng một món cuối thì xử lý ra sao?**

Thêm vào giỏ chưa trừ tồn. Khi đặt đơn, SQLite chạy giao dịch và UPDATE có điều kiện còn đủ tồn. Yêu cầu sau kiểm tra lại giá trị hiện tại, thất bại thì rollback và thông báo.

**8. Nếu AI trả ID ngoài danh mục hoặc AI không phản hồi thì sao?**

Server bỏ ID không tìm thấy và trả tối đa ba gợi ý hợp lệ. Nếu AI lỗi hoặc quá thời gian chờ, API trả 503 cùng nội dung để giao diện hướng khách thử lại hoặc dùng Hỗ trợ.

**9. Tại sao bước áp mã và tạo đơn cùng kiểm mã?**

Áp mã cho khách biết số tiền giảm dự kiến. Khi tạo đơn, điều kiện giỏ hoặc voucher có thể đã đổi, nên kiểm tra và tính lại trong giao dịch.

**Bài nói 30 giây.** Em phụ trách đăng ký, xác thực, phiên và các điểm nhận yêu cầu của khách. Em sẽ mở Network, giải thích dữ liệu của một request giỏ, rồi theo route đến SQLite và chỉ cách backend xử lý lỗi.

### Câu hỏi bảo vệ cho Lê Hải Dương

**1. Khi nào dùng Grid và khi nào dùng Flexbox?**

Grid phù hợp với lưới thẻ, bố cục danh sách và cột tóm tắt. Flexbox phù hợp với một hàng hoặc một cột như cụm nút và biểu tượng.

**2. Tại sao dùng layout và thẻ sản phẩm chung?**

Các trang có cùng cấu trúc đầu trang và thẻ hàng. Hàm dùng lại giữ nhất quán, ví dụ đổi nhãn hỗ trợ truy cập ở header có tác dụng trên các trang dùng layout.

**3. Vì sao ảnh Yêu thích từng chiếm gần hết màn hình?**

Vùng chứa thiếu display: grid nên một thẻ chiếm ngang cả vùng. Khung ảnh có tỉ lệ 1:1 nên to theo. Sửa lưới giúp chia không gian theo số cột đúng.

**4. target closest và dataset làm gì trong giỏ?**

target là phần tử nhận click. closest tìm nút hoặc thẻ cha phù hợp, kể cả khi click vào SVG. dataset đọc data-item-id để gửi đúng dòng giỏ.

**5. Vì sao click tim từng có hiệu ứng nhưng không lưu?**

Listener hiệu ứng gọi stopPropagation, nên click không lan tới listener API ở document. Bỏ lệnh đó cho phép hiệu ứng và nghiệp vụ cùng chạy.

**6. Tại sao cần catch và finally?**

catch giúp báo lỗi kết nối. finally chạy dù thành công hay lỗi, dùng để mở lại nút đã khóa và kết thúc trạng thái chờ. Với HTTP lỗi, kiểm tra response.ok hoặc success theo hợp đồng endpoint.

**7. DOMContentLoaded và SSR có liên quan gì?**

SSR dựng HTML ban đầu ở server. DOMContentLoaded báo trình duyệt đã phân tích HTML để script tìm phần tử và gắn listener. Từ lúc đó, các tương tác có thể cập nhật DOM.

**8. Vì sao không dùng innerHTML cho mọi tin nhắn?**

textContent hiển thị trực tiếp dưới dạng chữ. Tin nhắn không cần được phân tích thành HTML. Nếu cần hiển thị cấu trúc như liên kết gợi ý, tạo các phần tử cần thiết bằng DOM API.

**9. Em chứng minh form được kiểm tra và giao diện responsive thế nào?**

Thử bỏ trống hoặc nhập email sai để thấy kiểm tra HTML. Thử xác nhận mật khẩu không khớp để thấy lỗi server. Dùng DevTools so sánh 390px và 1440px, đổi theme và tải lại.

**Bài nói 30 giây.** Em phụ trách HTML, CSS responsive và JavaScript của các màn hình chính. Em sẽ chỉ một thao tác từ nút tăng số lượng, listener, request đến badge và tổng tiền cập nhật ngay.

### Kịch bản demo và cách tự ôn

#### Một luồng demo nối cả ba phần

| Bước | Thao tác | Điều cần nói |
| --- | --- | --- |
| 1 · Xác định yêu cầu | Mở sơ đồ Use Case đã học và chỉ mục tiêu đặt hàng | Mỗi tác nhân có quyền riêng. Đơn và dòng hàng có quan hệ 1–N. |
| 2 · Thử tìm hàng | Tìm tai nghe, đổi lọc hoặc trang | Đọc query, dùng LIMIT và OFFSET. Trang kết quả trả HTML. |
| 3 · Biểu diễn tương tác | Chọn biến thể, thêm giỏ, tăng số lượng | Tìm data-item-id trong Elements. Xem payload và JSON trong Network. |
| 4 · Đặt hàng trên dữ liệu thử | Đăng nhập, thử một mã hợp lệ rồi đặt COD | Cookie xác định phiên. Server tính giá, kiểm tra voucher và trừ tồn trong transaction. |
| 5 · Vào quản trị | Mở đơn có sẵn, xem in A4 và Dashboard | Phân quyền kiểm tra ở server. Giải thích điều kiện tính doanh thu. |
| 6 · Chốt giao diện | Bật tối, đổi kích thước và hỏi chatbot | CSS đổi bố cục theo breakpoint. Widget gửi JSON tới API AI và hiển thị phản hồi. |

#### Bài luyện truy vết cho từng thành viên

**Nguyễn Tấn Dũng.** Tìm route xóa danh mục, đi đến deleteCategory rồi đọc biến điều kiện. Giải thích thêm một ví dụ tồn đúng 10, tồn bằng 0 và tồn 11 để phân biệt cảnh báo.

**Nguyễn Như Tùng Dương.** Viết một request tăng số lượng trên giấy và giải thích mỗi bước trong server. Nêu điều gì xảy ra nếu chưa có phiên, sai ID, voucher hết hạn, hoặc tồn kho thay đổi lúc đặt đơn.

**Lê Hải Dương.** Mở file JavaScript xử lý giỏ, tìm listener, ID và dữ liệu cập nhật. Bật responsive và dark mode. Dùng một câu giải thích vì sao lỗi tim cần sửa lan truyền sự kiện.

#### Nhớ sáu thuật ngữ bằng một ví dụ

**Route** chọn hàm xử lý /gio-hang. **Repository** đọc giỏ từ SQLite. **SSR** dựng HTML ban đầu. **DOM** là cây phần tử trong trình duyệt. **JSON** mang dữ liệu giỏ trong response. **Transaction** gom các cập nhật quan trọng của đặt đơn.

**Chạy local.** Dự án yêu cầu Node.js từ 22.5.0. Từ thư mục repo, chạy npm start rồi mở localhost:5139. npm run verify dùng một bản sao database kiểm thử và tài khoản admin kiểm thử vì bộ kiểm tra có tạo dữ liệu.

[Khởi chạy và tài khoản kiểm thử](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/README.md#L66-L108)

[Hướng dẫn bộ kiểm tra route](https://github.com/leduwn/CutTayShop/blob/122492178e617e010018338d7b8e14bfbad3d0a1/tools/verify-routes.mjs#L1-L12)
