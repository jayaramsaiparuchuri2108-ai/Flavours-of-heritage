import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const orderStatusEnum = pgEnum("order_status", [
  "pending",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
]);
export const paymentMethodEnum = pgEnum("payment_method", ["cod", "online"]);
export const paymentStatusEnum = pgEnum("payment_status", ["pending", "paid", "refunded", "failed"]);
export const discountTypeEnum = pgEnum("discount_type", ["percent", "flat"]);
export const reviewSourceEnum = pgEnum("review_source", ["website", "google"]);
export const reviewStatusEnum = pgEnum("review_status", ["pending", "approved", "rejected"]);
/** Returns are deliberately limited to one reason. Adding a value here is a business decision, not a refactor. */
export const returnReasonEnum = pgEnum("return_reason", ["wrong_product"]);
export const returnStatusEnum = pgEnum("return_status", ["requested", "approved", "rejected", "received", "resolved"]);
export const stockReasonEnum = pgEnum("stock_reason", ["restock", "correction", "damaged", "expired", "return", "product_editor", "other"]);

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  image: text("image").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    teluguName: text("telugu_name").notNull().default(""),
    shortDescription: text("short_description").notNull().default(""),
    description: text("description").notNull().default(""),
    categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
    images: jsonb("images").$type<string[]>().notNull().default([]),
    ingredients: text("ingredients").notNull().default(""),
    spiceLevel: integer("spice_level").notNull().default(3),
    shelfLife: text("shelf_life").notNull().default(""),
    storage: text("storage").notNull().default(""),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    isFeatured: boolean("is_featured").notNull().default(false),
    isBestseller: boolean("is_bestseller").notNull().default(false),
    isNewArrival: boolean("is_new_arrival").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    rating: integer("rating_x10").notNull().default(48),
    reviewCount: integer("review_count").notNull().default(0),
    popularity: integer("popularity").notNull().default(0),
    /** SEO overrides; empty means "derive from name/short description". */
    seoTitle: text("seo_title").notNull().default(""),
    seoDescription: text("seo_description").notNull().default(""),
    seoKeywords: jsonb("seo_keywords").$type<string[]>().notNull().default([]),
    /** Old slugs that should 308-redirect to the current one. */
    previousSlugs: jsonb("previous_slugs").$type<string[]>().notNull().default([]),
    /** Only products with this flag accept "wrong product received" return requests. */
    returnsEligible: boolean("returns_eligible").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("products_category_idx").on(t.categoryId), index("products_active_popularity_idx").on(t.isActive, t.popularity)],
);

export const productVariants = pgTable(
  "product_variants",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    weightGrams: integer("weight_grams").notNull().default(250),
    price: integer("price").notNull(),
    compareAtPrice: integer("compare_at_price"),
    sku: text("sku").notNull().unique(),
    stock: integer("stock").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("variants_product_idx").on(t.productId)],
);

export const reviews = pgTable(
  "reviews",
  {
  id: serial("id").primaryKey(),
  productId: integer("product_id").references(() => products.id, { onDelete: "cascade" }),
  userId: text("user_id"),
  name: text("name").notNull(),
  location: text("location").notNull().default(""),
  rating: integer("rating").notNull().default(5),
  comment: text("comment").notNull(),
  /** Kept in step with `status === "approved"` for older queries; `status` is the source of truth. */
  isApproved: boolean("is_approved").notNull().default(false),
  isFeatured: boolean("is_featured").notNull().default(false),
  source: reviewSourceEnum("source").notNull().default("website"),
  status: reviewStatusEnum("status").notNull().default("approved"),
  /** Google review resource name (places/…/reviews/…), so re-syncing never duplicates. */
  externalId: text("external_id").unique(),
  authorPhotoUrl: text("author_photo_url"),
  /** Reviewer's Google profile link — Google requires this attribution when showing the review. */
  authorUrl: text("author_url"),
  /** When the review was originally posted (Google's publishTime). */
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("reviews_product_idx").on(t.productId, t.isApproved), index("reviews_status_featured_idx").on(t.status, t.isFeatured)],
);

