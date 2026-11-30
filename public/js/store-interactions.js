/**
 * CutTayShop — Storefront Interactions
 * Quick search and coupon copy
 */

(function () {
  'use strict';

  // -------------------------------------------------------------------------
  // 1. Toast Notification Helper
  // -------------------------------------------------------------------------
  function showToast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.style.cssText = 'position:fixed;top:24px;right:24px;z-index:99999;display:flex;flex-direction:column;gap:10px;pointer-events:none;';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'cuttay-toast';
    toast.style.cssText = `
      background: ${type === 'success' ? '#0F172A' : '#EF4444'};
      color: #FFFFFF;
      padding: 12px 20px;
      border-radius: 9999px;
      font-size: 0.875rem;
      font-weight: 700;
      box-shadow: 0 10px 25px rgba(0,0,0,0.15);
      opacity: 0;
      transform: translateY(-10px);
      transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
      display: flex;
      align-items: center;
      gap: 8px;
    `;
    toast.innerHTML = `<span>${type === 'success' ? '✓' : '⚠️'}</span><span>${message}</span>`;
    container.appendChild(toast);

    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';
    });

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-10px)';
      setTimeout(() => toast.remove(), 250);
    }, 2500);
  }

  // -------------------------------------------------------------------------
  // 4. Live Quick Search Dropdown
  // -------------------------------------------------------------------------
  function setupQuickSearch() {
    const searchInputs = document.querySelectorAll('.search-pill-input');
    searchInputs.forEach(input => {
      const form = input.closest('form');
      const dropdown = form ? form.parentElement.querySelector('.search-dropdown') : null;
      if (!dropdown) return;

      let debounceTimer = null;
      input.addEventListener('input', function () {
        const query = this.value.trim();
        clearTimeout(debounceTimer);

        if (query.length < 2) {
          dropdown.style.display = 'none';
          dropdown.innerHTML = '';
          return;
        }

        debounceTimer = setTimeout(async () => {
          try {
            const resp = await fetch(`/api/v1/search/quick?q=${encodeURIComponent(query)}`);
            if (!resp.ok) return;
            const data = await resp.json();

            if (data.products && data.products.length > 0) {
              dropdown.innerHTML = data.products.map(p => `
                <a href="/san-pham/${p.slug}" class="search-drop-item" style="display:flex;align-items:center;gap:12px;padding:10px 16px;text-decoration:none;color:inherit;border-bottom:1px solid var(--color-border);">
                  <img src="${p.imageUrl}" alt="${p.name}" style="width:40px;height:40px;object-fit:cover;border-radius:6px;" />
                  <div style="flex:1;min-width:0;">
                    <div style="font-weight:700;font-size:0.875rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${p.name}</div>
                    <div style="font-size:0.75rem;color:var(--color-primary);font-weight:700;">${new Intl.NumberFormat('vi-VN').format(p.price)} ₫</div>
                  </div>
                </a>
              `).join('');
              dropdown.style.display = 'block';
            } else {
              dropdown.innerHTML = `<div style="padding:16px;text-align:center;color:var(--color-text-muted);font-size:0.875rem;">Không tìm thấy sản phẩm phù hợp</div>`;
              dropdown.style.display = 'block';
            }
          } catch (e) {
            console.error('QuickSearch error:', e);
          }
        }, 200);
      });

      document.addEventListener('click', (e) => {
        if (!input.contains(e.target) && !dropdown.contains(e.target)) {
          dropdown.style.display = 'none';
        }
      });
    });
  }

  // -------------------------------------------------------------------------
  // 6. Voucher Copy Button
  // -------------------------------------------------------------------------
  function setupVouchers() {
    document.querySelectorAll('[data-copy]').forEach(btn => {
      btn.addEventListener('click', function () {
        const code = this.getAttribute('data-copy');
        if (!code) return;

        navigator.clipboard?.writeText(code).then(() => {
          showToast(`Đã sao chép mã ${code}!`);
          const actionBtn = this.querySelector('.copy-action-btn');
          if (actionBtn) {
            actionBtn.textContent = 'Đã lưu ✓';
            setTimeout(() => { actionBtn.textContent = 'Lưu mã'; }, 2000);
          }
        }).catch(() => {
          showToast(`Mã giảm giá: ${code}`);
        });
      });
    });
  }

  // -------------------------------------------------------------------------
  // 8. Global Event Listeners & Initialization
  // -------------------------------------------------------------------------
  document.addEventListener('DOMContentLoaded', () => {
    setupQuickSearch();
    setupVouchers();
    document.querySelectorAll('[data-review-form]').forEach((form) => {
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const button = form.querySelector('button');
        const status = form.querySelector('[data-review-status]');
        button.disabled = true;
        try {
          const response = await fetch(form.action, { method: 'POST', body: new URLSearchParams(new FormData(form)) });
          const result = await response.json();
          status.textContent = result.message;
          if (!result.success) button.disabled = false;
        } catch {
          status.textContent = 'Chưa thể gửi đánh giá. Vui lòng thử lại.';
          button.disabled = false;
        }
      });
    });
  });
})();
