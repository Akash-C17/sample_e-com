'use strict';

(function () {
  const DATA = window.BAZAARKART_DATA;
  if (!DATA) return;

  const STORAGE_KEYS = {
    cart: 'bazaarkart_cart_v1',
    wishlist: 'bazaarkart_wishlist_v1',
    pincode: 'bazaarkart_pincode_v1',
    orders: 'bazaarkart_orders_v1',
    coupon: 'bazaarkart_coupon_v1',
    newsletterSeen: 'bazaarkart_newsletter_seen'
  };

  const state = {
    currency: 'INR',
    language: 'en-IN',
    activeCategory: 'all',
    searchQuery: '',
    sortBy: 'featured',
    cart: loadJson(STORAGE_KEYS.cart, []),
    wishlist: loadJson(STORAGE_KEYS.wishlist, []),
    pincode: localStorage.getItem(STORAGE_KEYS.pincode) || '400001',
    orders: loadJson(STORAGE_KEYS.orders, []),
    appliedCoupon: localStorage.getItem(STORAGE_KEYS.coupon) || '',
    heroSlide: 0,
    dealDeadline: Date.now() + (14 * 3600 + 38 * 60 + 45) * 1000
  };

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors
    }
  }

  function formatMoney(inrAmount) {
    const cfg = DATA.currencyRates[state.currency] || DATA.currencyRates.INR;
    const converted = inrAmount * cfg.rate;
    const digits = state.currency === 'INR' ? 0 : 2;
    return cfg.symbol + Number(converted).toLocaleString(cfg.locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    });
  }

  function getDiscountPct(price, mrp) {
    if (!mrp || mrp <= price) return 0;
    return Math.round(((mrp - price) / mrp) * 100);
  }

  function getProductById(id) {
    return DATA.products.find((p) => p.id === id);
  }

  function renderStars(rating) {
    const full = Math.floor(rating);
    const half = rating - full >= 0.4 ? 1 : 0;
    const empty = 5 - full - half;
    return (
      '<ion-icon name="star"></ion-icon>'.repeat(full) +
      (half ? '<ion-icon name="star-half-outline"></ion-icon>' : '') +
      '<ion-icon name="star-outline"></ion-icon>'.repeat(Math.max(0, empty))
    );
  }

  let feedbackTimer = null;
  function showFeedback(message) {
    const el = document.getElementById('action-feedback');
    const txt = document.getElementById('action-feedback-text');
    if (!el || !txt) return;
    txt.textContent = message;
    el.classList.add('visible');
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => el.classList.remove('visible'), 2500);
  }

  /* --------------------------------------------------
   * STATIC CURRENCY & LANGUAGE UPDATES
   * -------------------------------------------------- */
  function refreshStaticPrices() {
    document.querySelectorAll('[data-inr]').forEach((el) => {
      const val = Number(el.getAttribute('data-inr'));
      if (!Number.isNaN(val)) el.textContent = formatMoney(val);
    });
  }

  function applyLanguage(lang) {
    state.language = lang;
    const copy = DATA.i18n[lang] || DATA.i18n['en-IN'];
    const ann = document.getElementById('shipping-announcement');
    const searchInput = document.getElementById('search-input');
    const heroSub = document.getElementById('hero-subtitle-1');
    if (ann) ann.innerHTML = copy.shippingBanner;
    if (searchInput) searchInput.placeholder = copy.searchPlaceholder;
    if (heroSub) heroSub.textContent = copy.heroLabel;
  }

  /* --------------------------------------------------
   * HERO CAROUSEL
   * -------------------------------------------------- */
  function initHeroCarousel() {
    const slider = document.getElementById('hero-slider');
    const prevBtn = document.getElementById('hero-prev');
    const nextBtn = document.getElementById('hero-next');
    const dots = document.querySelectorAll('#hero-dots .slider-dot');
    if (!slider) return;

    const totalSlides = slider.querySelectorAll('.slider-item').length;

    function goToSlide(index) {
      state.heroSlide = (index + totalSlides) % totalSlides;
      const width = slider.clientWidth;
      slider.scrollTo({ left: width * state.heroSlide, behavior: 'smooth' });
      dots.forEach((d, idx) => d.classList.toggle('active', idx === state.heroSlide));
    }

    if (prevBtn) prevBtn.addEventListener('click', () => goToSlide(state.heroSlide - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => goToSlide(state.heroSlide + 1));
    dots.forEach((dot) => {
      dot.addEventListener('click', () => goToSlide(Number(dot.dataset.slide)));
    });

    setInterval(() => goToSlide(state.heroSlide + 1), 6500);
  }

  /* --------------------------------------------------
   * CATEGORY STRIP & FILTER TABS
   * -------------------------------------------------- */
  function renderCategories() {
    const strip = document.getElementById('category-strip');
    const tabs = document.getElementById('filter-tabs');

    if (strip) {
      strip.innerHTML = DATA.categories
        .filter((c) => c.id !== 'all')
        .map((cat) => `
          <div class="category-item ${state.activeCategory === cat.id ? 'active-filter' : ''}" data-cat-filter="${cat.id}">
            <div class="category-img-box">
              <img src="${cat.icon}" alt="${cat.name}" width="30">
            </div>
            <div class="category-content-box">
              <div class="category-content-flex">
                <h3 class="category-item-title">${cat.name}</h3>
                <p class="category-item-amount">(${cat.count})</p>
              </div>
              <a href="#catalog-section" class="category-btn" data-cat-filter="${cat.id}">Show all</a>
            </div>
          </div>
        `).join('');
    }

    if (tabs) {
      tabs.innerHTML = DATA.categories.map((cat) => `
        <button type="button" class="filter-tab-btn ${state.activeCategory === cat.id ? 'active' : ''}" data-cat-filter="${cat.id}">
          ${cat.name}
        </button>
      `).join('');
    }
  }

  /* --------------------------------------------------
   * SIDEBAR BEST SELLERS & MINIMAL SHOWCASE
   * -------------------------------------------------- */
  function renderSidebarBestSellers() {
    const container = document.getElementById('sidebar-bestsellers');
    if (!container) return;

    const topItems = [...DATA.products]
      .sort((a, b) => b.reviewsCount - a.reviewsCount)
      .slice(0, 4);

    container.innerHTML = topItems.map((p) => `
      <div class="showcase" style="cursor:pointer;" data-quickview="${p.id}">
        <a href="#catalog-section" class="showcase-img-box" data-quickview="${p.id}">
          <img src="${p.defaultImg}" alt="${p.title}" width="75" height="75" class="showcase-img">
        </a>
        <div class="showcase-content">
          <a href="#catalog-section" data-quickview="${p.id}">
            <h4 class="showcase-title">${p.title}</h4>
          </a>
          <div class="showcase-rating">${renderStars(p.rating)}</div>
          <div class="price-box">
            <del>${formatMoney(p.mrpInr)}</del>
            <p class="price">${formatMoney(p.priceInr)}</p>
          </div>
        </div>
      </div>
    `).join('');
  }

  function renderMinimalShowcase() {
    const container = document.getElementById('minimal-showcase');
    if (!container) return;

    const groups = [
      { key: 'new_arrivals', title: 'New Arrivals' },
      { key: 'trending', title: 'Trending in India' },
      { key: 'top_rated', title: 'Top Rated Picks' }
    ];

    container.innerHTML = groups.map((group) => {
      const items = DATA.products.filter((p) => p.collections.includes(group.key)).slice(0, 4);
      return `
        <div class="product-showcase">
          <h2 class="title">${group.title}</h2>
          <div class="showcase-wrapper has-scrollbar">
            <div class="showcase-container">
              ${items.map((p) => `
                <div class="showcase">
                  <a href="#catalog-section" class="showcase-img-box" data-quickview="${p.id}">
                    <img src="${p.defaultImg}" alt="${p.title}" width="70" class="showcase-img">
                  </a>
                  <div class="showcase-content">
                    <a href="#catalog-section" data-quickview="${p.id}">
                      <h4 class="showcase-title">${p.title}</h4>
                    </a>
                    <a href="#catalog-section" class="showcase-category" data-cat-filter="${p.category}">${p.categoryLabel}</a>
                    <div class="price-box">
                      <p class="price">${formatMoney(p.priceInr)}</p>
                      <del>${formatMoney(p.mrpInr)}</del>
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  /* --------------------------------------------------
   * DEAL OF THE DAY + LIVE COUNTDOWN
   * -------------------------------------------------- */
  function renderDeals() {
    const wrapper = document.getElementById('deals-wrapper');
    if (!wrapper) return;

    wrapper.innerHTML = DATA.dealsOfTheDay.map((deal) => {
      const total = deal.sold + deal.available;
      const pct = Math.min(95, Math.round((deal.sold / total) * 100));
      return `
        <div class="showcase-container">
          <div class="showcase">
            <div class="showcase-banner" data-quickview="${deal.id}" style="cursor:pointer;">
              <img src="${deal.image}" alt="${deal.title}" class="showcase-img">
            </div>

            <div class="showcase-content">
              <div class="showcase-rating">${renderStars(deal.rating)}</div>
              <p class="product-brand">${deal.brand}</p>
              <a href="#catalog-section" data-quickview="${deal.id}">
                <h3 class="showcase-title">${deal.title}</h3>
              </a>
              <p class="showcase-desc">${deal.description}</p>

              <div class="price-box">
                <p class="price">${formatMoney(deal.priceInr)}</p>
                <del>${formatMoney(deal.mrpInr)}</del>
                <span class="product-discount-pct">${getDiscountPct(deal.priceInr, deal.mrpInr)}% OFF</span>
              </div>

              <button type="button" class="add-cart-btn" data-add-cart="${deal.id}">Add to Bag</button>

              <div class="showcase-status">
                <div class="wrapper">
                  <p>already sold: <b>${deal.sold}</b></p>
                  <p>available: <b>${deal.available}</b></p>
                </div>
                <div class="showcase-status-bar">
                  <div class="showcase-status-fill" style="width:${pct}%"></div>
                </div>
              </div>

              <div class="countdown-box">
                <p class="countdown-desc">Hurry Up! Offer ends in:</p>
                <div class="countdown" data-countdown>
                  <div class="countdown-content"><p class="display-number" data-cd-days>00</p><p class="display-text">Days</p></div>
                  <div class="countdown-content"><p class="display-number" data-cd-hrs>14</p><p class="display-text">Hours</p></div>
                  <div class="countdown-content"><p class="display-number" data-cd-min>38</p><p class="display-text">Min</p></div>
                  <div class="countdown-content"><p class="display-number" data-cd-sec>45</p><p class="display-text">Sec</p></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    updateCountdownNodes();
  }

  function updateCountdownNodes() {
    const remaining = Math.max(0, state.dealDeadline - Date.now());
    const days = Math.floor(remaining / 86400000);
    const hrs = Math.floor((remaining % 86400000) / 3600000);
    const min = Math.floor((remaining % 3600000) / 60000);
    const sec = Math.floor((remaining % 60000) / 1000);

    const pad = (n) => String(n).padStart(2, '0');
    document.querySelectorAll('[data-countdown]').forEach((box) => {
      box.querySelector('[data-cd-days]').textContent = pad(days);
      box.querySelector('[data-cd-hrs]').textContent = pad(hrs);
      box.querySelector('[data-cd-min]').textContent = pad(min);
      box.querySelector('[data-cd-sec]').textContent = pad(sec);
    });
  }

  /* --------------------------------------------------
   * MAIN PRODUCT GRID (FILTER + SEARCH + SORT)
   * -------------------------------------------------- */
  function getFilteredProducts() {
    let items = [...DATA.products];

    if (state.activeCategory !== 'all') {
      items = items.filter((p) => p.category === state.activeCategory);
    }

    if (state.searchQuery.trim()) {
      const q = state.searchQuery.trim().toLowerCase();
      items = items.filter((p) =>
        p.title.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    }

    switch (state.sortBy) {
      case 'price-asc':
        items.sort((a, b) => a.priceInr - b.priceInr);
        break;
      case 'price-desc':
        items.sort((a, b) => b.priceInr - a.priceInr);
        break;
      case 'discount':
        items.sort((a, b) => getDiscountPct(b.priceInr, b.mrpInr) - getDiscountPct(a.priceInr, a.mrpInr));
        break;
      case 'rating':
        items.sort((a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount);
        break;
      default:
        break;
    }

    return items;
  }

  function renderProductGrid() {
    const grid = document.getElementById('product-grid');
    const countEl = document.getElementById('catalog-count');
    const banner = document.getElementById('active-search-banner');
    const bannerText = document.getElementById('active-search-text');
    if (!grid) return;

    const items = getFilteredProducts();
    if (countEl) {
      countEl.textContent = `Showing ${items.length} ${items.length === 1 ? 'product' : 'products'}`;
    }

    if (banner && bannerText) {
      const parts = [];
      if (state.activeCategory !== 'all') {
        const catObj = DATA.categories.find((c) => c.id === state.activeCategory);
        if (catObj) parts.push(`Category: <b>${catObj.name}</b>`);
      }
      if (state.searchQuery.trim()) {
        parts.push(`Search: <b>"${escapeHtml(state.searchQuery.trim())}"</b>`);
      }
      if (parts.length) {
        bannerText.innerHTML = parts.join(' &bull; ');
        banner.classList.add('visible');
      } else {
        banner.classList.remove('visible');
      }
    }

    if (!items.length) {
      grid.innerHTML = `
        <div class="empty-catalog">
          <ion-icon name="search-outline"></ion-icon>
          <h3>No matching products found</h3>
          <p>Try searching for kurtis, shirts, jhumkas, smartwatches, or reset your filters.</p>
          <button type="button" class="coupon-apply-btn" id="empty-reset-btn">View All Products</button>
        </div>
      `;
      const resetBtn = document.getElementById('empty-reset-btn');
      if (resetBtn) resetBtn.addEventListener('click', resetFilters);
      return;
    }

    grid.innerHTML = items.map((p) => {
      const discount = getDiscountPct(p.priceInr, p.mrpInr);
      const isWished = state.wishlist.includes(p.id);
      return `
        <div class="showcase">
          <div class="showcase-banner" data-quickview="${p.id}" style="cursor:pointer;">
            <img src="${p.defaultImg}" alt="${p.title}" width="300" class="product-img default">
            <img src="${p.hoverImg}" alt="${p.title}" width="300" class="product-img hover">
            <p class="showcase-badge ${p.badgeTone || 'sale'}">${p.badge}</p>

            <div class="showcase-actions">
              <button type="button" class="btn-action ${isWished ? 'wishlisted' : ''}" data-toggle-wishlist="${p.id}" title="Save to Wishlist" aria-label="Wishlist">
                <ion-icon name="${isWished ? 'heart' : 'heart-outline'}"></ion-icon>
              </button>
              <button type="button" class="btn-action" data-quickview="${p.id}" title="Quick View" aria-label="Quick View">
                <ion-icon name="eye-outline"></ion-icon>
              </button>
              <button type="button" class="btn-action" data-add-cart="${p.id}" title="Add to Bag" aria-label="Add to Bag">
                <ion-icon name="bag-add-outline"></ion-icon>
              </button>
            </div>
          </div>

          <div class="showcase-content">
            <p class="product-brand">${p.brand}</p>
            <a href="#catalog-section" class="showcase-category" data-cat-filter="${p.category}">${p.categoryLabel}</a>
            <h3>
              <a href="#catalog-section" class="showcase-title" data-quickview="${p.id}">${p.title}</a>
            </h3>

            <div class="rating-row">
              <span class="rating-pill">${p.rating} <ion-icon name="star"></ion-icon></span>
              <span class="rating-reviews">(${p.reviewsCount.toLocaleString('en-IN')})</span>
            </div>

            <div class="price-box">
              <p class="price">${formatMoney(p.priceInr)}</p>
              <del>${formatMoney(p.mrpInr)}</del>
              <span class="product-discount-pct">${discount}% off</span>
            </div>

            <div class="product-meta-tags">
              <span>${p.freeDelivery ? 'Free Delivery' : 'Standard Delivery'}</span>
              ${p.codAvailable ? '<span class="cod-tag">COD Available</span>' : ''}
            </div>

            <button type="button" class="card-add-btn" data-add-cart="${p.id}">
              <ion-icon name="bag-add-outline"></ion-icon> Add to Bag
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function setCategoryFilter(catId, shouldScroll = false) {
    state.activeCategory = catId || 'all';
    renderCategories();
    renderProductGrid();
    document.querySelectorAll('.sidebar-accordion-menu').forEach((btn) => {
      btn.classList.toggle('active-filter', btn.dataset.catFilter === state.activeCategory);
    });
    if (shouldScroll) {
      const target = document.getElementById('catalog-section');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function resetFilters() {
    state.activeCategory = 'all';
    state.searchQuery = '';
    state.sortBy = 'featured';
    const searchInput = document.getElementById('search-input');
    const sortSelect = document.getElementById('sort-select');
    if (searchInput) searchInput.value = '';
    if (sortSelect) sortSelect.value = 'featured';
    renderCategories();
    renderProductGrid();
  }

  /* --------------------------------------------------
   * SEARCH AUTOCOMPLETE
   * -------------------------------------------------- */
  function initSearch() {
    const input = document.getElementById('search-input');
    const submitBtn = document.getElementById('search-submit-btn');
    const dropdown = document.getElementById('search-suggestions');
    if (!input || !dropdown) return;

    function updateSuggestions() {
      const q = input.value.trim().toLowerCase();
      if (!q) {
        dropdown.classList.remove('active');
        dropdown.innerHTML = '';
        return;
      }

      const matches = DATA.products.filter((p) =>
        p.title.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q)
      ).slice(0, 6);

      if (!matches.length) {
        dropdown.innerHTML = '<div class="search-suggestion-item"><span class="search-suggestion-meta">No instant matches — press Enter to filter catalog</span></div>';
        dropdown.classList.add('active');
        return;
      }

      dropdown.innerHTML = matches.map((p) => `
        <div class="search-suggestion-item" data-suggest-id="${p.id}">
          <img src="${p.defaultImg}" alt="${p.title}">
          <div class="search-suggestion-info">
            <p class="search-suggestion-title">${p.title}</p>
            <p class="search-suggestion-meta">${p.brand} &bull; ${p.categoryLabel}</p>
          </div>
          <span class="search-suggestion-price">${formatMoney(p.priceInr)}</span>
        </div>
      `).join('');
      dropdown.classList.add('active');
    }

    input.addEventListener('input', () => {
      state.searchQuery = input.value;
      updateSuggestions();
      renderProductGrid();
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        dropdown.classList.remove('active');
        state.searchQuery = input.value;
        renderProductGrid();
        document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
      }
    });

    if (submitBtn) {
      submitBtn.addEventListener('click', () => {
        dropdown.classList.remove('active');
        state.searchQuery = input.value;
        renderProductGrid();
        document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
      });
    }

    dropdown.addEventListener('click', (e) => {
      const item = e.target.closest('[data-suggest-id]');
      if (!item) return;
      dropdown.classList.remove('active');
      openQuickView(item.dataset.suggestId);
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.header-search-container')) {
        dropdown.classList.remove('active');
      }
    });
  }

  /* --------------------------------------------------
   * CART & WISHLIST ENGINE
   * -------------------------------------------------- */
  function addToCart(productId, selectedSize) {
    const product = getProductById(productId);
    if (!product) return;
    const size = selectedSize || (product.sizes && product.sizes[0]) || 'Standard';

    const existing = state.cart.find((item) => item.id === productId && item.size === size);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({ id: productId, size, qty: 1 });
    }

    saveJson(STORAGE_KEYS.cart, state.cart);
    updateCounters();
    renderCartDrawer();
    showFeedback(`Added "${product.title.slice(0, 26)}..." to Bag`);
  }

  function updateCartQty(productId, size, delta) {
    const idx = state.cart.findIndex((i) => i.id === productId && i.size === size);
    if (idx === -1) return;
    state.cart[idx].qty += delta;
    if (state.cart[idx].qty <= 0) {
      state.cart.splice(idx, 1);
    }
    saveJson(STORAGE_KEYS.cart, state.cart);
    updateCounters();
    renderCartDrawer();
  }

  function toggleWishlist(productId) {
    const product = getProductById(productId);
    if (!product) return;
    const idx = state.wishlist.indexOf(productId);
    if (idx === -1) {
      state.wishlist.push(productId);
      showFeedback('Saved to Wishlist');
    } else {
      state.wishlist.splice(idx, 1);
      showFeedback('Removed from Wishlist');
    }
    saveJson(STORAGE_KEYS.wishlist, state.wishlist);
    updateCounters();
    renderProductGrid();
    renderWishlistDrawer();
  }

  function computeCartTotals() {
    let subtotalInr = 0;
    let mrpTotalInr = 0;

    state.cart.forEach((entry) => {
      const p = getProductById(entry.id);
      if (!p) return;
      subtotalInr += p.priceInr * entry.qty;
      mrpTotalInr += p.mrpInr * entry.qty;
    });

    let couponDiscountInr = 0;
    if (state.appliedCoupon === 'DESI10' && subtotalInr > 0) {
      couponDiscountInr = Math.round(subtotalInr * 0.1);
    } else if (state.appliedCoupon === 'UPI200' && subtotalInr >= 799) {
      couponDiscountInr = 200;
    } else if (state.appliedCoupon === 'NAMASTE250' && subtotalInr >= 999) {
      couponDiscountInr = 250;
    } else if (state.appliedCoupon === 'FESTIVE500' && subtotalInr >= 2999) {
      couponDiscountInr = 500;
    }

    const deliveryFeeInr = subtotalInr === 0 || subtotalInr >= 499 ? 0 : 49;
    const finalTotalInr = Math.max(0, subtotalInr - couponDiscountInr + deliveryFeeInr);
    const totalSavingsInr = Math.max(0, (mrpTotalInr - subtotalInr) + couponDiscountInr);

    return { subtotalInr, mrpTotalInr, couponDiscountInr, deliveryFeeInr, finalTotalInr, totalSavingsInr };
  }

  function updateCounters() {
    const cartCount = state.cart.reduce((sum, item) => sum + item.qty, 0);
    const wishCount = state.wishlist.length;

    ['header-cart-count', 'mobile-cart-count', 'drawer-cart-count'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(cartCount);
    });
    ['header-wishlist-count', 'mobile-wishlist-count', 'drawer-wishlist-count'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(wishCount);
    });
  }

  function renderCartDrawer() {
    const body = document.getElementById('cart-drawer-body');
    const footer = document.getElementById('cart-drawer-footer');
    const shipBanner = document.getElementById('free-ship-banner');
    const summaryEl = document.getElementById('cart-summary-lines');
    if (!body || !footer || !summaryEl) return;

    const totals = computeCartTotals();

    if (shipBanner) {
      const pct = Math.min(100, Math.round((totals.subtotalInr / 499) * 100));
      if (totals.subtotalInr >= 499) {
        shipBanner.innerHTML = `Yay! Your order qualifies for <b>FREE Pan-India Delivery</b><div class="free-ship-progress"><span style="width:100%"></span></div>`;
      } else {
        const needed = 499 - totals.subtotalInr;
        shipBanner.innerHTML = `Add <b>${formatMoney(needed)}</b> more for <b>FREE Pan-India Delivery</b><div class="free-ship-progress"><span style="width:${pct}%"></span></div>`;
      }
    }

    if (!state.cart.length) {
      footer.style.display = 'none';
      body.innerHTML = `
        <div class="drawer-empty">
          <ion-icon name="bag-handle-outline"></ion-icon>
          <h3 style="color:var(--eerie-black); margin-bottom:6px;">Your Shopping Bag is Empty</h3>
          <p style="font-size:0.85rem;">Explore Indian ethnic wear, watches, jewellery &amp; daily essentials.</p>
        </div>
      `;
      return;
    }

    footer.style.display = 'block';
    const couponInput = document.getElementById('coupon-input');
    if (couponInput && state.appliedCoupon) couponInput.value = state.appliedCoupon;

    body.innerHTML = state.cart.map((entry) => {
      const p = getProductById(entry.id);
      if (!p) return '';
      return `
        <div class="cart-item">
          <img src="${p.defaultImg}" alt="${p.title}" class="cart-item-img">
          <div class="cart-item-info">
            <p class="cart-item-brand">${p.brand}</p>
            <p class="cart-item-title">${p.title}</p>
            <p class="cart-item-meta">Size: ${entry.size} &bull; <b style="color:var(--eerie-black);">${formatMoney(p.priceInr)}</b></p>
            <div class="cart-item-actions">
              <div class="qty-control">
                <button type="button" class="qty-btn" data-qty-minus="${entry.id}" data-size="${entry.size}">-</button>
                <span class="qty-val">${entry.qty}</span>
                <button type="button" class="qty-btn" data-qty-plus="${entry.id}" data-size="${entry.size}">+</button>
              </div>
              <button type="button" class="remove-item-btn" data-remove-cart="${entry.id}" data-size="${entry.size}">Remove</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    summaryEl.innerHTML = `
      <div class="summary-line"><span>Bag Subtotal (incl. GST)</span><span>${formatMoney(totals.subtotalInr)}</span></div>
      ${totals.couponDiscountInr > 0 ? `<div class="summary-line savings"><span>Coupon (${state.appliedCoupon})</span><span>-${formatMoney(totals.couponDiscountInr)}</span></div>` : ''}
      <div class="summary-line"><span>Delivery Charges</span><span>${totals.deliveryFeeInr === 0 ? '<b style="color:var(--ocean-green);">FREE</b>' : formatMoney(totals.deliveryFeeInr)}</span></div>
      <div class="summary-line savings"><span>Total MRP Savings</span><span>${formatMoney(totals.totalSavingsInr)}</span></div>
      <div class="summary-line total"><span>Payable Amount</span><span>${formatMoney(totals.finalTotalInr)}</span></div>
    `;
  }

  function renderWishlistDrawer() {
    const body = document.getElementById('wishlist-drawer-body');
    if (!body) return;

    if (!state.wishlist.length) {
      body.innerHTML = `
        <div class="drawer-empty">
          <ion-icon name="heart-outline"></ion-icon>
          <h3 style="color:var(--eerie-black); margin-bottom:6px;">Your Wishlist is Empty</h3>
          <p style="font-size:0.85rem;">Tap the heart icon on any product to shortlist it here.</p>
        </div>
      `;
      return;
    }

    body.innerHTML = state.wishlist.map((id) => {
      const p = getProductById(id);
      if (!p) return '';
      return `
        <div class="cart-item">
          <img src="${p.defaultImg}" alt="${p.title}" class="cart-item-img">
          <div class="cart-item-info">
            <p class="cart-item-brand">${p.brand}</p>
            <p class="cart-item-title">${p.title}</p>
            <p class="cart-item-meta"><b style="color:var(--salmon-pink);">${formatMoney(p.priceInr)}</b> <del>${formatMoney(p.mrpInr)}</del></p>
            <div class="cart-item-actions">
              <button type="button" class="coupon-apply-btn" style="font-size:11px; padding:5px 10px;" data-move-cart="${p.id}">Move to Bag</button>
              <button type="button" class="remove-item-btn" data-toggle-wishlist="${p.id}">Remove</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  /* --------------------------------------------------
   * DRAWER & MODAL CONTROLLERS
   * -------------------------------------------------- */
  function openDrawer(drawerId) {
    closeDrawers();
    document.querySelector('[data-drawer-backdrop]')?.classList.add('active');
    document.getElementById(drawerId)?.classList.add('active');
  }

  function closeDrawers() {
    document.querySelector('[data-drawer-backdrop]')?.classList.remove('active');
    document.querySelectorAll('.side-drawer').forEach((d) => d.classList.remove('active'));
  }

  function openAppModal(modalId) {
    closeAppModals();
    document.getElementById(modalId)?.classList.add('active');
  }

  function closeAppModals() {
    document.querySelectorAll('.app-modal').forEach((m) => m.classList.remove('active'));
  }

  function openQuickView(productId) {
    const p = getProductById(productId);
    const container = document.getElementById('quickview-content');
    if (!p || !container) return;

    const discount = getDiscountPct(p.priceInr, p.mrpInr);
    let selectedSize = p.sizes[0];

    container.innerHTML = `
      <div class="qv-grid">
        <img src="${p.defaultImg}" alt="${p.title}" class="qv-img">
        <div>
          <p class="product-brand">${p.brand} &bull; ${p.categoryLabel}</p>
          <h3 style="font-size:1.15rem; color:var(--eerie-black); margin:4px 0 8px;">${p.title}</h3>
          <div class="rating-row">
            <span class="rating-pill">${p.rating} <ion-icon name="star"></ion-icon></span>
            <span class="rating-reviews">${p.reviewsCount.toLocaleString('en-IN')} Verified Indian Ratings</span>
          </div>
          <div class="price-box" style="margin:10px 0;">
            <p class="price" style="font-size:1.35rem; color:var(--salmon-pink); font-weight:700;">${formatMoney(p.priceInr)}</p>
            <del>${formatMoney(p.mrpInr)}</del>
            <span class="product-discount-pct">${discount}% OFF</span>
          </div>
          <p style="font-size:0.85rem; color:var(--davys-gray); line-height:1.5; margin-bottom:12px;">${p.description}</p>
          <p style="font-size:0.78rem; font-weight:600; color:var(--eerie-black);">Select Size / Variant:</p>
          <div class="size-chips" id="qv-size-chips">
            ${p.sizes.map((s, idx) => `<button type="button" class="size-chip ${idx === 0 ? 'active' : ''}" data-qv-size="${s}">${s}</button>`).join('')}
          </div>
          <p style="font-size:0.78rem; color:var(--ocean-green); margin-bottom:12px;">
            <ion-icon name="checkmark-circle-outline" style="display:inline;vertical-align:middle;"></ion-icon>
            Delivers to <b>${state.pincode}</b> in 1–3 days &bull; Cash on Delivery Available
          </p>
          <div style="display:flex; gap:10px;">
            <button type="button" class="primary-cta-btn" style="margin-top:0;" id="qv-add-btn">Add to Bag</button>
            <button type="button" class="coupon-apply-btn" id="qv-wish-btn">${state.wishlist.includes(p.id) ? 'Wishlisted' : 'Wishlist'}</button>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-qv-size]').forEach((chip) => {
      chip.addEventListener('click', () => {
        selectedSize = chip.dataset.qvSize;
        container.querySelectorAll('[data-qv-size]').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
      });
    });

    document.getElementById('qv-add-btn')?.addEventListener('click', () => {
      addToCart(p.id, selectedSize);
      closeAppModals();
      openDrawer('cart-drawer');
    });

    document.getElementById('qv-wish-btn')?.addEventListener('click', (e) => {
      toggleWishlist(p.id);
      e.target.textContent = state.wishlist.includes(p.id) ? 'Wishlisted' : 'Wishlist';
    });

    openAppModal('quickview-modal');
  }

  /* --------------------------------------------------
   * PINCODE CHECKER
   * -------------------------------------------------- */
  function lookupPincode(pin) {
    if (DATA.pincodeDirectory[pin]) return DATA.pincodeDirectory[pin];
    const firstDigit = pin[0];
    const zoneMap = {
      '1': 'Delhi / North India Hub',
      '2': 'Uttar Pradesh / Uttarakhand Hub',
      '3': 'Rajasthan / Gujarat Hub',
      '4': 'Maharashtra / Goa Hub',
      '5': 'Telangana / Andhra Pradesh Hub',
      '6': 'Tamil Nadu / Kerala Hub',
      '7': 'West Bengal / East India Hub',
      '8': 'Bihar / Jharkhand Hub'
    };
    return {
      city: zoneMap[firstDigit] || 'India Standard Zone',
      days: '2–4 Business Days',
      cod: true
    };
  }

  function updateHeaderPincode() {
    const el = document.getElementById('header-pincode-display');
    if (!el) return;
    const info = lookupPincode(state.pincode);
    const shortCity = info.city.split(',')[0];
    el.textContent = `${state.pincode} • ${shortCity}`;
  }

  /* --------------------------------------------------
   * CHECKOUT & ORDERS FLOW
   * -------------------------------------------------- */
  function openCheckoutModal() {
    const content = document.getElementById('checkout-content');
    if (!content) return;
    const totals = computeCartTotals();
    let paymentMethod = 'UPI (GPay / PhonePe / Paytm)';

    content.innerHTML = `
      <h3 style="font-size:1.2rem; color:var(--eerie-black); margin-bottom:4px;">Express Indian Checkout</h3>
      <p style="font-size:0.82rem; color:var(--sonic-silver); margin-bottom:14px;">Payable Total: <b style="color:var(--salmon-pink);">${formatMoney(totals.finalTotalInr)}</b> (incl. GST)</p>

      <form id="checkout-form">
        <div class="form-grid two-col">
          <div>
            <label class="field-label">Full Name</label>
            <input type="text" class="field-input" name="fullName" placeholder="e.g. Aarav Sharma" required>
          </div>
          <div>
            <label class="field-label">10-Digit Mobile Number</label>
            <input type="tel" class="field-input" name="phone" pattern="[6-9][0-9]{9}" maxlength="10" placeholder="9876543210" required>
          </div>
        </div>

        <div class="form-grid two-col">
          <div>
            <label class="field-label">Delivery Pincode</label>
            <input type="text" class="field-input" name="pincode" value="${state.pincode}" pattern="[1-9][0-9]{5}" maxlength="6" required>
          </div>
          <div>
            <label class="field-label">City / State</label>
            <input type="text" class="field-input" name="city" value="${lookupPincode(state.pincode).city}" required>
          </div>
        </div>

        <div class="form-grid">
          <div>
            <label class="field-label">House / Flat / Street Address</label>
            <input type="text" class="field-input" name="address" placeholder="Flat 402, MG Road, Indiranagar" required>
          </div>
        </div>

        <p class="field-label" style="margin-top:14px;">Select Payment Method</p>
        <div class="pay-methods" id="checkout-pay-methods">
          <button type="button" class="pay-option active" data-pay="UPI (GPay / PhonePe / Paytm)"><ion-icon name="qr-code-outline"></ion-icon> UPI / QR</button>
          <button type="button" class="pay-option" data-pay="RuPay / Visa / Mastercard"><ion-icon name="card-outline"></ion-icon> Card / RuPay</button>
          <button type="button" class="pay-option" data-pay="NetBanking"><ion-icon name="business-outline"></ion-icon> NetBanking</button>
          <button type="button" class="pay-option" data-pay="Cash on Delivery (COD)"><ion-icon name="cash-outline"></ion-icon> Cash on Delivery</button>
        </div>

        <button type="submit" class="primary-cta-btn">Place Order • ${formatMoney(totals.finalTotalInr)}</button>
      </form>
    `;

    content.querySelectorAll('.pay-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        paymentMethod = btn.dataset.pay;
        content.querySelectorAll('.pay-option').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    document.getElementById('checkout-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const orderId = 'BK-IN-' + Math.floor(100000 + Math.random() * 900000);
      const order = {
        id: orderId,
        date: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
        customer: fd.get('fullName'),
        pincode: fd.get('pincode'),
        city: fd.get('city'),
        paymentMethod,
        totalInr: totals.finalTotalInr,
        itemCount: state.cart.reduce((s, i) => s + i.qty, 0)
      };

      state.orders.unshift(order);
      saveJson(STORAGE_KEYS.orders, state.orders);
      state.cart = [];
      state.appliedCoupon = '';
      localStorage.removeItem(STORAGE_KEYS.coupon);
      saveJson(STORAGE_KEYS.cart, state.cart);
      updateCounters();
      renderCartDrawer();

      content.innerHTML = `
        <div style="text-align:center; padding:18px 8px;">
          <ion-icon name="checkmark-circle" style="font-size:56px; color:var(--ocean-green); margin:0 auto 10px;"></ion-icon>
          <h3 style="font-size:1.3rem; color:var(--eerie-black); margin-bottom:6px;">Order Confirmed! Dhanyavaad!</h3>
          <p style="font-size:0.88rem; color:var(--davys-gray); margin-bottom:14px;">
            Order ID <b>${order.id}</b> has been placed via <b>${order.paymentMethod}</b>.
          </p>
          <div style="background:var(--saffron-soft); border-radius:8px; padding:12px; font-size:0.83rem; text-align:left; margin-bottom:16px;">
            <p><b>Deliver to:</b> ${escapeHtml(String(order.customer))} (${order.pincode}, ${escapeHtml(String(order.city))})</p>
            <p><b>Items:</b> ${order.itemCount} &bull; <b>Paid / Payable:</b> ${formatMoney(order.totalInr)}</p>
            <p><b>Estimated Delivery:</b> ${lookupPincode(String(order.pincode)).days}</p>
          </div>
          <button type="button" class="primary-cta-btn" id="done-order-btn">Continue Shopping</button>
        </div>
      `;

      document.getElementById('done-order-btn')?.addEventListener('click', closeAppModals);
    });

    closeDrawers();
    openAppModal('checkout-modal');
  }

  function openOrdersModal() {
    const content = document.getElementById('orders-list-content');
    if (!content) return;

    if (!state.orders.length) {
      content.innerHTML = `
        <div class="drawer-empty" style="padding:28px 10px;">
          <ion-icon name="receipt-outline"></ion-icon>
          <p>No orders placed yet. Add items to your bag and try Express Indian Checkout!</p>
        </div>
      `;
    } else {
      content.innerHTML = state.orders.map((o) => `
        <div style="border:1px solid var(--cultured); border-radius:8px; padding:12px; margin-bottom:10px; font-size:0.84rem;">
          <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
            <b style="color:var(--eerie-black);">${o.id}</b>
            <span style="color:var(--ocean-green); font-weight:600;">Confirmed</span>
          </div>
          <p style="color:var(--sonic-silver); margin-bottom:4px;">${o.date} &bull; ${o.itemCount} items &bull; ${o.paymentMethod}</p>
          <p style="color:var(--eerie-black);">Deliver to ${escapeHtml(String(o.customer))} (${o.pincode}) &bull; <b>${formatMoney(o.totalInr)}</b></p>
        </div>
      `).join('');
    }
    openAppModal('orders-modal');
  }

  /* --------------------------------------------------
   * TESTIMONIALS, BLOG & SOCIAL PROOF TOAST
   * -------------------------------------------------- */
  function initTestimonials() {
    const dots = document.querySelectorAll('#testimonial-dots .testimonial-dot');
    const nameEl = document.getElementById('testimonial-name');
    const roleEl = document.getElementById('testimonial-role');
    const quoteEl = document.getElementById('testimonial-quote');

    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const idx = Number(dot.dataset.tidx);
        const t = DATA.testimonials[idx];
        if (!t) return;
        if (nameEl) nameEl.textContent = t.name;
        if (roleEl) roleEl.textContent = t.role;
        if (quoteEl) quoteEl.textContent = t.quote;
        dots.forEach((d) => d.classList.remove('active'));
        dot.classList.add('active');
      });
    });
  }

  function renderBlogs() {
    const container = document.getElementById('blog-container');
    if (!container) return;
    container.innerHTML = DATA.blogs.map((b) => `
      <div class="blog-card">
        <a href="#catalog-section">
          <img src="${b.img}" alt="${b.title}" width="300" class="blog-banner">
        </a>
        <div class="blog-content">
          <a href="#catalog-section" class="blog-category">${b.category}</a>
          <a href="#catalog-section"><h3 class="blog-title">${b.title}</h3></a>
          <p class="blog-meta">By <cite>${b.author}</cite> / <time>${b.date}</time></p>
        </div>
      </div>
    `).join('');
  }

  function initSocialProofToast() {
    const toast = document.querySelector('[data-toast]');
    const closeBtn = document.querySelector('[data-toast-close]');
    if (!toast) return;

    if (closeBtn) {
      closeBtn.addEventListener('click', () => toast.classList.add('closed'));
    }

    let idx = 0;
    setInterval(() => {
      if (toast.classList.contains('closed')) return;
      idx = (idx + 1) % DATA.socialProofToasts.length;
      const item = DATA.socialProofToasts[idx];
      const img = document.getElementById('toast-img');
      const buyer = document.getElementById('toast-buyer');
      const product = document.getElementById('toast-product');
      const time = document.getElementById('toast-time');
      if (img) img.src = item.img;
      if (buyer) buyer.textContent = `${item.buyer} just bought`;
      if (product) product.textContent = item.product;
      if (time) time.textContent = item.time;
    }, 10000);
  }

  function initNewsletterModal() {
    const modal = document.querySelector('[data-modal]');
    const closeBtn = document.querySelector('[data-modal-close]');
    const closeOverlay = document.querySelector('[data-modal-overlay]');
    const form = document.getElementById('newsletter-form');
    if (!modal) return;

    const closeModal = () => {
      modal.classList.add('closed');
      sessionStorage.setItem(STORAGE_KEYS.newsletterSeen, '1');
    };

    closeBtn?.addEventListener('click', closeModal);
    closeOverlay?.addEventListener('click', closeModal);

    if (!sessionStorage.getItem(STORAGE_KEYS.newsletterSeen)) {
      setTimeout(() => modal.classList.remove('closed'), 3500);
    }

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      state.appliedCoupon = 'NAMASTE250';
      localStorage.setItem(STORAGE_KEYS.coupon, state.appliedCoupon);
      renderCartDrawer();
      closeModal();
      showFeedback('Coupon NAMASTE250 applied to your bag!');
    });
  }

  /* --------------------------------------------------
   * MOBILE DRAWER & ACCORDIONS
   * -------------------------------------------------- */
  function initMobileMenus() {
    const openBtns = document.querySelectorAll('[data-mobile-menu-open-btn]');
    const menus = document.querySelectorAll('[data-mobile-menu]');
    const closeBtns = document.querySelectorAll('[data-mobile-menu-close-btn]');
    const overlay = document.querySelector('[data-overlay]');

    openBtns.forEach((btn, i) => {
      const targetMenu = menus[i] || menus[0];
      const closeFunc = () => {
        targetMenu?.classList.remove('active');
        overlay?.classList.remove('active');
      };

      btn.addEventListener('click', () => {
        targetMenu?.classList.add('active');
        overlay?.classList.add('active');
      });

      closeBtns[i]?.addEventListener('click', closeFunc);
      overlay?.addEventListener('click', closeFunc);
    });

    const accBtns = document.querySelectorAll('[data-accordion-btn]');
    const accordions = document.querySelectorAll('[data-accordion]');

    accBtns.forEach((btn) => {
      btn.addEventListener('click', function () {
        const isActive = this.nextElementSibling?.classList.contains('active');
        accordions.forEach((acc, idx) => {
          if (!isActive && acc.classList.contains('active')) {
            acc.classList.remove('active');
            accBtns[idx]?.classList.remove('active');
          }
        });
        this.nextElementSibling?.classList.toggle('active');
        this.classList.toggle('active');
      });
    });
  }

  /* --------------------------------------------------
   * GLOBAL EVENT DELEGATION & INITIALIZATION
   * -------------------------------------------------- */
  function bindGlobalEvents() {
    document.addEventListener('click', (e) => {
      const addCartBtn = e.target.closest('[data-add-cart]');
      if (addCartBtn) {
        e.stopPropagation();
        addToCart(addCartBtn.dataset.addCart);
        return;
      }

      const wishBtn = e.target.closest('[data-toggle-wishlist]');
      if (wishBtn) {
        e.stopPropagation();
        toggleWishlist(wishBtn.dataset.toggleWishlist);
        return;
      }

      const catEl = e.target.closest('[data-cat-filter]');
      if (catEl) {
        e.stopPropagation();
        const shouldScroll = !catEl.classList.contains('filter-tab-btn');
        setCategoryFilter(catEl.dataset.catFilter, shouldScroll);
        document.querySelectorAll('[data-mobile-menu].active').forEach((m) => m.classList.remove('active'));
        document.querySelector('[data-overlay]')?.classList.remove('active');
        return;
      }

      const qvBtn = e.target.closest('[data-quickview]');
      if (qvBtn) {
        e.preventDefault();
        openQuickView(qvBtn.dataset.quickview);
        return;
      }

      const moveBtn = e.target.closest('[data-move-cart]');
      if (moveBtn) {
        const id = moveBtn.dataset.moveCart;
        addToCart(id);
        toggleWishlist(id);
      }

      const minusBtn = e.target.closest('[data-qty-minus]');
      if (minusBtn) {
        updateCartQty(minusBtn.dataset.qtyMinus, minusBtn.dataset.size, -1);
      }

      const plusBtn = e.target.closest('[data-qty-plus]');
      if (plusBtn) {
        updateCartQty(plusBtn.dataset.qtyPlus, plusBtn.dataset.size, 1);
      }

      const removeBtn = e.target.closest('[data-remove-cart]');
      if (removeBtn) {
        updateCartQty(removeBtn.dataset.removeCart, removeBtn.dataset.size, -999);
      }

      if (e.target.closest('[data-close-drawers]') || e.target.matches('[data-drawer-backdrop]')) {
        closeDrawers();
      }

      if (e.target.closest('[data-close-app-modal]') || e.target.classList.contains('app-modal')) {
        closeAppModals();
      }

      const langLink = e.target.closest('[data-lang]');
      if (langLink) {
        e.preventDefault();
        applyLanguage(langLink.dataset.lang);
      }

      const currLink = e.target.closest('[data-curr]');
      if (currLink) {
        e.preventDefault();
        state.currency = currLink.dataset.curr;
        renderAllDynamicViews();
      }
    });

    document.getElementById('sort-select')?.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderProductGrid();
    });

    document.getElementById('clear-filters-btn')?.addEventListener('click', resetFilters);

    document.getElementById('currency-select')?.addEventListener('change', (e) => {
      state.currency = e.target.value;
      renderAllDynamicViews();
    });

    document.getElementById('language-select')?.addEventListener('change', (e) => {
      applyLanguage(e.target.value);
    });

    document.getElementById('open-cart-btn')?.addEventListener('click', () => openDrawer('cart-drawer'));
    document.getElementById('mobile-cart-btn')?.addEventListener('click', () => openDrawer('cart-drawer'));
    document.getElementById('open-wishlist-btn')?.addEventListener('click', () => openDrawer('wishlist-drawer'));
    document.getElementById('mobile-wishlist-btn')?.addEventListener('click', () => openDrawer('wishlist-drawer'));
    document.getElementById('mobile-home-btn')?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    document.getElementById('open-orders-btn')?.addEventListener('click', openOrdersModal);
    document.getElementById('footer-track-orders')?.addEventListener('click', (e) => {
      e.preventDefault();
      openOrdersModal();
    });

    const openPincode = (e) => {
      e?.preventDefault();
      const input = document.getElementById('pincode-input');
      if (input) input.value = state.pincode;
      openAppModal('pincode-modal');
    };
    document.getElementById('open-pincode-btn')?.addEventListener('click', openPincode);
    document.getElementById('footer-check-pincode')?.addEventListener('click', openPincode);

    document.getElementById('pincode-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('pincode-input');
      const result = document.getElementById('pincode-result');
      const pin = (input?.value || '').trim();
      if (!/^[1-9][0-9]{5}$/.test(pin)) {
        if (result) result.innerHTML = '<span style="color:var(--bittersweet);">Please enter a valid 6-digit Indian pincode.</span>';
        return;
      }
      state.pincode = pin;
      localStorage.setItem(STORAGE_KEYS.pincode, pin);
      updateHeaderPincode();
      const info = lookupPincode(pin);
      if (result) {
        result.innerHTML = `
          <div style="background:var(--emerald-soft); color:var(--ocean-green); padding:10px 12px; border-radius:6px;">
            <b>Delivery Available to ${pin} (${info.city})</b><br>
            Estimated Delivery: ${info.days} &bull; Cash on Delivery: Eligible
          </div>
        `;
      }
      showFeedback(`Delivery updated to ${pin}`);
    });

    document.getElementById('apply-coupon-btn')?.addEventListener('click', () => {
      const code = (document.getElementById('coupon-input')?.value || '').trim().toUpperCase();
      const valid = ['DESI10', 'UPI200', 'NAMASTE250', 'FESTIVE500'];
      if (!valid.includes(code)) {
        showFeedback('Invalid code. Try DESI10, UPI200 or NAMASTE250');
        return;
      }
      state.appliedCoupon = code;
      localStorage.setItem(STORAGE_KEYS.coupon, code);
      renderCartDrawer();
      showFeedback(`Coupon ${code} applied!`);
    });

    document.getElementById('proceed-checkout-btn')?.addEventListener('click', openCheckoutModal);
  }

  function renderAllDynamicViews() {
    refreshStaticPrices();
    renderCategories();
    renderSidebarBestSellers();
    renderMinimalShowcase();
    renderDeals();
    renderProductGrid();
    renderCartDrawer();
    renderWishlistDrawer();
  }

  function init() {
    updateHeaderPincode();
    updateCounters();
    renderAllDynamicViews();
    renderBlogs();
    initHeroCarousel();
    initSearch();
    initTestimonials();
    initSocialProofToast();
    initNewsletterModal();
    initMobileMenus();
    bindGlobalEvents();
    setInterval(updateCountdownNodes, 1000);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
