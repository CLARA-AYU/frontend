import {
  fetchPetaniList,
  fetchLahanList,
  createLahan,
  fetchPaginatedTanaman,
  createTanaman,
  updateTanamanById,
  deleteTanamanById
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
  validateLahanForm,
  validateTanamanForm,
  clearFormErrors,
  debounce,
  loadAuthData,
  clearAuthData
} from './storage_validator.js';

// Guard halaman: jika belum ada token JWT di localStorage, lempar ke login.html
const initialAuth = loadAuthData();
if (!initialAuth || !initialAuth.token) {
  window.location.replace('login.html');
}

// Inisialisasi state awal dari localStorage agar bertahan saat halaman di-refresh
let currentPage = 1;
let perPage = loadPerPagePreference(5);
let currentSearch = loadSearchPreference();
let currentLahanFilter = '';
let lahanMap = {};
let currentItems = [];
const TABLE_COLSPAN = 6;

const dashboardSectionEl = document.getElementById('dashboard-section');
const userBadgeEl = document.getElementById('user-badge');
const btnLogoutEl = document.getElementById('btn-logout');

const tbodyEl = document.getElementById('product-tbody');
const kategoriFormEl = document.getElementById('kategori-form');
const btnSubmitKategoriEl = document.getElementById('btn-submit-kategori');
const kategoriFeedbackEl = document.getElementById('kategori-feedback-msg');

const formEl = document.getElementById('transaction-form');
const formTitleEl = document.getElementById('form-title');
const editIdEl = document.getElementById('edit_tanaman_id');
const filterLahanEl = document.getElementById('filter-lahan');
const searchInputEl = document.getElementById('search-input');
const perPageSelectEl = document.getElementById('per-page-select');
const btnSubmitEl = document.getElementById('btn-submit');
const btnCancelEditEl = document.getElementById('btn-cancel-edit');
const feedbackEl = document.getElementById('feedback-msg');
const pageInfoEl = document.getElementById('pagination-info');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');

// Referensi field & slot error Form Lahan
const lahanFields = {
  petaniInput: document.getElementById('petani_id'),
  lokasiInput: document.getElementById('lokasi_lahan'),
  luasInput: document.getElementById('luas_m2'),
  petaniErr: document.getElementById('petani-error'),
  lokasiErr: document.getElementById('lokasi-error'),
  luasErr: document.getElementById('luas-error')
};

// Referensi field & slot error Form Tanaman
const tanamanFields = {
  namaInput: document.getElementById('nama_tanaman'),
  lahanInput: document.getElementById('lahan_id'),
  jenisInput: document.getElementById('jenis'),
  jumlahInput: document.getElementById('jumlah_pohon'),
  namaErr: document.getElementById('nama-error'),
  lahanErr: document.getElementById('lahan-error'),
  jenisErr: document.getElementById('jenis-error'),
  jumlahErr: document.getElementById('jumlah-error')
};

// Logout: hapus token dari localStorage dan pindah ke login.html
btnLogoutEl.addEventListener('click', () => {
  clearAuthData();
  window.location.href = 'login.html';
});

// Muat opsi Petani ke dropdown Tambah Lahan
const loadPetaniOptionsAsync = async () => {
  try {
    const res = await fetchPetaniList();
    const petaniList = Array.isArray(res) ? res : (res.data || []);

    lahanFields.petaniInput.innerHTML = '<option value="">-- Pilih Petani --</option>';
    petaniList.forEach((petani) => {
      const namaPetani = petani.nama_petani || petani.nama || `Petani #${petani.id}`;
      const opt = document.createElement('option');
      opt.value = petani.id;
      opt.textContent = `${namaPetani} (ID: #${petani.id})`;
      lahanFields.petaniInput.appendChild(opt);
    });
  } catch (err) {
    console.error('[Fetch Petani Error]', err);
    lahanFields.petaniInput.innerHTML = '<option value="1">Petani #1</option>';
  }
};

