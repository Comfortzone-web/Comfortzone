const SECTIONS = ['sales', 'workflow', 'inventory', 'cheques', 'purchase', 'area', 'projects', 'maintenance', 'administration', 'settings'];

function normalizeSpecialAccess(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(SECTIONS.filter(section => ['view', 'edit'].includes(value[section]))
    .map(section => [section, value[section]]));
}

function sectionForApiPath(pathname) {
  if (pathname.startsWith('/api/settings/') || pathname === '/api/settings' || pathname === '/api/ool/staff-access') return 'settings';
  if (pathname.startsWith('/api/administration')) return 'administration';
  if (pathname === '/api/maintenance' || pathname.startsWith('/api/maintenance/')) return 'maintenance';
  if (pathname === '/api/project-management' || pathname.startsWith('/api/project-management/')) return 'projects';
  if (pathname.startsWith('/api/area-calculations')) return 'area';
  if (pathname.startsWith('/api/purchase-orders')) return 'purchase';
  if (pathname.startsWith('/api/cheques')) return 'cheques';
  if (pathname.startsWith('/api/recorded-deliveries') || pathname === '/api/inventory' || pathname.startsWith('/api/inventory/') || pathname === '/api/ool' || pathname.startsWith('/api/ool/')) return 'inventory';
  if (pathname.startsWith('/api/projects/') || pathname === '/api/projects' || pathname.startsWith('/api/export/vrv-') || pathname.startsWith('/api/export/dx-')) return 'workflow';
  if (pathname.startsWith('/api/sales-crm/') || pathname === '/api/sales-crm' || pathname === '/api/costing' || pathname.startsWith('/api/costing/') || pathname.startsWith('/api/project-workspace/')) return 'sales';
  return '';
}

function delegatedRequest(user, pathname, method) {
  const section = sectionForApiPath(pathname);
  const level = section && normalizeSpecialAccess(user?.specialAccess)[section];
  if (!section || !level || String(user?.role).toLowerCase() === 'admin') return { user, denied: false, section };
  if (level === 'view' && !['GET', 'HEAD'].includes(method)) return { user, denied: true, section };
  return { user: { ...user, role: 'Admin', delegatedSection: section }, denied: false, section };
}

module.exports = { SECTIONS, normalizeSpecialAccess, sectionForApiPath, delegatedRequest };
