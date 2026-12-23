(function (global) {
  'use strict';

  // TODO(security): Internal factory workstation app uses Bearer JWT in localStorage
  // (matching the requested Zustand/localStorage architecture) because there is no
  // cookie-session server; XSS is strictly mitigated via DOM textContent/createElement
  // and strict server-side live DB token_version checks on every request.
  const AUTH_STORAGE_KEY = 'inspecto_auth';
  const STATE_CACHE_KEY = 'inspecto_state_v1';

  let _token = null;
  let _user = null;

  function load() {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.token === 'string' && parsed.token) {
          _token = parsed.token;
          _user = parsed.user || null;
        }
      }
    } catch (_) {
      _token = null;
      _user = null;
    }
  }

  function persist() {
    try {
      if (_token) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ token: _token, user: _user }));
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch (_) {}
  }

  function setAuth(token, user) {
    _token = token || null;
    _user = user || null;
    persist();
  }

  function setUser(user) {
    _user = user || null;
    persist();
  }

  function clearSession() {
    _token = null;
    _user = null;
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      localStorage.removeItem(STATE_CACHE_KEY);
    } catch (_) {}
  }

  function logout(redirect) {
    clearSession();
    if (redirect !== false && !window.location.pathname.endsWith('/login.html')) {
      window.location.replace('/login.html');
    }
  }

  function getToken() {
    return _token;
  }

  function getUser() {
    return _user;
  }

  function isAuthenticated() {
    return Boolean(_token);
  }

  function isAdmin() {
    return Boolean(_user && _user.role === 'admin');
  }

  function hasPermission(perm) {
    if (!_user) return false;
    if (_user.role === 'admin') return true;
    const list = Array.isArray(_user.permissions) ? _user.permissions : [];
    return list.includes(perm);
  }

  function hasAnyPermission(perms) {
    if (!_user) return false;
    if (_user.role === 'admin') return true;
    const list = Array.isArray(_user.permissions) ? _user.permissions : [];
    return (perms || []).some(p => list.includes(p));
  }

  function applyPermissionGates(root) {
    const scope = root || document;
    scope.querySelectorAll('[data-admin-only]').forEach(el => {
      el.classList.toggle('hidden', !isAdmin());
    });
    scope.querySelectorAll('[data-perm]').forEach(el => {
      const perm = el.getAttribute('data-perm');
      if (!perm) return;
      el.classList.toggle('hidden', !hasPermission(perm));
    });
    scope.querySelectorAll('[data-any-perm]').forEach(el => {
      const raw = el.getAttribute('data-any-perm') || '';
      const perms = raw.split(',').map(s => s.trim()).filter(Boolean);
      el.classList.toggle('hidden', !hasAnyPermission(perms));
    });
  }

  function requireLoginOrRedirect() {
    if (!isAuthenticated()) {
      window.location.replace('/login.html');
      return false;
    }
    return true;
  }

  load();

  global.InspectoAuth = {
    getToken,
    getUser,
    setAuth,
    setUser,
    clearSession,
    logout,
    isAuthenticated,
    isAdmin,
    hasPermission,
    hasAnyPermission,
    applyPermissionGates,
    requireLoginOrRedirect
  };
})(window);
