/* ============================================
   DUCHESSE COLLECTION — Logique Globale
   ============================================ */

const CART_KEY = 'duchesse_cart';

function getAssetPrefix() {
  return window.location.pathname.includes('/pages/') ? '../' : '';
}

function resolveAssetPath(path) {
  if (!path) return '';
  if (/^(https?:\/\/|\/|\.\.\/)/.test(path)) return path;
  return `${getAssetPrefix()}${path}`;
}

// --- PANIER (localStorage) ---
function getCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_KEY));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCart(cart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    // Ignorer si le stockage est indisponible
  }
  updateCartCount();
}

function addToCart(product) {
  if (!product) return;
  const cart = getCart();
  const existing = cart.find(item => String(item.id) === String(product.id));
  if (existing) {
    existing.qty = (Number(existing.qty) || 1) + 1;
  } else {
    cart.push({
      id: product.id,
      nom: product.nom,
      badge: product.badge || '',
      prix: product.prix || 0,
      image: product.image || '',
      qty: 1
    });
  }
  saveCart(cart);
  showCartSidebar();
}

function updateCartQty(id, delta) {
  const cart = getCart();
  const item = cart.find(entry => String(entry.id) === String(id));
  if (!item) return;

  const nextQty = (Number(item.qty) || 1) + delta;
  if (nextQty <= 0) {
    removeFromCart(id);
    return;
  }
  item.qty = nextQty;
  saveCart(cart);
  renderCartItems();
}

function removeFromCart(id) {
  const cart = getCart().filter(item => String(item.id) !== String(id));
  saveCart(cart);
  renderCartItems();
}

function updateCartCount() {
  const cart = getCart();
  const count = cart.reduce((sum, item) => sum + (Number(item.qty) || 1), 0);
  document.querySelectorAll('.cart-count').forEach(el => {
    el.textContent = count;
    el.style.display = count > 0 ? 'flex' : 'none';
  });
}

