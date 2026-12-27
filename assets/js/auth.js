import { loginUser, registerUser } from './api_service.js';
import {
  validateLoginForm,
  validateRegisterForm,
  clearFormErrors,
  saveAuthData,
  loadAuthData
} from './storage_validator.js';

// Jika sudah login (token ada di localStorage), langsung masuk ke dashboard
const currentAuth = loadAuthData();
if (currentAuth && currentAuth.token) {
  window.location.replace('index.html');
}

const tabLoginEl = document.getElementById('tab-login');
const tabRegisterEl = document.getElementById('tab-register');
const loginFormEl = document.getElementById('login-form');
const registerFormEl = document.getElementById('register-form');

const btnLoginEl = document.getElementById('btn-login');
const btnRegisterEl = document.getElementById('btn-register');
const loginFeedbackEl = document.getElementById('login-feedback-msg');
const regFeedbackEl = document.getElementById('reg-feedback-msg');

const loginFields = {
  usernameInput: document.getElementById('login_username'),
  passwordInput: document.getElementById('login_password'),
  usernameErr: document.getElementById('login-user-error'),
  passwordErr: document.getElementById('login-pass-error')
};

const registerFields = {
  usernameInput: document.getElementById('reg_username'),
  emailInput: document.getElementById('reg_email'),
  passwordInput: document.getElementById('reg_password'),
  confirmInput: document.getElementById('reg_confirm_password'),
  usernameErr: document.getElementById('reg-user-error'),
  emailErr: document.getElementById('reg-email-error'),
  passwordErr: document.getElementById('reg-pass-error'),
  confirmErr: document.getElementById('reg-confirm-error')
};

// Pindah Tab Login <-> Register
const switchAuthTab = (mode) => {
  loginFeedbackEl.textContent = '';
  regFeedbackEl.textContent = '';
  clearFormErrors([
    { input: loginFields.usernameInput, error: loginFields.usernameErr },
    { input: loginFields.passwordInput, error: loginFields.passwordErr },
    { input: registerFields.usernameInput, error: registerFields.usernameErr },
    { input: registerFields.emailInput, error: registerFields.emailErr },
    { input: registerFields.passwordInput, error: registerFields.passwordErr },
    { input: registerFields.confirmInput, error: registerFields.confirmErr }
  ]);

  if (mode === 'login') {
    tabLoginEl.classList.add('active');
    tabRegisterEl.classList.remove('active');
    loginFormEl.style.display = 'flex';
    registerFormEl.style.display = 'none';
  } else {
    tabRegisterEl.classList.add('active');
    tabLoginEl.classList.remove('active');
    registerFormEl.style.display = 'flex';
    loginFormEl.style.display = 'none';
  }
};

tabLoginEl.addEventListener('click', () => switchAuthTab('login'));
tabRegisterEl.addEventListener('click', () => switchAuthTab('register'));

// Proses Login -> Simpan JWT ke localStorage -> Pindah ke index.html
loginFormEl.addEventListener('submit', async (event) => {
  event.preventDefault();
  loginFeedbackEl.textContent = '';

  if (!validateLoginForm(loginFields)) return;

  btnLoginEl.disabled = true;
  btnLoginEl.textContent = 'Memproses...';

  const username = loginFields.usernameInput.value.trim();
  const password = loginFields.passwordInput.value;

  try {
    const res = await loginUser({ username, password });
    const token = res.access_token || res.token || res.data?.access_token;

    if (!token) {
      throw new Error('Token JWT tidak ditemukan pada respons server.');
    }

    saveAuthData({
      token,
      username: res.username || res.user?.username || username,
      role: res.role || res.user?.role || 'user'
    });

    const role = String(loadAuthData()?.role || '').toLowerCase();
    window.location.href = role === 'admin' ? 'index.html' : 'katalog_user.html';
  } catch (err) {
    loginFeedbackEl.style.color = '#b91c1c';
    loginFeedbackEl.textContent = `✖ ${err.message}`;
  } finally {
    btnLoginEl.disabled = false;
    btnLoginEl.textContent = 'Masuk (Login)';
  }
});

// Proses Register -> Balik ke Tab Login
registerFormEl.addEventListener('submit', async (event) => {
  event.preventDefault();
  regFeedbackEl.textContent = '';

  if (!validateRegisterForm(registerFields)) return;

  btnRegisterEl.disabled = true;
  btnRegisterEl.textContent = 'Mendaftarkan...';

  const username = registerFields.usernameInput.value.trim();

  try {
    const res = await registerUser({
      username,
      email: registerFields.emailInput.value.trim(),
      password: registerFields.passwordInput.value
    });

    registerFormEl.reset();
    switchAuthTab('login');
    loginFields.usernameInput.value = username;
    loginFeedbackEl.style.color = '#15803d';
    loginFeedbackEl.textContent = `✔ ${res.message || 'Registrasi berhasil! Silakan login.'}`;
  } catch (err) {
    regFeedbackEl.style.color = '#b91c1c';
    regFeedbackEl.textContent = `✖ ${err.message}`;
  } finally {
    btnRegisterEl.disabled = false;
    btnRegisterEl.textContent = 'Daftar Akun (Register)';
  }
});