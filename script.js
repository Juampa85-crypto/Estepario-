const hasGsap = typeof gsap !== 'undefined';
if (hasGsap && typeof ScrollTrigger !== 'undefined' && typeof ScrollToPlugin !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);
}

const esc = window.escapeHtml || ((s) => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;'));

const safeImg = window.sanitizeImageUrl || ((url, fallback = 'logo.png') => {
    if (typeof url !== 'string') return fallback;
    const t = url.trim();
    if (!t || /^javascript:|^data:|^vbscript:|^\/\//i.test(t)) return fallback;
    return t;
});

const apiUrl = window.getApiUrl || ((endpoint) => {
    if (window.location.protocol === 'file:') {
        return `http://localhost:3000${endpoint}`;
    }
    return endpoint;
});

let products = [];

const menuContainer = document.getElementById('menuContainer');
const cartBtn = document.getElementById('cartBtn');
const cartModal = document.getElementById('cartModal');
const closeCart = document.getElementById('closeCart');
const checkoutBtn = document.getElementById('checkoutBtn');
const menuToggle = document.getElementById('menuToggle');
const navMenu = document.querySelector('.nav-menu');
const filterBtns = document.querySelectorAll('.filter-tab-btn');
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxClose = document.getElementById('lightboxClose');
const contactForm = document.getElementById('contactForm');
const menuSearch = document.getElementById('menuSearch');
const searchClear = document.getElementById('searchClear');
const menuEmptyState = document.getElementById('menuEmptyState');
const menuOfflineBanner = document.getElementById('menuOfflineBanner');

let activeFilter = 'all';
let searchQuery = '';
const productQuantities = {};

// ============================================
// METADATA DE CATEGORÍAS
// ============================================
const categoryMeta = {
    'cafe-caliente': {
        title: "Café Caliente",
        subtitle: "Hot Lattes",
        desc: "Doble shot de espresso artesanal con leche cremosa al vapor.",
        icon: "☕",
        image: "Imagenes cafe caliente/cafe caliente.png"
    },
    'frappe-cafe': {
        title: "Frappés Fríos",
        subtitle: "Con Café",
        desc: "Nuestra exclusiva mezcla de espresso, leche, hielo y sabor, batidos a la perfección.",
        icon: "🍹",
        image: "Imagenes frappe/Smoothie Caramel.png"
    },
    'frappe-sin-cafe': {
        title: "Frappés Fríos",
        subtitle: "Sin Café / Cremas",
        desc: "Bebidas cremosas batidas con hielo. Ideales para cualquier momento del día.",
        icon: "🥛",
        image: "Imagenes frappe/Smoothie chocolate blanco.png"
    },
    'cubanitos': {
        title: "Exquisitos Cubanitos",
        subtitle: "Dulces Crujientes",
        desc: "Cubanitos artesanales crujientes rellenos de dulce de leche selecto.",
        icon: "🥖",
        image: "Cubanitos/cubanitos todos.png"
    },
    'cafe-grano': {
        title: "Café de Especialidad",
        subtitle: "En Grano",
        desc: "Granos de café seleccionados de los mejores orígenes del mundo, tostados artesanalmente.",
        icon: "🫘",
        image: "Imagenes cafe granos/Paquete Colombia.png"
    }
};

function getStockBadgeHtml(stock) {
    const s = Number(stock) || 0;
    if (s <= 0) {
        return '<span class="stock-badge out-of-stock">Sin stock</span>';
    }
    if (s <= 5) {
        return `<span class="stock-badge low-stock">Últimas ${s} u.</span>`;
    }
    return '';
}

// ============================================
// CARGA DE PRODUCTOS
// ============================================

async function loadProductsFromServer() {
    try {
        const response = await fetch(apiUrl('/api/products'));
        const data = await response.json();

        if (data.success) {
            products = data.products;
            if (menuOfflineBanner) menuOfflineBanner.style.display = 'none';
            renderProducts();
        } else {
            throw new Error('Respuesta de servidor no exitosa');
        }
    } catch (error) {
        console.error('Error al cargar productos del servidor, usando menú de fallback:', error);
        if (menuOfflineBanner) menuOfflineBanner.style.display = 'block';
        products = [
            { id: 1, name: 'Café Caliente - Vainilla', origin: 'Artesanal', price: 3500.00, image: 'Imagenes cafe caliente/cafe caliente.png', category: 'cafe-caliente', description: 'Doble shot de espresso artesanal con leche cremosa al vapor y un toque de vainilla.', stock: 99 },
            { id: 2, name: 'Café Caliente - Caramelo', origin: 'Artesanal', price: 3500.00, image: 'Imagenes cafe caliente/cafe caliente.png', category: 'cafe-caliente', description: 'Doble shot de espresso artesanal con leche cremosa al vapor y dulce de caramelo.', stock: 99 },
            { id: 3, name: 'Café Caliente - Caramelo Salado', origin: 'Artesanal', price: 3500.00, image: 'Imagenes cafe caliente/cafe caliente.png', category: 'cafe-caliente', description: 'Doble shot de espresso artesanal con leche cremosa al vapor y caramelo con un toque de sal marina.', stock: 99 },
            { id: 4, name: 'Café Caliente - Avellana', origin: 'Artesanal', price: 3500.00, image: 'Imagenes cafe caliente/cafe caliente.png', category: 'cafe-caliente', description: 'Doble shot de espresso artesanal con leche cremosa al vapor e infusión de avellana.', stock: 99 },
            { id: 5, name: 'Café Caliente - Pistacho', origin: 'Artesanal', price: 3500.00, image: 'Imagenes cafe caliente/cafe caliente.png', category: 'cafe-caliente', description: 'Doble shot de espresso artesanal con leche cremosa al vapor y crema artesanal de pistacho.', stock: 99 },
            { id: 6, name: 'Café Caliente - Chocolate Blanco', origin: 'Artesanal', price: 3500.00, image: 'Imagenes cafe caliente/cafe caliente.png', category: 'cafe-caliente', description: 'Doble shot de espresso artesanal con leche cremosa al vapor y suave chocolate blanco derretido.', stock: 99 },
            { id: 7, name: 'Café Caliente - Chocolate Negro', origin: 'Artesanal', price: 3500.00, image: 'Imagenes cafe caliente/cafe caliente.png', category: 'cafe-caliente', description: 'Doble shot de espresso artesanal con leche cremosa al vapor y rico chocolate negro semi-amargo.', stock: 99 },

            { id: 8, name: 'Frappé de Vainilla', origin: 'Artesanal', price: 4200.00, image: 'Imagenes frappe/Smoothie Vainilla.png', category: 'frappe-cafe', description: 'Nuestra exclusiva mezcla de espresso, leche, hielo y jarabe de vainilla, batidos a la perfección.', stock: 99 },
            { id: 9, name: 'Frappé de Caramelo', origin: 'Artesanal', price: 4200.00, image: 'Imagenes frappe/Smoothie Caramel.png', category: 'frappe-cafe', description: 'Nuestra exclusiva mezcla de espresso, leche, hielo y dulce salsa de caramelo, batidos a la perfección.', stock: 99 },
            { id: 10, name: 'Frappé de Caramelo Salado', origin: 'Artesanal', price: 4200.00, image: 'Imagenes frappe/Smoothie Caramelo Salado.png', category: 'frappe-cafe', description: 'Nuestra exclusiva mezcla de espresso, leche, hielo y caramelo salado, batidos a la perfección.', stock: 99 },
            { id: 11, name: 'Frappé de Avellana', origin: 'Artesanal', price: 4200.00, image: 'Imagenes frappe/Smoothie Caramel.png', category: 'frappe-cafe', description: 'Nuestra exclusiva mezcla de espresso, leche, hielo y delicado jarabe de avellana, batidos a la perfección.', stock: 99 },
            { id: 12, name: 'Frappé de Pistacho', origin: 'Artesanal', price: 4200.00, image: 'Imagenes frappe/Smoothie Pistacho.png', category: 'frappe-cafe', description: 'Nuestra exclusiva mezcla de espresso, leche, hielo y rica crema de pistacho, batidos a la perfección.', stock: 99 },
            { id: 13, name: 'Frappé de Chocolate Blanco', origin: 'Artesanal', price: 4200.00, image: 'Imagenes frappe/Smoothie chocolate blanco.png', category: 'frappe-cafe', description: 'Nuestra exclusiva mezcla de espresso, leche, hielo y salsa de chocolate blanco, batidos a la perfección.', stock: 99 },
            { id: 14, name: 'Frappé de Chocolate Negro', origin: 'Artesanal', price: 4200.00, image: 'Imagenes frappe/Smoothie Chocolate negro.png', category: 'frappe-cafe', description: 'Nuestra exclusiva mezcla de espresso, leche, hielo y salsa de chocolate negro, batidos a la perfección.', stock: 99 },

            { id: 15, name: 'Crema de Vainilla', origin: 'Artesanal', price: 4000.00, image: 'Imagenes frappe/Smoothie Vainilla.png', category: 'frappe-sin-cafe', description: 'Bebida cremosa batida con hielo y esencia de vainilla premium. Ideal para cualquier momento del día.', stock: 99 },
            { id: 16, name: 'Crema de Caramelo', origin: 'Artesanal', price: 4000.00, image: 'Imagenes frappe/Smoothie Caramel.png', category: 'frappe-sin-cafe', description: 'Bebida cremosa batida con hielo y dulce salsa de caramelo. Ideal para cualquier momento del día.', stock: 99 },
            { id: 17, name: 'Crema de Caramelo Salado', origin: 'Artesanal', price: 4000.00, image: 'Imagenes frappe/Smoothie Caramelo Salado.png', category: 'frappe-sin-cafe', description: 'Bebida cremosa batida con hielo y caramelo con sal marina. Ideal para cualquier momento del día.', stock: 99 },
            { id: 18, name: 'Crema de Avellana', origin: 'Artesanal', price: 4000.00, image: 'Imagenes frappe/Smoothie Caramel.png', category: 'frappe-sin-cafe', description: 'Bebida cremosa batida con hielo y sabor a avellanas tostadas. Ideal para cualquier momento del día.', stock: 99 },
            { id: 19, name: 'Crema de Pistacho', origin: 'Artesanal', price: 4000.00, image: 'Imagenes frappe/Smoothie Pistacho.png', category: 'frappe-sin-cafe', description: 'Bebida cremosa batida con hielo y crema pura de pistacho. Ideal para cualquier momento del día.', stock: 99 },
            { id: 20, name: 'Crema de Chocolate Blanco', origin: 'Artesanal', price: 4000.00, image: 'Imagenes frappe/Smoothie chocolate blanco.png', category: 'frappe-sin-cafe', description: 'Bebida cremosa batida con hielo y salsa de chocolate blanco selecto. Ideal para cualquier momento del día.', stock: 99 },
            { id: 21, name: 'Crema de Chocolate Negro', origin: 'Artesanal', price: 4000.00, image: 'Imagenes frappe/Smoothie Chocolate negro.png', category: 'frappe-sin-cafe', description: 'Bebida cremosa batida con hielo y salsa de chocolate negro profundo. Ideal para cualquier momento del día.', stock: 99 },

            { id: 22, name: 'Cubanito Común - Unidad', origin: 'Tradicional', price: 1200.00, image: 'Cubanitos/cubanitos comunes.png', category: 'cubanitos', description: 'Cubanito crujiente relleno de abundante dulce de leche tradicional.', stock: 99 },
            { id: 23, name: 'Cubanito Común - Media Docena', origin: 'Tradicional', price: 6000.00, image: 'Cubanitos/cubanitos comunes.png', category: 'cubanitos', description: 'Pack de 6 cubanitos crujientes rellenos de abundante dulce de leche tradicional.', stock: 99 },
            { id: 24, name: 'Cubanito Común - Docena', origin: 'Tradicional', price: 14000.00, image: 'Cubanitos/cubanitos comunes.png', category: 'cubanitos', description: 'Pack de 12 cubanitos crujientes rellenos de abundante dulce de leche tradicional.', stock: 99 },
            { id: 25, name: 'Cubanito Bañado - Unidad', origin: 'Premium', price: 1400.00, image: 'Cubanitos/cubanitos todos.png', category: 'cubanitos', description: 'Cubanito crujiente relleno de dulce de leche y bañado en exquisito chocolate semi-amargo.', stock: 99 },
            { id: 26, name: 'Cubanito Bañado - Media Docena', origin: 'Premium', price: 9000.00, image: 'Cubanitos/cubanitos todos.png', category: 'cubanitos', description: 'Pack de 6 cubanitos crujientes rellenos de dulce de leche y bañados en exquisito chocolate semi-amargo.', stock: 99 },
            { id: 27, name: 'Cubanito Bañado - Docena', origin: 'Premium', price: 19000.00, image: 'Cubanitos/cubanitos todos.png', category: 'cubanitos', description: 'Pack de 12 cubanitos crujientes rellenos de dulce de leche y bañados en exquisito chocolate semi-amargo.', stock: 99 },

            { id: 28, name: 'Café de Especialidad - Brasil', origin: 'Brasil', price: 18000.00, image: 'Imagenes cafe granos/Paquete Brasil.png', category: 'cafe-grano', description: 'Café en granos de especialidad (250g). Tueste medio con notas a chocolate con leche y nueces tostadas.', stock: 99 },
            { id: 29, name: 'Café de Especialidad - Colombia', origin: 'Colombia', price: 22000.00, image: 'Imagenes cafe granos/Paquete Colombia.png', category: 'cafe-grano', description: 'Café en granos de especialidad (250g). Notas frutales, acidez brillante y un balance perfecto.', stock: 99 },
            { id: 30, name: 'Café de Especialidad - Honduras', origin: 'Honduras', price: 20000.00, image: 'Imagenes cafe granos/Paquete Honduras.png', category: 'cafe-grano', description: 'Café en granos de especialidad (250g). Excelente cuerpo con notas dulces a caramelo y retrogusto especiado.', stock: 99 }
        ];
        renderProducts();
    }
}

function buildCubanitoGroupCard({ title, desc, image, selectId, priceId, list }) {
    const first = list[0];
    const firstStock = Number(first.stock) || 0;
    const firstOut = firstStock <= 0;

    const optionsHtml = list.map(p => {
        const packType = p.name.replace(/^Cubanito (Común|Bañado) - /, '');
        const stock = Number(p.stock) || 0;
        const price = Number(p.price) || 0;
        return `<option value="${Number(p.id)}" data-price="${price}" data-stock="${stock}">${esc(packType)} - $${price.toFixed(0)}${stock <= 0 ? ' (Sin stock)' : ''}</option>`;
    }).join('');

    return `
      <div class="cubanito-card">
        <div class="cubanito-img-box">
          <img src="${esc(safeImg(image))}" alt="${esc(title)}" class="cubanito-img product-img" data-id="${Number(first.id)}">
        </div>
        <div class="cubanito-details-box">
          <h4 class="cubanito-name">${esc(title)}</h4>
          <p class="flavor-description">${esc(desc)}</p>
          <div class="cubanito-combo-selector">
            <label>Selecciona tu combo</label>
            <select class="cubanito-select" id="${esc(selectId)}">
              ${optionsHtml}
            </select>
          </div>
          <div class="cubanito-stock-line" data-cubanito-stock="${esc(selectId)}">${getStockBadgeHtml(firstStock)}</div>
          <div class="cubanito-footer-row">
            <div class="cubanito-qty-selector">
              <button class="cubanito-qty-btn qty-minus" data-cubanito-qty="${esc(selectId)}" ${firstOut ? 'disabled' : ''}>−</button>
              <span class="cubanito-qty-value" data-cubanito-qty-display="${esc(selectId)}">${firstOut ? 0 : 1}</span>
              <button class="cubanito-qty-btn qty-plus" data-cubanito-qty="${esc(selectId)}" ${firstOut ? 'disabled' : ''}>+</button>
            </div>
            <span class="cubanito-price" id="${esc(priceId)}">$${(Number(first.price) || 0).toFixed(2)}</span>
            <button class="btn btn-primary btn-sm add-cubanito-btn" data-select-id="${esc(selectId)}" ${firstOut ? 'disabled' : ''}>${firstOut ? 'Agotado' : 'Agregar'}</button>
          </div>
        </div>
      </div>
    `;
}

function buildProductCardHtml(p, stripPrefix = '') {
    const safeId = Number(p.id);
    const stock = Number(p.stock) || 0;
    const outOfStock = stock <= 0;
    const qty = outOfStock ? 0 : Math.min(productQuantities[safeId] || 1, Math.min(20, stock));
    const displayName = stripPrefix ? p.name.replace(stripPrefix, '') : p.name;
    const price = Number(p.price) || 0;

    return `
      <div class="bean-card ${outOfStock ? 'is-out-of-stock' : ''}">
        <div class="bean-image-box">
          <img src="${esc(safeImg(p.image))}" alt="${esc(p.name)}" class="bean-img product-img" data-id="${safeId}">
        </div>
        <div class="bean-origin">Origen: ${esc(p.origin)} ${getStockBadgeHtml(stock)}</div>
        <h4 class="bean-name">${esc(displayName)}</h4>
        <p class="bean-desc">${esc(p.description)}</p>
        <div class="bean-footer">
          <div class="bean-qty-selector">
            <button class="bean-qty-btn qty-minus" data-id="${safeId}" ${outOfStock ? 'disabled' : ''}>−</button>
            <span class="bean-qty-value" data-qty-id="${safeId}">${qty}</span>
            <button class="bean-qty-btn qty-plus" data-id="${safeId}" ${outOfStock ? 'disabled' : ''}>+</button>
          </div>
          <span class="bean-price">$${price.toFixed(2)}</span>
          <button class="btn btn-primary btn-sm add-to-cart" data-id="${safeId}" data-qty-id="${safeId}" ${outOfStock ? 'disabled' : ''}>${outOfStock ? 'Agotado' : 'Agregar'}</button>
        </div>
      </div>
    `;
}

// ============================================
// RENDER DE PRODUCTOS (Categorizados y Dinámicos)
// ============================================

function renderProducts(filter = activeFilter, query = searchQuery) {
  if (!menuContainer) return;
  menuContainer.innerHTML = '';
  const q = query.toLowerCase().trim();

  const groups = {};
  let totalVisible = 0;

  products.forEach(p => {
    const stock = Number(p.stock) || 0;
    if (!productQuantities[p.id]) productQuantities[p.id] = 1;
    if (stock > 0 && productQuantities[p.id] > Math.min(20, stock)) {
        productQuantities[p.id] = Math.min(20, stock);
    }

    if (filter !== 'all' && filter !== p.category) return;
    if (q && !p.name.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q) && !(p.origin && p.origin.toLowerCase().includes(q))) return;

    if (!groups[p.category]) groups[p.category] = [];
    groups[p.category].push(p);
    totalVisible++;
  });

  if (menuEmptyState) {
      menuEmptyState.style.display = totalVisible === 0 ? 'block' : 'none';
  }

  const orderedCategories = [
      ...Object.keys(categoryMeta),
      ...Object.keys(groups).filter(cat => !categoryMeta[cat])
  ];

  orderedCategories.forEach(catKey => {
    if (filter !== 'all' && filter !== catKey) return;

    const meta = categoryMeta[catKey] || {
        title: catKey,
        subtitle: "Especialidades",
        desc: "Productos seleccionados de Estepário Café Patagonia.",
        icon: "✨",
        image: "logo.png"
    };
    const catProducts = groups[catKey] || [];
    if (catProducts.length === 0) return;

    const catBlock = document.createElement('div');
    catBlock.className = 'category-block';

    const isExpanded = filter !== 'all' || q || window.innerWidth > 768;
    if (isExpanded) {
      catBlock.classList.add('active');
    }

    let bodyHtml = '';

    if (catKey === 'cafe-caliente' || catKey === 'frappe-cafe' || catKey === 'frappe-sin-cafe') {
      const listItemsHtml = catProducts.map(p => {
        const cleanName = p.name.replace(/^Café Caliente - /, '').replace(/^Frappé de /, '').replace(/^Crema de /, '');
        const safeId = Number(p.id);
        const stock = Number(p.stock) || 0;
        const outOfStock = stock <= 0;
        const qty = outOfStock ? 0 : Math.min(productQuantities[safeId] || 1, Math.min(20, stock));
        const price = Number(p.price) || 0;

        return `
          <div class="flavor-item ${outOfStock ? 'is-out-of-stock' : ''}" data-product-id="${safeId}">
            <div class="flavor-details">
              <div class="flavor-title-row">
                <span class="flavor-name">${esc(cleanName)}</span>
                ${getStockBadgeHtml(stock)}
                <span class="flavor-dots"></span>
                <span class="flavor-price">$${price.toFixed(2)}</span>
              </div>
              <div class="flavor-description">${esc(p.description)}</div>
            </div>
            <div class="flavor-action">
              <div class="flavor-qty-selector">
                <button class="flavor-qty-btn qty-minus" data-id="${safeId}" ${outOfStock ? 'disabled' : ''}>−</button>
                <span class="flavor-qty-value" data-qty-id="${safeId}">${qty}</span>
                <button class="flavor-qty-btn qty-plus" data-id="${safeId}" ${outOfStock ? 'disabled' : ''}>+</button>
              </div>
              <button class="flavor-buy-btn add-to-cart" data-id="${safeId}" data-qty-id="${safeId}" title="${outOfStock ? 'Sin stock' : 'Agregar al carrito'}" ${outOfStock ? 'disabled' : ''}>${outOfStock ? '✕' : '🛒'}</button>
            </div>
          </div>
        `;
      }).join('');

      bodyHtml = `
        <div class="category-content-layout">
          <div class="category-visual-panel">
            <div class="category-visual-image">
              <img src="${esc(safeImg(meta.image))}" alt="${esc(meta.title)}" class="product-img" data-id="${Number(catProducts[0].id)}">
            </div>
            <h4 class="category-visual-title">${esc(meta.title)}</h4>
            <p class="category-visual-desc">${esc(meta.desc)}</p>
          </div>
          <div class="flavors-list">
            ${listItemsHtml}
          </div>
        </div>
      `;
    } else if (catKey === 'cubanitos') {
      const comunes = catProducts.filter(p => p.name.includes('Común'));
      const banados = catProducts.filter(p => p.name.includes('Bañado'));
      const otrosCubanitos = catProducts.filter(p => !p.name.includes('Común') && !p.name.includes('Bañado'));

      let cardsHtml = '';

      if (comunes.length > 0) {
        cardsHtml += buildCubanitoGroupCard({
          title: 'Cubanitos Comunes',
          desc: 'Deliciosos cubanitos artesanales rellenos de abundante dulce de leche tradicional.',
          image: 'Cubanitos/cubanitos comunes.png',
          selectId: 'selectComunes',
          priceId: 'priceComunes',
          list: comunes
        });
      }

      if (banados.length > 0) {
        cardsHtml += buildCubanitoGroupCard({
          title: 'Cubanitos Bañados',
          desc: 'Exquisitos cubanitos premium rellenos de dulce de leche y bañados en chocolate semi-amargo.',
          image: 'Cubanitos/cubanitos todos.png',
          selectId: 'selectBanados',
          priceId: 'priceBanados',
          list: banados
        });
      }

      if (otrosCubanitos.length > 0) {
        cardsHtml += otrosCubanitos.map(p => buildProductCardHtml(p)).join('');
      }

      bodyHtml = `
        <div class="category-content-layout">
          <div class="category-visual-panel">
            <div class="category-visual-image">
              <img src="${esc(safeImg(meta.image))}" alt="${esc(meta.title)}">
            </div>
            <h4 class="category-visual-title">${esc(meta.title)}</h4>
            <p class="category-visual-desc">${esc(meta.desc)}</p>
          </div>
          <div class="specialty-beans-grid">
            ${cardsHtml}
          </div>
        </div>
      `;
    } else {
      const stripPrefix = catKey === 'cafe-grano' ? /^Café de Especialidad - / : '';
      const beanCardsHtml = catProducts.map(p => buildProductCardHtml(p, stripPrefix)).join('');

      bodyHtml = `
        <div class="category-content-layout">
          <div class="category-visual-panel">
            <div class="category-visual-image">
              <img src="${esc(safeImg(meta.image))}" alt="${esc(meta.title)}">
            </div>
            <h4 class="category-visual-title">${esc(meta.title)}</h4>
            <p class="category-visual-desc">${esc(meta.desc)}</p>
          </div>
          <div class="specialty-beans-grid">
            ${beanCardsHtml}
          </div>
        </div>
      `;
    }

    const itemCount = catProducts.length;
    catBlock.innerHTML = `
      <button class="category-header">
        <div class="category-header-title">
          <span>${esc(meta.icon)}</span>
          <h3>${esc(meta.title)} <span>(${esc(meta.subtitle)})</span></h3>
          <span class="category-item-count">${itemCount} ${itemCount === 1 ? 'item' : 'items'}</span>
        </div>
        <span class="category-icon-indicator">▼</span>
      </button>
      <div class="category-body ${isExpanded ? 'expanded' : ''}" style="${isExpanded ? 'max-height: none;' : ''}">
        ${bodyHtml}
      </div>
    `;

    menuContainer.appendChild(catBlock);
  });

  updateFilterCounts();
  initMagneticButtons();

  if (hasGsap) {
      gsap.fromTo('.category-block',
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.1, ease: 'power2.out' }
      );
      if (typeof ScrollTrigger !== 'undefined') {
          ScrollTrigger.refresh();
      }
  }
}

