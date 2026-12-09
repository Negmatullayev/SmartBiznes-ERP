# SmartBiznes ERP — Firestore Security Specification

## 1. Data Invariants
1. Every document inside `/workspaces/{workspaceId}` and its subcollections MUST belong to the workspace owner (`ownerUid == request.auth.uid`) with a verified email (`request.auth.token.email_verified == true`).
2. Every subcollection write (`employees`, `products`, `kitchenDishes`, `kitchenOrders`, `transfers`, `receipts`, `expenses`, `activityLogs`) MUST verify that `/workspaces/{workspaceId}` exists (or is created in the same batch) and belongs to `request.auth.uid`.
3. `createdAt` and `updatedAt` timestamps MUST equal `request.time` on creation, and `createdAt` and `ownerUid` MUST remain immutable on updates.
4. PII (`email`, `displayName`) is strictly isolated in `/users/{userId}/private/info` and readable/writable only by the owner or bootstrapped admin (`abubakrnigmatullayev56@gmail.com`).
5. Kitchen orders MUST lock once `status == 'READY'` (terminal state) unless overridden by admin.
6. Document IDs MUST match `^[a-zA-Z0-9_-]+$` and stay `<= 128` characters.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read or write on `/workspaces/{workspaceId}`.
2. Authenticated user with `email_verified: false` attempting to create `/workspaces/{uid}`.
3. Authenticated user attempting to read or write another user's `/users/{otherUid}/private/info`.
4. Shadow field injection: creating an Employee with extra `isSuperAdmin: true` field.
5. Identity spoofing: creating a Product with `ownerUid: "victim_uid"`.
6. Oversized ID poisoning: writing to `/workspaces/{uid}/products/${'a'.repeat(500)}`.
7. Oversized string poisoning: creating a Product with `name` of 5,000 characters.
8. Negative financial values: creating a Product with `price: -500` or `warehouseQty: -10`.
9. Client-forged timestamp: creating an Employee with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
10. Immutable field mutation: updating a Product to change `ownerUid` or `createdAt`.
11. Terminal state bypass: non-admin updating a `KitchenOrder` whose `existing().status == 'READY'`.
12. Unscoped collection list query without `where('ownerUid', '==', uid)` filter.
