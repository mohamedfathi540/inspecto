(function (global) {
  'use strict';

  const API_BASE = '/api';

  async function request(path, options) {
    const res = await fetch(API_BASE + path, Object.assign({
      headers: { 'Content-Type': 'application/json' }
    }, options || {}));
    if (!res.ok) {
      let detail = 'HTTP ' + res.status;
      try {
        const err = await res.json();
        if (err && err.detail) detail = err.detail;
      } catch (_) {}
      throw new Error(detail);
    }
    return res.json();
  }

  global.InspectoAPI = {
    health: () => request('/health'),
    listModels: () => request('/models'),
    createModel: (m) => request('/models', { method: 'POST', body: JSON.stringify(m) }),
    updateModel: (code, m) => request('/models/' + encodeURIComponent(code), { method: 'PUT', body: JSON.stringify(m) }),
    deleteModel: (code) => request('/models/' + encodeURIComponent(code), { method: 'DELETE' }),
    listPieces: (limit) => request('/pieces?limit=' + (limit || 1000)),
    generateBatch: (payload) => request('/pieces/generate', { method: 'POST', body: JSON.stringify(payload) }),
    scanPiece: (barcode, inspector) => request('/pieces/scan', { method: 'POST', body: JSON.stringify({ barcode, inspector }) }),
    commandScan: (command, prodDate, inspector) => request('/pieces/command-scan', { method: 'POST', body: JSON.stringify({ command, prodDate, inspector }) }),
    lookupPiece: (barcode) => request('/pieces/lookup/' + encodeURIComponent(barcode)),
    deletePiece: (barcode) => request('/pieces/' + encodeURIComponent(barcode), { method: 'DELETE' }),
    clearPieces: () => request('/pieces/clear', { method: 'POST' }),
    getDailyReport: (date, dateType, material) =>
      request('/reports/daily?date=' + encodeURIComponent(date) + '&date_type=' + encodeURIComponent(dateType) + '&material=' + encodeURIComponent(material)),
    exportExcelUrl: (date, dateType, material) =>
      API_BASE + '/reports/export.xlsx?date=' + encodeURIComponent(date) + '&date_type=' + encodeURIComponent(dateType) + '&material=' + encodeURIComponent(material),
    exportBackup: () => request('/backup/export'),
    importBackup: (payload) => request('/backup/import', { method: 'POST', body: JSON.stringify(payload) })
  };
})(window);
