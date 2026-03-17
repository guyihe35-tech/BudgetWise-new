/* ============================================================
   BudgetWise Login Page — Interaction Logic
   Connected to backend API
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  // ── Elements ──
  const loginForm = document.getElementById('loginForm');
  const usernameInput = document.getElementById('username');
  const passwordInput = document.getElementById('password');
  const pwToggleBtn = document.getElementById('pwToggle');
  const signinBtn = document.getElementById('signinBtn');
  const errorEl = document.getElementById('loginError');

  const stepLogin = document.getElementById('stepLogin');
  const stepDuo = document.getElementById('stepDuo');
  const stepSuccess = document.getElementById('stepSuccess');
  const stepRegister = document.getElementById('stepRegister');



  // ── API Base URL ──
  const API_BASE = window.location.origin + '/api';

  // ── Handle Duo Callback ──
  const params = new URLSearchParams(window.location.search);
  const duoCode = params.get('duo_code');
  const duoState = params.get('state');
  if (duoCode) {
    const pendingUser = localStorage.getItem('budgetwise_pending_user');
    goToStep('duo');

    fetch(API_BASE + '/auth/duo-verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ duoCode, duoState: duoState || '', username: pendingUser || '' })
    }).then(res => res.json()).then(data => {
      if (data.token) {
        localStorage.setItem('budgetwise_token', data.token);
        localStorage.setItem('budgetwise_user', JSON.stringify(data.user));
        localStorage.removeItem('budgetwise_pending_user');
        goToStep('success');
      } else {
        showError(data.error || 'Duo verification failed. Please try again.');
        goToStep('login');
      }
    }).catch(err => {
      showError('Network error during Duo verification.');
      goToStep('login');
    });
    // Remove query string to clean up URL
    window.history.replaceState({}, document.title, window.location.pathname);
    return; // Stop normal init
  }

  // ── Check if already logged in ──
  const existingToken = localStorage.getItem('budgetwise_token');
  if (existingToken) {
    // Verify token is still valid
    fetch(API_BASE + '/auth/me', {
      headers: { 'Authorization': 'Bearer ' + existingToken }
    }).then(r => {
      if (r.ok) window.location.href = 'index.html';
    }).catch(() => { });
  }

  // ── Particles ──
  createParticles();

  // ── Password show / hide ──
  pwToggleBtn.addEventListener('click', () => {
    const isPassword = passwordInput.type === 'password';
    passwordInput.type = isPassword ? 'text' : 'password';
    pwToggleBtn.innerHTML = isPassword ? eyeOffSVG() : eyeOnSVG();
  });

  // ── Button ripple effect ──
  signinBtn.addEventListener('mousemove', (e) => {
    const rect = signinBtn.getBoundingClientRect();
    signinBtn.style.setProperty('--x', ((e.clientX - rect.left) / rect.width * 100) + '%');
    signinBtn.style.setProperty('--y', ((e.clientY - rect.top) / rect.height * 100) + '%');
  });

  // ── Login Form submission ──
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError();

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    if (!username) {
      showError('Please enter your username.');
      shakeField(usernameInput);
      return;
    }
    if (!password) {
      showError('Please enter your password.');
      shakeField(passwordInput);
      return;
    }

    signinBtn.classList.add('loading');
    signinBtn.disabled = true;

    try {
      const res = await fetch(API_BASE + '/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();

      if (!res.ok) {
        showError(data.error || 'Login failed.');
        signinBtn.classList.remove('loading');
        signinBtn.disabled = false;
        return;
      }

      if (data.duoRequired && data.duoAuthUrl) {
        // Real Duo 2FA — Save pending user and redirect to Duo
        localStorage.setItem('budgetwise_pending_user', username);
        window.location.href = data.duoAuthUrl;
        return;
      }

      // Login successful (Duo disabled or simulated)
      localStorage.setItem('budgetwise_token', data.token);
      localStorage.setItem('budgetwise_user', JSON.stringify(data.user));

      signinBtn.classList.remove('loading');
      signinBtn.disabled = false;
      goToStep('success');

    } catch (err) {
      showError('Network error. Please check your connection.');
      signinBtn.classList.remove('loading');
      signinBtn.disabled = false;
    }
  });

  // ── Register Form ──
  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const regError = document.getElementById('registerError');
      const regBtn = document.getElementById('registerBtn');

      const username = document.getElementById('regUsername').value.trim();
      const email = document.getElementById('regEmail').value.trim();
      const password = document.getElementById('regPassword').value;
      const confirmPassword = document.getElementById('regConfirmPassword').value;

      // Hide previous errors
      regError.classList.remove('visible');

      if (!username || !email || !password) {
        regError.querySelector('span').textContent = 'All fields are required.';
        regError.classList.add('visible');
        return;
      }

      if (password !== confirmPassword) {
        regError.querySelector('span').textContent = 'Passwords do not match.';
        regError.classList.add('visible');
        return;
      }

      if (password.length < 6) {
        regError.querySelector('span').textContent = 'Password must be at least 6 characters.';
        regError.classList.add('visible');
        return;
      }

      regBtn.classList.add('loading');
      regBtn.disabled = true;

      try {
        const res = await fetch(API_BASE + '/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, email, password })
        });

        const data = await res.json();

        if (!res.ok) {
          regError.querySelector('span').textContent = data.error || 'Registration failed.';
          regError.classList.add('visible');
          regBtn.classList.remove('loading');
          regBtn.disabled = false;
          return;
        }

        // Auto-login after registration
        localStorage.setItem('budgetwise_token', data.token);
        localStorage.setItem('budgetwise_user', JSON.stringify(data.user));

        regBtn.classList.remove('loading');
        regBtn.disabled = false;
        goToStep('success');

      } catch (err) {
        regError.querySelector('span').textContent = 'Network error. Please try again.';
        regError.classList.add('visible');
        regBtn.classList.remove('loading');
        regBtn.disabled = false;
      }
    });
  }

  // ── Sign up / Sign in toggle ──
  const signupLink = document.getElementById('signupLink');
  const signinLink = document.getElementById('signinLink');

  if (signupLink) {
    signupLink.addEventListener('click', (e) => {
      e.preventDefault();
      goToStep('register');
    });
  }

  if (signinLink) {
    signinLink.addEventListener('click', (e) => {
      e.preventDefault();
      goToStep('login');
    });
  }

  // ── Step navigation ──

  function goToStep(step) {
    [stepLogin, stepDuo, stepSuccess, stepRegister].forEach(s => {
      if (s) s.classList.remove('active');
    });

    if (step === 'register') {
      if (stepRegister) stepRegister.classList.add('active');
    } else if (step === 'duo') {
      stepDuo.classList.add('active');

    } else if (step === 'success') {
      stepSuccess.classList.add('active');
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 2500);
    } else if (step === 'login') {
      stepLogin.classList.add('active');
    }
  }



  // ── Validation helpers ──
  function showError(msg) {
    errorEl.querySelector('span').textContent = msg;
    errorEl.classList.add('visible');
  }
  function hideError() {
    errorEl.classList.remove('visible');
  }
  function shakeField(input) {
    const wrap = input.closest('.input-wrap');
    wrap.classList.add('shake');
    setTimeout(() => wrap.classList.remove('shake'), 500);
  }

  // ── SVG helpers ──
  function eyeOnSVG() {
    return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
  }
  function eyeOffSVG() {
    return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
  }

  // ── Floating particles ──
  function createParticles() {
    const container = document.getElementById('particles');
    const symbols = ['£', '💰', '📊', '💳', '🪙', '📈', '💎', '🏦', '%', '$', '€'];
    const count = 18;

    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.className = 'particle';
      el.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      el.style.left = Math.random() * 100 + '%';
      el.style.fontSize = (0.8 + Math.random() * 1.2) + 'rem';
      el.style.animationDuration = (12 + Math.random() * 20) + 's';
      el.style.animationDelay = (Math.random() * 15) + 's';
      container.appendChild(el);
    }
  }
});
