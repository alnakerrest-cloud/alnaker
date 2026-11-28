# ADMIN DASHBOARD ROUTE MATRIX

## Status: NOT TESTED — Requires Manual Admin Browser Session

### Discovered Routes (from file system)

| Route | File | Type | Status | Notes |
|-------|------|------|--------|-------|
| `/admin` | `app/admin/page.tsx` | Dashboard | NOT TESTED | Requires admin login |
| `/admin/login` | `app/admin/login/page.tsx` | Auth | NOT TESTED | Login form |
| `/admin/change-password` | `app/admin/change-password/page.tsx` | Auth | NOT TESTED | Password change |
| `/admin/(shell)/dashboard` | `app/admin/(shell)/dashboard/page.tsx` | Dashboard | NOT TESTED | Requires admin session |
| `/admin/(shell)/orders` | `app/admin/(shell)/orders/page.tsx` | Orders list | NOT TESTED | Filters, search, pagination, 10 stats cards |
| `/admin/(shell)/orders/[id]` | `app/admin/(shell)/orders/[id]/page.tsx` | Order detail | NOT TESTED | Status transitions, duplicate interface fixed |
| `/admin/(shell)/products` | `app/admin/(shell)/products/page.tsx` | Products list | NOT TESTED | |
| `/admin/(shell)/products/new` | `app/admin/(shell)/products/new/page.tsx` | Product create | NOT TESTED | |
| `/admin/(shell)/products/[id]` | `app/admin/(shell)/products/[id]/page.tsx` | Product edit | NOT TESTED | |
| `/admin/(shell)/categories` | `app/admin/(shell)/categories/page.tsx` | Categories list | NOT TESTED | |
| `/admin/(shell)/categories/new` | `app/admin/(shell)/categories/new/page.tsx` | Category create | NOT TESTED | |
| `/admin/(shell)/categories/[id]` | `app/admin/(shell)/categories/[id]/page.tsx` | Category edit | NOT TESTED | |
| `/admin/(shell)/branches` | `app/admin/(shell)/branches/page.tsx` | Branches list | NOT TESTED | |
| `/admin/(shell)/branches/new` | `app/admin/(shell)/branches/new/page.tsx` | Branch create | NOT TESTED | |
| `/admin/(shell)/branches/[id]` | `app/admin/(shell)/branches/[id]/page.tsx` | Branch edit | NOT TESTED | |
| `/admin/(shell)/offers` | `app/admin/(shell)/offers/page.tsx` | Offers list | NOT TESTED | |
| `/admin/(shell)/offers/new` | `app/admin/(shell)/offers/new/page.tsx` | Offer create | NOT TESTED | |
| `/admin/(shell)/offers/[id]` | `app/admin/(shell)/offers/[id]/page.tsx` | Offer edit | NOT TESTED | |
| `/admin/(shell)/addons` | `app/admin/(shell)/addons/page.tsx` | Addons list | NOT TESTED | |
| `/admin/(shell)/addons/new` | `app/admin/(shell)/addons/new/page.tsx` | Addon create | NOT TESTED | |
| `/admin/(shell)/addons/[id]` | `app/admin/(shell)/addons/[id]/page.tsx` | Addon edit | NOT TESTED | |
| `/admin/(shell)/settings` | `app/admin/(shell)/settings/page.tsx` | Settings | NOT TESTED | |

### Summary
- **Total Routes**: 22
- **PASS**: 0 (requires manual admin login with persistent browser session)
- **FAIL**: 0
- **BLOCKED**: 0
- **NOT TESTED**: 22

### Reason
Admin routes require authenticated session. Previous QA sessions reported 4 routes rendered and 16 redirected to login, likely due to session loss between tests. A single persistent browser context with admin login is needed to verify all routes. This requires manual browser interaction with the QA admin account.

### Admin Authentication
- **QA Account**: `ibrahimshoeib255@gmail.com` (TEST DB only)
- **Password**: Available in local test environment (not printed)
- **Status**: NOT VERIFIED against new test DB (mustChangePassword=true)