function renderCartItems() {
  const container = document.getElementById('cart-items');
  if (!container) return;
  const cart = getCart();
  const totalEl = document.getElementById('cart-total');

  if (cart.length === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>
        <p>Votre panier est vide</p>
      </div>`;
    if (totalEl) totalEl.textContent = '0 FCFA';
    return;
  }

  let totalAmount = 0;
  container.innerHTML = cart.map(item => {
    const produitRef = findProduitById(item.id);
    const itemPrice = Number(item.prix ?? produitRef?.prix ?? 0);
    const qty = Number(item.qty) || 1;
    totalAmount += itemPrice * qty;
    const priceStr = itemPrice ? `${itemPrice.toLocaleString('fr-FR')} FCFA` : '';
    const imgSrc = resolveAssetPath(item.image || produitRef?.image || '');

    return `
      <div class="cart-item">
        <div class="cart-item-img">
          <img src="${imgSrc}" alt="${item.nom}">
        </div>
        <div class="cart-item-info">
          <div class="cart-item-name">${item.nom}</div>
          <div class="cart-item-detail">${item.badge || ''} ${priceStr ? '&bull; ' + priceStr : ''}</div>
          <div class="cart-item-qty" style="display:flex;align-items:center;gap:8px;margin-top:6px;">
            <button type="button" data-qty-id="${item.id}" data-delta="-1" aria-label="Diminuer">-</button>
            <span>${qty}</span>
            <button type="button" data-qty-id="${item.id}" data-delta="1" aria-label="Augmenter">+</button>
          </div>
          <button type="button" class="cart-item-remove" data-remove-id="${item.id}">Retirer</button>
        </div>
      </div>
    `;
  }).join('');

  if (totalEl) totalEl.textContent = `${totalAmount.toLocaleString('fr-FR')} FCFA`;
}

function showCartSidebar() {
  const overlay = document.getElementById('cart-overlay');
  const sidebar = document.getElementById('cart-sidebar');
  if (!overlay || !sidebar) return;

  renderCartItems();
  overlay.classList.add('active');
  sidebar.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeCartSidebar() {
  document.getElementById('cart-overlay')?.classList.remove('active');
  document.getElementById('cart-sidebar')?.classList.remove('active');
  document.body.style.overflow = '';
}

function sendWhatsAppOrder() {
  const cart = getCart();
  if (cart.length === 0) return;

  const phone = '237681280823';
  let message = '🌸 *Commande Duchesse Collection* 🌸\n\n';
  let totalAmount = 0;

  cart.forEach((item, i) => {
    const itemPrice = Number(item.prix ?? findProduitById(item.id)?.prix ?? 0);
    const qty = Number(item.qty) || 1;
    const itemTotal = itemPrice * qty;
    totalAmount += itemTotal;
    const priceStr = itemPrice ? ` (${itemPrice.toLocaleString('fr-FR')} FCFA)` : '';

    message += `${i + 1}. ${item.nom} (${item.badge})${priceStr} x${qty} = ${itemTotal.toLocaleString('fr-FR')} FCFA\n`;
  });

  if (totalAmount > 0) {
    message += `\n*Total : ${totalAmount.toLocaleString('fr-FR')} FCFA*\n`;
  }
  message += '\nMerci de me confirmer la disponibilité et les modalités de livraison.';

  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
}

function sendWhatsAppSingle(product) {
  const phone = '237681280823';
  const itemPrice = Number(product.prix ?? findProduitById(product.id)?.prix ?? 0);
  const priceStr = itemPrice ? ` au prix de *${itemPrice.toLocaleString('fr-FR')} FCFA*` : '';
  const message = `Bonjour, je suis intéressé(e) par *${product.nom}* (${product.badge})${priceStr}.\n\nMerci de me donner plus d'informations pour passer commande.`;
  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
}

function findProduitById(id) {
  if (typeof produitsData === 'undefined') return null;
  return produitsData.find(p => String(p.id) === String(id));
}

// --- COMPTE À REBOURS ---
const EVENT_DATE = new Date('2026-08-08T14:00:00').getTime();

function updateCountdown() {
  const now = Date.now();
  const distance = EVENT_DATE - now;

  document.querySelectorAll('.countdown-timer').forEach(timer => {
    const boxes = timer.querySelectorAll('.countdown-number');
    if (boxes.length < 4) return;

    if (distance < 0) {
      boxes[0].textContent = '00';
      boxes[1].textContent = '00';
      boxes[2].textContent = '00';
      boxes[3].textContent = '00';
      return;
    //}

    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((distance % (1000 * 60)) / 1000);

    boxes[0].textContent = String(days).padStart(2, '0');
    boxes[1].textContent = String(hours).padStart(2, '0');
    boxes[2].textContent = String(minutes).padStart(2, '0');
    boxes[3].textContent = String(seconds).padStart(2, '0');
  });
}

// --- RENDU PRODUITS ---
function renderProductCard(produit) {
  const formattedPrice = produit.prix
    ? `${produit.prix.toLocaleString('fr-FR')} FCFA`
    : 'Sur demande';
  const imgSrc = resolveAssetPath(produit.image);

  return `
    <div class="product-card" data-id="${produit.id}" data-genre="${produit.genre}" data-contenance="${produit.contenance}">
      <div class="product-image">
        <img src="${imgSrc}" alt="${produit.nom}" loading="lazy">
        <span class="product-badge">${produit.badge}</span>
      </div>
      <div class="product-info">
        <div class="product-genre">${produit.genre === 'femme' ? 'Pour Elle' : 'Pour Lui'}</div>
        <h3 class="product-name">${produit.nom}</h3>
        <p class="product-desc">${produit.description}</p>
        <div class="product-price">${formattedPrice}</div>
        <div class="product-actions">
          <button type="button" class="btn btn-primary btn-small" data-action="add-to-cart" data-product-id="${produit.id}">Ajouter</button>
          <button type="button" class="btn btn-whatsapp btn-small" data-action="whatsapp-single" data-product-id="${produit.id}">WhatsApp</button>
        </div>
      </div>
    </div>
  `;
}

function renderProducts(containerId, filterFn = null) {
  const container = document.getElementById(containerId);
  if (!container || typeof produitsData === 'undefined') return;

  const products = filterFn ? produitsData.filter(filterFn) : [...produitsData];
  if (products.length === 0) {
    container.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:40px;">Aucun produit ne correspond à vos critères.</p>';
    return;
  }
  container.innerHTML = products.map(p => renderProductCard(p)).join('');
}

// --- FILTRES BOUTIQUE ---
function initBoutiqueFilters() {
  const searchInput = document.getElementById('filter-search');
  const genreSelect = document.getElementById('filter-genre');
  const prixSelect = document.getElementById('filter-prix');
  const categorieSelect = document.getElementById('filter-categorie');
  const resultsCount = document.getElementById('results-count');
  const container = document.getElementById('boutique-grid');

  if (!container || typeof produitsData === 'undefined') return;

  function applyFilters() {
    const search = (searchInput?.value || '').toLowerCase();
    const genre = genreSelect?.value || '';
    const prix = prixSelect?.value || '';
    const categorie = categorieSelect?.value || '';

    const filtered = produitsData.filter(p => {
      const matchSearch = !search || p.nom.toLowerCase().includes(search) || p.description.toLowerCase().includes(search);
      const matchGenre = !genre || p.genre === genre;
      const matchCategorie = !categorie || p.categorie === categorie;
      const matchPrix = !prix || p.contenance === `${prix} ml`;
      return matchSearch && matchGenre && matchCategorie && matchPrix;
    });

    if (resultsCount) resultsCount.textContent = `${filtered.length} résultat(s)`;
    container.innerHTML = filtered.map(p => renderProductCard(p)).join('');
  }

  [searchInput, genreSelect, prixSelect, categorieSelect].forEach(el => {
    if (el) el.addEventListener('change', applyFilters);
  });
  searchInput?.addEventListener('input', applyFilters);

  applyFilters();
}

// --- FILTRES COLLECTION ---
function initCollectionFilters() {
  const genreSelect = document.getElementById('collection-genre');
  const contenanceSelect = document.getElementById('collection-contenance');
  const container = document.getElementById('collection-grid');

  if (!container || typeof produitsData === 'undefined') return;

  function applyFilters() {
    const genre = genreSelect?.value || '';
    const contenance = contenanceSelect?.value || '';

    const filtered = produitsData.filter(p => {
      const matchGenre = !genre || p.genre === genre;
      const matchContenance = !contenance || p.contenance === contenance;
      return matchGenre && matchContenance;
    });

    container.innerHTML = filtered.map(p => renderProductCard(p)).join('');
  }

  [genreSelect, contenanceSelect].forEach(el => {
    if (el) el.addEventListener('change', applyFilters);
  });

  applyFilters();
}

// --- UI ---
function initFAQ() {
  document.querySelectorAll('.faq-question').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.parentElement;
      const isActive = item.classList.contains('active');
      document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('active'));
      if (!isActive) item.classList.add('active');
    });
  });
}

