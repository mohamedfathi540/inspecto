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
    exportExcelUrl: (date, dateType, material) =>
      API_BASE + '/reports/export.xlsx?date=' + encodeURIComponent(date) + '&date_type=' + encodeURIComponent(dateType) + '&material=' + encodeURIComponent(material),
    exportBackup: () => request('/backup/export'),
    importBackup: (payload) => request('/backup/import', { method: 'POST', body: JSON.stringify(payload) })
  };
})(window);
