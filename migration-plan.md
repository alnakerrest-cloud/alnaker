MIGRATION PLAN: LEGACY DATABASE → NEW DATABASE
================================================

SOURCE: Legacy DB (postgresql://neondb_owner:npg_rFT4piIsBIK-zr1bHpu47gyig7-ph9-n@ep-soft-dawn-bdu5de43-pooler.c-8.us-east-2.aws.neon.tech/neondb)
TARGET: New DB (postgresql://neondb_owner:npg_2Fs8yrWmNzPU@ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb)

 DATABASES ARE DIFFERENT ✓

------------------------------------------------
ENTITY-ENTITY MAPPING
------------------------------------------------

1. RESTAURANT SETTINGS (1 → 1)
   - Source: RestaurantSettings (1 row, id=default)
   - Target: RestaurantSettings (1 row, id=default)
   - Transformations:
     * brandNameAr preserved directly
     * taglineAr: new DB has this field, legacy doesn't → set from brand name or leave null
     * phoneIntl: new DB has this field → preserve if available
     * currencyAr: new DB defaults to "ج.م", legacy may have different value
     * deliveryFee: preserved (both 30.00)
     * serviceChargePct: preserved (both null)
     * logoUrl/publicId: preserve URLs if valid
   - Dependencies: None

2. BRANCHES (2 → 2)
   - Source: Branch table (2 rows)
   - Target: Branch table (2 rows)
   - Mapping by English name:
     * "New Damietta Branch" (id=6d6528bd-dbd4-4672-aa5f-953063d3a36e) → same id preserved
     * "Gamasa Branch": 
       - Legacy: nameAr="فرع الطريق الدولي الساحلي", nameEn="Gamasa Branch"
       - New: nameAr="فرع جمصة", nameEn="Gamasa Branch"
       - Same branch, different Arabic name → preserve nameAr from legacy, keep nameEn
   - Transformations:
     * nameAr: preserve from legacy (may need renaming for consistency)
     * nameEn: preserved (same "Gamasa Branch")
     * isOrderable: default true, preserve from legacy (both true)
     * isActive: default true, preserve from legacy (both true)
     * mapQuery, phoneIntl, whatsappNumber: preserve from legacy if available
     * openingHoursAr/En: preserve from legacy if available
   - Dependencies: Used by Orders

3. CATEGORIES (17 → 17)
   - Source: Category table (17 rows)
   - Target: Category table (17 rows)
   - Mapping by slug (all 17 slugs exist in both databases):
     * oriental, grills, starters, trays, iced, bedouin, cocktails, meals, hot, juices, desserts, soft, mandi, coffee, soups, shakes, homestyle
   - Transformations:
     * nameAr: preserved from legacy (Arabic names are the source of truth)
     * slug: preserved from legacy (stable IDs from data/menu.ts)
     * group (MenuGroup): new DB has FOOD/DRINKS enum → preserve from legacy (13 FOOD, 4 DRINKS)
     * layout: new DB has TRAYS/LIST enum → preserve from legacy
     * noteAr: preserve from legacy if available
     * isVisible: default true, preserve from legacy
     * sortOrder: preserve from legacy (may differ from new DB sortOrders)
     * imageUrl/imagePublicId: preserve Cloudinary URLs from legacy if valid
   - Dependencies: Used by Sections, Products

4. SECTIONS (26 → 26)
   - Source: Section table (26 rows)
   - Target: Section table (26 rows)
   - Mapping by categoryId + sortOrder
   - Transformations:
     * titleAr: preserved from legacy
     * sortOrder: preserved from legacy
     * isActive: default true
   - Dependencies: Used by Products (via categoryId)

5. OPTION GROUPS (9 → 9)
   - Source: OptionGroup table (9 rows)
   - Target: OptionGroup table (9 rows)
   - Mapping by id (all 9 ids exist in both):
     * grp-bedouin-side, grp-icecream-flavor, grp-kunafa-type, grp-meat-type, grp-naqer-sauces, grp-prep-method, grp-soup-cream-type, grp-spice-level, grp-tray-monsters-side
   - Transformations:
     * nameAr: preserved from legacy
     * nameEn: preserved from legacy (new DB has English names)
     * isRequired: preserved from legacy
     * isMulti: preserved from legacy
     * minSelect/maxSelect: preserve from legacy
   - Dependencies: Used by OptionItems

6. OPTION ITEMS (20 → 20)
   - Source: OptionItem table (20 rows)
   - Target: OptionItem table (20 rows)
   - Mapping by id (all 20 ids exist in both)
   - Transformations:
     * nameAr: preserved from legacy
     * nameEn: preserved from legacy
     * price: preserved from legacy (default 0 for complimentary)
     * isActive: preserved from legacy
     * sortOrder: preserved from legacy
   - Dependencies: Used by ProductOptionGroups

7. PRODUCTS (150 → 151)
   - Source: Product table (150 rows in legacy, 151 in new)
   - Target: Product table (151 rows in new; 150 migrated from legacy + 1 new stays)
   - Mapping by sectionId + nameAr (or legacy ID for reference)
   - Important: 1 product in new DB (bb1e4825-af47-480b-b42f-260a29f0fd30) does NOT exist in legacy → this is a newly added product, do NOT overwrite
   - Transformations per product:
     * sectionId: map legacy sectionId → new sectionId (by matching section slugs)
     * nameAr: preserved from legacy (Arabic name is source of truth)
     * descAr: preserved from legacy if available
     * isAvailable: preserved from legacy
     * isVisible: preserved from legacy
     * isFeatured: preserved from legacy (default false)
     * sortOrder: preserved from legacy
     * badge: new DB has ProductBadge enum (SIGNATURE/OFFER) → preserve from legacy if available
     * ingredientsAr: new DB has this field for tray ingredients → preserve from legacy if available
   - Dependencies: Uses Section, has One-to-Many to Variants, Images, OptionGroups, OfferTargets

8. PRODUCT VARIANTS (166 → 167)
   - Source: ProductVariant table (166 rows in legacy, 167 in new)
   - Target: ProductVariant table (167 rows in new; 166 migrated from legacy + 1 new stays)
   - Mapping by productId + labelAr + price
   - Important: 1 variant in new DB (bb1e4825-af47-480b-b42f-260a29f0fd30) does NOT exist in legacy → newly added product variant, do NOT overwrite
   - Transformations:
     * productId: map legacy productId → new productId (by matching product nameAr/section)
     * labelAr: preserved from legacy (Arabic label e.g. "سنجل", "M", "كبيرة", "ثلث كيلو")
     * price: preserved from legacy (Decimal price)
     * maxPrice: preserved from legacy if available (for price ranges)
     * isAvailable: preserved from legacy
     * sortOrder: preserved from legacy
   - Dependencies: Uses Product

9. PRODUCT IMAGES (150 → 151)
   - Source: ProductImage table (150 rows in legacy, 151 in new)
   - Target: ProductImage table (151 rows in new; 150 migrated from legacy + 1 new stays)
   - Mapping by productId
   - Important: 1 image in new DB (bb1e4825-af47-480b-b42f-260a29f0fd30) does NOT exist in legacy → newly added image, do NOT overwrite
   - Transformations:
     * productId: map legacy productId → new productId
     * url: preserve Cloudinary URL from legacy (these are secure URLs that should remain valid)
     * altAr: preserve from legacy
     * isPrimary: preserved from legacy
     * sortOrder: preserved from legacy
     * publicId: preserve Cloudinary public_id from legacy (needed for delete/replace operations)
   - Dependencies: Uses Product

10. PRODUCT OPTION GROUPS (26 → 30)
    - Source: ProductOptionGroup table (26 rows in legacy, 30 in new)
    - Target: ProductOptionGroup table (30 rows in new; 26 migrated from legacy + 4 new stay)
    - Mapping by productId + groupId
    - Important: 4 new product option groups in new DB that don't exist in legacy:
      * pog-grp-bedouin-side-bb1e4825 (for new product bb1e4825)
      * pog-grp-naqer-sauces-0a67d363 (for product 0a67d363)
      * pog-grp-naqer-sauces-bb1e4825 (for new product bb1e4825)
      * pog-grp-tray-monsters-side-0a67d363 (for product 0a67d363)
    - These 4 new option groups should be left as-is (they relate to the 1 new product/variant/image)
    - Transformations for 26 legacy product option groups:
      * productId: map legacy productId → new productId
      * groupId: map legacy groupId → new groupId (by matching OptionGroup id)
      * sortOrder: preserved from legacy
    - Dependencies: Uses Product, OptionGroup

11. OPTION GROUPS (already mapped above) → Already covered in step 5

12. CUSTOMERS (9 → 1)
    - Source: Customer table (9 rows in legacy, 1 in new)
    - Target: Customer table (1 in new; 1 already present + 8 migrated from legacy)
    - Important: 1 customer in new DB (cust_78a1a1fa73d393b7, phone=201024994092, name=ابراهيم شعيب) ALREADY EXISTS
    - 8 legacy customers need migration (phones: 01009998877, 201019998811, 201011112222, 201010247981, 201032414452, 201214524566, 201064434450, 201066141560)
    - Note: phone 201024994092 (Shoeib) already in new DB, so only 8 others need migration
    - Transformations:
      * phone: preserved from legacy (unique constraint)
      * name: preserved from legacy
      * createdAt: new DB defaults to now(), preserve legacy createdAt if needed
    - Dependencies: Used by Orders (customerPhone), CustomerAddress

13. ORDERS (2 → 0 or migrate)
    - Source: Order table (2 rows in legacy, 0 in new)
    - Target: Order table in new DB
    - Decision: MIGRATE historical orders since they're compatible with new schema
    - Important: These are 2 PENDING orders from Nov 2026, they should be migrated preserving:
      * orderNumber: preserved (ORD-20261124-46CCC8, ORD-20261123-EF168C)
      * customer: mapped from legacy customer phone
      * items: mapped from OrderItems
      * status: preserved (PENDING)
      * paymentMethod: preserved from legacy (both orders have null)
      * subtotal, totalDiscount, total: preserved from legacy
      * branchId: mapped from legacy branch
      * type: preserved (or default to DELIVERY/TAKEAWAY)
      * customerName, customerNotes, deliveryAddress: preserved from legacy
      * deliveryFee: preserved from legacy
      * whatsappSent, whatsappError: preserved from legacy
      * idempotencyKey: preserved from legacy if available
    - Dependencies: Uses Branch, Customer, OrderItem

14. ORDER ITEMS (2 → 0 or migrate)
    - Source: OrderItem table (2 rows in legacy, 0 in new)
    - Target: OrderItem table in new DB
    - Migrate along with orders
    - Transformations:
      * orderId: map to new order ID
      * productId: map legacy productId → new productId (by product nameAr matching)
      * productName: preserved from legacy (historical snapshot)
      * variantLabel: preserved from legacy
      * baseUnitPrice/unitPrice: preserved from legacy
      * quantity: preserved from legacy
      * notes: preserved from legacy
      * selectedOptions, appliedOffer: preserved from legacy as JSON
    - Dependencies: Uses Order, Product

15. NEW TABLES NOT IN LEGACY (only in new DB)
    - CustomerAddress (22 rows): New system data, may need population from migrated customers
    - CustomerFavorite (0 rows): New system data, no legacy data
    - CustomerNotification (86 rows): New system data, no legacy data
    - OrderStore (84 rows): New system data, no legacy data
    - These are application-owned business data that was set up independently; do NOT migrate from legacy unless explicitly required

------------------------------------------------
NON-MIGRATED ENTITIES (do not write to new DB)
------------------------------------------------
- AdminUser: Legacy has 6, new has 4. Admin authentication data - do NOT migrate passwords/hash
- AuditLog: Legacy has 143 rows, new has 1. These are system audit logs - do NOT migrate (security/privacy)
- Offer: Both have 0 rows - nothing to migrate
- ImportJob/ImportItem: Both have 0 rows - nothing to migrate

------------------------------------------------
ID CONFLICT HANDLING
------------------------------------------------
- Legacy uses UUID v4 format for all IDs
- New Prisma schema uses @default(cuid()) for most models
- Strategy: Do NOT preserve legacy IDs directly. Instead:
  * Create mapping: legacy_id → new_id
  * Use mapping for foreign key relationships
  * Exceptions: Branches (2 each, same UUIDs possible since only 2 rows)

------------------------------------------------
DRY RUN SUMMARY (pre-execution)
------------------------------------------------
Entities | Legacy Count | New Count | Migrate | Skip | Notes
---------|-------------|-----------|---------|------|------
Categories | 17 | 17 | 17 | 0 | Map by slug
Branches | 2 | 2 | 2 | 0 | Map Arabic names, preserve English
Products | 150 | 151 | 150 | 1 | 1 new product in new DB, do NOT overwrite
ProductImages | 150 | 151 | 150 | 1 | 1 new image in new DB, do NOT overwrite
ProductVariants | 166 | 167 | 166 | 1 | 1 new variant in new DB, do NOT overwrite
ProductOptionGroups | 26 | 30 | 26 | 4 | 4 new option groups for new product
OptionGroups | 9 | 9 | 9 | 0 | Full mapping
OptionItems | 20 | 20 | 20 | 0 | Full mapping
Sections | 26 | 26 | 26 | 0 | Full mapping
RestaurantSettings | 1 | 1 | 1 | 0 | Full mapping
Customers | 9 | 1 | 1+8 | 1 | 1 already in new DB, 8 to migrate
Orders | 2 | 0 | 2 | 0 | Historical orders, migrate with items
OrderItems | 2 | 0 | 2 | 0 | Migrate with orders
CustomerAddress | 22 | N/A | 0 | N/A | New table, no legacy data
CustomerFavorite | 0 | N/A | 0 | N/A | New table, no legacy data
CustomerNotification | 86 | N/A | 0 | N/A | New table, no legacy data
OrderStore | 0 | 84 | 0 | N/A | New table, no legacy data
AdminUser | 6 | 4 | 0 | N/A | Do NOT migrate auth data
AuditLog | 143 | 1 | 0 | N/A | Do NOT migrate security logs

------------------------------------------------
TOTALS
------------------------------------------------
- Rows to migrate: ~280+ across all entities
- Rows to skip: ~6 (1 product, 1 image, 1 variant, 4 option groups, + admin/audit)
- Rows to create: 8 customers, 2 orders, 2 order items
- Relationship mappings: 100+ foreign key mappings