function initMobileMenu() {
  const btn = document.getElementById('mobile-menu-btn');
  const nav = document.getElementById('nav-links');
  if (!btn || !nav) return;

  btn.addEventListener('click', () => {
    nav.classList.toggle('active');
  });
}

function initBackToTop() {
  const btn = document.getElementById('back-to-top');
  if (!btn) return;

  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 500);
  });

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

function initScrollAnimations() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('fade-in-up');
        entry.target.style.opacity = '1';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.why-card, .testimonial-card, .category-card, .commitment-card, .contact-card').forEach(el => {
    el.style.opacity = '0';
    observer.observe(el);
  });
}

function initAnimatedStats() {
  const stats = document.querySelectorAll('.stat-number[data-target]');
  if (!stats.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = Number.parseInt(el.dataset.target, 10);
      const suffix = el.dataset.suffix || '';
      let current = 0;
      const increment = target / 60;
      const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
          current = target;
          clearInterval(timer);
        }
        el.textContent = Math.floor(current) + suffix;
      }, 30);
      observer.unobserve(el);
    });
  }, { threshold: 0.5 });

  stats.forEach(stat => observer.observe(stat));
}

function initProductActions() {
  document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-action="add-to-cart"]');
    if (addBtn) {
      addToCart(findProduitById(addBtn.dataset.productId));
      return;
    }

    const waBtn = e.target.closest('[data-action="whatsapp-single"]');
    if (waBtn) {
      sendWhatsAppSingle(findProduitById(waBtn.dataset.productId));
      return;
    }

    const qtyBtn = e.target.closest('[data-qty-id]');
    if (qtyBtn) {
      updateCartQty(qtyBtn.dataset.qtyId, Number(qtyBtn.dataset.delta));
      return;
    }

    const removeBtn = e.target.closest('[data-remove-id]');
    if (removeBtn) {
      removeFromCart(removeBtn.dataset.removeId);
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  updateCartCount();
  initMobileMenu();
  initBackToTop();
  initFAQ();
  initScrollAnimations();
  initAnimatedStats();
  initBoutiqueFilters();
  initCollectionFilters();
  initProductActions();

  updateCountdown();
  setInterval(updateCountdown, 1000);

  document.getElementById('cart-overlay')?.addEventListener('click', closeCartSidebar);
  document.getElementById('cart-close')?.addEventListener('click', closeCartSidebar);

  document.querySelectorAll('.cart-btn').forEach(btn => {
    btn.addEventListener('click', showCartSidebar);
  });
});