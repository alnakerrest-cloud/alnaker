# DATABASE AND SEED DATA AUDIT

## Test Database
- **Host**: `ep-curly-water-bdri5p8w-pooler.c-8.us-east-2.aws.neon.tech`
- **Database**: `neondb`
- **Status**: Isolated from Production
- **Connection**: Verified via raw `pg` `SELECT 1` and Prisma query

## Seed Data (Test DB)
| Entity | Count | Status |
|--------|-------|--------|
| Admin users | 1 | `admin@naqer-menu.local` (OWNER, mustChangePassword=true) |
| Branches | 2 | Active |
| Categories | 17 | Active |
| Products | 151 | Active |
| Settings | 1 | `settings_menu_mode` = WHATSAPP_DATABASE |
| Orders | 1 (test) | `ORD-20261125-A4EF5B` |

## Production Database
- **Host**: `ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech`
- **Status**: NOT VERIFIED (no Vercel access)
- **Seed data**: NOT VERIFIED

## Schema Verification
- `OrderStore` table: Created via raw SQL
- `CustomerAddress` table: Created via raw SQL
- `CustomerFavorite` table: Created via raw SQL
- `CustomerNotification` table: Created via raw SQL
- Prisma client: Generated and copied to `node_modules/.prisma/client/default/`

## Menu Mode
- Test DB: `WHATSAPP_DATABASE` (orderable)
- Production DB: NOT VERIFIED

## Conclusion
Test database is fully seeded and verified. Production database verification is BLOCKED (no Vercel access).