function updateFilterCounts() {
  const counts = {};
  products.forEach(p => {
    if (!counts[p.category]) counts[p.category] = 0;
    counts[p.category]++;
  });
  document.querySelectorAll('.filter-count').forEach(el => {
    const cat = el.dataset.cat;
    el.textContent = counts[cat] || 0;
  });
}

// ============================================
// NOTIFICACIONES
// ============================================

function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = 'notification';

    const bgColor = type === 'error' ? '#ff4444' : 'var(--accent-color)';
    const textColor = type === 'error' ? 'var(--text-light)' : 'var(--bg-primary)';

    notification.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: ${type === 'error' ? '#c62828' : 'linear-gradient(135deg, ' + bgColor + ' 0%, var(--accent-dark) 100%)'};
        color: ${textColor};
        padding: 1rem 2rem;
        border-radius: var(--radius-md);
        box-shadow: var(--shadow-lg);
        z-index: 4000;
        opacity: 0;
        transform: translateY(20px);
        font-family: 'Inter', sans-serif;
        font-weight: 700;
        border: 1px solid var(--accent-light);
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    if (hasGsap) {
        gsap.to(notification, { opacity: 1, y: 0, duration: 0.4, ease: 'back.out(1.7)' });
        setTimeout(() => {
            gsap.to(notification, {
                opacity: 0,
                y: 20,
                duration: 0.3,
                ease: 'power3.in',
                onComplete: () => notification.remove()
            });
        }, 3000);
    } else {
        notification.style.opacity = '1';
        notification.style.transform = 'translateY(0)';
        setTimeout(() => notification.remove(), 3000);
    }
}