export const recipes = pgTable("recipes", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull().default(""),
  image: text("image").notNull().default(""),
  category: text("category").notNull().default("Everyday"),
  prepTime: text("prep_time").notNull().default("15 min"),
  serves: integer("serves").notNull().default(2),
  ingredients: jsonb("ingredients").$type<string[]>().notNull().default([]),
  steps: jsonb("steps").$type<string[]>().notNull().default([]),
  productSlugs: jsonb("product_slugs").$type<string[]>().notNull().default([]),
  isPublished: boolean("is_published").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const coupons = pgTable("coupons", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  description: text("description").notNull().default(""),
  type: discountTypeEnum("type").notNull().default("percent"),
  value: integer("value").notNull(),
  minOrder: integer("min_order").notNull().default(0),
  maxDiscount: integer("max_discount"),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  usageLimit: integer("usage_limit"),
  usedCount: integer("used_count").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  spinEligible: boolean("spin_eligible").notNull().default(false),
  spinLabel: text("spin_label").notNull().default(""),
  spinWeight: integer("spin_weight").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const spinEntries = pgTable(
  "spin_entries",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    spinDate: text("spin_date").notNull(),
    couponId: integer("coupon_id").references(() => coupons.id, { onDelete: "set null" }),
    couponCode: text("coupon_code"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("spin_user_day_idx").on(t.userId, t.spinDate)],
);

export type OrderItem = {
  productId: number;
  variantId: number;
  slug: string;
  name: string;
  label: string;
  image: string;
  price: number;
  quantity: number;
  sku: string;
};

export type StatusEvent = { status: string; at: string; note?: string };

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    orderNumber: text("order_number").notNull().unique(),
    userId: text("user_id"),
    email: text("email").notNull(),
    customerName: text("customer_name").notNull(),
    phone: text("phone").notNull(),
    addressLine1: text("address_line1").notNull(),
    addressLine2: text("address_line2").notNull().default(""),
    landmark: text("landmark").notNull().default(""),
    city: text("city").notNull(),
    state: text("state").notNull(),
    pincode: text("pincode").notNull(),
    items: jsonb("items").$type<OrderItem[]>().notNull(),
    subtotal: integer("subtotal").notNull(),
    discount: integer("discount").notNull().default(0),
    shippingFee: integer("shipping_fee").notNull().default(0),
    codFee: integer("cod_fee").notNull().default(0),
    total: integer("total").notNull(),
    couponCode: text("coupon_code"),
    paymentMethod: paymentMethodEnum("payment_method").notNull().default("cod"),
    paymentStatus: paymentStatusEnum("payment_status").notNull().default("pending"),
    status: orderStatusEnum("status").notNull().default("pending"),
    trackingNumber: text("tracking_number").notNull().default(""),
    courier: text("courier").notNull().default(""),
    notes: text("notes").notNull().default(""),
    statusHistory: jsonb("status_history").$type<StatusEvent[]>().notNull().default([]),
    /** Razorpay order (order_…) created for online payment; set only for paymentMethod "online". */
    razorpayOrderId: text("razorpay_order_id").unique(),
    /** Razorpay payment (pay_…) that paid this order, stored once its signature is verified. */
    razorpayPaymentId: text("razorpay_payment_id"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("orders_user_idx").on(t.userId),
    index("orders_email_idx").on(t.email),
    index("orders_status_idx").on(t.status),
    // Date-range reports and "recent orders" lists filter/sort on created_at.
    index("orders_created_idx").on(t.createdAt),
  ],
);

export type ReturnItem = {
  productId: number;
  variantId: number;
  name: string;
  label: string;
  sku: string;
  image: string;
  price: number;
  quantity: number;
};

export const returns = pgTable(
  "returns",
  {
    id: serial("id").primaryKey(),
    returnNumber: text("return_number").notNull().unique(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    orderNumber: text("order_number").notNull(),
    userId: text("user_id"),
    email: text("email").notNull(),
    customerName: text("customer_name").notNull(),
    reason: returnReasonEnum("reason").notNull().default("wrong_product"),
    items: jsonb("items").$type<ReturnItem[]>().notNull(),
    description: text("description").notNull(),
    photoUrls: jsonb("photo_urls").$type<string[]>().notNull().default([]),
    status: returnStatusEnum("status").notNull().default("requested"),
    resolution: text("resolution").notNull().default(""),
    adminNote: text("admin_note").notNull().default(""),
    statusHistory: jsonb("status_history").$type<StatusEvent[]>().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("returns_order_idx").on(t.orderId), index("returns_status_idx").on(t.status), index("returns_email_idx").on(t.email)],
);

export const stockAdjustments = pgTable(
  "stock_adjustments",
  {
    id: serial("id").primaryKey(),
    // set null (not cascade) so history survives a deleted variant; sku/name are snapshotted.
    variantId: integer("variant_id").references(() => productVariants.id, { onDelete: "set null" }),
    productId: integer("product_id"),
    sku: text("sku").notNull(),
    productName: text("product_name").notNull(),
    label: text("label").notNull(),
    delta: integer("delta").notNull(),
    stockBefore: integer("stock_before").notNull(),
    stockAfter: integer("stock_after").notNull(),
    reason: stockReasonEnum("reason").notNull(),
    note: text("note").notNull().default(""),
    actor: text("actor").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("stock_adj_variant_idx").on(t.variantId, t.createdAt), index("stock_adj_created_idx").on(t.createdAt)],
);

export type StoreSettingsData = {
  heroVideoUrl: string;
  heroImageUrl: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  announcements: string[];
  freeShippingThreshold: number;
  shippingFee: number;
  codEnabled: boolean;
  codFee: number;
  whatsappNumber: string;
  supportEmail: string;
  supportPhone: string;
  instagramUrl: string;
  /** Business profile (Admin → Profile). Optional so older rows stay valid. */
  business?: BusinessProfile;
};

export type PostalAddress = { line1: string; line2: string; city: string; state: string; pincode: string };

export type BusinessProfile = {
  brandName: string;
  legalName: string;
  tagline: string;
  ownerName: string;
  contactPerson: string;
  supportEmail: string;
  ordersEmail: string;
  phone: string;
  whatsapp: string;
  gstin: string;
  fssai: string;
  registeredAddress: PostalAddress;
  pickupSameAsRegistered: boolean;
  pickupAddress: PostalAddress;
  operatingHours: string;
  websiteUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  youtubeUrl: string;
  xUrl: string;
  amazonUrl: string;
  flipkartUrl: string;
  googleBusinessUrl: string;
  /** Public "leave a review" link shown on the homepage. */
  googleReviewUrl?: string;
  /** Google Places "ChIJ…" id used to sync reviews (falls back to GOOGLE_PLACE_ID). */
  googlePlaceId?: string;
};

export const storeSettings = pgTable("store_settings", {
  id: integer("id").primaryKey().default(1),
  data: jsonb("data").$type<StoreSettingsData>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const newsletterSubscribers = pgTable("newsletter_subscribers", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const categoriesRelations = relations(categories, ({ many }) => ({ products: many(products) }));
export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  variants: many(productVariants),
  reviews: many(reviews),
}));
export const variantsRelations = relations(productVariants, ({ one }) => ({
  product: one(products, { fields: [productVariants.productId], references: [products.id] }),
}));
export const returnsRelations = relations(returns, ({ one }) => ({
  order: one(orders, { fields: [returns.orderId], references: [orders.id] }),
}));
export const reviewsRelations = relations(reviews, ({ one }) => ({
  product: one(products, { fields: [reviews.productId], references: [products.id] }),
}));

export type Category = typeof categories.$inferSelect;
export type ProductRow = typeof products.$inferSelect;
export type Variant = typeof productVariants.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Recipe = typeof recipes.$inferSelect;
export type Coupon = typeof coupons.$inferSelect;
export type ReturnRequest = typeof returns.$inferSelect;
export type ReturnStatus = (typeof returnStatusEnum.enumValues)[number];
export type StockAdjustment = typeof stockAdjustments.$inferSelect;
export type StockReason = (typeof stockReasonEnum.enumValues)[number];
export type Order = typeof orders.$inferSelect;
export type OrderStatus = (typeof orderStatusEnum.enumValues)[number];
export type Product = ProductRow & { variants: Variant[]; category: Category | null };
