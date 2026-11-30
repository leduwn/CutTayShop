import * as repo from '../repository.mjs';
import { sendJson } from '../http/utils.mjs';

const MAX_MESSAGE_LENGTH = 1200;
const MAX_HISTORY_MESSAGES = 6;
const SYSTEM_PROMPT = [
  'Bạn là trợ lý mua sắm CutTay AI. Trả lời bằng tiếng Việt tự nhiên, ngắn gọn, dùng văn bản thuần, không dùng markdown.',
  'Chỉ dùng dữ liệu cửa hàng trong tin nhắn hệ thống để cung cấp tên sản phẩm, giá bằng VND, ưu đãi và tình trạng còn hàng.',
  'Với flash sale, ưu tiên sản phẩm flashSale và còn hàng. Nếu thiếu dữ liệu, nói rõ hoặc hỏi lại một câu ngắn.',
  'Không tự tạo mã voucher, cam kết ngày giao hoặc yêu cầu thông tin cá nhân. Nếu hỏi về đơn cụ thể, hướng khách tới mục Tra cứu đơn hàng.',
  'Đổi trả trong 7 ngày đối với lỗi nhà sản xuất, hàng hư do vận chuyển hoặc giao sai/thiếu. Hướng khách tới trang Chính sách đổi trả để xem điều kiện.',
  'Phí giao hàng được hiển thị khi thanh toán. Hướng khách tới trang Chính sách giao hàng để xem các phương thức.',
  'Nếu gợi ý sản phẩm, thêm dòng cuối SAN_PHAM: 1, 2 với tối đa 3 ID thực tế từ danh mục. Nếu không có gợi ý thì bỏ dòng này.',
].join('\n');

export function registerChatRoute(router) {
  const apiKey = process.env.CUTTAY_AI_API_KEY?.trim();
  const baseUrl = process.env.CUTTAY_AI_BASE_URL?.trim().replace(/\/+$/, '');
  const model = process.env.CUTTAY_AI_MODEL?.trim();
  const requestsByIp = new Map();
  let windowEnd = 0;

  router.post('/api/v1/ai/chat', async (req, res) => {
    const sendError = (status, reply) => sendJson(res, { reply, suggestions: [] }, status);
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!message || message.length > MAX_MESSAGE_LENGTH) {
      return sendError(400, `Vui lòng nhập câu hỏi từ 1 đến ${MAX_MESSAGE_LENGTH} ký tự.`);
    }
    if (!apiKey || !baseUrl || !model) {
      return sendError(503, 'Trợ lý AI chưa được cấu hình. Bạn có thể dùng mục Hỗ trợ bên dưới.');
    }

    const now = Date.now();
    if (now >= windowEnd) {
      requestsByIp.clear();
      windowEnd = now + 60_000;
    }
    const ip = req.socket.remoteAddress;
    const requestCount = requestsByIp.get(ip) ?? 0;
    if (requestCount >= 10) return sendError(429, 'Bạn gửi hơi nhanh. Vui lòng thử lại sau ít phút.');
    requestsByIp.set(ip, requestCount + 1);

    const history = Array.isArray(req.body.history) ? req.body.history : [];
    const recentMessages = history.slice(-MAX_HISTORY_MESSAGES)
      .filter((entry) => (entry?.role === 'user' || entry?.role === 'assistant') && typeof entry.content === 'string')
      .map(({ role, content }) => ({ role, content: content.trim().slice(0, MAX_MESSAGE_LENGTH) }))
      .filter(({ content }) => content);
    const products = repo.getAllProducts().slice(0, 40);
    const catalog = products.map((product) => ({
      id: product.id,
      name: product.name,
      category: product.categoryName,
      info: (product.shortDescription || '').slice(0, 160),
      priceVnd: product.price,
      discountPercent: product.discountPercent,
      available: product.inStock && product.totalStock > 0,
      flashSale: product.isHotDeal,
    }));

    try {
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
      });
      if (!response.ok) {
        await response.body?.cancel();
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== 'string' || !content.trim()) throw new Error('Empty response');

      const productLine = content.match(/(?:^|\n)SAN_PHAM:[ \t]*([\d, \t]+)\s*$/i);
      const ids = productLine ? [...new Set(productLine[1].split(',').map(Number))] : [];
      const reply = (productLine ? content.slice(0, productLine.index) : content).trim();
      if (!reply) throw new Error('Empty reply');

      const suggestions = ids
        .map((id) => products.find((product) => product.id === id))
        .filter(Boolean)
        .slice(0, 3)
        .map(({ name, slug, price, imageUrl }) => ({ name, slug, price, imageUrl }));
      sendJson(res, { reply, suggestions, source: 'ai' });
    } catch (error) {
      const detail = /^(HTTP \d{3}|Empty response|Empty reply)$/.test(error.message) ? error.message : error.name;
      console.warn('[chat] Vilao request failed:', detail);
      sendError(503, 'Trợ lý AI tạm thời chưa phản hồi. Vui lòng thử lại hoặc dùng mục Hỗ trợ bên dưới.');
    }
  });
}
