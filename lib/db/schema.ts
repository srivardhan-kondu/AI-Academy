/** Data model: accounts, sessions and seat bookings (Drizzle ORM on Neon PostgreSQL). */
import { pgTable, text, integer, timestamp, uniqueIndex, index } from "drizzle-orm/pg-core";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const createdAt = () => ts("created_at").notNull().defaultNow();
const updatedAt = () =>
  ts("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdateFn(() => new Date());

export type BookingStatus = "created" | "paid" | "refunded";
export type Role = "student" | "editor" | "admin";

/* ------------------------------------------------------------------ */
/* Identity                                                            */
/* ------------------------------------------------------------------ */

export const users = pgTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  /** Null for accounts that only sign in with Google. */
  passwordHash: text("password_hash"),
  /** Set when an identity provider (Google) has confirmed the email address. */
  emailVerifiedAt: ts("email_verified_at"),
  role: text("role").$type<Role>().notNull().default("student"),
  createdAt: createdAt(),
});

/** External identities (e.g. Google) linked to a user. */
export const oauthAccounts = pgTable(
  "oauth_accounts",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider").$type<"google">().notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("oauth_provider_account_unique").on(t.provider, t.providerAccountId), index("oauth_user_idx").on(t.userId)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(), // SHA-256 of the session token
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: ts("expires_at").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const userProfiles = pgTable("user_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/* ------------------------------------------------------------------ */
/* Seat bookings                                                       */
/* ------------------------------------------------------------------ */

/**
 * One row per student. The row (and its payment link) is reused when a student
 * retries, so the same student can never pay twice.
 */
export const bookings = pgTable(
  "bookings",
  {
    id: id(),
    /** Kept as a payment record (with no user) if the student deletes their account. */
    userId: text("user_id")
      .unique()
      .references(() => users.id, { onDelete: "set null" }),
    fullName: text("full_name").notNull(),
    mobile: text("mobile").notNull(),
    email: text("email").notNull(),
    college: text("college").notNull(),
    yearOfStudy: text("year_of_study").notNull(),
    amountPaise: integer("amount_paise").notNull(),
    status: text("status").$type<BookingStatus>().notNull().default("created"),
    /** PayU invoice number and transaction ID. The columns keep their first names, from Razorpay. */
    paymentLinkId: text("razorpay_order_id").unique(),
    paymentId: text("razorpay_payment_id").unique(),
    /** An unpaid booking counts towards the batch limit until this time. */
    heldUntil: ts("held_until").notNull(),
    paidAt: ts("paid_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("bookings_status_idx").on(t.status)],
);
