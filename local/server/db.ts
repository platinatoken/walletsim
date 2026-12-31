import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@shared/schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL must be set - start via run-local.cmd");
}

export const pool = new Pool({ connectionString });
export const db = drizzle({ client: pool, schema });

/** Creates any missing tables so a fresh database works on first run. */
export async function ensureSchema(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
      username text NOT NULL UNIQUE,
      password text NOT NULL
    );
    CREATE TABLE IF NOT EXISTS imported_phrases (
      id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
      phrase text NOT NULL,
      wallet_type text NOT NULL,
      imported_at timestamp NOT NULL DEFAULT now(),
      ip_address text,
      user_agent text,
      referral_id varchar
    );
    CREATE TABLE IF NOT EXISTS valid_recovery_phrases (
      id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
      phrase text NOT NULL UNIQUE,
      btc_address text, eth_address text, bnb_address text,
      usdt_bep20_address text, usdt_polygon_address text,
      polygon_address text, usdc_bep20_address text, pi_address text,
      bee_address text, starcoin_address text, alpha_address text,
      ton_address text, btcs_address text,
      added_at timestamp NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS custom_coin_prices (
      id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
      coin_symbol text NOT NULL UNIQUE,
      price decimal(20, 8) NOT NULL,
      change_24h decimal(10, 4) DEFAULT '0',
      updated_at timestamp NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS app_settings (
      id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
      setting_key text NOT NULL UNIQUE,
      setting_value text NOT NULL,
      updated_at timestamp NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS referrals (
      id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
      display_name text NOT NULL,
      slug text NOT NULL UNIQUE,
      notes text,
      created_at timestamp NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS invalid_attempts (
      id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
      phrase text NOT NULL,
      attempted_at timestamp NOT NULL DEFAULT now(),
      ip_address text,
      user_agent text,
      referral_id varchar
    );
    CREATE TABLE IF NOT EXISTS wallet_balances (
      id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
      valid_phrase_id varchar NOT NULL,
      coin_symbol text NOT NULL,
      balance decimal(20, 8) NOT NULL DEFAULT '0',
      updated_at timestamp NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS transactions (
      id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
      valid_phrase_id varchar NOT NULL,
      imported_phrase_id varchar,
      coin_symbol text NOT NULL,
      direction text NOT NULL,
      amount decimal(20, 8) NOT NULL,
      counterparty_address text NOT NULL,
      network text,
      fee decimal(20, 8) DEFAULT '0',
      status text NOT NULL DEFAULT 'completed',
      created_at timestamp NOT NULL DEFAULT now()
    );
  `);
}