// ============================================
// LIGHTBOX
// ============================================

function openLightbox(imageSrc) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = safeImg(imageSrc);
    lightbox.classList.add('active');
    if (hasGsap) {
        gsap.fromTo(lightboxImg,
            { opacity: 0, scale: 0.8 },
            { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(1.7)' }
        );
    }
}

function closeLightboxFn() {
    lightbox?.classList.remove('active');
}

// ============================================
// EVENT LISTENERS PRINCIPALES
// ============================================

function closeCartModalAnimated() {
    if (!cartModal) return;
    const resetAndClose = () => {
        cartModal.classList.remove('active');
        if (window.cartSystem) {
            window.cartSystem.resetCheckoutView();
        }
    };
    if (hasGsap) {
        gsap.to('.cart-content', {
            opacity: 0, scale: 0.9, y: -20, duration: 0.3, ease: 'power2.in',
            onComplete: resetAndClose
        });
    } else {
        resetAndClose();
    }
}

cartBtn?.addEventListener('click', () => {
    if (!cartModal) return;
    if (window.cartSystem) {
        window.cartSystem.resetCheckoutView();
    }
    cartModal.classList.add('active');
    if (hasGsap) {
        gsap.fromTo('.cart-content',
            { opacity: 0, scale: 0.9, y: -20 },
            { opacity: 1, scale: 1, y: 0, duration: 0.4, ease: 'back.out(1.7)' }
        );
    }
});

