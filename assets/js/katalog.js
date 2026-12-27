import {
  fetchLahanList,
  fetchPaginatedTanaman
} from './api_service.js';

import {
  renderLoadingState,
  renderEmptyState,
  renderErrorState
} from './state_ui.js';

import {
  saveSearchPreference,
  loadSearchPreference,
  savePerPagePreference,
  loadPerPagePreference,
  debounce,
  loadAuthData,
  clearAuthData
} from './storage_validator.js';

const TABLE_COLSPAN = 5;

let currentPage = 1;
let perPage = loadPerPagePreference(5);
let currentSearch = loadSearchPreference();
let currentLahanFilter = '';
let lahanMap = {};

const userBadgeEl = document.getElementById('user-badge');
const btnAdminEl = document.getElementById('btn-admin-dashboard');
const btnLoginEl = document.getElementById('btn-login');
const btnNoticeLoginEl = document.getElementById('btn-notice-login');
const btnLogoutEl = document.getElementById('btn-logout');

const noticeEl = document.getElementById('catalog-notice');
const contentEl = document.getElementById('catalog-content');
const tbodyEl = document.getElementById('product-tbody');

const filterLahanEl = document.getElementById('filter-lahan');
const searchInputEl = document.getElementById('search-input');
const perPageSelectEl = document.getElementById('per-page-select');
const btnResetEl = document.getElementById('btn-reset');
const pageInfoEl = document.getElementById('pagination-info');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');

btnAdminEl.addEventListener('click', () => {
  window.location.href = 'index.html';
});

btnLoginEl.addEventListener('click', () => {
  window.location.href = 'login.html';
});

btnNoticeLoginEl.addEventListener('click', () => {
  window.location.href = 'login.html';
});

btnLogoutEl.addEventListener('click', () => {
  clearAuthData();
  window.location.href = 'landing.html';
});

const loadLahanOptionsAsync = async () => {
  try {
    const res = await fetchLahanList();
    const lahanList = Array.isArray(res) ? res : (res.data || []);
    lahanMap = {};
    filterLahanEl.innerHTML = '<option value="">Semua Kategori (Lahan)</option>';

    lahanList.forEach((lahan) => {
      const namaLahan = lahan.lokasi || lahan.nama_lahan || lahan.nama || `Lahan #${lahan.id}`;
      lahanMap[lahan.id] = namaLahan;

      const opt = document.createElement('option');
      opt.value = lahan.id;
      opt.textContent = namaLahan;
      filterLahanEl.appendChild(opt);
    });
  } catch (err) {
    console.error('[Fetch Kategori Error]', err);
  }
};

const loadCatalogAsync = async () => {
  renderLoadingState(tbodyEl, TABLE_COLSPAN);
  btnPrev.disabled = true;
  btnNext.disabled = true;

  try {
    const envelope = await fetchPaginatedTanaman(
      currentPage,
      perPage,
      currentSearch,
      currentLahanFilter,
      lahanMap
    );
    const items = envelope.data || [];
    const meta = envelope.pagination;

    if (meta) {
      pageInfoEl.textContent = `Halaman ${meta.current_page} dari ${meta.total_pages || 1} (Total: ${meta.total_items} item)`;
      btnPrev.disabled = meta.current_page <= 1;
      btnNext.disabled = meta.current_page >= meta.total_pages;
    }

    if (items.length === 0) {
      renderEmptyState(tbodyEl, currentSearch, resetSearchFilter, TABLE_COLSPAN);
      return;
    }

    tbodyEl.innerHTML = '';
    items.forEach((item) => {
      const tr = document.createElement('tr');

      const tdId = document.createElement('td');
      tdId.textContent = `#${item.id}`;

      const tdNama = document.createElement('td');
      tdNama.textContent = item.nama_tanaman;

      const tdJenis = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = item.jenis || 'Umum';
      tdJenis.appendChild(badge);

      const tdLahan = document.createElement('td');
      tdLahan.textContent = lahanMap[item.lahan_id] || `Lahan #${item.lahan_id}`;

      const tdJumlah = document.createElement('td');
      tdJumlah.textContent = `${item.jumlah_pohon ?? 0} pohon`;

      tr.append(tdId, tdNama, tdJenis, tdLahan, tdJumlah);
      tbodyEl.appendChild(tr);
    });
  } catch (err) {
    console.error('[Catalog Fetch Error]', err);
    pageInfoEl.textContent = 'Koneksi terputus';
    renderErrorState(tbodyEl, err.message, loadCatalogAsync, TABLE_COLSPAN);
  }
};

const handleDebouncedSearch = debounce((keyword) => {
  currentSearch = keyword;
  saveSearchPreference(currentSearch);
  currentPage = 1;
  loadCatalogAsync();
}, 400);

searchInputEl.addEventListener('input', (event) => {
  handleDebouncedSearch(event.target.value);
});

perPageSelectEl.addEventListener('change', (event) => {
  perPage = Number(event.target.value);
  savePerPagePreference(perPage);
  currentPage = 1;
  loadCatalogAsync();
});

filterLahanEl.addEventListener('change', () => {
  currentLahanFilter = filterLahanEl.value;
  currentPage = 1;
  loadCatalogAsync();
});

const resetSearchFilter = () => {
  searchInputEl.value = '';
  filterLahanEl.value = '';
  currentSearch = '';
  currentLahanFilter = '';
  saveSearchPreference('');
  currentPage = 1;
  loadCatalogAsync();
};

btnResetEl.addEventListener('click', resetSearchFilter);
btnPrev.addEventListener('click', () => { if (currentPage > 1) { currentPage--; loadCatalogAsync(); } });
btnNext.addEventListener('click', () => { currentPage++; loadCatalogAsync(); });

const initKatalog = async () => {
  const auth = loadAuthData();

  if (!auth || !auth.token) {
    btnLoginEl.style.display = 'inline-block';
    btnLogoutEl.style.display = 'none';
    userBadgeEl.style.display = 'none';
    btnAdminEl.style.display = 'none';
    noticeEl.style.display = 'block';
    contentEl.style.display = 'none';
    return;
  }

  btnLoginEl.style.display = 'none';
  btnLogoutEl.style.display = 'inline-block';
  userBadgeEl.style.display = 'inline-block';
  userBadgeEl.textContent = `${auth.username}${auth.role ? ` (${auth.role})` : ''}`;

  if (String(auth.role || '').toLowerCase() === 'admin') {
    btnAdminEl.style.display = 'inline-block';
  }

  noticeEl.style.display = 'none';
  contentEl.style.display = 'block';

  searchInputEl.value = currentSearch;
  perPageSelectEl.value = String(perPage);

  await loadLahanOptionsAsync();
  await loadCatalogAsync();
};

document.addEventListener('DOMContentLoaded', initKatalog);