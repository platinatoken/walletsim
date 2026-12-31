import { useState, useEffect } from "react";
import { useQuery, useMutation, QueryFunction } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Link } from "wouter";
import { ArrowLeft, Copy, AlertCircle, Trash2, Plus, CheckCircle, XCircle, DollarSign, Settings, LinkIcon, Users, Eye, Lock, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest as _apiRequest } from "@/lib/queryClient";
import type { ImportedPhrase, ValidRecoveryPhrase, InvalidAttempt, WalletBalance, Referral } from "@shared/schema";
import { formatCryptoAmount } from "@/lib/utils";

function getAdminToken(): string | null {
  return sessionStorage.getItem("adminToken");
}

function setAdminToken(token: string) {
  sessionStorage.setItem("adminToken", token);
}

function clearAdminToken() {
  sessionStorage.removeItem("adminToken");
}

async function adminFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getAdminToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {}),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  if (options.body) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401) {
    clearAdminToken();
    window.location.reload();
    throw new Error("Session expired");
  }
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
  return res;
}

async function adminApiRequest(method: string, url: string, data?: unknown): Promise<Response> {
  return adminFetch(url, {
    method,
    body: data ? JSON.stringify(data) : undefined,
  });
}

const adminQueryFn: QueryFunction = async ({ queryKey }) => {
  const res = await adminFetch(queryKey.join("/") as string);
  return (await res.json()) as any;
};

interface CryptoPrice {
  price: number;
  change24h: number;
}

interface CryptoPrices {
  [key: string]: CryptoPrice;
}

