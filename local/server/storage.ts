import { 
  type User, 
  type InsertUser, 
  type ImportedPhrase, 
  type InsertImportedPhrase,
  type ValidRecoveryPhrase,
  type InsertValidRecoveryPhrase,
  type UpdateCryptoAddresses,
  type InvalidAttempt,
  type InsertInvalidAttempt,
  type WalletBalance,
  type InsertWalletBalance,
  type UpdateWalletBalance,
  type Transaction,
  type InsertTransaction,
  type SendCrypto,
  type CustomCoinPrice,
  type InsertCustomCoinPrice,
  type UpdateCustomCoinPrice,
  type AppSetting,
  type Referral,
  type InsertReferral,
  users,
  importedPhrases,
  validRecoveryPhrases,
  invalidAttempts,
  walletBalances,
  transactions,
  customCoinPrices,
  appSettings,
  referrals
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc } from "drizzle-orm";

// Storage interface - blueprint:javascript_database
export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  storeImportedPhrase(phrase: InsertImportedPhrase): Promise<ImportedPhrase>;
  getAllImportedPhrases(): Promise<ImportedPhrase[]>;
  deleteImportedPhrase(id: string): Promise<boolean>;
  
  // Valid recovery phrases
  addValidRecoveryPhrase(phrase: InsertValidRecoveryPhrase): Promise<ValidRecoveryPhrase>;
  getAllValidRecoveryPhrases(): Promise<ValidRecoveryPhrase[]>;
  deleteValidRecoveryPhrase(id: string): Promise<boolean>;
  validateRecoveryPhrase(phrase: string): Promise<boolean>;
  updateCryptoAddresses(validPhraseId: string, addresses: UpdateCryptoAddresses): Promise<ValidRecoveryPhrase>;
  
  // Invalid attempts
  storeInvalidAttempt(attempt: InsertInvalidAttempt): Promise<InvalidAttempt>;
  getAllInvalidAttempts(): Promise<InvalidAttempt[]>;
  deleteInvalidAttempt(id: string): Promise<boolean>;
  
  // Wallet balances (linked to valid phrases)
  getWalletBalances(validPhraseId: string): Promise<WalletBalance[]>;
  updateWalletBalance(validPhraseId: string, coinSymbol: string, balance: string): Promise<WalletBalance>;
  updateWalletBalanceWithTransaction(validPhraseId: string, coinSymbol: string, balance: string, fromAddress: string): Promise<{ balance: WalletBalance; transaction: Transaction }>;
  getTotalBalance(validPhraseId: string): Promise<string>;
  getValidPhraseByText(phrase: string): Promise<ValidRecoveryPhrase | undefined>;
  
  // Transactions
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  listTransactionsByPhrase(validPhraseId: string): Promise<Transaction[]>;
  sendCrypto(validPhraseId: string, importedPhraseId: string | null, sendData: SendCrypto): Promise<{ transaction: Transaction; newBalance: WalletBalance }>;
  
  // Custom coin prices
  getAllCustomCoinPrices(): Promise<CustomCoinPrice[]>;
  getCustomCoinPrice(coinSymbol: string): Promise<CustomCoinPrice | undefined>;
  upsertCustomCoinPrice(coinSymbol: string, price: string, change24h?: string): Promise<CustomCoinPrice>;
}

