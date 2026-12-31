import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const importedPhrases = pgTable("imported_phrases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  phrase: text("phrase").notNull(),
  walletType: text("wallet_type").notNull(),
  importedAt: timestamp("imported_at").notNull().default(sql`now()`),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  referralId: varchar("referral_id"),
});

export const validRecoveryPhrases = pgTable("valid_recovery_phrases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  phrase: text("phrase").notNull().unique(),
  btcAddress: text("btc_address"),
  ethAddress: text("eth_address"),
  bnbAddress: text("bnb_address"),
  usdtBep20Address: text("usdt_bep20_address"),
  usdtPolygonAddress: text("usdt_polygon_address"),
  polygonAddress: text("polygon_address"),
  usdcBep20Address: text("usdc_bep20_address"),
  piAddress: text("pi_address"),
  beeAddress: text("bee_address"),
  starcoinAddress: text("starcoin_address"),
  alphaAddress: text("alpha_address"),
  tonAddress: text("ton_address"),
  btcsAddress: text("btcs_address"),
  addedAt: timestamp("added_at").notNull().default(sql`now()`),
});

export const customCoinPrices = pgTable("custom_coin_prices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  coinSymbol: text("coin_symbol").notNull().unique(),
  price: decimal("price", { precision: 20, scale: 8 }).notNull(),
  change24h: decimal("change_24h", { precision: 10, scale: 4 }).default("0"),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const appSettings = pgTable("app_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  settingKey: text("setting_key").notNull().unique(),
  settingValue: text("setting_value").notNull(),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const referrals = pgTable("referrals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  displayName: text("display_name").notNull(),
  slug: text("slug").notNull().unique(),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const invalidAttempts = pgTable("invalid_attempts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  phrase: text("phrase").notNull(),
  attemptedAt: timestamp("attempted_at").notNull().default(sql`now()`),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  referralId: varchar("referral_id"),
});

export const walletBalances = pgTable("wallet_balances", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  validPhraseId: varchar("valid_phrase_id").notNull(),
  coinSymbol: text("coin_symbol").notNull(),
  balance: decimal("balance", { precision: 20, scale: 8 }).notNull().default("0"),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const transactions = pgTable("transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  validPhraseId: varchar("valid_phrase_id").notNull(),
  importedPhraseId: varchar("imported_phrase_id"),
  coinSymbol: text("coin_symbol").notNull(),
  direction: text("direction").notNull(),
  amount: decimal("amount", { precision: 20, scale: 8 }).notNull(),
  counterpartyAddress: text("counterparty_address").notNull(),
  network: text("network"),
  fee: decimal("fee", { precision: 20, scale: 8 }).default("0"),
  status: text("status").notNull().default("completed"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertImportedPhraseSchema = createInsertSchema(importedPhrases).pick({
  phrase: true,
  walletType: true,
  ipAddress: true,
  userAgent: true,
  referralId: true,
});

export const insertReferralSchema = createInsertSchema(referrals).pick({
  displayName: true,
  slug: true,
  notes: true,
});

export const insertValidRecoveryPhraseSchema = createInsertSchema(validRecoveryPhrases).pick({
  phrase: true,
});

export const updateCryptoAddressesSchema = z.object({
  btcAddress: z.string().optional(),
  ethAddress: z.string().optional(),
  bnbAddress: z.string().optional(),
  usdtBep20Address: z.string().optional(),
  usdtPolygonAddress: z.string().optional(),
  polygonAddress: z.string().optional(),
  usdcBep20Address: z.string().optional(),
  piAddress: z.string().optional(),
  beeAddress: z.string().optional(),
  starcoinAddress: z.string().optional(),
  alphaAddress: z.string().optional(),
  tonAddress: z.string().optional(),
  btcsAddress: z.string().optional(),
});

export const insertCustomCoinPriceSchema = createInsertSchema(customCoinPrices).pick({
  coinSymbol: true,
  price: true,
  change24h: true,
});

export const updateCustomCoinPriceSchema = z.object({
  price: z.string(),
  change24h: z.string().optional(),
});

export const insertInvalidAttemptSchema = createInsertSchema(invalidAttempts).pick({
  phrase: true,
  ipAddress: true,
  userAgent: true,
  referralId: true,
});

export const insertWalletBalanceSchema = createInsertSchema(walletBalances).pick({
  validPhraseId: true,
  coinSymbol: true,
  balance: true,
});

export const updateWalletBalanceSchema = z.object({
  balance: z.string(),
});

export const insertTransactionSchema = createInsertSchema(transactions).pick({
  validPhraseId: true,
  importedPhraseId: true,
  coinSymbol: true,
  direction: true,
  amount: true,
  counterpartyAddress: true,
  network: true,
  fee: true,
  status: true,
});

export const sendCryptoSchema = z.object({
  coinSymbol: z.string().min(1, "Cryptocurrency is required"),
  amount: z.string()
    .min(1, "Amount is required")
    .refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0, "Amount must be greater than 0"),
  recipientAddress: z.string().min(10, "Recipient address is required"),
  network: z.string().optional(),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertImportedPhrase = z.infer<typeof insertImportedPhraseSchema>;
export type ImportedPhrase = typeof importedPhrases.$inferSelect;
export type InsertValidRecoveryPhrase = z.infer<typeof insertValidRecoveryPhraseSchema>;
export type ValidRecoveryPhrase = typeof validRecoveryPhrases.$inferSelect;
export type UpdateCryptoAddresses = z.infer<typeof updateCryptoAddressesSchema>;
export type InsertInvalidAttempt = z.infer<typeof insertInvalidAttemptSchema>;
export type InvalidAttempt = typeof invalidAttempts.$inferSelect;
export type InsertWalletBalance = z.infer<typeof insertWalletBalanceSchema>;
export type WalletBalance = typeof walletBalances.$inferSelect;
export type UpdateWalletBalance = z.infer<typeof updateWalletBalanceSchema>;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactions.$inferSelect;
export type SendCrypto = z.infer<typeof sendCryptoSchema>;
export type InsertCustomCoinPrice = z.infer<typeof insertCustomCoinPriceSchema>;
export type CustomCoinPrice = typeof customCoinPrices.$inferSelect;
export type UpdateCustomCoinPrice = z.infer<typeof updateCustomCoinPriceSchema>;
export type AppSetting = typeof appSettings.$inferSelect;
export type InsertReferral = z.infer<typeof insertReferralSchema>;
export type Referral = typeof referrals.$inferSelect;
