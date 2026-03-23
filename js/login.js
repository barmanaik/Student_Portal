(function() {
  const container = document.getElementById('particles');
  for (let i = 0; i < 60; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.cssText = `
      left: ${Math.random() * 100}%;
      top: ${Math.random() * 100}%;
      animation-delay: ${Math.random() * 3}s;
      animation-duration: ${2 + Math.random() * 3}s;
      opacity: ${0.2 + Math.random() * 0.6};
    `;
    if (Math.random() > 0.7) {
      p.style.background = '#7b2fff';
      p.style.boxShadow = '0 0 4px #7b2fff';
    }
    container.appendChild(p);
  }
})();

// Tab switching
function switchTab(tab) {
  const indicator = document.getElementById('tabIndicator');
  const loginSection = document.getElementById('loginSection');
  const registerSection = document.getElementById('registerSection');
  const loginTab = document.getElementById('loginTab');
  const registerTab = document.getElementById('registerTab');

  if (tab === 'login') {
    loginSection.classList.remove('hidden');
    registerSection.classList.add('hidden');
    loginTab.classList.add('active');
    registerTab.classList.remove('active');
    indicator.style.transform = 'translateX(0)';
  } else {
    loginSection.classList.add('hidden');
    registerSection.classList.remove('hidden');
    loginTab.classList.remove('active');
    registerTab.classList.add('active');
    indicator.style.transform = 'translateX(100%)';
  }
  document.getElementById('loginError').textContent = '';
  document.getElementById('registerError').textContent = '';
  document.getElementById('registerSuccess').textContent = '';
}

function togglePassword(inputId, btn) {
  const input = document.getElementById(inputId);
  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = '🙈';
  } else {
    input.type = 'password';
    btn.textContent = '👁';
  }
}

// Email must match n######@rguktn.ac.in
function validateEmail(email) {
  return /^[nN]\d{6}@rguktn\.ac\.in$/.test(email);
}

function validatePassword(password) {
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  const isLong = password.length >= 8;
  return { valid: hasLetter && hasNumber && hasSpecial && isLong, hasLetter, hasNumber, hasSpecial, isLong };
}

document.getElementById('regPassword').addEventListener('input', function() {
  const v = validatePassword(this.value);
  const fill = document.getElementById('strengthFill');
  const text = document.getElementById('strengthText');
  let score = 0;
  if (v.isLong) score++;
  if (v.hasLetter) score++;
  if (v.hasNumber) score++;
  if (v.hasSpecial) score++;
  const colors = ['#ff1744','#ff5722','#ffc107','#00e676'];
  const labels = ['Too weak','Weak','Good','Strong'];
  fill.style.width = (score * 25) + '%';
  fill.style.background = colors[score - 1] || '#ff1744';
  text.textContent = score > 0 ? labels[score - 1] : '';
  text.style.color = colors[score - 1] || '#ff1744';
});

// ---- LOGIN ----
async function handleLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errorEl = document.getElementById('loginError');
  const btn = document.querySelector('#loginSection .submit-btn');

  errorEl.textContent = '';
  if (!email) return showError(errorEl, 'Please enter your email');
  if (!validateEmail(email)) return showError(errorEl, 'Email must be in format: n######@rguktn.ac.in');
  if (!password) return showError(errorEl, 'Please enter your password');

  setLoading(btn, true);
  try {
    await auth.signInWithEmailAndPassword(email, password);
    window.location.href = 'pages/dashboard.html';
  } catch (err) {
    let msg = 'Login failed. Please try again.';
    if (err.code === 'auth/user-not-found') msg = 'No account found with this email.';
    else if (err.code === 'auth/wrong-password') msg = 'Incorrect password.';
    else if (err.code === 'auth/too-many-requests') msg = 'Too many attempts. Please wait a few minutes.';
    showError(errorEl, msg);
    setLoading(btn, false);
  }
}

