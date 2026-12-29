(() => {
  const files = (item, data) => {
    const attached = (item?.fileIds || []).map(id => data.files.find(file => file.id === id));
    const original = data.files.find(file => file.id === item?.originalFileId);
    return [...new Map([original, ...attached].filter(file => file && (file.mimeType?.startsWith('image/') || file.mimeType === 'application/pdf')).map(file => [file.id, file])).values()];
  };

  function row(item, selectedReport, ctx, statusBadge) {
    const {esc, icon, reportDay, reportTechnicianNames, dashAvatar, tech} = ctx;
    const names = reportTechnicianNames(item.extracted?.technicianName);
    const initials = name => name.trim().split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase();
    const avatars = names.length ? names.slice(0, 3).map(name => `<span class="sr-three-initial" title="${esc(name)}">${esc(initials(name))}</span>`).join('')
      : item.technicianIds.map(tech).filter(Boolean).slice(0, 3).map(dashAvatar).join('');
    return `<button class="sr-three-report ${item.id === selectedReport?.id ? 'selected' : ''}" data-action="open-report" data-id="${esc(item.id)}" aria-current="${item.id === selectedReport?.id}"><span class="sr-three-file-icon">${icon('file-text')}</span><span class="sr-three-report-copy"><strong>${esc(item.number)}</strong><b>${esc(item.customerName || '--')}</b><small>${esc(item.site || '--')}</small></span><span class="sr-three-report-meta">${statusBadge(item.status)}<small class="sr-three-report-date">${esc(reportDay(item.serviceDate))}</small><span class="sr-three-technicians">${avatars || '<span>--</span>'}</span></span></button>`;
  }

  function metric(label, value, iconName, color, action = '') {
    return `<${action ? 'button' : 'div'} class="sr-kpi ${color}" ${action ? `data-action="${action === 'all' ? 'sr-clear' : 'sr-status'}" data-status="${action}"` : ''}><span class="sr-three-kpi-icon" style="--sr-summary-icon:url('/assets/maintenance-icons/${iconName}.svg')"></span><span>${label}</span><strong>${value}</strong></${action ? 'button' : 'div'}>`;
  }

  function directory(meta, ctx) {
    const {state, esc, selected, icon, iconButton} = ctx;
    const {statusTabs, visible, pageItems, selectedReport, statusBadge, currentPage, pageCount, start} = meta;
    const firstPage = Math.max(1, Math.min(currentPage - 2, pageCount - 4));
    const pageNumbers = Array.from({length: Math.min(5, pageCount)}, (_, index) => firstPage + index)
      .map(page => `<button data-action="sr-page" data-page="${page}" class="${page === currentPage ? 'active' : ''}" aria-label="Page ${page}" ${page === currentPage ? 'aria-current="page"' : ''}>${page}</button>`).join('');
    return `<section class="sr-directory sr-three-directory" aria-label="Service reports"><header class="sr-three-directory-head"><div class="sr-three-directory-title"><h3>All Reports <span>(${visible.length})</span></h3><select class="sr-three-page-size" data-report-page-size aria-label="Reports per page" title="Reports per page">${[10,20,50].map(size => `<option value="${size}" ${selected(state.reportPageSize,size)}>${size} / page</option>`).join('')}</select></div><div><label class="sr-three-status"><select data-report-quick-status aria-label="Filter report status">${statusTabs.map(([value,label,total]) => `<option value="${esc(value)}" ${selected(state.status.reports,value)}>${esc(label)} (${total})</option>`).join('')}</select></label><label class="sr-sort">${icon('list')}<select data-report-sort aria-label="Sort reports"><option value="newest" ${selected(state.reportSort,'newest')}>Newest First</option><option value="oldest" ${selected(state.reportSort,'oldest')}>Oldest First</option><option value="number" ${selected(state.reportSort,'number')}>Report Number</option></select></label></div></header><div class="sr-three-directory-list" tabindex="0" aria-label="Scrollable report list">${pageItems.map(item => row(item,selectedReport,ctx,statusBadge)).join('') || '<div class="sr-empty">No matching service reports</div>'}</div><footer class="sr-pagination"><span class="sr-pagination-count">${visible.length ? start+1 : 0}–${Math.min(start+state.reportPageSize,visible.length)} of ${visible.length}</span><nav class="sr-pagination-pages" aria-label="Service report pages">${iconButton('chevron-left','Previous page','sr-page-prev','',currentPage===1)}${pageNumbers}${iconButton('chevron-right','Next page','sr-page-next','',currentPage===pageCount)}</nav></footer></section>`;
  }

  function preview(item, ctx) {
    const {state, esc, icon} = ctx;
    if (!item) return `<section class="sr-document-panel sr-panel-empty" aria-label="Original report preview">${icon('file-text')}<p>Select a report to preview its original.</p></section>`;
    const documents = files(item, state.data);
    if (state.reportDocumentReportId !== item.id) {
      state.reportDocumentReportId = item.id; state.reportDocumentId = documents[0]?.id || ''; state.reportDocumentZoom = 100;
    }
    const file = documents.find(file => file.id === state.reportDocumentId) || documents[0];
    if (file) state.reportDocumentId = file.id;
    const imageCount = documents.filter(file => file.mimeType?.startsWith('image/')).length;
    const url = file ? `/api/maintenance/files/${encodeURIComponent(file.id)}` : '';
    const openLabel = file ? 'View Original' : 'View Report PDF';
    const openUrl = url || `/api/maintenance/reports/${encodeURIComponent(item.id)}/pdf`;
    return `<section class="sr-document-panel" aria-label="Original report preview"><header class="sr-document-head"><div class="sr-document-title"><h3 title="${file?.id === item.originalFileId ? 'Original Report' : 'Report Preview'}">${icon('image')}<span>${file?.id === item.originalFileId ? 'Original Report' : 'Report Preview'}</span></h3><span class="sr-document-count">Images (${imageCount})${documents.some(file => file.mimeType === 'application/pdf') ? ' · PDF' : ''}</span></div><div class="sr-document-tools"><div><button data-action="sr-document-out" aria-label="Zoom out" ${!file ? 'disabled' : ''}>−</button><button data-action="sr-document-reset" class="sr-document-zoom" aria-label="Reset zoom" ${!file ? 'disabled' : ''}>${state.reportDocumentZoom}%</button><button data-action="sr-document-in" aria-label="Zoom in" ${!file ? 'disabled' : ''}>+</button></div><button data-action="sr-document-fullscreen" aria-label="Toggle fullscreen report preview" title="Fullscreen" ${!file ? 'disabled' : ''}>${icon('maximize')}</button><a class="sr-document-open" href="${openUrl}" target="_blank" rel="noopener" aria-label="${openLabel}" title="${openLabel}">${icon('external-link')}</a></div></header><div class="sr-document-viewport" tabindex="0" aria-label="Scrollable report document">${!file ? `<div class="sr-panel-empty">${icon('file-text')}<p>No original image or PDF is attached to this report.</p></div>` : file.mimeType === 'application/pdf' ? `<p class="sr-document-loading" role="status">Loading PDF preview…</p><iframe data-sr-pdf-preview="${esc(file.id)}" title="${esc(file.originalName || 'Original report PDF')}" referrerpolicy="same-origin"></iframe>` : `<img data-sr-document-image src="${url}" alt="${esc(file.originalName || 'Original service report')}" style="width:${state.reportDocumentZoom}%" decoding="async">`}</div>${documents.length > 1 ? `<footer class="sr-document-footer"><div><button data-action="sr-document-prev" aria-label="Previous report document">${icon('chevron-left')}</button><span>${documents.indexOf(file)+1} / ${documents.length}</span><button data-action="sr-document-next" aria-label="Next report document">${icon('chevron-right')}</button></div></footer>` : ''}</section>`;
  }

  // Use the existing authenticated download route; object URLs allow PDF embedding
  // without changing its download headers, storage, or access checks.
  let pdfFileId = '', pdfBlobUrl = '', pdfController = null;
  function syncPdf(root, state) {
    const frame = root.querySelector('[data-sr-pdf-preview]');
    const fileId = frame?.dataset.srPdfPreview;
    if (!fileId) {
      pdfController?.abort(); pdfController = null; pdfFileId = '';
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
      pdfBlobUrl = ''; return;
    }
    const display = url => {
      const current = root.querySelector('[data-sr-pdf-preview]');
      if (current?.dataset.srPdfPreview !== fileId) return;
      current.src = `${url}#zoom=${state.reportDocumentZoom}&navpanes=0`;
      root.querySelector('.sr-document-loading')?.remove();
    };
    if (fileId === pdfFileId) { if (pdfBlobUrl) display(pdfBlobUrl); return; }
    pdfController?.abort(); if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    pdfBlobUrl = ''; pdfFileId = fileId;
    const controller = new AbortController(); pdfController = controller;
    fetch(`/api/maintenance/files/${encodeURIComponent(fileId)}`, {credentials:'same-origin',signal:controller.signal})
      .then(response => { if (!response.ok) throw Error('PDF preview unavailable'); return response.blob(); })
      .then(blob => { if (controller.signal.aborted || pdfFileId !== fileId) return; pdfBlobUrl = URL.createObjectURL(blob); display(pdfBlobUrl); })
      .catch(error => { if (error.name === 'AbortError') return; const message = root.querySelector('.sr-document-loading'); if (pdfFileId === fileId && message) message.textContent = 'Preview unavailable. Use View Original to open the PDF.'; });
  }
  window.maintenanceReportPanels = {files, row, metric, directory, preview, syncPdf};
})();