closeCart?.addEventListener('click', closeCartModalAnimated);

cartModal?.addEventListener('click', (e) => {
    if (e.target === cartModal) {
        closeCartModalAnimated();
    }
});

checkoutBtn?.addEventListener('click', () => {
    if (window.cartSystem) window.cartSystem.checkout();
});

menuToggle?.addEventListener('click', () => {
    navMenu?.classList.toggle('active');
});

document.querySelectorAll('.nav-menu a').forEach(link => {
    link.addEventListener('click', () => {
        navMenu?.classList.remove('active');
    });
});

filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeFilter = btn.dataset.filter;

        if (hasGsap && document.querySelector('.category-block')) {
            gsap.to('.category-block', {
                opacity: 0, y: 20, duration: 0.3, ease: 'power2.in', stagger: 0.05,
                onComplete: () => renderProducts(activeFilter, searchQuery)
            });
        } else {
            renderProducts(activeFilter, searchQuery);
        }
    });
});

let searchTimeout;
menuSearch?.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    searchClear?.classList.toggle('visible', searchQuery.length > 0);

    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        if (hasGsap && document.querySelector('.category-block')) {
            gsap.to('.category-block', {
                opacity: 0, y: 15, duration: 0.25, ease: 'power2.in', stagger: 0.03,
                onComplete: () => renderProducts(activeFilter, searchQuery)
            });
        } else {
            renderProducts(activeFilter, searchQuery);
        }
    }, 250);
});

