// Modul Pertemuan 12: Client-Side Validation, Web Storage (localStorage), & Debouncing

const STORAGE_KEYS = {
  LAST_SEARCH: 'stikom_katalog_last_search',
  PER_PAGE: 'stikom_katalog_per_page',
  AUTH_DATA: 'stikom_katalog_auth'
  
};

export const saveAuthData = (authObj) => {
  try {
    localStorage.setItem(STORAGE_KEYS.AUTH_DATA, JSON.stringify(authObj));
  } catch (err) {
    console.warn('[Storage Warning] Gagal menyimpan sesi login:', err.message);
  }
};

export const loadAuthData = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.AUTH_DATA);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const clearAuthData = () => {
  try {
    localStorage.removeItem(STORAGE_KEYS.AUTH_DATA);
  } catch (err) {
    console.warn('[Storage Warning] Gagal menghapus sesi login:', err.message);
  }
};  

// 1. Fungsi Persistensi State ke localStorage (Aman dengan try-catch)
export const saveSearchPreference = (keyword) => {
  try {
    localStorage.setItem(STORAGE_KEYS.LAST_SEARCH, keyword.trim());
  } catch (err) {
    console.warn('[Storage Warning] Gagal menyimpan kata kunci pencarian:', err.message);
  }
};

export const loadSearchPreference = () => {
  try {
    return localStorage.getItem(STORAGE_KEYS.LAST_SEARCH) || '';
  } catch {
    return '';
  }
};

export const savePerPagePreference = (perPageValue) => {
  try {
    localStorage.setItem(STORAGE_KEYS.PER_PAGE, String(perPageValue));
  } catch (err) {
    console.warn('[Storage Warning] Gagal menyimpan preferensi paginasi:', err.message);
  }
};

export const loadPerPagePreference = (defaultLimit = 5) => {
  try {
    const saved = Number(localStorage.getItem(STORAGE_KEYS.PER_PAGE));
    return [5, 10, 20].includes(saved) ? saved : defaultLimit;
  } catch {
    return defaultLimit;
  }
};

// 2. Helper Validasi Per Kolom Input
export const setFieldValidity = (inputEl, errorEl, errorMessage) => {
  if (errorMessage) {
    inputEl.classList.add('input-invalid');
    inputEl.setAttribute('aria-invalid', 'true');
    errorEl.textContent = errorMessage;
    return false;
  }
  inputEl.classList.remove('input-invalid');
  inputEl.removeAttribute('aria-invalid');
  errorEl.textContent = '';
  return true;
};

// Reset status error pada kumpulan field
export const clearFormErrors = (pairs) => {
  pairs.forEach(({ input, error }) => {
    setFieldValidity(input, error, '');
  });
};

export const validateLoginForm = (fields) => {
  const { usernameInput, passwordInput, usernameErr, passwordErr } = fields;

  const isUserValid = setFieldValidity(
    usernameInput,
    usernameErr,
    usernameInput.value.trim().length < 4 ? 'Username wajib diisi minimal 4 karakter.' : ''
  );

  const isPassValid = setFieldValidity(
    passwordInput,
    passwordErr,
    passwordInput.value.length < 6 ? 'Password wajib diisi minimal 6 karakter.' : ''
  );

  if (!isUserValid) usernameInput.focus();
  else if (!isPassValid) passwordInput.focus();

  return isUserValid && isPassValid;
};

export const validateRegisterForm = (fields) => {
  const {
    usernameInput,
    emailInput,
    passwordInput,
    confirmInput,
    usernameErr,
    emailErr,
    passwordErr,
    confirmErr
  } = fields;

  const isUserValid = setFieldValidity(
    usernameInput,
    usernameErr,
    usernameInput.value.trim().length < 4
      ? 'Username wajib diisi minimal 4 karakter.'
      : ''
  );

  const emailVal = emailInput.value.trim();
  const isEmailValid = setFieldValidity(
    emailInput,
    emailErr,
    !emailVal || !emailVal.includes('@')
      ? 'Email wajib diisi dengan format yang valid.'
      : ''
  );

  const isPassValid = setFieldValidity(
    passwordInput,
    passwordErr,
    passwordInput.value.length < 6
      ? 'Password minimal 6 karakter.'
      : ''
  );

  const isConfirmValid = setFieldValidity(
    confirmInput,
    confirmErr,
    confirmInput.value !== passwordInput.value || !confirmInput.value
      ? 'Konfirmasi password tidak cocok.'
      : ''
  );

  if (!isUserValid) usernameInput.focus();
  else if (!isEmailValid) emailInput.focus();
  else if (!isPassValid) passwordInput.focus();
  else if (!isConfirmValid) confirmInput.focus();

  return isUserValid && isEmailValid && isPassValid && isConfirmValid;
};