function WalletBalanceDisplay({ phraseText }: { phraseText: string }) {
  // Fetch balances by phrase text (API will find the validPhraseId)
  const { data: balances = [] } = useQuery<WalletBalance[]>({
    queryKey: [`/api/wallet-balances/by-phrase/${encodeURIComponent(phraseText)}`],
  });

  const { data: prices = {} } = useQuery<CryptoPrices>({
    queryKey: ["/api/crypto-prices"],
  });

  const totalValue = balances.reduce((sum, b) => {
    const coinBalance = parseFloat(b.balance || "0");
    const coinPrice = prices[b.coinSymbol]?.price || 0;
    return sum + (coinBalance * coinPrice);
  }, 0);

  if (balances.length === 0) {
    return <p className="text-xs text-gray-500">No balances set</p>;
  }

  return (
    <div className="mt-3 pt-3 border-t border-gray-200">
      <div className="text-xs font-medium text-gray-700 mb-2">Current Balances:</div>
      <div className="grid grid-cols-2 gap-2">
        {balances.map((balance) => {
          const coinBalance = parseFloat(balance.balance);
          const coinPrice = prices[balance.coinSymbol]?.price || 0;
          const usdValue = coinBalance * coinPrice;
          
          return (
            <div key={balance.id} className="flex justify-between text-xs">
              <span className="text-gray-600">{balance.coinSymbol}:</span>
              <div className="text-right">
                <div className="font-mono text-gray-800">{formatCryptoAmount(balance.balance)}</div>
                <div className="text-xs text-gray-500">
                  ${usdValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {totalValue > 0 && (
        <div className="mt-2 pt-2 border-t border-gray-200 flex justify-between text-sm font-semibold">
          <span>Total Value:</span>
          <span className="text-green-600">${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>
      )}
    </div>
  );
}

function PhraseBalanceManager({ validPhraseId }: { validPhraseId: string }) {
  const [coin, setCoin] = useState("");
  const [amount, setAmount] = useState("");
  const [fromAddress, setFromAddress] = useState("");
  const [dateOption, setDateOption] = useState("today");
  const [customDate, setCustomDate] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const { data: balances = [] } = useQuery<WalletBalance[]>({
    queryKey: [`/api/wallet-balances/${validPhraseId}`],
    queryFn: adminQueryFn,
  });

  const setBalanceMutation = useMutation({
    mutationFn: async ({ coinSymbol, balance, fromAddress, transactionDate }: { coinSymbol: string; balance: string; fromAddress?: string; transactionDate?: string }) => {
      const response = await adminApiRequest("POST", `/api/wallet-balances/${validPhraseId}`, { 
        coinSymbol, 
        balance,
        fromAddress: fromAddress || "System Top-Up",
        transactionDate
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/wallet-balances/${validPhraseId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/transactions/${validPhraseId}`] });
      setCoin("");
      setAmount("");
      setFromAddress("");
      setDateOption("today");
      setCustomDate("");
      setIsOpen(false);
    },
  });

  const handleSetBalance = () => {
    if (coin && amount) {
      let transactionDate = new Date().toISOString();
      
      if (dateOption === "yesterday") {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        yesterday.setHours(12, 0, 0, 0); // Set to noon to avoid timezone issues
        transactionDate = yesterday.toISOString();
      } else if (dateOption === "custom" && customDate) {
        // Append time to ensure consistent parsing as UTC
        const dateStr = customDate.includes('T') ? customDate : `${customDate}T12:00:00`;
        transactionDate = new Date(dateStr + 'Z').toISOString(); // Force UTC
      }
      
      setBalanceMutation.mutate({ coinSymbol: coin, balance: amount, fromAddress, transactionDate });
    }
  };

  return (
    <div className="mt-3 pt-3 border-t border-green-200">
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs font-medium text-green-700">Phrase Balances:</div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline" className="h-7 text-xs" data-testid={`add-balance-${validPhraseId}`}>
              <Plus className="w-3 h-3 mr-1" />
              Add Balance
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Set Phrase Balance</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div>
                <Label>Cryptocurrency</Label>
                <Select value={coin} onValueChange={setCoin}>
                  <SelectTrigger data-testid="select-coin">
                    <SelectValue placeholder="Select coin" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BTC">Bitcoin (BTC)</SelectItem>
                    <SelectItem value="ETH">Ethereum (ETH)</SelectItem>
                    <SelectItem value="BNB">BNB (Beacon Chain)</SelectItem>
                    <SelectItem value="BNBSC">BNB Smart Chain</SelectItem>
                    <SelectItem value="USDTBEP20">USDT BEP20</SelectItem>
                    <SelectItem value="USDTPOLYGON">USDT Polygon</SelectItem>
                    <SelectItem value="POL">Polygon (POL)</SelectItem>
                    <SelectItem value="USDCBEP20">USDC BEP20</SelectItem>
                    <SelectItem value="PI">Pi (PI)</SelectItem>
                    <SelectItem value="BEE">Bee (BEE)</SelectItem>
                    <SelectItem value="STARCOIN">Starcoin (STARCOIN)</SelectItem>
                    <SelectItem value="ALPHA">Alpha (ALPHA)</SelectItem>
                    <SelectItem value="TON">Ton (TON)</SelectItem>
                    <SelectItem value="BTCS">Btcs (BTCS)</SelectItem>
                    <SelectItem value="SOL">Solana (SOL)</SelectItem>
                    <SelectItem value="USDT">Tether (USDT)</SelectItem>
                    <SelectItem value="USDC">USD Coin (USDC)</SelectItem>
                    <SelectItem value="ADA">Cardano (ADA)</SelectItem>
                    <SelectItem value="DOGE">Dogecoin (DOGE)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Amount</Label>
                <Input
                  type="number"
                  step="0.00000001"
                  placeholder="Enter amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  data-testid="input-balance-amount"
                />
              </div>
              <div>
                <Label>From Address (Optional)</Label>
                <Input
                  type="text"
                  placeholder="e.g., 0x1234... or System Top-Up"
                  value={fromAddress}
                  onChange={(e) => setFromAddress(e.target.value)}
                  data-testid="input-from-address"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Leave empty for "System Top-Up"
                </p>
              </div>
              <div>
                <Label>Transaction Date</Label>
                <Select value={dateOption} onValueChange={setDateOption}>
                  <SelectTrigger data-testid="select-date-option">
                    <SelectValue placeholder="Select date" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="today">Today</SelectItem>
                    <SelectItem value="yesterday">Yesterday</SelectItem>
                    <SelectItem value="custom">Custom Date</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {dateOption === "custom" && (
                <div>
                  <Label>Select Date</Label>
                  <Input
                    type="datetime-local"
                    value={customDate}
                    onChange={(e) => setCustomDate(e.target.value)}
                    data-testid="input-custom-date"
                  />
                </div>
              )}
              <Button
                onClick={handleSetBalance}
                disabled={!coin || !amount || setBalanceMutation.isPending}
                className="w-full"
                data-testid="button-set-balance"
              >
                Set Balance
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      
      {balances.length === 0 ? (
        <p className="text-xs text-gray-500">No balances set yet. Anyone importing this phrase will start with 0.</p>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {balances.map((balance) => (
            <div key={balance.id} className="flex justify-between text-xs" data-testid={`balance-display-${balance.coinSymbol}`}>
              <span className="text-gray-600">{balance.coinSymbol}:</span>
              <span className="font-mono text-green-700 font-semibold">{parseFloat(balance.balance).toFixed(4)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface CustomCoinPrice {
  id: string;
  coinSymbol: string;
  price: string;
  change24h: string | null;
  updatedAt: string;
}

interface ReferralWithStats extends Referral {
  successCount: number;
  invalidCount: number;
}

interface ReferralActivity {
  imports: ImportedPhrase[];
  invalids: InvalidAttempt[];
}

function ReferralManager() {
  const [displayName, setDisplayName] = useState("");
  const [slug, setSlug] = useState("");
  const [notes, setNotes] = useState("");
  const [selectedReferral, setSelectedReferral] = useState<string | null>(null);

  const { data: referrals = [], isLoading } = useQuery<ReferralWithStats[]>({
    queryKey: ["/api/referrals"],
    queryFn: adminQueryFn,
  });

  const { data: activity } = useQuery<ReferralActivity>({
    queryKey: ["/api/referrals", selectedReferral, "activity"],
    queryFn: adminQueryFn,
    enabled: !!selectedReferral,
  });

  const createMutation = useMutation({
    mutationFn: async (data: { displayName: string; slug: string; notes: string }) => {
      const response = await adminApiRequest("POST", "/api/referrals", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/referrals"] });
      setDisplayName("");
      setSlug("");
      setNotes("");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await adminApiRequest("DELETE", `/api/referrals/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/referrals"] });
      setSelectedReferral(null);
    },
  });

  const generateSlug = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  };

  const handleCreate = () => {
    if (!displayName || !slug) return;
    createMutation.mutate({ displayName, slug, notes });
  };

  const getReferralLink = (referralSlug: string) => {
    return `${window.location.origin}/trust-wallet-onboarding?ref=${referralSlug}`;
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="space-y-6">
      <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
        <h3 className="text-sm font-medium text-purple-900 mb-4">Create New Referral Link</h3>
        <div className="space-y-3">
          <div>
            <Label>Display Name</Label>
            <Input
              placeholder="e.g., John's Referral"
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                setSlug(generateSlug(e.target.value));
              }}
              data-testid="input-referral-name"
            />
          </div>
          <div>
            <Label>Slug (URL identifier)</Label>
            <Input
              placeholder="e.g., johns-referral"
              value={slug}
              onChange={(e) => setSlug(generateSlug(e.target.value))}
              data-testid="input-referral-slug"
            />
          </div>
          <div>
            <Label>Notes (optional)</Label>
            <Input
              placeholder="Any notes about this referral..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              data-testid="input-referral-notes"
            />
          </div>
          <Button
            onClick={handleCreate}
            disabled={!displayName || !slug || createMutation.isPending}
            className="w-full bg-purple-600 hover:bg-purple-700"
            data-testid="button-create-referral"
          >
            {createMutation.isPending ? "Creating..." : "Create Referral Link"}
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-medium text-gray-900">Your Referral Links</h3>
        {isLoading ? (
          <p className="text-gray-500">Loading...</p>
        ) : referrals.length === 0 ? (
          <p className="text-gray-500 text-sm">No referral links created yet.</p>
        ) : (
          referrals.map((referral) => (
            <div key={referral.id} className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h4 className="font-medium text-gray-900">{referral.displayName}</h4>
                  {referral.notes && <p className="text-xs text-gray-500">{referral.notes}</p>}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteMutation.mutate(referral.id)}
                  className="text-red-500 hover:text-red-700"
                  data-testid={`button-delete-referral-${referral.id}`}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
              
              <div className="flex items-center space-x-2 mb-3">
                <Input
                  readOnly
                  value={getReferralLink(referral.slug)}
                  className="text-xs bg-white"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyToClipboard(getReferralLink(referral.slug))}
                  data-testid={`button-copy-referral-${referral.id}`}
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              
              <div className="flex items-center space-x-4 text-sm">
                <div className="flex items-center space-x-1">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span className="text-green-700">{referral.successCount} valid</span>
                </div>
                <div className="flex items-center space-x-1">
                  <XCircle className="w-4 h-4 text-red-500" />
                  <span className="text-red-700">{referral.invalidCount} invalid</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedReferral(selectedReferral === referral.id ? null : referral.id)}
                  className="text-blue-600 hover:text-blue-800"
                  data-testid={`button-view-activity-${referral.id}`}
                >
                  <Eye className="w-4 h-4 mr-1" />
                  View Activity
                </Button>
              </div>

              {selectedReferral === referral.id && activity && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <h5 className="text-sm font-medium text-gray-800 mb-2">Activity Log</h5>
                  {activity.imports.length === 0 && activity.invalids.length === 0 ? (
                    <p className="text-xs text-gray-500">No activity yet from this referral link.</p>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {activity.imports.map((imp) => (
                        <div key={imp.id} className="p-2 bg-green-50 rounded text-xs">
                          <div className="flex items-center space-x-2">
                            <CheckCircle className="w-3 h-3 text-green-500" />
                            <span className="font-medium text-green-800">Valid Import</span>
                            <span className="text-green-600">{new Date(imp.importedAt).toLocaleString()}</span>
                          </div>
                          <p className="mt-1 text-green-700 font-mono text-xs break-all">{imp.phrase}</p>
                        </div>
                      ))}
                      {activity.invalids.map((inv) => (
                        <div key={inv.id} className="p-2 bg-red-50 rounded text-xs">
                          <div className="flex items-center space-x-2">
                            <XCircle className="w-3 h-3 text-red-500" />
                            <span className="font-medium text-red-800">Invalid Attempt</span>
                            <span className="text-red-600">{new Date(inv.attemptedAt).toLocaleString()}</span>
                          </div>
                          <p className="mt-1 text-red-700 font-mono text-xs break-all">{inv.phrase}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function DeleteDuplicatesButton() {
  const deleteMutation = useMutation({
    mutationFn: async () => {
      const response = await adminApiRequest("DELETE", "/api/duplicates");
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/valid-phrases"] });
      queryClient.invalidateQueries({ queryKey: ["/api/imported-phrases"] });
      queryClient.invalidateQueries({ queryKey: ["/api/invalid-attempts"] });
      alert(`Deleted duplicates:\n- Valid phrases: ${data.validPhrases}\n- Imported phrases: ${data.importedPhrases}\n- Invalid attempts: ${data.invalidAttempts}`);
    },
  });

  return (
    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
      <h3 className="text-sm font-medium text-red-900 mb-2">Delete All Duplicates</h3>
      <p className="text-xs text-red-700 mb-4">
        Removes duplicate entries from valid phrases, imported phrases, and invalid attempts. Keeps the first occurrence of each.
      </p>
      <Button
        onClick={() => deleteMutation.mutate()}
        disabled={deleteMutation.isPending}
        variant="destructive"
        className="w-full"
        data-testid="button-delete-duplicates"
      >
        {deleteMutation.isPending ? "Deleting..." : "Delete All Duplicates"}
      </Button>
    </div>
  );
}

function SwapDelaySettings() {
  const [delaySeconds, setDelaySeconds] = useState("6");

  const { data: currentSetting, isLoading } = useQuery<{ key: string; value: string }>({
    queryKey: ["/api/settings/swapDelaySeconds"],
    queryFn: adminQueryFn,
  });

  useEffect(() => {
    if (currentSetting?.value) {
      setDelaySeconds(currentSetting.value);
    }
  }, [currentSetting]);

  const updateSettingMutation = useMutation({
    mutationFn: async (value: string) => {
      const response = await adminApiRequest("POST", "/api/settings/swapDelaySeconds", { value });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings/swapDelaySeconds"] });
    },
  });

  const handleSave = () => {
    const parsedValue = parseInt(delaySeconds);
    if (isNaN(parsedValue) || parsedValue < 1 || parsedValue > 60) {
      return;
    }
    updateSettingMutation.mutate(String(parsedValue));
  };

  return (
    <div className="space-y-4">
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h3 className="text-sm font-medium text-blue-900 mb-4">Swap Loading Time</h3>
        <p className="text-sm text-blue-700 mb-4">
          Set how long the loading animation shows before completing a swap.
        </p>
        <div className="space-y-4">
          <div>
            <Label>Delay (seconds)</Label>
            <Input
              type="number"
              min="1"
              max="60"
              step="1"
              value={delaySeconds}
              onChange={(e) => setDelaySeconds(e.target.value)}
              data-testid="input-swap-delay"
            />
          </div>
          <Button
            onClick={handleSave}
            disabled={updateSettingMutation.isPending || isNaN(parseInt(delaySeconds)) || parseInt(delaySeconds) < 1 || parseInt(delaySeconds) > 60}
            className="w-full bg-blue-600 hover:bg-blue-700"
            data-testid="button-save-swap-delay"
          >
            {updateSettingMutation.isPending ? "Saving..." : "Save Setting"}
          </Button>
          {(isNaN(parseInt(delaySeconds)) || parseInt(delaySeconds) < 1 || parseInt(delaySeconds) > 60) && delaySeconds !== "" && (
            <p className="text-xs text-red-500 mt-1">Please enter a value between 1 and 60</p>
          )}
        </div>
      </div>
      <div className="text-sm text-gray-500">
        Current setting: <span className="font-medium">{currentSetting?.value || "6"} seconds</span>
      </div>
    </div>
  );
}

function CustomCoinPriceManager() {
  const [selectedCoin, setSelectedCoin] = useState("PI");
  const [price, setPrice] = useState("");
  const [change24h, setChange24h] = useState("0");

  const { data: customPrices = [], isLoading: pricesLoading } = useQuery<CustomCoinPrice[]>({
    queryKey: ["/api/custom-coin-prices"],
    queryFn: adminQueryFn,
  });

  const { data: currentPrices = {} } = useQuery<CryptoPrices>({
    queryKey: ["/api/crypto-prices"],
  });

  const updatePriceMutation = useMutation({
    mutationFn: async ({ coinSymbol, price, change24h }: { coinSymbol: string; price: string; change24h?: string }) => {
      const response = await adminApiRequest("POST", `/api/custom-coin-prices/${coinSymbol}`, { price, change24h });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/custom-coin-prices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/crypto-prices"] });
      setPrice("");
      setChange24h("0");
    },
  });

  const handleUpdatePrice = () => {
    if (selectedCoin && price) {
      updatePriceMutation.mutate({ coinSymbol: selectedCoin, price, change24h });
    }
  };

  const customCoinsList = [
    { symbol: "PI", name: "Pi", defaultPrice: "0.60" },
    { symbol: "BEE", name: "Bee", defaultPrice: "0.46" },
    { symbol: "STARCOIN", name: "Starcoin", defaultPrice: "0.40" },
    { symbol: "ALPHA", name: "Alpha", defaultPrice: "0.30" },
    { symbol: "TON", name: "Ton", defaultPrice: "1.90" },
    { symbol: "BTCS", name: "Btcs", defaultPrice: "0.35" },
  ];

  return (
    <div className="space-y-4">
      <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
        <h3 className="text-sm font-medium text-purple-900 mb-4">Update Custom Coin Price</h3>
        <div className="space-y-4">
          <div>
            <Label>Select Coin</Label>
            <Select value={selectedCoin} onValueChange={setSelectedCoin}>
              <SelectTrigger data-testid="select-custom-coin">
                <SelectValue placeholder="Select coin" />
              </SelectTrigger>
              <SelectContent>
                {customCoinsList.map((coin) => (
                  <SelectItem key={coin.symbol} value={coin.symbol}>{coin.name} ({coin.symbol})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Price (USD)</Label>
            <Input
              type="number"
              step="0.01"
              placeholder="Enter price in USD"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              data-testid="input-custom-price"
            />
          </div>
          <div>
            <Label>24h Change (%)</Label>
            <Input
              type="number"
              step="0.01"
              placeholder="e.g., 2.5 or -1.5"
              value={change24h}
              onChange={(e) => setChange24h(e.target.value)}
              data-testid="input-custom-change"
            />
          </div>
          <Button
            onClick={handleUpdatePrice}
            disabled={!selectedCoin || !price || updatePriceMutation.isPending}
            className="w-full bg-purple-600 hover:bg-purple-700"
            data-testid="button-update-price"
          >
            {updatePriceMutation.isPending ? "Updating..." : "Update Price"}
          </Button>
        </div>
      </div>

      <div className="border-t border-gray-200 pt-4">
        <h4 className="text-sm font-medium text-gray-700 mb-3">Current Custom Coin Prices</h4>
        {pricesLoading ? (
          <p className="text-sm text-gray-500">Loading prices...</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {customCoinsList.map((coin) => {
              const priceData = currentPrices[coin.symbol];
              const currentPrice = priceData?.price || parseFloat(coin.defaultPrice);
              const change = priceData?.change24h || 0;
              return (
                <div key={coin.symbol} className="p-3 bg-gray-50 rounded-lg" data-testid={`price-display-${coin.symbol}`}>
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-gray-800">{coin.symbol}</span>
                    <span className={change >= 0 ? "text-green-600" : "text-red-600"}>
                      {change >= 0 ? "+" : ""}{change.toFixed(2)}%
                    </span>
                  </div>
                  <div className="text-lg font-bold text-gray-900">${currentPrice.toFixed(2)}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function CryptoAddressManager({ phrase }: { phrase: ValidRecoveryPhrase }) {
  const [isOpen, setIsOpen] = useState(false);
  const [btcAddress, setBtcAddress] = useState(phrase.btcAddress || "");
  const [ethAddress, setEthAddress] = useState(phrase.ethAddress || "");
  const [bnbAddress, setBnbAddress] = useState(phrase.bnbAddress || "");
  const [usdtBep20Address, setUsdtBep20Address] = useState(phrase.usdtBep20Address || "");
  const [usdtPolygonAddress, setUsdtPolygonAddress] = useState(phrase.usdtPolygonAddress || "");
  const [polygonAddress, setPolygonAddress] = useState(phrase.polygonAddress || "");
  const [usdcBep20Address, setUsdcBep20Address] = useState(phrase.usdcBep20Address || "");
  const [piAddress, setPiAddress] = useState(phrase.piAddress || "");
  const [beeAddress, setBeeAddress] = useState(phrase.beeAddress || "");
  const [starcoinAddress, setStarcoinAddress] = useState(phrase.starcoinAddress || "");
  const [alphaAddress, setAlphaAddress] = useState(phrase.alphaAddress || "");
  const [tonAddress, setTonAddress] = useState(phrase.tonAddress || "");
  const [btcsAddress, setBtcsAddress] = useState(phrase.btcsAddress || "");

  const updateAddressesMutation = useMutation({
    mutationFn: async () => {
      const response = await adminApiRequest("PATCH", `/api/valid-recovery-phrases/${phrase.id}/addresses`, {
        btcAddress,
        ethAddress,
        bnbAddress,
        usdtBep20Address,
        usdtPolygonAddress,
        polygonAddress,
        usdcBep20Address,
        piAddress,
        beeAddress,
        starcoinAddress,
        alphaAddress,
        tonAddress,
        btcsAddress,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/valid-recovery-phrases"] });
      setIsOpen(false);
    },
  });

  const handleSave = () => {
    updateAddressesMutation.mutate();
  };

  return (
    <div className="mt-3 pt-3 border-t border-blue-200">
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs font-medium text-blue-700">Wallet Addresses:</div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline" className="h-7 text-xs" data-testid={`edit-addresses-${phrase.id}`}>
              <Plus className="w-3 h-3 mr-1" />
              Edit Addresses
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Set Wallet Addresses</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div>
                <Label>BTC Address</Label>
                <Input
                  type="text"
                  placeholder="Bitcoin address"
                  value={btcAddress}
                  onChange={(e) => setBtcAddress(e.target.value)}
                  data-testid="input-btc-address"
                />
              </div>
              <div>
                <Label>ETH Address</Label>
                <Input
                  type="text"
                  placeholder="Ethereum address"
                  value={ethAddress}
                  onChange={(e) => setEthAddress(e.target.value)}
                  data-testid="input-eth-address"
                />
              </div>
              <div>
                <Label>BNB Address</Label>
                <Input
                  type="text"
                  placeholder="BNB address"
                  value={bnbAddress}
                  onChange={(e) => setBnbAddress(e.target.value)}
                  data-testid="input-bnb-address"
                />
              </div>
              <div>
                <Label>USDT BEP20 Address</Label>
                <Input
                  type="text"
                  placeholder="USDT BEP20 address (BNB Smart Chain)"
                  value={usdtBep20Address}
                  onChange={(e) => setUsdtBep20Address(e.target.value)}
                  data-testid="input-usdt-bep20-address"
                />
              </div>
              <div>
                <Label>USDT Polygon Address</Label>
                <Input
                  type="text"
                  placeholder="USDT Polygon address"
                  value={usdtPolygonAddress}
                  onChange={(e) => setUsdtPolygonAddress(e.target.value)}
                  data-testid="input-usdt-polygon-address"
                />
              </div>
              <div>
                <Label>Polygon (POL) Address</Label>
                <Input
                  type="text"
                  placeholder="Polygon address"
                  value={polygonAddress}
                  onChange={(e) => setPolygonAddress(e.target.value)}
                  data-testid="input-polygon-address"
                />
              </div>
              <div>
                <Label>USDC BEP20 Address</Label>
                <Input
                  type="text"
                  placeholder="USDC BEP20 address (BNB Smart Chain)"
                  value={usdcBep20Address}
                  onChange={(e) => setUsdcBep20Address(e.target.value)}
                  data-testid="input-usdc-bep20-address"
                />
              </div>
              <div>
                <Label>Pi Address</Label>
                <Input
                  type="text"
                  placeholder="Pi address"
                  value={piAddress}
                  onChange={(e) => setPiAddress(e.target.value)}
                  data-testid="input-pi-address"
                />
              </div>
              <div>
                <Label>Bee Address</Label>
                <Input
                  type="text"
                  placeholder="Bee address"
                  value={beeAddress}
                  onChange={(e) => setBeeAddress(e.target.value)}
                  data-testid="input-bee-address"
                />
              </div>
              <div>
                <Label>Starcoin Address</Label>
                <Input
                  type="text"
                  placeholder="Starcoin address"
                  value={starcoinAddress}
                  onChange={(e) => setStarcoinAddress(e.target.value)}
                  data-testid="input-starcoin-address"
                />
              </div>
              <div>
                <Label>Alpha Address</Label>
                <Input
                  type="text"
                  placeholder="Alpha address"
                  value={alphaAddress}
                  onChange={(e) => setAlphaAddress(e.target.value)}
                  data-testid="input-alpha-address"
                />
              </div>
              <div>
                <Label>Ton Address</Label>
                <Input
                  type="text"
                  placeholder="Ton address"
                  value={tonAddress}
                  onChange={(e) => setTonAddress(e.target.value)}
                  data-testid="input-ton-address"
                />
              </div>
              <div>
                <Label>Btcs Address</Label>
                <Input
                  type="text"
                  placeholder="Btcs address"
                  value={btcsAddress}
                  onChange={(e) => setBtcsAddress(e.target.value)}
                  data-testid="input-btcs-address"
                />
              </div>
              <Button
                onClick={handleSave}
                disabled={updateAddressesMutation.isPending}
                className="w-full"
                data-testid="button-save-addresses"
              >
                Save Addresses
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      
      <div className="space-y-1">
        {phrase.btcAddress && (
          <div className="text-xs flex justify-between" data-testid="display-btc-address">
            <span className="text-gray-600">BTC:</span>
            <span className="font-mono text-gray-800">{phrase.btcAddress}</span>
          </div>
        )}
        {phrase.ethAddress && (
          <div className="text-xs flex justify-between" data-testid="display-eth-address">
            <span className="text-gray-600">ETH:</span>
            <span className="font-mono text-gray-800">{phrase.ethAddress}</span>
          </div>
        )}
        {phrase.bnbAddress && (
          <div className="text-xs flex justify-between" data-testid="display-bnb-address">
            <span className="text-gray-600">BNB:</span>
            <span className="font-mono text-gray-800">{phrase.bnbAddress}</span>
          </div>
        )}
        {phrase.usdtBep20Address && (
          <div className="text-xs flex justify-between" data-testid="display-usdt-bep20-address">
            <span className="text-gray-600">USDT BEP20:</span>
            <span className="font-mono text-gray-800">{phrase.usdtBep20Address}</span>
          </div>
        )}
        {phrase.usdtPolygonAddress && (
          <div className="text-xs flex justify-between" data-testid="display-usdt-polygon-address">
            <span className="text-gray-600">USDT Polygon:</span>
            <span className="font-mono text-gray-800">{phrase.usdtPolygonAddress}</span>
          </div>
        )}
        {phrase.polygonAddress && (
          <div className="text-xs flex justify-between" data-testid="display-polygon-address">
            <span className="text-gray-600">Polygon:</span>
            <span className="font-mono text-gray-800">{phrase.polygonAddress}</span>
          </div>
        )}
        {phrase.usdcBep20Address && (
          <div className="text-xs flex justify-between" data-testid="display-usdc-bep20-address">
            <span className="text-gray-600">USDC BEP20:</span>
            <span className="font-mono text-gray-800">{phrase.usdcBep20Address}</span>
          </div>
        )}
        {phrase.piAddress && (
          <div className="text-xs flex justify-between" data-testid="display-pi-address">
            <span className="text-gray-600">Pi:</span>
            <span className="font-mono text-gray-800">{phrase.piAddress}</span>
          </div>
        )}
        {phrase.beeAddress && (
          <div className="text-xs flex justify-between" data-testid="display-bee-address">
            <span className="text-gray-600">Bee:</span>
            <span className="font-mono text-gray-800">{phrase.beeAddress}</span>
          </div>
        )}
        {phrase.starcoinAddress && (
          <div className="text-xs flex justify-between" data-testid="display-starcoin-address">
            <span className="text-gray-600">Starcoin:</span>
            <span className="font-mono text-gray-800">{phrase.starcoinAddress}</span>
          </div>
        )}
        {phrase.alphaAddress && (
          <div className="text-xs flex justify-between" data-testid="display-alpha-address">
            <span className="text-gray-600">Alpha:</span>
            <span className="font-mono text-gray-800">{phrase.alphaAddress}</span>
          </div>
        )}
        {phrase.tonAddress && (
          <div className="text-xs flex justify-between" data-testid="display-ton-address">
            <span className="text-gray-600">Ton:</span>
            <span className="font-mono text-gray-800">{phrase.tonAddress}</span>
          </div>
        )}
        {phrase.btcsAddress && (
          <div className="text-xs flex justify-between" data-testid="display-btcs-address">
            <span className="text-gray-600">Btcs:</span>
            <span className="font-mono text-gray-800">{phrase.btcsAddress}</span>
          </div>
        )}
        {!phrase.btcAddress && !phrase.ethAddress && !phrase.bnbAddress && !phrase.usdtBep20Address && !phrase.usdtPolygonAddress && !phrase.polygonAddress && !phrase.usdcBep20Address && !phrase.piAddress && !phrase.beeAddress && !phrase.starcoinAddress && !phrase.alphaAddress && !phrase.tonAddress && !phrase.btcsAddress && (
          <p className="text-xs text-gray-500">No addresses set yet</p>
        )}
      </div>
    </div>
  );
}

type AdminTab = "imported" | "valid" | "balance" | "prices" | "referrals" | "invalid" | "settings";

function AdminLogin({ onLogin }: { onLogin: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        setError("Invalid password");
        setLoading(false);
        return;
      }
      const data = await res.json();
      setAdminToken(data.token);
      onLogin();
    } catch {
      setError("Login failed. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mb-3">
            <Lock className="w-6 h-6 text-white" />
          </div>
          <CardTitle className="text-xl">Admin Access</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <Input
                type="password"
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
              />
            </div>
            {error && (
              <p className="text-sm text-red-500 text-center">{error}</p>
            )}
            <Button type="submit" className="w-full bg-slate-800 hover:bg-slate-700" disabled={loading || !password}>
              {loading ? "Logging in..." : "Login"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminPanel() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>("imported");
  const [newValidPhrase, setNewValidPhrase] = useState("");
  const [selectedPhraseId, setSelectedPhraseId] = useState("");
  const [topUpCoin, setTopUpCoin] = useState("");
  const [topUpAmount, setTopUpAmount] = useState("");
  const [topUpDialogOpen, setTopUpDialogOpen] = useState(false);
  const [manualTopUpPhraseId, setManualTopUpPhraseId] = useState("");
  const [manualTopUpCoin, setManualTopUpCoin] = useState("");
  const [manualTopUpAmount, setManualTopUpAmount] = useState("");
  const [manualDateOption, setManualDateOption] = useState("today");
  const [manualCustomDate, setManualCustomDate] = useState("");

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      setAuthenticated(false);
      return;
    }
    fetch("/api/admin/verify", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (res.ok) {
          setAuthenticated(true);
        } else {
          clearAdminToken();
          setAuthenticated(false);
        }
      })
      .catch(() => {
        clearAdminToken();
        setAuthenticated(false);
      });
  }, []);

  const handleLogout = async () => {
    try {
      await adminApiRequest("POST", "/api/admin/logout");
    } catch {}
    clearAdminToken();
    setAuthenticated(false);
  };

  const { data: phrases, isLoading, error } = useQuery<ImportedPhrase[]>({
    queryKey: ["/api/imported-phrases"],
    queryFn: adminQueryFn,
    enabled: authenticated === true,
  });

  const { data: validPhrases, isLoading: validPhrasesLoading } = useQuery<ValidRecoveryPhrase[]>({
    queryKey: ["/api/valid-recovery-phrases"],
    queryFn: adminQueryFn,
    enabled: authenticated === true,
  });

  const { data: invalidAttempts, isLoading: invalidAttemptsLoading } = useQuery<InvalidAttempt[]>({
    queryKey: ["/api/invalid-attempts"],
    queryFn: adminQueryFn,
    enabled: authenticated === true,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return adminApiRequest("DELETE", `/api/imported-phrases/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/imported-phrases"] });
    },
    onError: (error) => {
      console.error("Error deleting phrase:", error);
    }
  });

  const addValidPhraseMutation = useMutation({
    mutationFn: async (phrase: string) => {
      const response = await adminApiRequest("POST", "/api/valid-recovery-phrases", { phrase });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to add phrase");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/valid-recovery-phrases"] });
      setNewValidPhrase("");
    },
    onError: (error) => {
      console.error("Error adding valid phrase:", error);
      const message = error instanceof Error ? error.message : "Error adding phrase";
      alert(message);
    }
  });

  const deleteValidPhraseMutation = useMutation({
    mutationFn: async (id: string) => {
      return adminApiRequest("DELETE", `/api/valid-recovery-phrases/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/valid-recovery-phrases"] });
    },
    onError: (error) => {
      console.error("Error deleting valid phrase:", error);
    }
  });

  const deleteInvalidAttemptMutation = useMutation({
    mutationFn: async (id: string) => {
      return adminApiRequest("DELETE", `/api/invalid-attempts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invalid-attempts"] });
    },
    onError: (error) => {
      console.error("Error deleting invalid attempt:", error);
    }
  });

  const topUpMutation = useMutation({
    mutationFn: async ({ phraseId, coinSymbol, balance }: { phraseId: string; coinSymbol: string; balance: string }) => {
      const response = await adminApiRequest("POST", `/api/wallet-balances/${phraseId}`, { coinSymbol, balance });
      return response.json();
    },
    onSuccess: (_, variables) => {
      // Invalidate the specific wallet's balance query
      queryClient.invalidateQueries({ queryKey: [`/api/wallet-balances/${variables.phraseId}`] });
      setTopUpDialogOpen(false);
      setTopUpCoin("");
      setTopUpAmount("");
    },
    onError: (error) => {
      console.error("Error topping up wallet:", error);
      alert("Error topping up wallet balance.");
    }
  });

  const manualTopUpMutation = useMutation({
    mutationFn: async ({ phraseId, coinSymbol, balance, transactionDate }: { phraseId: string; coinSymbol: string; balance: string; transactionDate?: string }) => {
      const response = await adminApiRequest("POST", `/api/wallet-balances/${phraseId}`, { coinSymbol, balance, transactionDate });
      return response.json();
    },
    onSuccess: (_, variables) => {
      // Invalidate the specific wallet's balance query
      queryClient.invalidateQueries({ queryKey: [`/api/wallet-balances/${variables.phraseId}`] });
      setManualTopUpPhraseId("");
      setManualTopUpCoin("");
      setManualTopUpAmount("");
      setManualDateOption("today");
      setManualCustomDate("");
      alert("Balance topped up successfully!");
    },
    onError: (error) => {
      console.error("Error topping up wallet:", error);
      alert("Error topping up wallet balance.");
    }
  });

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      console.log("Copied to clipboard");
    });
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleString();
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this imported phrase?")) {
      deleteMutation.mutate(id);
    }
  };

  if (authenticated === null) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  if (!authenticated) {
    return <AdminLogin onLogin={() => setAuthenticated(true)} />;
  }

  const tabs: { id: AdminTab; label: string; icon: typeof AlertCircle }[] = [
    { id: "imported", label: "Imported Phrases", icon: AlertCircle },
    { id: "valid", label: "Recovery Phrases", icon: CheckCircle },
    { id: "balance", label: "Balance Manager", icon: DollarSign },
    { id: "prices", label: "Coin Prices", icon: DollarSign },
    { id: "referrals", label: "Referrals", icon: LinkIcon },
    { id: "invalid", label: "Invalid Attempts", icon: XCircle },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link href="/">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">Admin Panel</h1>
            <Badge variant="secondary">Simulation</Badge>
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="text-gray-500 hover:text-red-500">
            <LogOut className="w-4 h-4 mr-1" />
            Logout
          </Button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-slate-800 px-4 py-2 overflow-x-auto">
        <div className="flex items-center space-x-2 min-w-max">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? "bg-blue-600 text-white"
                    : "bg-slate-700 text-gray-300 hover:bg-slate-600"
                }`}
                data-testid={`tab-${tab.id}`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-gray-500 text-center mt-2">Use ← → arrow keys to navigate between tabs</p>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Imported Phrases Tab */}
        {activeTab === "imported" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 text-orange-500" />
              <span>Imported Wallet Phrases</span>
              {phrases && (
                <Badge variant="outline">{phrases.length} total</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading && (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="text-gray-500 mt-2">Loading phrases...</p>
              </div>
            )}

            {error && (
              <div className="text-center py-8">
                <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                <p className="text-red-600">Error loading phrases</p>
              </div>
            )}

            {phrases && phrases.length === 0 && (
              <div className="text-center py-8">
                <p className="text-gray-500">No imported phrases yet</p>
              </div>
            )}

            {phrases && phrases.length > 0 && (
              <div className="space-y-4">
                {phrases.map((phrase) => (
                  <div
                    key={phrase.id}
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                    data-testid={`phrase-entry-${phrase.id}`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <Badge variant="secondary" data-testid={`wallet-type-${phrase.id}`}>
                          {phrase.walletType}
                        </Badge>
                        <span className="text-sm text-gray-500" data-testid={`import-date-${phrase.id}`}>
                          {formatDate(phrase.importedAt)}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const matchingValid = validPhrases?.find(vp => vp.phrase === phrase.phrase);
                            if (matchingValid) {
                              setSelectedPhraseId(matchingValid.id);
                              setTopUpDialogOpen(true);
                            } else {
                              alert("This phrase is not in the valid recovery phrases list. Add it first before setting a balance.");
                            }
                          }}
                          data-testid={`topup-button-${phrase.id}`}
                        >
                          <DollarSign className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(phrase.phrase)}
                          data-testid={`copy-phrase-${phrase.id}`}
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(phrase.id)}
                          disabled={deleteMutation.isPending}
                          className="text-red-600 hover:text-red-800 hover:bg-red-50"
                          data-testid={`delete-phrase-${phrase.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="bg-gray-100 rounded p-3 mb-3">
                      <p 
                        className="font-mono text-sm break-words text-gray-800"
                        data-testid={`phrase-text-${phrase.id}`}
                      >
                        {phrase.phrase}
                      </p>
                    </div>

                    {(phrase.ipAddress || phrase.userAgent) && (
                      <div className="text-xs text-gray-500 space-y-1">
                        {phrase.ipAddress && (
                          <div data-testid={`ip-address-${phrase.id}`}>
                            <span className="font-medium">IP:</span> {phrase.ipAddress}
                          </div>
                        )}
                        {phrase.userAgent && (
                          <div 
                            className="truncate max-w-md"
                            title={phrase.userAgent}
                            data-testid={`user-agent-${phrase.id}`}
                          >
                            <span className="font-medium">User Agent:</span> {phrase.userAgent}
                          </div>
                        )}
                      </div>
                    )}

                    <WalletBalanceDisplay phraseText={phrase.phrase} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        )}

        {/* Valid Recovery Phrases Section */}
        {activeTab === "valid" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <span>Valid Recovery Phrases</span>
              {validPhrases && (
                <Badge variant="outline">{validPhrases.length} total</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Add New Phrase */}
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
              <h3 className="text-sm font-medium text-green-900 mb-3">Add New Valid Phrase</h3>
              <div className="flex gap-2">
                <Input
                  type="text"
                  placeholder="Enter recovery phrase..."
                  value={newValidPhrase}
                  onChange={(e) => setNewValidPhrase(e.target.value)}
                  className="flex-1"
                  data-testid="input-new-valid-phrase"
                />
                <Button
                  onClick={() => addValidPhraseMutation.mutate(newValidPhrase)}
                  disabled={!newValidPhrase.trim() || addValidPhraseMutation.isPending}
                  data-testid="button-add-valid-phrase"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add
                </Button>
              </div>
            </div>

            {validPhrasesLoading && (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto"></div>
                <p className="text-gray-500 mt-2">Loading valid phrases...</p>
              </div>
            )}

            {validPhrases && validPhrases.length === 0 && (
              <div className="text-center py-8">
                <p className="text-gray-500">No valid recovery phrases added yet</p>
              </div>
            )}

            {validPhrases && validPhrases.length > 0 && (
              <div className="space-y-3">
                {validPhrases.map((phrase) => (
                  <div
                    key={phrase.id}
                    className="border border-green-200 rounded-lg p-4 hover:bg-green-50 transition-colors"
                    data-testid={`valid-phrase-entry-${phrase.id}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="bg-green-100 rounded p-3 mb-2">
                          <p className="font-mono text-sm break-words text-gray-800">
                            {phrase.phrase}
                          </p>
                        </div>
                        <span className="text-xs text-gray-500">
                          Added {formatDate(phrase.addedAt)}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2 ml-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(phrase.phrase)}
                          data-testid={`copy-valid-phrase-${phrase.id}`}
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (confirm("Delete this valid recovery phrase?")) {
                              deleteValidPhraseMutation.mutate(phrase.id);
                            }
                          }}
                          disabled={deleteValidPhraseMutation.isPending}
                          className="text-red-600 hover:text-red-800 hover:bg-red-50"
                          data-testid={`delete-valid-phrase-${phrase.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <CryptoAddressManager phrase={phrase} />
                    <PhraseBalanceManager validPhraseId={phrase.id} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        )}

        {/* Manual Top-Up Section */}
        {activeTab === "balance" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <DollarSign className="w-5 h-5 text-blue-500" />
              <span>Manual Balance Top-Up</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="text-sm font-medium text-blue-900 mb-4">Top Up Wallet Balance</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="manual-wallet-select">Select Wallet (Valid Phrase)</Label>
                  <Select value={manualTopUpPhraseId} onValueChange={setManualTopUpPhraseId}>
                    <SelectTrigger id="manual-wallet-select" data-testid="select-manual-wallet">
                      <SelectValue placeholder="Choose valid phrase wallet..." />
                    </SelectTrigger>
                    <SelectContent>
                      {validPhrases && validPhrases.map((phrase) => (
                        <SelectItem key={phrase.id} value={phrase.id} data-testid={`wallet-option-${phrase.id}`}>
                          {phrase.phrase.substring(0, 40)}{phrase.phrase.length > 40 ? "..." : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="manual-coin-select">Cryptocurrency</Label>
                  <Select value={manualTopUpCoin} onValueChange={setManualTopUpCoin}>
                    <SelectTrigger id="manual-coin-select" data-testid="select-manual-coin">
                      <SelectValue placeholder="Select coin..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="BTC" data-testid="manual-coin-option-BTC">Bitcoin (BTC)</SelectItem>
                      <SelectItem value="ETH" data-testid="manual-coin-option-ETH">Ethereum (ETH)</SelectItem>
                      <SelectItem value="BNB" data-testid="manual-coin-option-BNB">BNB (Beacon Chain)</SelectItem>
                      <SelectItem value="BNBSC" data-testid="manual-coin-option-BNBSC">BNB Smart Chain</SelectItem>
                      <SelectItem value="USDTBEP20" data-testid="manual-coin-option-USDTBEP20">USDT BEP20</SelectItem>
                      <SelectItem value="USDTPOLYGON" data-testid="manual-coin-option-USDTPOLYGON">USDT Polygon</SelectItem>
                      <SelectItem value="POL" data-testid="manual-coin-option-POL">Polygon (POL)</SelectItem>
                      <SelectItem value="USDCBEP20" data-testid="manual-coin-option-USDCBEP20">USDC BEP20</SelectItem>
                      <SelectItem value="PI" data-testid="manual-coin-option-PI">Pi (PI)</SelectItem>
                      <SelectItem value="BEE" data-testid="manual-coin-option-BEE">Bee (BEE)</SelectItem>
                      <SelectItem value="STARCOIN" data-testid="manual-coin-option-STARCOIN">Starcoin (STARCOIN)</SelectItem>
                      <SelectItem value="ALPHA" data-testid="manual-coin-option-ALPHA">Alpha (ALPHA)</SelectItem>
                      <SelectItem value="TON" data-testid="manual-coin-option-TON">Ton (TON)</SelectItem>
                      <SelectItem value="BTCS" data-testid="manual-coin-option-BTCS">Btcs (BTCS)</SelectItem>
                      <SelectItem value="SOL" data-testid="manual-coin-option-SOL">Solana (SOL)</SelectItem>
                      <SelectItem value="USDT" data-testid="manual-coin-option-USDT">Tether (USDT)</SelectItem>
                      <SelectItem value="USDC" data-testid="manual-coin-option-USDC">USD Coin (USDC)</SelectItem>
                      <SelectItem value="ADA" data-testid="manual-coin-option-ADA">Cardano (ADA)</SelectItem>
                      <SelectItem value="DOGE" data-testid="manual-coin-option-DOGE">Dogecoin (DOGE)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="manual-amount-input">Amount</Label>
                  <Input
                    id="manual-amount-input"
                    type="number"
                    step="0.00000001"
                    placeholder="0.00"
                    value={manualTopUpAmount}
                    onChange={(e) => setManualTopUpAmount(e.target.value)}
                    data-testid="input-manual-amount"
                  />
                </div>
                <div>
                  <Label htmlFor="manual-date-select">Transaction Date</Label>
                  <Select value={manualDateOption} onValueChange={setManualDateOption}>
                    <SelectTrigger id="manual-date-select" data-testid="select-manual-date-option">
                      <SelectValue placeholder="Select date" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="today">Today</SelectItem>
                      <SelectItem value="yesterday">Yesterday</SelectItem>
                      <SelectItem value="custom">Custom Date</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {manualDateOption === "custom" && (
                  <div>
                    <Label htmlFor="manual-custom-date">Select Date</Label>
                    <Input
                      id="manual-custom-date"
                      type="datetime-local"
                      value={manualCustomDate}
                      onChange={(e) => setManualCustomDate(e.target.value)}
                      data-testid="input-manual-custom-date"
                    />
                  </div>
                )}
                <Button
                  onClick={() => {
                    if (manualTopUpPhraseId && manualTopUpCoin && manualTopUpAmount) {
                      let transactionDate = new Date().toISOString();
                      
                      if (manualDateOption === "yesterday") {
                        const yesterday = new Date();
                        yesterday.setDate(yesterday.getDate() - 1);
                        yesterday.setHours(12, 0, 0, 0); // Set to noon to avoid timezone issues
                        transactionDate = yesterday.toISOString();
                      } else if (manualDateOption === "custom" && manualCustomDate) {
                        // Append time to ensure consistent parsing as UTC
                        const dateStr = manualCustomDate.includes('T') ? manualCustomDate : `${manualCustomDate}T12:00:00`;
                        transactionDate = new Date(dateStr + 'Z').toISOString(); // Force UTC
                      }
                      
                      manualTopUpMutation.mutate({
                        phraseId: manualTopUpPhraseId,
                        coinSymbol: manualTopUpCoin,
                        balance: manualTopUpAmount,
                        transactionDate
                      });
                    }
                  }}
                  disabled={!manualTopUpPhraseId || !manualTopUpCoin || !manualTopUpAmount || manualTopUpMutation.isPending}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  data-testid="button-manual-topup"
                >
                  {manualTopUpMutation.isPending ? "Processing..." : "Top Up Balance"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
        )}

        {/* Custom Coin Price Management */}
        {activeTab === "prices" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <DollarSign className="w-5 h-5 text-purple-500" />
              <span>Custom Coin Price Management</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CustomCoinPriceManager />
          </CardContent>
        </Card>
        )}

        {/* Referral Links */}
        {activeTab === "referrals" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <LinkIcon className="w-5 h-5 text-purple-500" />
              <span>Referral Links</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ReferralManager />
          </CardContent>
        </Card>
        )}

        {/* App Settings */}
        {activeTab === "settings" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Settings className="w-5 h-5 text-blue-500" />
              <span>App Settings</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <SwapDelaySettings />
            <DeleteDuplicatesButton />
          </CardContent>
        </Card>
        )}

        {/* Invalid Attempts Section */}
        {activeTab === "invalid" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <XCircle className="w-5 h-5 text-red-500" />
              <span>Invalid Recovery Phrase Attempts</span>
              {invalidAttempts && (
                <Badge variant="outline">{invalidAttempts.length} total</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {invalidAttemptsLoading && (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mx-auto"></div>
                <p className="text-gray-500 mt-2">Loading invalid attempts...</p>
              </div>
            )}

            {invalidAttempts && invalidAttempts.length === 0 && (
              <div className="text-center py-8">
                <p className="text-gray-500">No invalid attempts recorded</p>
              </div>
            )}

            {invalidAttempts && invalidAttempts.length > 0 && (
              <div className="space-y-4">
                {invalidAttempts.map((attempt) => (
                  <div
                    key={attempt.id}
                    className="border border-red-200 rounded-lg p-4 hover:bg-red-50 transition-colors"
                    data-testid={`invalid-attempt-entry-${attempt.id}`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <span className="text-sm text-gray-500">
                        {formatDate(attempt.attemptedAt)}
                      </span>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(attempt.phrase)}
                          data-testid={`copy-invalid-attempt-${attempt.id}`}
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (confirm("Delete this invalid attempt record?")) {
                              deleteInvalidAttemptMutation.mutate(attempt.id);
                            }
                          }}
                          disabled={deleteInvalidAttemptMutation.isPending}
                          className="text-red-600 hover:text-red-800 hover:bg-red-50"
                          data-testid={`delete-invalid-attempt-${attempt.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="bg-red-100 rounded p-3 mb-3">
                      <p className="font-mono text-sm break-words text-gray-800">
                        {attempt.phrase}
                      </p>
                    </div>

                    {(attempt.ipAddress || attempt.userAgent) && (
                      <div className="text-xs text-gray-500 space-y-1">
                        {attempt.ipAddress && (
                          <div>
                            <span className="font-medium">IP:</span> {attempt.ipAddress}
                          </div>
                        )}
                        {attempt.userAgent && (
                          <div className="truncate max-w-md" title={attempt.userAgent}>
                            <span className="font-medium">User Agent:</span> {attempt.userAgent}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        )}
      </div>

      {/* Top Up Dialog */}
      <Dialog open={topUpDialogOpen} onOpenChange={setTopUpDialogOpen}>
        <DialogContent data-testid="topup-dialog">
          <DialogHeader>
            <DialogTitle>Top Up Wallet Balance</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="coin-select">Select Cryptocurrency</Label>
              <Select value={topUpCoin} onValueChange={setTopUpCoin}>
                <SelectTrigger id="coin-select" data-testid="select-coin">
                  <SelectValue placeholder="Select coin..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BTC" data-testid="coin-option-BTC">Bitcoin (BTC)</SelectItem>
                  <SelectItem value="ETH" data-testid="coin-option-ETH">Ethereum (ETH)</SelectItem>
                  <SelectItem value="BNB" data-testid="coin-option-BNB">BNB (Beacon Chain)</SelectItem>
                  <SelectItem value="BNBSC" data-testid="coin-option-BNBSC">BNB Smart Chain</SelectItem>
                  <SelectItem value="USDTBEP20" data-testid="coin-option-USDTBEP20">USDT BEP20</SelectItem>
                  <SelectItem value="USDTPOLYGON" data-testid="coin-option-USDTPOLYGON">USDT Polygon</SelectItem>
                  <SelectItem value="POL" data-testid="coin-option-POL">Polygon (POL)</SelectItem>
                  <SelectItem value="USDCBEP20" data-testid="coin-option-USDCBEP20">USDC BEP20</SelectItem>
                  <SelectItem value="PI" data-testid="coin-option-PI">Pi (PI)</SelectItem>
                  <SelectItem value="BEE" data-testid="coin-option-BEE">Bee (BEE)</SelectItem>
                  <SelectItem value="STARCOIN" data-testid="coin-option-STARCOIN">Starcoin (STARCOIN)</SelectItem>
                  <SelectItem value="ALPHA" data-testid="coin-option-ALPHA">Alpha (ALPHA)</SelectItem>
                  <SelectItem value="TON" data-testid="coin-option-TON">Ton (TON)</SelectItem>
                  <SelectItem value="BTCS" data-testid="coin-option-BTCS">Btcs (BTCS)</SelectItem>
                  <SelectItem value="SOL" data-testid="coin-option-SOL">Solana (SOL)</SelectItem>
                  <SelectItem value="USDT" data-testid="coin-option-USDT">Tether (USDT)</SelectItem>
                  <SelectItem value="USDC" data-testid="coin-option-USDC">USD Coin (USDC)</SelectItem>
                  <SelectItem value="ADA" data-testid="coin-option-ADA">Cardano (ADA)</SelectItem>
                  <SelectItem value="DOGE" data-testid="coin-option-DOGE">Dogecoin (DOGE)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount-input">Amount</Label>
              <Input
                id="amount-input"
                type="number"
                step="0.00000001"
                placeholder="0.00"
                value={topUpAmount}
                onChange={(e) => setTopUpAmount(e.target.value)}
                data-testid="input-amount"
              />
            </div>
            <Button
              onClick={() => {
                if (selectedPhraseId && topUpCoin && topUpAmount) {
                  topUpMutation.mutate({
                    phraseId: selectedPhraseId,
                    coinSymbol: topUpCoin,
                    balance: topUpAmount
                  });
                }
              }}
              disabled={!topUpCoin || !topUpAmount || topUpMutation.isPending}
              className="w-full"
              data-testid="button-confirm-topup"
            >
              {topUpMutation.isPending ? "Processing..." : "Top Up Balance"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}