import pg from "pg";
import type { Locale } from "./i18n";
import type { VOffer, OfferType } from "./offers";

let pool: pg.Pool | null = null;

function getPool(): pg.Pool {
  if (pool) return pool;
  const connectionString = process.env.DATABASE_URL || process.env.NAQER_ACTIVE_DATABASE_URL || "";
  if (!connectionString) {
    throw new Error("No database URL configured. Set DATABASE_URL or NAQER_ACTIVE_DATABASE_URL.");
  }
  function pgSslConfig(connectionString: string) {
    const str = connectionString.toLowerCase();
    const requiresSsl =
      str.includes("sslmode=require") ||
      str.includes("sslmode=verify-full") ||
      str.includes("sslmode=verify-ca") ||
      str.includes("ssl=true") ||
      str.includes(".neon.tech");
    return requiresSsl ? { rejectUnauthorized: false } : undefined;
  }
  pool = new pg.Pool({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 15_000,
    idleTimeoutMillis: 30_000,
    keepAlive: true,
    ssl: pgSslConfig(process.env.DATABASE_URL || process.env.NAQER_ACTIVE_DATABASE_URL || ""),
  });
  return pool;
}

/**
 * Fetch all active and currently valid offers from Neon DB.
 * Excludes offers that are inactive, not yet started, or expired.
 * Server-only function.
 */
export async function getActiveOffers(locale: Locale): Promise<VOffer[]> {
  try {
    const p = getPool();
    const now = new Date();
    const rows = await p.query(
      `SELECT 
        o.id, o."titleAr", o."titleEn", o."descAr", o."descEn", o."offerType",
        o."discountValue", o."promoPrice", o."buyQty", o."getQty",
        o."minOrderAmount", o."minQuantity", o."allowedOrderTypes",
        o."startDate", o."endDate", o."isActive", o."sortOrder",
        o."imageUrl", o."badgeAr", o."badgeEn",
        pt."productId",
        p.id as "product_id", p."nameAr" as "product_nameAr",
        pi."url" as "product_image_url",
        v.price as "variant_price",
        lt."targetLocationId"
      FROM "Offer" o
      LEFT JOIN "OfferProductTarget" pt ON pt."offerId" = o.id
      LEFT JOIN "Product" p ON p.id = pt."productId"
      LEFT JOIN "ProductImage" pi ON pi."productId" = p.id AND pi."isPrimary" = true
      LEFT JOIN "ProductVariant" v ON v."productId" = p.id AND v."sortOrder" = 0
      LEFT JOIN "OfferLocationTarget" lt ON lt."offerId" = o.id
      WHERE o."isActive" = true
      AND (o."startDate" IS NULL OR o."startDate" <= $1)
      AND (o."endDate" IS NULL OR o."endDate" >= $1)
      ORDER BY o."sortOrder" ASC, o."createdAt" DESC`,
      [new Date()]
    );

    // Group by offer
    const offerMap = new Map();
    for (const row of rows.rows) {
      let offer = offerMap.get(row.id);
      if (!offer) {
        offer = {
          id: row.id,
          titleAr: row.titleAr,
          titleEn: row.titleEn,
          descAr: row.descAr,
          descEn: row.descEn,
          offerType: row.offerType,
          discountValue: row.discountValue,
          promoPrice: row.promoPrice,
          buyQty: row.buyQty,
          getQty: row.getQty,
          minOrderAmount: row.minOrderAmount,
          minQuantity: row.minQuantity,
          allowedOrderTypes: row.allowedOrderTypes,
          startDate: row.startDate,
          endDate: row.endDate,
          isActive: row.isActive,
          sortOrder: row.sortOrder,
          imageUrl: row.imageUrl,
          badgeAr: row.badgeAr,
          badgeEn: row.badgeEn,
          productIds: [],
          categoryIds: [],
          locationIds: [],
          primaryProductId: row.product_id,
          primaryProductName: row.product_nameAr,
          productImageUrl: row.product_image_url ?? null,
          originalPrice: row.variant_price ? Number(row.variant_price) : undefined,
        };
        offerMap.set(row.id, offer);
      }
      if (row.productId && !offer.productIds.includes(row.productId)) {
        offer.productIds.push(row.productId);
      }
      if (row.targetLocationId && !offer.locationIds.includes(row.targetLocationId)) {
        offer.locationIds.push(row.targetLocationId);
      }
    }

    const offers = Array.from(offerMap.values());

    return offers.map((r) => {
      const title = locale === "en" && r.titleEn ? r.titleEn : r.titleAr;
      const desc = locale === "en" && r.descEn ? r.descEn : r.descAr;
      const badge = locale === "en" && r.badgeEn ? r.badgeEn : r.badgeAr ?? (locale === "en" ? "Offer" : "عرض");

      const origPrice = r.originalPrice;
      let discPrice: number | undefined;
      let savingsText: string | undefined;

      if (origPrice != null) {
        if (r.offerType === "PERCENTAGE" && r.discountValue != null) {
          const val = Number(r.discountValue);
          discPrice = Math.max(0, Math.round((origPrice * (1 - val / 100)) * 100) / 100);
          savingsText = `-${val}%`;
        } else if (r.offerType === "FIXED_AMOUNT" && r.discountValue != null) {
          const val = Number(r.discountValue);
          discPrice = Math.max(0, origPrice - val);
          savingsText = `-${val} ${locale === "en" ? "EGP" : "ج.م"}`;
        } else if (r.offerType === "SPECIAL_PRICE" && r.promoPrice != null) {
          discPrice = Number(r.promoPrice);
          const diff = origPrice - discPrice;
          savingsText = diff > 0 ? `-${diff} ${locale === "en" ? "EGP" : "ج.م"}` : undefined;
        } else if (r.offerType === "BUY_X_GET_Y") {
          savingsText = locale === "en" ? `Buy ${r.buyQty} Get ${r.getQty}` : `اشتري ${r.buyQty} واحصل على ${r.getQty}`;
        }
      }

      return {
        id: r.id,
        title,
        titleAr: r.titleAr,
        titleEn: r.titleEn,
        desc,
        descAr: r.descAr,
        descEn: r.descEn,
        offerType: r.offerType as OfferType,
        discountValue: r.discountValue ? Number(r.discountValue) : null,
        promoPrice: r.promoPrice ? Number(r.promoPrice) : null,
        buyQty: r.buyQty,
        getQty: r.getQty,
        minOrderAmount: r.minOrderAmount ? Number(r.minOrderAmount) : null,
        minQuantity: r.minQuantity,
        allowedOrderTypes: r.allowedOrderTypes?.length ? r.allowedOrderTypes : ["DELIVERY", "TAKEAWAY", "DINE_IN"],
        startDate: r.startDate?.toISOString?.() ?? r.startDate,
        endDate: r.endDate?.toISOString?.() ?? r.endDate,
        isActive: r.isActive,
        sortOrder: r.sortOrder,
        imageUrl: r.imageUrl,
        badge,
        badgeAr: r.badgeAr ?? "عرض خاص",
        badgeEn: r.badgeEn ?? "Special Offer",
        productIds: r.productIds,
        categoryIds: r.categoryIds,
        locationIds: r.locationIds,
        primaryProductId: r.primaryProductId,
        primaryProductName: r.primaryProductName,
        productImageUrl: r.productImageUrl ?? null,
        originalPrice: origPrice,
        discountedPrice: discPrice,
        savingsText,
      };
    });
  } catch (err) {
    console.error("Error fetching active offers:", err);
    return [];
  }
}