// 3A. Validasi Formulir Tambah Kategori / Lokasi Lahan
export const validateLahanForm = (fields) => {
  const { petaniInput, lokasiInput, luasInput, petaniErr, lokasiErr, luasErr } = fields;

  const isPetaniValid = setFieldValidity(
    petaniInput,
    petaniErr,
    !petaniInput.value ? 'Petani wajib dipilih.' : ''
  );

  const isLokasiValid = setFieldValidity(
    lokasiInput,
    lokasiErr,
    lokasiInput.value.trim().length < 4
      ? 'Lokasi lahan wajib diisi minimal 4 karakter.'
      : ''
  );

  const numericLuas = Number(luasInput.value);
  const isLuasValid = setFieldValidity(
    luasInput,
    luasErr,
    !luasInput.value || Number.isNaN(numericLuas) || numericLuas < 100
      ? 'Luas lahan wajib berupa angka minimal 100 m².'
      : ''
  );

  if (!isPetaniValid) petaniInput.focus();
  else if (!isLokasiValid) lokasiInput.focus();
  else if (!isLuasValid) luasInput.focus();

  return isPetaniValid && isLokasiValid && isLuasValid;
};

// 3B. Validasi Formulir Tanaman (POST & PUT)
export const validateTanamanForm = (fields) => {
  const {
    namaInput,
    lahanInput,
    jenisInput,
    jumlahInput,
    namaErr,
    lahanErr,
    jenisErr,
    jumlahErr
  } = fields;

  const isNamaValid = setFieldValidity(
    namaInput,
    namaErr,
    namaInput.value.trim().length < 4
      ? 'Nama tanaman wajib diisi minimal 4 karakter.'
      : ''
  );

  const isLahanValid = setFieldValidity(
    lahanInput,
    lahanErr,
    !lahanInput.value ? 'Kategori (Lahan) wajib dipilih.' : ''
  );

  const isJenisValid = setFieldValidity(
    jenisInput,
    jenisErr,
    jenisInput.value.trim().length < 3
      ? 'Jenis tanaman wajib diisi minimal 3 karakter.'
      : ''
  );

  const numericJumlah = Number(jumlahInput.value);
  const isJumlahValid = setFieldValidity(
    jumlahInput,
    jumlahErr,
    !jumlahInput.value || Number.isNaN(numericJumlah) || numericJumlah < 50
      ? 'Jumlah pohon wajib berupa angka minimal 50.'
      : ''
  );

  if (!isNamaValid) namaInput.focus();
  else if (!isLahanValid) lahanInput.focus();
  else if (!isJenisValid) jenisInput.focus();
  else if (!isJumlahValid) jumlahInput.focus();

  return isNamaValid && isLahanValid && isJenisValid && isJumlahValid;
};

// 4. Higher-Order Function: Debounce Utility untuk Optimasi Live Search
export const debounce = (callbackFn, delayMs = 400) => {
  let timerId = null;
  return (...args) => {
    if (timerId) clearTimeout(timerId);
    timerId = setTimeout(() => {
      callbackFn(...args);
    }, delayMs);
  };
};

export const validatePetaniForm = (fields) => {
  const {
    namaInput,
    noHpInput,
    alamatInput,
    namaErr,
    noHpErr,
    alamatErr
  } = fields;

  const setStatus = (input, errEl, msg) => {
    if (msg) {
      input.classList.add('input-invalid');
      errEl.textContent = msg;
      return false;
    }
    input.classList.remove('input-invalid');
    errEl.textContent = '';
    return true;
  };

  const nama = namaInput.value.trim();
  const isNamaValid = setStatus(
    namaInput,
    namaErr,
    nama.length < 4
      ? 'Nama petani wajib diisi minimal 4 karakter.'
      : nama.toLowerCase() === 'admin'
        ? 'Nama petani tidak boleh menggunakan kata "admin".'
        : ''
  );

  const noHp = noHpInput.value.trim();
  const isHpValid = setStatus(
    noHpInput,
    noHpErr,
    !/^08\d{8,11}$/.test(noHp)
      ? 'No. HP wajib angka, diawali 08 (10–13 digit).'
      : ''
  );

  const alamat = alamatInput.value.trim();
  const isAlamatValid = setStatus(
    alamatInput,
    alamatErr,
    alamat.length < 4
      ? 'Alamat wajib diisi minimal 4 karakter.'
      : ''
  );

  if (!isNamaValid) namaInput.focus();
  else if (!isHpValid) noHpInput.focus();
  else if (!isAlamatValid) alamatInput.focus();

  return isNamaValid && isHpValid && isAlamatValid;
};