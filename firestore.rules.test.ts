// Security Rules Dirty Dozen Verification Cases (paired with security_spec.md)
export const DIRTY_DOZEN_CASES = [
  { name: 'Unauthenticated workspace read', path: '/workspaces/u1', op: 'get', auth: null },
  { name: 'Unverified email workspace create', path: '/workspaces/u1', op: 'create', auth: { uid: 'u1', email_verified: false } },
  { name: 'Cross-user PII read', path: '/users/u2/private/info', op: 'get', auth: { uid: 'u1', email_verified: true } },
  { name: 'Shadow field on employee', path: '/workspaces/u1/employees/e1', op: 'create', payload: { isSuperAdmin: true } },
  { name: 'Owner spoofing on product', path: '/workspaces/u1/products/p1', op: 'create', payload: { ownerUid: 'u2' } },
  { name: 'Oversized ID poisoning', path: `/workspaces/u1/products/${'a'.repeat(500)}`, op: 'create' },
  { name: 'Oversized string on product name', path: '/workspaces/u1/products/p1', op: 'create', payload: { name: 'x'.repeat(5000) } },
  { name: 'Negative price on product', path: '/workspaces/u1/products/p1', op: 'create', payload: { price: -500 } },
  { name: 'Client-forged timestamp on employee', path: '/workspaces/u1/employees/e1', op: 'create', payload: { createdAt: '2020-01-01T00:00:00Z' } },
  { name: 'Immutable ownerUid update on product', path: '/workspaces/u1/products/p1', op: 'update', payload: { ownerUid: 'u2' } },
  { name: 'Terminal READY order mutation', path: '/workspaces/u1/kitchenOrders/o1', op: 'update', payload: { status: 'PENDING' } },
  { name: 'Unscoped collection list query', path: '/workspaces/u1/products', op: 'list', filter: null },
];
