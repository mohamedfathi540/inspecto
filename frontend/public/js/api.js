(function (global) {
  'use strict';

  const API_BASE = '/api';

  function extractErrorMessage(errData, status) {
    if (!errData) return 'HTTP ' + status;
    if (typeof errData.detail === 'string') return errData.detail;
    if (Array.isArray(errData.detail) && errData.detail.length > 0) {
      return errData.detail[0].msg || 'Validation error';
    }
    return errData.error || errData.message || ('HTTP ' + status);
  }

  async function request(path, options) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, (options && options.headers) || {});
    const token = global.InspectoAuth ? global.InspectoAuth.getToken() : null;
    if (token && !headers.Authorization) {
      headers.Authorization = 'Bearer ' + token;
    }

    const res = await fetch(API_BASE + path, Object.assign({}, options || {}, { headers }));
    if (!res.ok) {
      let errData = null;
      try {
        errData = await res.json();
      } catch (_) {}
      const detail = extractErrorMessage(errData, res.status);

      // Auto-logout on expired/revoked token (never on the login endpoint itself)
      if (res.status === 401 && path !== '/v1/auth/login' && global.InspectoAuth) {
        global.InspectoAuth.logout(true);
      }

      const err = new Error(detail);
      err.status = res.status;
      throw err;
    }
    return res.json();
  }

  async function downloadExcel(date, dateType, material) {
    const path = '/reports/export.xlsx?date=' + encodeURIComponent(date) + '&date_type=' + encodeURIComponent(dateType) + '&material=' + encodeURIComponent(material);
    const headers = {};
    const token = global.InspectoAuth ? global.InspectoAuth.getToken() : null;
    if (token) headers.Authorization = 'Bearer ' + token;

    const res = await fetch(API_BASE + path, { headers });
    if (!res.ok) {
      if (res.status === 401 && global.InspectoAuth) global.InspectoAuth.logout(true);
      let detail = 'Export failed (HTTP ' + res.status + ')';
      try {
        const j = await res.json();
        detail = extractErrorMessage(j, res.status);
      } catch (_) {}
      throw new Error(detail);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Inspecto_QC_Report_' + date + '.xlsx';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function buildAuditQuery(filters) {
    const params = new URLSearchParams();
    if (filters) {
      ['username', 'action', 'entity_type', 'date_from', 'date_to', 'search', 'limit', 'offset'].forEach(k => {
        if (filters[k] !== undefined && filters[k] !== null && String(filters[k]).trim() !== '') {
          params.set(k, String(filters[k]).trim());
        }
      });
    }
    const qs = params.toString();
    return qs ? ('?' + qs) : '';
  }

  async function exportAuditLogsCsv(filters) {
    const qs = buildAuditQuery(filters);
    const headers = {};
    const token = global.InspectoAuth ? global.InspectoAuth.getToken() : null;
    if (token) headers.Authorization = 'Bearer ' + token;

    const res = await fetch(API_BASE + '/v1/admin/audit-logs/export' + qs, { headers });
    if (!res.ok) {
      if (res.status === 401 && global.InspectoAuth) global.InspectoAuth.logout(true);
      let detail = 'Export failed (HTTP ' + res.status + ')';
      try { detail = extractErrorMessage(await res.json(), res.status); } catch (_) {}
      throw new Error(detail);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    a.download = 'audit_logs_' + today + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  global.InspectoAPI = {
    health: () => request('/health'),

    // Authentication
    login: (username, password) =>
      request('/v1/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
    me: () => request('/v1/auth/me'),
    updateProfile: (full_name) =>
      request('/v1/auth/me', { method: 'PATCH', body: JSON.stringify({ full_name }) }),
    changePassword: (current_password, new_password) =>
      request('/v1/auth/change-password', { method: 'POST', body: JSON.stringify({ current_password, new_password }) }),

    // Admin User Management
    getPermissionsCatalog: () => request('/v1/admin/users/permissions-catalog'),
    listUsers: () => request('/v1/admin/users'),
    createUser: (payload) => request('/v1/admin/users', { method: 'POST', body: JSON.stringify(payload) }),
    updateUser: (userId, payload) => request('/v1/admin/users/' + encodeURIComponent(userId), { method: 'PATCH', body: JSON.stringify(payload) }),
    resetUserPassword: (userId, new_password) =>
      request('/v1/admin/users/' + encodeURIComponent(userId) + '/reset-password', { method: 'POST', body: JSON.stringify({ new_password }) }),
    deleteUser: (userId) => request('/v1/admin/users/' + encodeURIComponent(userId), { method: 'DELETE' }),

    // Admin Activity Audit Log
    listAuditLogs: (filters) => request('/v1/admin/audit-logs' + buildAuditQuery(filters)),
    exportAuditLogsCsv: exportAuditLogsCsv,

    // Models
    listModels: () => request('/models'),
    createModel: (m) => request('/models', { method: 'POST', body: JSON.stringify(m) }),
    updateModel: (code, m) => request('/models/' + encodeURIComponent(code), { method: 'PUT', body: JSON.stringify(m) }),
    deleteModel: (code) => request('/models/' + encodeURIComponent(code), { method: 'DELETE' }),

    // Raw Materials Library
    listMaterials: () => request('/materials'),
    createMaterial: (m) => request('/materials', { method: 'POST', body: JSON.stringify(m) }),
    updateMaterial: (id, m) => request('/materials/' + encodeURIComponent(id), { method: 'PUT', body: JSON.stringify(m) }),
    deleteMaterial: (id) => request('/materials/' + encodeURIComponent(id), { method: 'DELETE' }),

    // Production Batches & Batch Material Config
    listBatches: () => request('/batches'),
    getActiveBatch: () => request('/batches/active'),
    getBatchDetails: (pn) => request('/batches/' + encodeURIComponent(pn) + '/details'),
    createBatch: (b) => request('/batches', { method: 'POST', body: JSON.stringify(b) }),
    updateBatch: (pn, b) => request('/batches/' + encodeURIComponent(pn), { method: 'PUT', body: JSON.stringify(b) }),
    activateBatch: (pn) => request('/batches/' + encodeURIComponent(pn) + '/activate', { method: 'POST' }),
    archiveBatch: (pn) => request('/batches/' + encodeURIComponent(pn) + '/archive', { method: 'POST' }),
    unarchiveBatch: (pn) => request('/batches/' + encodeURIComponent(pn) + '/unarchive', { method: 'POST' }),
    deleteBatch: (pn) => request('/batches/' + encodeURIComponent(pn), { method: 'DELETE' }),

    // Warehouse Box Packing Labels
    listBoxes: (limit) => request('/boxes?limit=' + (limit || 500)),
    generateBoxes: (payload) => request('/boxes/generate', { method: 'POST', body: JSON.stringify(payload) }),
    deleteBox: (boxBarcode) => request('/boxes/' + encodeURIComponent(boxBarcode), { method: 'DELETE' }),

    // Pieces & Scanning
    listPieces: (limit) => request('/pieces?limit=' + (limit || 1000)),
    generateBatch: (payload) => request('/pieces/generate', { method: 'POST', body: JSON.stringify(payload) }),
    scanPiece: (barcode, inspector, productionNumber) =>
      request('/pieces/scan', { method: 'POST', body: JSON.stringify({ barcode, inspector, productionNumber: productionNumber || null }) }),
    commandScan: (command, prodDate, inspector, productionNumber) =>
      request('/pieces/command-scan', { method: 'POST', body: JSON.stringify({ command, prodDate, inspector, productionNumber: productionNumber || null }) }),
    lookupPiece: (barcode) => request('/pieces/lookup/' + encodeURIComponent(barcode)),
    updatePieceDefect: (barcode, defectReason, notes) =>
      request('/pieces/' + encodeURIComponent(barcode) + '/defect', {
        method: 'PUT',
        body: JSON.stringify({ defectReason: defectReason || '', notes: notes || '' })
      }),
    deletePiece: (barcode) => request('/pieces/' + encodeURIComponent(barcode), { method: 'DELETE' }),
    clearPieces: () => request('/pieces/clear', { method: 'POST' }),

    // Reports & Backup
    getDailyReport: (date, dateType, material) =>
      request('/reports/daily?date=' + encodeURIComponent(date) + '&date_type=' + encodeURIComponent(dateType) + '&material=' + encodeURIComponent(material)),
    getDailyArchive: () => request('/reports/daily-archive'),
    downloadExcel: downloadExcel,
    exportBackup: () => request('/backup/export'),
    importBackup: (payload) => request('/backup/import', { method: 'POST', body: JSON.stringify(payload) })
  };
})(window);
