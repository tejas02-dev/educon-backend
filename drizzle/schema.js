import { int, mysqlTable, serial, text, varchar, decimal, timestamp, mysqlEnum } from 'drizzle-orm/mysql-core';

export const registrationTable = mysqlTable('registration_table', {
  id: int("id").primaryKey().autoincrement(), // unique identifier

  fullName: varchar("full_name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  phoneNumber: varchar("phone_number", { length: 20 }).notNull(),
  alternatePhone: varchar("alternate_phone", { length: 20 }),

  instituteName: varchar("institute_name", { length: 255 }),
  designation: varchar("designation",{length:255}),

  subjects: text("subjects"), // you can store as JSON or comma-separated

  address: text("address"),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 100 }),
  pincode: varchar("pincode", { length: 20 }),
  ip: varchar("ip",{length:45}),
  userAgent: text("user_agent"),
  status: mysqlEnum("status", ["pending", "paid", "cancelled"])
    .default("pending")
    .notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").onUpdateNow(),   
});

export const payments = mysqlTable("payments", {
  id: int("id").primaryKey().autoincrement(),

  // Foreign key → which user/registration made the payment
  registrationTableId: int("register_form_id")
    .notNull()
    .references(() => registrationTable.id, { onDelete: "cascade" }),

  // Razorpay details
  razorpayOrderId: varchar("razorpay_order_id", { length: 191 }).notNull(),
  razorpayPaymentId: varchar("razorpay_payment_id", { length: 191 }),
  razorpaySignature: varchar("razorpay_signature", { length: 500 }),

  // Payment info
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(), // e.g. 9999.99
  currency: varchar("currency", { length: 10 }).default("INR").notNull(),
  status: mysqlEnum("status", ["created", "paid", "failed", "refunded", "abandoned"]).default("created").notNull(),

  // Tracking timestamps
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").onUpdateNow(),
});

export const nominations = mysqlTable("nominations",{
  id: int("id").primaryKey().autoincrement(),
  fullName: varchar("full_name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  phoneNumber: varchar("phone_number", { length: 20 }).notNull(),
  instituteName: varchar("institute_name", { length: 255 }),
  designation: varchar("designation",{length:255}).notNull(),
  address: text("address").notNull(),
  opinion: text("opinion").notNull(),
  experience: int().notNull(),
  awardCategory: text("award_category"),
  profilePdfLink: varchar("profile_link",{length:255}).notNull(),
  ip: varchar("ip",{length:45}),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").onUpdateNow(),   
});