searchClear?.addEventListener('click', () => {
    if (menuSearch) menuSearch.value = '';
    searchQuery = '';
    searchClear.classList.remove('visible');
    menuSearch?.focus();
    renderProducts(activeFilter, '');
});

lightboxClose?.addEventListener('click', () => {
    if (hasGsap) {
        gsap.to(lightboxImg, {
            opacity: 0, scale: 0.8, duration: 0.3, ease: 'power2.in',
            onComplete: closeLightboxFn
        });
    } else {
        closeLightboxFn();
    }
});

lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) {
        if (hasGsap) {
            gsap.to(lightboxImg, {
                opacity: 0, scale: 0.8, duration: 0.3, ease: 'power2.in',
                onComplete: closeLightboxFn
            });
        } else {
            closeLightboxFn();
        }
    }
});

// Formulario de contacto conectado al backend
contactForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('contactName')?.value.trim() || '';
    const email = document.getElementById('contactEmail')?.value.trim() || '';
    const message = document.getElementById('contactMessage')?.value.trim() || '';
    const submitBtn = document.getElementById('contactSubmitBtn');

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Enviando...';
    }

    try {
        const response = await fetch(apiUrl('/api/contact'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, message })
        });
        const data = await response.json();
        if (data.success) {
            showNotification(data.message || '¡Mensaje enviado correctamente!');
            contactForm.reset();
        } else {
            showNotification(data.message || 'No se pudo enviar el mensaje', 'error');
        }
    } catch (error) {
        console.error('Error al enviar contacto:', error);
        showNotification('Error de conexión al enviar el mensaje', 'error');
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Enviar Mensaje';
        }
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeCartModalAnimated();
        closeLightboxFn();
    }
});