// Database storage implementation - blueprint:javascript_database
export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async storeImportedPhrase(insertPhrase: InsertImportedPhrase): Promise<ImportedPhrase> {
    // Check if this phrase already exists
    const [existing] = await db
      .select()
      .from(importedPhrases)
      .where(and(
        eq(importedPhrases.phrase, insertPhrase.phrase),
        eq(importedPhrases.walletType, insertPhrase.walletType)
      ));
    
    // If it exists, return the existing entry instead of creating a duplicate
    if (existing) {
      return existing;
    }
    
    // Otherwise, create a new entry
    const [phrase] = await db
      .insert(importedPhrases)
      .values({
        ...insertPhrase,
        ipAddress: insertPhrase.ipAddress ?? null,
        userAgent: insertPhrase.userAgent ?? null
      })
      .returning();
    
    // No need to copy balances - they're linked directly to the valid phrase
    return phrase;
  }

  async getAllImportedPhrases(): Promise<ImportedPhrase[]> {
    return await db.select().from(importedPhrases).orderBy(desc(importedPhrases.importedAt));
  }

  async deleteImportedPhrase(id: string): Promise<boolean> {
    const result = await db.delete(importedPhrases).where(eq(importedPhrases.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Valid recovery phrases
  async addValidRecoveryPhrase(insertPhrase: InsertValidRecoveryPhrase): Promise<ValidRecoveryPhrase> {
    // Normalize the phrase before storing (trim and lowercase for consistent validation)
    const normalizedPhrase = insertPhrase.phrase.trim().toLowerCase();
    
    // Check for duplicates before inserting
    const [existing] = await db
      .select()
      .from(validRecoveryPhrases)
      .where(eq(validRecoveryPhrases.phrase, normalizedPhrase));
    
    if (existing) {
      throw new Error("DUPLICATE_PHRASE");
    }
    
    const [phrase] = await db
      .insert(validRecoveryPhrases)
      .values({ phrase: normalizedPhrase })
      .returning();
    return phrase;
  }

  async getAllValidRecoveryPhrases(): Promise<ValidRecoveryPhrase[]> {
    return await db.select().from(validRecoveryPhrases).orderBy(desc(validRecoveryPhrases.addedAt));
  }

  async deleteValidRecoveryPhrase(id: string): Promise<boolean> {
    const result = await db.delete(validRecoveryPhrases).where(eq(validRecoveryPhrases.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async validateRecoveryPhrase(phrase: string): Promise<boolean> {
    // Normalize the phrase (trim and lowercase for comparison)
    const normalizedPhrase = phrase.trim().toLowerCase();
    
    // Check if phrase exists in valid recovery phrases
    const [validPhrase] = await db
      .select()
      .from(validRecoveryPhrases)
      .where(eq(validRecoveryPhrases.phrase, normalizedPhrase));
    
    return !!validPhrase;
  }

  async updateCryptoAddresses(validPhraseId: string, addresses: UpdateCryptoAddresses): Promise<ValidRecoveryPhrase> {
    const updateData: any = {};
    if (addresses.btcAddress !== undefined) updateData.btcAddress = addresses.btcAddress;
    if (addresses.ethAddress !== undefined) updateData.ethAddress = addresses.ethAddress;
    if (addresses.bnbAddress !== undefined) updateData.bnbAddress = addresses.bnbAddress;
    if (addresses.usdtBep20Address !== undefined) updateData.usdtBep20Address = addresses.usdtBep20Address;
    if (addresses.usdtPolygonAddress !== undefined) updateData.usdtPolygonAddress = addresses.usdtPolygonAddress;
    if (addresses.polygonAddress !== undefined) updateData.polygonAddress = addresses.polygonAddress;
    if (addresses.usdcBep20Address !== undefined) updateData.usdcBep20Address = addresses.usdcBep20Address;
    if (addresses.piAddress !== undefined) updateData.piAddress = addresses.piAddress;
    if (addresses.beeAddress !== undefined) updateData.beeAddress = addresses.beeAddress;
    if (addresses.starcoinAddress !== undefined) updateData.starcoinAddress = addresses.starcoinAddress;
    if (addresses.alphaAddress !== undefined) updateData.alphaAddress = addresses.alphaAddress;
    if (addresses.tonAddress !== undefined) updateData.tonAddress = addresses.tonAddress;
    if (addresses.btcsAddress !== undefined) updateData.btcsAddress = addresses.btcsAddress;

    const [updated] = await db
      .update(validRecoveryPhrases)
      .set(updateData)
      .where(eq(validRecoveryPhrases.id, validPhraseId))
      .returning();
    
    return updated;
  }

  // Invalid attempts
  async storeInvalidAttempt(insertAttempt: InsertInvalidAttempt): Promise<InvalidAttempt> {
    const [attempt] = await db
      .insert(invalidAttempts)
      .values({
        ...insertAttempt,
        ipAddress: insertAttempt.ipAddress ?? null,
        userAgent: insertAttempt.userAgent ?? null
      })
      .returning();
    return attempt;
  }

  async getAllInvalidAttempts(): Promise<InvalidAttempt[]> {
    return await db.select().from(invalidAttempts).orderBy(desc(invalidAttempts.attemptedAt));
  }

  async deleteInvalidAttempt(id: string): Promise<boolean> {
    const result = await db.delete(invalidAttempts).where(eq(invalidAttempts.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Wallet balances (linked to valid phrases)
  async getWalletBalances(validPhraseId: string): Promise<WalletBalance[]> {
    return await db
      .select()
      .from(walletBalances)
      .where(eq(walletBalances.validPhraseId, validPhraseId))
      .orderBy(desc(walletBalances.updatedAt));
  }

  async updateWalletBalance(validPhraseId: string, coinSymbol: string, balance: string): Promise<WalletBalance> {
    // Find existing balance for this phrase and coin
    const [existingBalance] = await db
      .select()
      .from(walletBalances)
      .where(
        and(
          eq(walletBalances.validPhraseId, validPhraseId),
          eq(walletBalances.coinSymbol, coinSymbol)
        )
      );

    if (existingBalance) {
      // Update existing balance
      const [updated] = await db
        .update(walletBalances)
        .set({ balance, updatedAt: new Date() })
        .where(eq(walletBalances.id, existingBalance.id))
        .returning();
      return updated;
    } else {
      // Create new balance record
      const [newBalance] = await db
        .insert(walletBalances)
        .values({
          validPhraseId,
          coinSymbol,
          balance
        })
        .returning();
      return newBalance;
    }
  }

  async updateWalletBalanceWithTransaction(
    validPhraseId: string, 
    coinSymbol: string, 
    newBalance: string,
    fromAddress: string,
    transactionDate?: string
  ): Promise<{ balance: WalletBalance; transaction: Transaction }> {
    // Get current balance
    const [existingBalance] = await db
      .select()
      .from(walletBalances)
      .where(
        and(
          eq(walletBalances.validPhraseId, validPhraseId),
          eq(walletBalances.coinSymbol, coinSymbol)
        )
      );

    const oldBalance = existingBalance ? parseFloat(existingBalance.balance) : 0;
    const newBalanceNum = parseFloat(newBalance);
    const receivedAmount = newBalanceNum - oldBalance;

    // Update or create balance
    const updatedBalance = await this.updateWalletBalance(validPhraseId, coinSymbol, newBalance);

    // Create receive transaction only if amount increased
    if (receivedAmount > 0) {
      const transaction = await this.createTransactionWithDate({
        validPhraseId,
        importedPhraseId: null,
        coinSymbol,
        direction: "receive",
        amount: receivedAmount.toFixed(8),
        counterpartyAddress: fromAddress,
        network: null,
        fee: "0",
        status: "completed"
      }, transactionDate);

      return { balance: updatedBalance, transaction };
    }

    // If no amount increased (or decreased), don't create a transaction
    // Just return a placeholder transaction
    const placeholderTransaction: Transaction = {
      id: "placeholder",
      validPhraseId,
      importedPhraseId: null,
      coinSymbol,
      direction: "receive",
      amount: "0",
      counterpartyAddress: fromAddress,
      network: null,
      fee: "0",
      status: "completed",
      createdAt: new Date()
    };

    return { balance: updatedBalance, transaction: placeholderTransaction };
  }

  async getTotalBalance(validPhraseId: string): Promise<string> {
    const balances = await this.getWalletBalances(validPhraseId);
    // For now, just sum all balances (in real app, would convert to USD first)
    const total = balances.reduce((sum, b) => sum + parseFloat(b.balance || "0"), 0);
    return total.toFixed(2);
  }

  async getValidPhraseByText(phrase: string): Promise<ValidRecoveryPhrase | undefined> {
    const normalizedPhrase = phrase.trim().toLowerCase();
    const [validPhrase] = await db
      .select()
      .from(validRecoveryPhrases)
      .where(eq(validRecoveryPhrases.phrase, normalizedPhrase));
    return validPhrase || undefined;
  }

  // Transactions
  async createTransaction(insertTransaction: InsertTransaction): Promise<Transaction> {
    const [transaction] = await db
      .insert(transactions)
      .values({
        ...insertTransaction,
        importedPhraseId: insertTransaction.importedPhraseId ?? null,
        network: insertTransaction.network ?? null,
        fee: insertTransaction.fee ?? "0",
        status: insertTransaction.status ?? "completed"
      })
      .returning();
    return transaction;
  }

  async createTransactionWithDate(insertTransaction: InsertTransaction, customDate?: string): Promise<Transaction> {
    const values: any = {
      ...insertTransaction,
      importedPhraseId: insertTransaction.importedPhraseId ?? null,
      network: insertTransaction.network ?? null,
      fee: insertTransaction.fee ?? "0",
      status: insertTransaction.status ?? "completed"
    };
    
    // Only set createdAt if customDate is provided, otherwise let DB use default
    if (customDate) {
      values.createdAt = new Date(customDate);
    }
    
    const [transaction] = await db
      .insert(transactions)
      .values(values)
      .returning();
    return transaction;
  }

  async listTransactionsByPhrase(validPhraseId: string): Promise<Transaction[]> {
    return await db
      .select()
      .from(transactions)
      .where(eq(transactions.validPhraseId, validPhraseId))
      .orderBy(desc(transactions.createdAt));
  }

  async sendCrypto(
    validPhraseId: string, 
    importedPhraseId: string | null, 
    sendData: SendCrypto
  ): Promise<{ transaction: Transaction; newBalance: WalletBalance }> {
    // Get current balance
    const [currentBalance] = await db
      .select()
      .from(walletBalances)
      .where(
        and(
          eq(walletBalances.validPhraseId, validPhraseId),
          eq(walletBalances.coinSymbol, sendData.coinSymbol)
        )
      );

    // Handle case where no balance exists for this coin
    if (!currentBalance) {
      throw new Error("INSUFFICIENT_FUNDS");
    }

    // Check if balance is sufficient
    const current = parseFloat(currentBalance.balance);
    const amount = parseFloat(sendData.amount);

    if (current < amount) {
      throw new Error("INSUFFICIENT_FUNDS");
    }

    // Calculate new balance
    const newBalanceValue = (current - amount).toFixed(8);

    // Update balance atomically
    const [updatedBalance] = await db
      .update(walletBalances)
      .set({ 
        balance: newBalanceValue,
        updatedAt: new Date()
      })
      .where(
        and(
          eq(walletBalances.id, currentBalance.id),
          // Only update if balance hasn't changed (optimistic locking)
          eq(walletBalances.balance, currentBalance.balance)
        )
      )
      .returning();

    // If update failed (balance changed), it means concurrent transaction occurred
    if (!updatedBalance) {
      throw new Error("TRANSACTION_CONFLICT");
    }

    // Calculate network fee based on coin and network
    let networkFee = "0";
    const coinSymbol = sendData.coinSymbol.toUpperCase();
    const network = sendData.network?.toLowerCase() || "";
    
    // Determine fee based on coin type and network
    if (coinSymbol === "USDT" && network.includes("bep20")) {
      networkFee = "0.00026"; // $0.2 worth of BNB
    } else if (coinSymbol === "USDT" && network.includes("polygon")) {
      networkFee = "0.06"; // $0.03 worth of POL
    }

    // Create transaction record
    const transaction = await this.createTransaction({
      validPhraseId,
      importedPhraseId,
      coinSymbol: sendData.coinSymbol,
      direction: "send",
      amount: sendData.amount,
      counterpartyAddress: sendData.recipientAddress,
      network: sendData.network ?? null,
      fee: networkFee,
      status: "completed"
    });

    return { transaction, newBalance: updatedBalance };
  }

  // Swap coins function
  async swapCoins(
    validPhraseId: string,
    fromCoin: string,
    toCoin: string,
    fromAmount: string,
    toAmount: string
  ): Promise<{ fromBalance: WalletBalance; toBalance: WalletBalance }> {
    // Get current balance for fromCoin
    const [fromBalance] = await db
      .select()
      .from(walletBalances)
      .where(
        and(
          eq(walletBalances.validPhraseId, validPhraseId),
          eq(walletBalances.coinSymbol, fromCoin)
        )
      );

    // Check if balance exists and is sufficient
    const currentFromBalance = fromBalance ? parseFloat(fromBalance.balance) : 0;
    const amountToSwap = parseFloat(fromAmount);

    if (currentFromBalance < amountToSwap) {
      throw new Error("INSUFFICIENT_FUNDS");
    }

    // Calculate new from balance
    const newFromBalanceValue = (currentFromBalance - amountToSwap).toFixed(8);

    // Update or create fromCoin balance
    let updatedFromBalance: WalletBalance;
    if (fromBalance) {
      const [updated] = await db
        .update(walletBalances)
        .set({ 
          balance: newFromBalanceValue,
          updatedAt: new Date()
        })
        .where(eq(walletBalances.id, fromBalance.id))
        .returning();
      updatedFromBalance = updated;
    } else {
      throw new Error("INSUFFICIENT_FUNDS");
    }

    // Get current balance for toCoin
    const [toBalance] = await db
      .select()
      .from(walletBalances)
      .where(
        and(
          eq(walletBalances.validPhraseId, validPhraseId),
          eq(walletBalances.coinSymbol, toCoin)
        )
      );

    // Calculate new to balance
    const currentToBalance = toBalance ? parseFloat(toBalance.balance) : 0;
    const amountToReceive = parseFloat(toAmount);
    const newToBalanceValue = (currentToBalance + amountToReceive).toFixed(8);

    // Update or create toCoin balance
    let updatedToBalance: WalletBalance;
    if (toBalance) {
      const [updated] = await db
        .update(walletBalances)
        .set({ 
          balance: newToBalanceValue,
          updatedAt: new Date()
        })
        .where(eq(walletBalances.id, toBalance.id))
        .returning();
      updatedToBalance = updated;
    } else {
      const [created] = await db
        .insert(walletBalances)
        .values({
          validPhraseId,
          coinSymbol: toCoin,
          balance: newToBalanceValue
        })
        .returning();
      updatedToBalance = created;
    }

    // Create transaction records for both coins
    await this.createTransaction({
      validPhraseId,
      importedPhraseId: null,
      coinSymbol: fromCoin,
      direction: "send",
      amount: fromAmount,
      counterpartyAddress: `Swap to ${toCoin}`,
      network: null,
      fee: "0",
      status: "completed"
    });

    await this.createTransaction({
      validPhraseId,
      importedPhraseId: null,
      coinSymbol: toCoin,
      direction: "receive",
      amount: toAmount,
      counterpartyAddress: `Swap from ${fromCoin}`,
      network: null,
      fee: "0",
      status: "completed"
    });

    return { fromBalance: updatedFromBalance, toBalance: updatedToBalance };
  }

  // Custom coin prices
  async getAllCustomCoinPrices(): Promise<CustomCoinPrice[]> {
    return await db.select().from(customCoinPrices);
  }

  async getCustomCoinPrice(coinSymbol: string): Promise<CustomCoinPrice | undefined> {
    const [price] = await db
      .select()
      .from(customCoinPrices)
      .where(eq(customCoinPrices.coinSymbol, coinSymbol));
    return price || undefined;
  }

  async upsertCustomCoinPrice(coinSymbol: string, price: string, change24h?: string): Promise<CustomCoinPrice> {
    const [existing] = await db
      .select()
      .from(customCoinPrices)
      .where(eq(customCoinPrices.coinSymbol, coinSymbol));

    if (existing) {
      const updateData: any = { price, updatedAt: new Date() };
      if (change24h !== undefined) updateData.change24h = change24h;
      
      const [updated] = await db
        .update(customCoinPrices)
        .set(updateData)
        .where(eq(customCoinPrices.coinSymbol, coinSymbol))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(customCoinPrices)
        .values({
          coinSymbol,
          price,
          change24h: change24h || "0"
        })
        .returning();
      return created;
    }
  }

  // Referrals
  async createReferral(referral: InsertReferral): Promise<Referral> {
    const [created] = await db
      .insert(referrals)
      .values(referral)
      .returning();
    return created;
  }

  async getAllReferrals(): Promise<Referral[]> {
    return await db.select().from(referrals).orderBy(desc(referrals.createdAt));
  }

  async getReferralBySlug(slug: string): Promise<Referral | undefined> {
    const [referral] = await db
      .select()
      .from(referrals)
      .where(eq(referrals.slug, slug));
    return referral || undefined;
  }

  async deleteReferral(id: string): Promise<boolean> {
    const result = await db.delete(referrals).where(eq(referrals.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async getReferralStats(referralId: string): Promise<{ successCount: number; invalidCount: number }> {
    const successPhrases = await db
      .select()
      .from(importedPhrases)
      .where(eq(importedPhrases.referralId, referralId));
    
    const invalidPhrases = await db
      .select()
      .from(invalidAttempts)
      .where(eq(invalidAttempts.referralId, referralId));

    return {
      successCount: successPhrases.length,
      invalidCount: invalidPhrases.length
    };
  }

  async getReferralActivity(referralId: string): Promise<{ imports: ImportedPhrase[]; invalids: InvalidAttempt[] }> {
    const imports = await db
      .select()
      .from(importedPhrases)
      .where(eq(importedPhrases.referralId, referralId))
      .orderBy(desc(importedPhrases.importedAt));
    
    const invalids = await db
      .select()
      .from(invalidAttempts)
      .where(eq(invalidAttempts.referralId, referralId))
      .orderBy(desc(invalidAttempts.attemptedAt));

    return { imports, invalids };
  }

  async deleteAllDuplicates(): Promise<{ validPhrases: number; importedPhrases: number; invalidAttempts: number }> {
    let validPhrasesDeleted = 0;
    let importedPhrasesDeleted = 0;
    let invalidAttemptsDeleted = 0;

    // Delete duplicate valid recovery phrases (keep the first one by addedAt)
    const allValidPhrases = await db.select().from(validRecoveryPhrases).orderBy(validRecoveryPhrases.addedAt);
    const seenValidPhrases = new Set<string>();
    for (const phrase of allValidPhrases) {
      const normalizedPhrase = phrase.phrase.trim().toLowerCase();
      if (seenValidPhrases.has(normalizedPhrase)) {
        await db.delete(validRecoveryPhrases).where(eq(validRecoveryPhrases.id, phrase.id));
        validPhrasesDeleted++;
      } else {
        seenValidPhrases.add(normalizedPhrase);
      }
    }

    // Delete duplicate imported phrases (keep the first one by importedAt)
    const allImportedPhrases = await db.select().from(importedPhrases).orderBy(importedPhrases.importedAt);
    const seenImportedPhrases = new Set<string>();
    for (const phrase of allImportedPhrases) {
      const key = `${phrase.phrase.trim().toLowerCase()}|${phrase.walletType}`;
      if (seenImportedPhrases.has(key)) {
        await db.delete(importedPhrases).where(eq(importedPhrases.id, phrase.id));
        importedPhrasesDeleted++;
      } else {
        seenImportedPhrases.add(key);
      }
    }

    // Delete duplicate invalid attempts (keep the first one by attemptedAt)
    const allInvalidAttempts = await db.select().from(invalidAttempts).orderBy(invalidAttempts.attemptedAt);
    const seenInvalidAttempts = new Set<string>();
    for (const attempt of allInvalidAttempts) {
      const normalizedPhrase = attempt.phrase.trim().toLowerCase();
      if (seenInvalidAttempts.has(normalizedPhrase)) {
        await db.delete(invalidAttempts).where(eq(invalidAttempts.id, attempt.id));
        invalidAttemptsDeleted++;
      } else {
        seenInvalidAttempts.add(normalizedPhrase);
      }
    }

    return {
      validPhrases: validPhrasesDeleted,
      importedPhrases: importedPhrasesDeleted,
      invalidAttempts: invalidAttemptsDeleted
    };
  }

  // App settings
  async getSetting(key: string): Promise<string | null> {
    const [setting] = await db
      .select()
      .from(appSettings)
      .where(eq(appSettings.settingKey, key));
    return setting?.settingValue || null;
  }

  async setSetting(key: string, value: string): Promise<AppSetting> {
    const [existing] = await db
      .select()
      .from(appSettings)
      .where(eq(appSettings.settingKey, key));

    if (existing) {
      const [updated] = await db
        .update(appSettings)
        .set({ settingValue: value, updatedAt: new Date() })
        .where(eq(appSettings.settingKey, key))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(appSettings)
        .values({ settingKey: key, settingValue: value })
        .returning();
      return created;
    }
  }
}

export const storage = new DatabaseStorage();