// Muat opsi Kategori (Lahan) ke dropdown form & filter
const loadLahanOptionsAsync = async () => {
  try {
    const res = await fetchLahanList();
    const lahanList = Array.isArray(res) ? res : (res.data || []);
    lahanMap = {};

    tanamanFields.lahanInput.innerHTML = '<option value="">-- Pilih Kategori (Lahan) --</option>';
    filterLahanEl.innerHTML = '<option value="">Semua Kategori (Lahan)</option>';

    lahanList.forEach((lahan) => {
      const namaLahan = lahan.lokasi || lahan.nama_lahan || lahan.nama || `Lahan #${lahan.id}`;
      lahanMap[lahan.id] = namaLahan;

      const optInput = document.createElement('option');
      optInput.value = lahan.id;
      optInput.textContent = `${namaLahan} (${lahan.luas_m2 ?? 0} m²)`;
      tanamanFields.lahanInput.appendChild(optInput);

      const optFilter = document.createElement('option');
      optFilter.value = lahan.id;
      optFilter.textContent = namaLahan;
      filterLahanEl.appendChild(optFilter);
    });
  } catch (err) {
    console.error('[Fetch Kategori Error]', err);
  }
};

// 1. Submit Form Lahan dengan Validasi Client-Side sebelum HTTP POST
kategoriFormEl.addEventListener('submit', async (event) => {
  event.preventDefault();
  kategoriFeedbackEl.textContent = '';

  if (!validateLahanForm(lahanFields)) return;

  btnSubmitKategoriEl.disabled = true;
  btnSubmitKategoriEl.textContent = 'Menyimpan...';

  const payload = {
    petani_id: Number(lahanFields.petaniInput.value),
    lokasi: lahanFields.lokasiInput.value.trim(),
    luas_m2: Number(lahanFields.luasInput.value)
  };

  try {
    const res = await createLahan(payload);
    const createdId = res.data?.id;
    kategoriFeedbackEl.style.color = '#15803d';
    kategoriFeedbackEl.textContent = `✔ ${res.message || 'Lokasi lahan berhasil ditambahkan'}${createdId ? ` (ID: #${createdId})` : ''}`;
    kategoriFormEl.reset();

    await loadLahanOptionsAsync();
    if (createdId) {
      tanamanFields.lahanInput.value = createdId;
    }
  } catch (err) {
    kategoriFeedbackEl.style.color = '#b91c1c';
    kategoriFeedbackEl.textContent = `✖ Gagal: ${err.message}`;
  } finally {
    btnSubmitKategoriEl.disabled = false;
    btnSubmitKategoriEl.textContent = 'POST Kategori';
  }
});

const resetFormToCreateMode = () => {
  formEl.reset();
  editIdEl.value = '';
  formTitleEl.textContent = 'Form Tanaman';
  btnSubmitEl.textContent = 'Simpan Data (POST)';
  btnCancelEditEl.style.display = 'none';
  clearFormErrors([
    { input: tanamanFields.namaInput, error: tanamanFields.namaErr },
    { input: tanamanFields.lahanInput, error: tanamanFields.lahanErr },
    { input: tanamanFields.jenisInput, error: tanamanFields.jenisErr },
    { input: tanamanFields.jumlahInput, error: tanamanFields.jumlahErr }
  ]);
};

// 2. Fungsi Utama Pemuatan Katalog dengan UI States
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
    currentItems = envelope.data || [];
    const meta = envelope.pagination;

    if (meta) {
      pageInfoEl.textContent = `Halaman ${meta.current_page} dari ${meta.total_pages || 1} (Total: ${meta.total_items} item)`;
      btnPrev.disabled = meta.current_page <= 1;
      btnNext.disabled = meta.current_page >= meta.total_pages;
    }

    if (currentItems.length === 0) {
      renderEmptyState(tbodyEl, currentSearch, resetSearchFilter, TABLE_COLSPAN);
      return;
    }

    tbodyEl.innerHTML = '';
    currentItems.forEach((item) => {
      const namaLahan = lahanMap[item.lahan_id] || `Lahan #${item.lahan_id}`;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>#${item.id}</td>
        <td>${item.nama_tanaman}</td>
        <td><span class="badge">${item.jenis || 'Umum'}</span></td>
        <td>${namaLahan}</td>
        <td>${item.jumlah_pohon ?? 0} pohon</td>
        <td>
          <button type="button" class="btn-edit" data-id="${item.id}">Edit</button>
          <button type="button" class="btn-del" data-id="${item.id}">Hapus</button>
        </td>
      `;
      tbodyEl.appendChild(tr);
    });
  } catch (err) {
    console.error('[Async Fetch Error]', err);
    pageInfoEl.textContent = 'Koneksi terputus';
    renderErrorState(tbodyEl, err.message, loadCatalogAsync, TABLE_COLSPAN);
  }
};

// 3. Submit Form Tanaman (POST / PUT) dengan Validasi Client-Side
formEl.addEventListener('submit', async (event) => {
  event.preventDefault();
  feedbackEl.textContent = '';

  if (!validateTanamanForm(tanamanFields)) return;

  const editId = editIdEl.value;
  const isEditMode = Boolean(editId);

  btnSubmitEl.disabled = true;
  btnSubmitEl.textContent = isEditMode ? 'Memperbarui...' : 'Menyimpan...';

  const payload = {
    lahan_id: Number(tanamanFields.lahanInput.value),
    nama_tanaman: tanamanFields.namaInput.value.trim(),
    jenis: tanamanFields.jenisInput.value.trim(),
    jumlah_pohon: Number(tanamanFields.jumlahInput.value)
  };

  try {
    if (isEditMode) {
      const res = await updateTanamanById(editId, payload);
      feedbackEl.style.color = '#15803d';
      feedbackEl.textContent = `✔ ${res.message || 'Data berhasil diperbarui'} (ID: #${editId})`;
      resetFormToCreateMode();
    } else {
      const res = await createTanaman(payload);
      const createdId = res.data?.id ? ` (ID: #${res.data.id})` : '';
      feedbackEl.style.color = '#15803d';
      feedbackEl.textContent = `✔ ${res.message || 'Data berhasil disimpan'}${createdId}`;
      formEl.reset();
      currentPage = 1;
    }

    await loadCatalogAsync();
  } catch (err) {
    feedbackEl.style.color = '#b91c1c';
    feedbackEl.textContent = `✖ Gagal: ${err.message}`;
  } finally {
    btnSubmitEl.disabled = false;
    btnSubmitEl.textContent = editIdEl.value ? 'Update Data (PUT)' : 'Simpan Data (POST)';
  }
});