// Cambio en combos de cubanitos (precio + stock)
document.addEventListener('change', (e) => {
    if (e.target.classList.contains('cubanito-select')) {
        const selectEl = e.target;
        const option = selectEl.options[selectEl.selectedIndex];
        const price = parseFloat(option.dataset.price);
        const stock = parseInt(option.dataset.stock, 10) || 0;
        const outOfStock = stock <= 0;

        const priceId = selectEl.id === 'selectComunes' ? 'priceComunes' : 'priceBanados';
        const priceEl = document.getElementById(priceId);
        if (priceEl && !isNaN(price)) {
            priceEl.textContent = '$' + price.toFixed(2);
            if (hasGsap) {
                gsap.fromTo(priceEl, { scale: 1.2, color: '#c9a84c' }, { scale: 1, color: '#e8d5a3', duration: 0.4, ease: 'power2.out' });
            }
        }

        const stockLine = document.querySelector(`[data-cubanito-stock="${selectEl.id}"]`);
        if (stockLine) {
            stockLine.innerHTML = getStockBadgeHtml(stock);
        }

        const display = document.querySelector(`[data-cubanito-qty-display="${selectEl.id}"]`);
        const addBtn = document.querySelector(`.add-cubanito-btn[data-select-id="${selectEl.id}"]`);
        const qtyBtns = document.querySelectorAll(`[data-cubanito-qty="${selectEl.id}"]`);

        qtyBtns.forEach(btn => { btn.disabled = outOfStock; });
        if (addBtn) {
            addBtn.disabled = outOfStock;
            addBtn.textContent = outOfStock ? 'Agotado' : 'Agregar';
        }
        if (display) {
            if (outOfStock) {
                display.textContent = '0';
            } else {
                const current = parseInt(display.textContent, 10) || 1;
                display.textContent = String(Math.max(1, Math.min(current, Math.min(20, stock))));
            }
        }
    }
});

