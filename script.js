// --- Discount Hunter ---
const API_URL = 'http://localhost:3000/api/search';

const gridEl = document.getElementById('grid');
const statusEl = document.getElementById('status');
const searchInput = document.getElementById('search-input');
const categorySelect = document.getElementById('category-select');
const sortSelect = document.getElementById('sort-select');

const STORES = ['NEON.market', 'GRID Store', 'LOOP Shop'];
let products = [];
let searchTimeout = null;

function seededRandom(seed) {
  let x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function buildStorePrices(product) {
  return STORES.map((store, i) => {
    const variance = (seededRandom(product.id * 13 + i * 7) - 0.5) * 0.3;
    const price = Math.max(1, product.price * (1 + variance));
    return { store, price: Number(price.toFixed(2)) };
  }).sort((a, b) => a.price - b.price);
}

async function loadProducts(query = 'iphone') {
  try {
    statusEl.textContent = 'Ищем товары через API...';
    gridEl.innerHTML = '';
    
    const res = await fetch(`${API_URL}?q=${encodeURIComponent(query)}`);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    
    const data = await res.json();
    products = data.map(p => ({ ...p, stores: buildStorePrices(p) }));
    
    populateCategories(products);
    statusEl.textContent = `Найдено товаров: ${products.length}`;
    render();
  } catch (err) {
    statusEl.textContent = 'Не удалось загрузить каталог. Проверьте, запущен ли Node.js сервер. (' + err.message + ')';
    console.error(err);
  }
}

function populateCategories(list) {
  // Сохраняем дефолтный пункт и обновляем список
  categorySelect.innerHTML = '<option value="">Все категории</option>';
  const categories = [...new Set(list.map(p => p.category))];
  categories.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    categorySelect.appendChild(opt);
  });
}

function render() {
  const query = searchInput.value.trim().toLowerCase();
  const category = categorySelect.value;
  const sort = sortSelect.value;

  let filtered = products.filter(p => {
    const matchesQuery = !query || p.title.toLowerCase().includes(query);
    const matchesCategory = !category || p.category === category;
    return matchesQuery && matchesCategory;
  });

  filtered.sort((a, b) => {
    const priceA = a.stores[0].price;
    const priceB = b.stores[0].price;
    return sort === 'price-asc' ? priceA - priceB : priceB - priceA;
  });

  gridEl.innerHTML = '';

  if (filtered.length === 0) {
    statusEl.textContent = 'Ничего не найдено — попробуйте другой запрос';
    return;
  }
  statusEl.textContent = `Показано: ${filtered.length} из ${products.length}`;

  filtered.forEach(p => {
    const best = p.stores[0];
    const worst = p.stores[p.stores.length - 1];
    const savingsPct = Math.round((1 - best.price / worst.price) * 100);

    const card = document.createElement('div');
    card.className = 'product-card';
    card.innerHTML = `
      <div class="product-img"><img src="${p.image}" alt="" loading="lazy"></div>       <div class="product-title"></div>       <div class="best-price-row">         <span class="best-price">$${best.price}</span>
        <span class="best-store">${best.store}</span>
      </div>
      <div class="store-list">
        ${p.stores.map(s => `
          <div class="store-row ${s.store === best.store ? 'cheapest' : ''}">
            <span>${s.store}</span>
            <span>$${s.price}${s.store === best.store && savingsPct > 0 ? `<span class="save-badge">-${savingsPct}%</span>` : ''}</span>
          </div>
        `).join('')}
      </div>
    `;
    card.querySelector('.product-title').textContent = p.title;
    gridEl.appendChild(card);
  });
}

// Живой поиск с задержкой (debounce), чтобы не спамить запросами при каждом вводе буквы
searchInput.addEventListener('input', (e) => {
  clearTimeout(searchTimeout);
  const val = e.target.value.trim();
  if (val.length > 2) {
    searchTimeout = setTimeout(() => {
      loadProducts(val);
    }, 600);
  } else if (val.length === 0) {
    loadProducts('iphone');
  }
});

categorySelect.addEventListener('change', render);
sortSelect.addEventListener('change', render);

// Первичная загрузка
loadProducts('iphone');