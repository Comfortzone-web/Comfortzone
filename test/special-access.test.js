const test = require('node:test');
const assert = require('node:assert/strict');
const { SECTIONS, normalizeSpecialAccess, sectionForApiPath, delegatedRequest } = require('../special-access');

test('Special Access accepts only main sidebar sections and View or Edit', () => {
  assert.equal(SECTIONS.length, 10);
  assert.deepEqual(normalizeSpecialAccess({ sales: 'edit', workflow: 'view', unknown: 'edit', cheques: 'owner' }),
    { sales: 'edit', workflow: 'view' });
  assert.deepEqual(normalizeSpecialAccess(null), {});
});

test('API routes stay within their selected main section', () => {
  assert.equal(sectionForApiPath('/api/sales-crm/quotations'), 'sales');
  assert.equal(sectionForApiPath('/api/projects/123'), 'workflow');
  assert.equal(sectionForApiPath('/api/inventory'), 'inventory');
  assert.equal(sectionForApiPath('/api/maintenance/reports'), 'maintenance');
  assert.equal(sectionForApiPath('/api/settings/users'), 'settings');
  assert.equal(sectionForApiPath('/api/auth/me'), '');
});

test('View can read only its section; Edit elevates only that section', () => {
  const staff = { id: 'staff-1', role: 'Staff', specialAccess: { sales: 'edit', maintenance: 'view' } };
  assert.equal(delegatedRequest(staff, '/api/sales-crm/quotations', 'POST').user.role, 'Admin');
  assert.equal(delegatedRequest(staff, '/api/maintenance/reports', 'GET').user.role, 'Admin');
  assert.equal(delegatedRequest(staff, '/api/maintenance/reports', 'POST').denied, true);
  assert.equal(delegatedRequest(staff, '/api/inventory', 'GET').user.role, 'Staff');
  assert.equal(staff.role, 'Staff');
});