document.addEventListener('click', async (e) => {
    if (e.target.classList.contains('product-img')) {
        const productId = parseInt(e.target.dataset.id, 10);
        const product = products.find(p => p.id === productId);
        if (product) openLightbox(product.image);
    }

    const header = e.target.closest('.category-header');
    if (header) {
        const block = header.closest('.category-block');
        const body = block.querySelector('.category-body');
        const isActive = block.classList.contains('active');

        if (window.innerWidth <= 768) {
            document.querySelectorAll('.category-block').forEach(b => {
                if (b !== block) {
                    b.classList.remove('active');
                    const bBody = b.querySelector('.category-body');
                    bBody.classList.remove('expanded');
                    if (hasGsap) {
                        gsap.to(bBody, { height: 0, paddingBottom: 0, duration: 0.3, ease: 'power2.out' });
                    } else {
                        bBody.style.maxHeight = '0px';
                    }
                }
            });
        }

        if (isActive) {
            block.classList.remove('active');
            body.classList.remove('expanded');
            if (hasGsap) {
                gsap.to(body, { height: 0, duration: 0.4, ease: 'power2.out' });
            } else {
                body.style.maxHeight = '0px';
            }
        } else {
            block.classList.add('active');
            body.classList.add('expanded');
            if (hasGsap) {
                gsap.set(body, { height: 'auto' });
                const height = body.offsetHeight;
                gsap.fromTo(body, { height: 0 }, { height: height, duration: 0.4, ease: 'power2.out' });
            } else {
                body.style.maxHeight = 'none';
            }
        }
    }

    // Selectores de cantidad inline (bebidas y café en grano)
    if (e.target.classList.contains('qty-minus') || e.target.classList.contains('qty-plus')) {
        const id = e.target.dataset.id;
        if (id) {
            const product = products.find(p => p.id === Number(id));
            const maxQty = product ? Math.min(20, Number(product.stock) || 0) : 20;
            if (maxQty <= 0) return;

            const isMinus = e.target.classList.contains('qty-minus');
            productQuantities[id] = productQuantities[id] || 1;
            if (isMinus && productQuantities[id] > 1) productQuantities[id]--;
            if (!isMinus && productQuantities[id] < maxQty) productQuantities[id]++;

            const qtyDisplay = document.querySelector(`[data-qty-id="${id}"]`);
            if (qtyDisplay) {
                qtyDisplay.textContent = productQuantities[id];
                if (hasGsap) {
                    gsap.fromTo(qtyDisplay, { scale: 1.4 }, { scale: 1, duration: 0.25, ease: 'back.out(2)' });
                }
            }
        }
    }

    // Selectores de cantidad inline para cubanitos
    if (e.target.dataset.cubanitoQty) {
        const selectId = e.target.dataset.cubanitoQty;
        const selectEl = document.getElementById(selectId);
        const selectedOpt = selectEl?.options[selectEl.selectedIndex];
        const stock = selectedOpt ? (parseInt(selectedOpt.dataset.stock, 10) || 0) : 20;
        const maxQty = Math.min(20, stock);
        if (maxQty <= 0) return;

        const display = document.querySelector(`[data-cubanito-qty-display="${selectId}"]`);
        if (display) {
            let val = parseInt(display.textContent, 10) || 1;
            if (e.target.classList.contains('qty-minus') && val > 1) val--;
            if (e.target.classList.contains('qty-plus') && val < maxQty) val++;
            display.textContent = val;
            if (hasGsap) {
                gsap.fromTo(display, { scale: 1.4 }, { scale: 1, duration: 0.25, ease: 'back.out(2)' });
            }
        }
    }

    // Agregar al carrito con cantidad (una única llamada atómica)
    const addBtn = e.target.closest('.add-to-cart');
    if (addBtn && !addBtn.disabled) {
        const productId = parseInt(addBtn.dataset.id, 10);
        const qtyId = addBtn.dataset.qtyId;
        const qty = qtyId ? (productQuantities[qtyId] || 1) : 1;
        const originalText = addBtn.textContent;

        if (!window.cartSystem) return;
        addBtn.disabled = true;
        const ok = await window.cartSystem.addToCart(productId, qty);
        addBtn.disabled = false;

        if (ok) {
            addBtn.classList.add('added');
            addBtn.textContent = '✓';
            setTimeout(() => {
                addBtn.classList.remove('added');
                addBtn.textContent = originalText;
            }, 1200);
        }
    }

    // Agregar cubanitos con cantidad (una única llamada atómica)
    const cubanitoBtn = e.target.closest('.add-cubanito-btn');
    if (cubanitoBtn && !cubanitoBtn.disabled) {
        const selectId = cubanitoBtn.dataset.selectId;
        const selectEl = document.getElementById(selectId);
        if (selectEl && window.cartSystem) {
            const productId = parseInt(selectEl.value, 10);
            const display = document.querySelector(`[data-cubanito-qty-display="${selectId}"]`);
            const qty = display ? parseInt(display.textContent, 10) || 1 : 1;

            cubanitoBtn.disabled = true;
            const ok = await window.cartSystem.addToCart(productId, qty);
            cubanitoBtn.disabled = false;

            if (ok) {
                cubanitoBtn.textContent = '✓ Agregado';
                cubanitoBtn.style.pointerEvents = 'none';
                setTimeout(() => {
                    cubanitoBtn.textContent = 'Agregar';
                    cubanitoBtn.style.pointerEvents = '';
                }, 1200);
            }
        }
    }
});