// 4. Handler Edit (PUT) & Hapus (DELETE)
tbodyEl.addEventListener('click', async (event) => {
  const id = event.target.getAttribute('data-id');
  if (!id) return;

  if (event.target.classList.contains('btn-edit')) {
    const selected = currentItems.find((item) => String(item.id) === String(id));
    if (!selected) return;

    resetFormToCreateMode();
    editIdEl.value = selected.id;
    tanamanFields.lahanInput.value = selected.lahan_id;
    tanamanFields.namaInput.value = selected.nama_tanaman;
    tanamanFields.jenisInput.value = selected.jenis || '';
    tanamanFields.jumlahInput.value = selected.jumlah_pohon ?? 1;

    formTitleEl.textContent = `Edit Data Tanaman (ID: #${selected.id})`;
    btnSubmitEl.textContent = 'Update Data (PUT)';
    btnCancelEditEl.style.display = 'inline-block';
    feedbackEl.textContent = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (event.target.classList.contains('btn-del')) {
    if (!confirm(`Hapus tanaman ID #${id}?`)) return;
    try {
      await deleteTanamanById(id);
      if (editIdEl.value === id) resetFormToCreateMode();
      await loadCatalogAsync();
    } catch (err) {
      alert(`Gagal menghapus: ${err.message}`);
    }
  }
});

btnCancelEditEl.addEventListener('click', () => {
  resetFormToCreateMode();
  feedbackEl.textContent = '';
});

// 5. Live Search Teroptimasi dengan Debounce (400ms) & Persistensi localStorage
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

document.getElementById('btn-reset').addEventListener('click', resetSearchFilter);
btnPrev.addEventListener('click', () => { if (currentPage > 1) { currentPage--; loadCatalogAsync(); } });
btnNext.addEventListener('click', () => { currentPage++; loadCatalogAsync(); });

// Inisialisasi Dashboard saat halaman pertama kali dibuka
const initDashboard = async () => {
  const auth = loadAuthData();
  if (!auth || !auth.token) {
    window.location.replace('login.html');
    return;
  }

  if (dashboardSectionEl) dashboardSectionEl.style.display = 'block';
  userBadgeEl.textContent = `${auth.username}${auth.role ? ` (${auth.role})` : ''}`;

  searchInputEl.value = currentSearch;
  perPageSelectEl.value = String(perPage);
  await loadPetaniOptionsAsync();
  await loadLahanOptionsAsync();
  await loadCatalogAsync();
};

document.addEventListener('DOMContentLoaded', initDashboard);