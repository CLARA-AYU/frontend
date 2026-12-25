import { loadAuthData, clearAuthData } from './storage_validator.js';

const API_BASE_URL = 'http://127.0.0.1:5000/api/v1';
const AUTH_PREFIX = '/auth';

// Wrapper authFetch() untuk menyisipkan JWT Bearer Token & menangani 401 Unauthorized
export const authFetch = async (url, options = {}) => {
  const auth = loadAuthData();
  const headers = {
    'Accept': 'application/json',
    ...(options.headers || {})
  };

  if (auth?.token) {
    headers['Authorization'] = `Bearer ${auth.token}`;
  }

  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(url, {
    ...options,
    headers
  });

  if (response.status === 401) {
    clearAuthData();
    window.location.replace('./login.html');
    throw new Error('Sesi berakhir atau tidak terotorisasi (401). Mengalihkan ke ./login.html...');
  }

  return response;
};

const handleErrorResponse = async (response, defaultMsg) => {
  let errBody = {};
  try {
    errBody = await response.json();
  } catch (_) {}

  const detailError = errBody.errors
    ? Object.entries(errBody.errors)
        .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : msgs}`)
        .join(' | ')
    : (errBody.message || errBody.msg);

  throw new Error(detailError || `${defaultMsg} (Status: ${response.status})`);
};

export const registerUser = async (payload) => {
  const response = await fetch(`${API_BASE_URL}${AUTH_PREFIX}/register`, {
    method: 'POST',
    headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) await handleErrorResponse(response, 'Registrasi gagal');
  return await response.json();
};

export const loginUser = async (payload) => {
  const response = await fetch(`${API_BASE_URL}${AUTH_PREFIX}/login`, {
    method: 'POST',
    headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) await handleErrorResponse(response, 'Login gagal');
  return await response.json();
};

// 0. READ: Ambil Daftar Petani
export const fetchPetaniList = async () => {
  const response = await authFetch(`${API_BASE_URL}/petani`, { method: 'GET' });
  if (!response.ok) await handleErrorResponse(response, 'Gagal memuat data petani');
  return await response.json();
};

// 0b. CREATE (POST): Tambah Data Petani Baru (Terproteksi authFetch)
export const createPetani = async (payload) => {
  const response = await authFetch(`${API_BASE_URL}/petani`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  if (!response.ok) await handleErrorResponse(response, 'Gagal menambah data petani');
  return await response.json();
};

// 1. READ: Ambil Daftar Lokasi Lahan (Kategori)
export const fetchLahanList = async () => {
  const response = await authFetch(`${API_BASE_URL}/lahan`, { method: 'GET' });
  if (!response.ok) await handleErrorResponse(response, 'Gagal memuat data lahan');
  return await response.json();
};

// 2. CREATE (POST): Tambah Lokasi Lahan Baru (Terproteksi authFetch)
export const createLahan = async (payload) => {
  const response = await authFetch(`${API_BASE_URL}/lahan`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  if (!response.ok) await handleErrorResponse(response, 'Gagal menambah lokasi lahan');
  return await response.json();
};

// 3. READ + QUERY PARAMS + PAGINATION + FILTER
export const fetchPaginatedTanaman = async (page = 1, perPage = 5, search = '', lahanId = '', lahanMap = {}) => {
  const params = new URLSearchParams({
    page: page,
    per_page: perPage,
    search: search.trim()
  });

  if (lahanId) {
    params.append('lahan_id', lahanId);
  }

  const response = await authFetch(`${API_BASE_URL}/tanaman?${params.toString()}`, {
    method: 'GET'
  });

  if (!response.ok) await handleErrorResponse(response, 'Gagal memuat katalog tanaman');
  const envelope = await response.json();

  if (envelope.pagination) {
    return envelope;
  }

  let items = envelope.data || [];
  const keyword = search.trim().toLowerCase();

  if (lahanId) {
    items = items.filter((item) => String(item.lahan_id) === String(lahanId));
  }

  if (keyword) {
    items = items.filter((item) => {
      const namaTanaman = (item.nama_tanaman || '').toLowerCase();
      const jenisTanaman = (item.jenis || '').toLowerCase();
      const namaLahan = (lahanMap[item.lahan_id] || '').toLowerCase();
      return (
        namaTanaman.includes(keyword) ||
        jenisTanaman.includes(keyword) ||
        namaLahan.includes(keyword)
      );
    });
  }

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (safePage - 1) * perPage;

  return {
    status: envelope.status,
    data: items.slice(startIndex, startIndex + perPage),
    pagination: {
      current_page: safePage,
      per_page: perPage,
      total_items: totalItems,
      total_pages: totalPages
    }
  };
};

// 4. CREATE (POST): Tambah Data Tanaman Baru (Terproteksi authFetch)
export const createTanaman = async (payload) => {
  const response = await authFetch(`${API_BASE_URL}/tanaman`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  if (!response.ok) await handleErrorResponse(response, 'Gagal menambah tanaman');
  return await response.json();
};

// 5. UPDATE (PUT): Perbarui Data Tanaman Berdasarkan ID (Terproteksi authFetch)
export const updateTanamanById = async (tanamanId, payload) => {
  const response = await authFetch(`${API_BASE_URL}/tanaman/${tanamanId}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
  if (!response.ok) await handleErrorResponse(response, 'Gagal memperbarui tanaman');
  return await response.json();
};

// 6. DELETE: Hapus Data Tanaman Berdasarkan ID (Terproteksi authFetch)
export const deleteTanamanById = async (tanamanId) => {
  const response = await authFetch(`${API_BASE_URL}/tanaman/${tanamanId}`, {
    method: 'DELETE'
  });
  if (!response.ok) await handleErrorResponse(response, 'Gagal menghapus tanaman');
  return await response.json();
};