function initTextRevealAnimations() {
    if (!hasGsap) return;
    gsap.utils.toArray('.section-title').forEach(title => {
        gsap.from(title, {
            scrollTrigger: { trigger: title, start: 'top 90%', toggleActions: 'play none none reverse' },
            opacity: 0, y: 50, rotationX: -10, duration: 1, ease: 'power3.out'
        });
    });
}

function initMagneticButtons() {
    if (!hasGsap) return;
    document.querySelectorAll('.cta-button, .add-to-cart').forEach(btn => {
        if (btn.dataset.magneticInit) return;
        btn.dataset.magneticInit = '1';
        btn.addEventListener('mousemove', (e) => {
            const rect = btn.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;
            gsap.to(btn, { x: x * 0.3, y: y * 0.3, duration: 0.3, ease: 'power2.out' });
        });
        btn.addEventListener('mouseleave', () => {
            gsap.to(btn, { x: 0, y: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
        });
    });
}

function initResponsiveAnimations() {
    if (!hasGsap) return;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 768px)', () => { gsap.set('.hero-content', { x: 0 }); gsap.set('.hero-image', { x: 0 }); });
    mm.add('(max-width: 767px)', () => { gsap.set('.hero-content', { x: 0 }); gsap.set('.hero-image', { x: 0 }); });
}

function initScrollProgress() {
    if (!hasGsap) return;
    gsap.to('body', {
        scrollTrigger: {
            trigger: 'body', start: 'top top', end: 'bottom bottom', scrub: 0.3,
            onUpdate: (self) => {
                document.documentElement.style.setProperty('--scroll-progress', `${self.progress * 100}%`);
            }
        }
    });
}

function initCursorEffects() {
    if (!hasGsap) return;
    const cursor = document.createElement('div');
    cursor.className = 'custom-cursor';
    cursor.style.cssText = `
        position: fixed; width: 20px; height: 20px;
        border: 2px solid var(--accent-color); border-radius: 50%;
        pointer-events: none; z-index: 9999;
        transform: translate(-50%, -50%); opacity: 0; transition: opacity 0.3s ease;
    `;
    document.body.appendChild(cursor);

    document.addEventListener('mousemove', (e) => {
        gsap.to(cursor, { x: e.clientX, y: e.clientY, duration: 0.1, ease: 'power2.out' });
    });
}

function initTimelineAnimations() {
    if (!hasGsap) return;
    gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from('.hero-title',      { opacity: 0, y: -50, duration: 1 })
        .from('.hero-subtitle',   { opacity: 0, y: 30,  duration: 0.8 }, '-=0.5')
        .from('.cta-button',      { opacity: 0, scale: 0.8, duration: 0.6, ease: 'back.out(1.7)' }, '-=0.3')
        .from('.hero-logo-container', { opacity: 0, scale: 0.5, rotation: -10, duration: 1.2, ease: 'back.out(1.7)' }, '-=0.4')
        .from('.floating-beans',  { opacity: 0, scale: 0, stagger: 0.2, duration: 0.8, ease: 'back.out(2)' }, '-=0.6');
}

function initPerformanceOptimizations() {
    if (!hasGsap) return;
    gsap.config({ nullTargetWarn: false });
    if (typeof ScrollTrigger !== 'undefined') {
        ScrollTrigger.config({ ignoreMobileResize: true, limitCallbacks: true });
    }
}

function initHeaderAnimations() {
    if (!hasGsap || typeof ScrollTrigger === 'undefined') return;
    const header = document.querySelector('.header');
    if (!header) return;

    ScrollTrigger.create({
        trigger: 'body',
        start: 'top -80',
        onEnter: () => header.classList.add('scrolled'),
        onLeaveBack: () => header.classList.remove('scrolled')
    });
}

function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(link => {
        link.addEventListener('click', (e) => {
            const targetId = link.getAttribute('href');
            if (!targetId || targetId === '#') return;
            const target = document.querySelector(targetId);
            if (target) {
                e.preventDefault();
                navMenu?.classList.remove('active');

                if (hasGsap && typeof ScrollToPlugin !== 'undefined') {
                    gsap.to(window, {
                        duration: 1,
                        scrollTo: { y: target, offsetY: 80 },
                        ease: 'power3.inOut',
                        onError: () => target.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    });
                } else {
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }
        });
    });
}

function initParallaxEffects() {
    if (!hasGsap) return;
    gsap.utils.toArray('.about-img').forEach(img => {
        gsap.to(img, {
            yPercent: 10,
            ease: 'none',
            scrollTrigger: {
                trigger: img,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true
            }
        });
    });
}

function initScrollAnimations() {
    if (!hasGsap) return;
    gsap.utils.toArray('.about-img, .contact-info, .contact-form').forEach((el, i) => {
        gsap.fromTo(el,
            { opacity: 0, y: 50, scale: 0.95 },
            {
                opacity: 1, y: 0, scale: 1, duration: 0.8, ease: 'power3.out',
                scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none reverse', delay: i * 0.05 }
            }
        );
    });
}

function initAllAnimations() {
    initPerformanceOptimizations();
    initScrollAnimations();
    initHeaderAnimations();
    initSmoothScroll();
    initParallaxEffects();
    initTextRevealAnimations();
    initResponsiveAnimations();
    initScrollProgress();
    initCursorEffects();
    initTimelineAnimations();
}

document.addEventListener('DOMContentLoaded', () => {
    initAllAnimations();
    loadProductsFromServer();
});