// ---- REGISTER ----
async function handleRegister() {
  const name = document.getElementById('regName').value.trim();
  const rollNo = document.getElementById('regRollNo').value.trim().toUpperCase();
  const email = document.getElementById('regEmail').value.trim();
  const batch = document.getElementById('regBatch').value;
  const branch = document.getElementById('regBranch').value;
  const password = document.getElementById('regPassword').value;
  const errorEl = document.getElementById('registerError');
  const successEl = document.getElementById('registerSuccess');
  const btn = document.querySelector('#registerSection .submit-btn');

  errorEl.textContent = '';
  successEl.textContent = '';

  if (!name) return showError(errorEl, 'Please enter your full name');
  if (!rollNo) return showError(errorEl, 'Please enter your roll number');
  if (!email) return showError(errorEl, 'Please enter your email');
  if (!validateEmail(email)) return showError(errorEl, 'Email must be in format: n######@rguktn.ac.in');
  if (!batch) return showError(errorEl, 'Please select your batch');
  if (!branch && batch !== 'PUC') return showError(errorEl, 'Please select your branch');
  const pwCheck = validatePassword(password);
  if (!pwCheck.valid) return showError(errorEl, 'Password must be 8+ chars with letters, numbers & special character');

  setLoading(btn, true);
  try {
    const cred = await auth.createUserWithEmailAndPassword(email, password);
    await db.ref('users/' + cred.user.uid).set({
      name, rollNo, email, batch,
      branch: branch || 'N/A',
      createdAt: Date.now(),
      domain: null
    });
    await cred.user.updateProfile({ displayName: name });
    successEl.textContent = '✅ Account created! Redirecting...';
    setTimeout(() => window.location.href = 'pages/dashboard.html', 1500);
  } catch (err) {
    let msg = 'Registration failed. Please try again.';
    if (err.code === 'auth/email-already-in-use') msg = 'This email is already registered.';
    showError(errorEl, msg);
    setLoading(btn, false);
  }
}

// ---- GOOGLE LOGIN ----
async function loginWithGoogle() {
  const errorEl = document.getElementById('loginError');
  errorEl.textContent = '';

  const provider = new firebase.auth.GoogleAuthProvider();
  // Suggest RGUKT domain but don't hard-restrict (some Google Workspace configs differ)
  provider.setCustomParameters({ hd: 'rguktn.ac.in' });

  try {
    const result = await auth.signInWithPopup(provider);
    const user = result.user;

    // Enforce RGUKT email domain
    if (!user.email || !user.email.endsWith('@rguktn.ac.in')) {
      await auth.signOut();
      showError(errorEl, 'Only RGUKT student emails (@rguktn.ac.in) are allowed.');
      return;
    }

    // Create/update user record if it doesn't exist
    const userRef = db.ref('users/' + user.uid);
    const snap = await userRef.once('value');
    if (!snap.exists()) {
      const rollNo = user.email.split('@')[0].toUpperCase();
      await userRef.set({
        name: user.displayName || rollNo,
        email: user.email,
        rollNo: rollNo,
        batch: 'Unknown',
        branch: 'Unknown',
        createdAt: Date.now(),
        domain: null
      });
    }

    window.location.href = 'pages/dashboard.html';

  } catch (err) {
    console.error('Google login error:', err);
    let msg = 'Google login failed. Please try again.';
    if (err.code === 'auth/popup-closed-by-user') msg = 'Login cancelled. Please try again.';
    else if (err.code === 'auth/popup-blocked') msg = 'Popup blocked by browser. Please allow popups for this site.';
    else if (err.code === 'auth/cancelled-popup-request') return; // silent — user just opened another popup
    else if (err.code === 'auth/unauthorized-domain') msg = 'This domain is not authorised in Firebase. Add it in Firebase Console → Authentication → Settings → Authorised domains.';
    showError(errorEl, msg);
  }
}

function showError(el, msg) { el.textContent = '⚠ ' + msg; }

function setLoading(btn, loading) {
  const text = btn.querySelector('.btn-text');
  const loader = btn.querySelector('.btn-loader');
  btn.disabled = loading;
  text.style.display = loading ? 'none' : 'inline';
  loader.style.display = loading ? 'block' : 'none';
}

// Auto-redirect if already logged in
auth.onAuthStateChanged(user => {
  if (user) window.location.href = 'pages/dashboard.html';
});

document.addEventListener('keypress', e => {
  if (e.key === 'Enter') {
    const loginVisible = !document.getElementById('loginSection').classList.contains('hidden');
    if (loginVisible) handleLogin();
    else handleRegister();
  }
});
