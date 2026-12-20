import { useState, useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, CreditCard, TrendingUp, ArrowUp, ArrowDown, RefreshCw, Copy, QrCode, Share2, X, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatAddress } from "@/lib/utils";
import { useCryptoPrices } from "@/lib/prices";
import { sendCoin, useLocalWallet } from "@/lib/wallet-local";

// Utility function to format crypto amounts without trailing zeros
function formatCryptoAmount(amount: string | number): string {
  const num = parseFloat(amount.toString());
  if (isNaN(num)) return "0";
  
  // Remove trailing zeros
  return num.toString();
}

// Map coinId to API symbol (for balance/transaction lookups)
function getCoinSymbolForAPI(coinId: string): string {
  switch (coinId) {
    case "usdt-bep20":
      return "USDTBEP20";
    case "usdt-polygon":
      return "USDTPOLYGON";
    case "usdc-bep20":
      return "USDCBEP20";
    case "bnbsc":
      return "BNBSC";
    case "pol":
      return "POL";
    case "btc":
      return "BTC";
    case "eth":
      return "ETH";
    case "bnb":
      return "BNB";
    case "pi":
      return "PI";
    case "bee":
      return "BEE";
    case "starcoin":
      return "STARCOIN";
    case "alpha":
      return "ALPHA";
    case "ton":
      return "TON";
    case "btcs":
      return "BTCS";
    default:
      return coinId.toUpperCase();
  }
}

// Get network fee based on coin type
function getNetworkFee(coinId: string): { amount: string; token: string; usd: string } {
  switch (coinId) {
    case "usdt-bep20":
      // $0.2 worth of BNB (BNB price ≈ $769.10)
      return {
        amount: "0.00026",
        token: "BNB",
        usd: "0.20"
      };
    case "usdt-polygon":
      // $0.03 worth of POL
      return {
        amount: "0.06",
        token: "POL",
        usd: "0.03"
      };
    case "usdc-bep20":
      // USDC BEP20 uses BNB for fees
      return {
        amount: "0.00026",
        token: "BNB",
        usd: "0.20"
      };
    case "pol":
      // POL uses POL for fees
      return {
        amount: "0.06",
        token: "POL",
        usd: "0.03"
      };
    default:
      // Default minimal fee
      return {
        amount: "0.00000105",
        token: "",
        usd: "0.00"
      };
  }
}

// Import all coin logos
import bnbBeaconLogo from "@assets/WhatsApp Image 2025-10-07 at 07.14.12_e0448d8c_1760006933760.jpg";
import bitcoinLogo from "@assets/WhatsApp Image 2025-10-09 at 11.57.38_268eff84_1760007554160.jpg";
import ethLogo from "@assets/WhatsApp Image 2025-10-07 at 07.14.04_6ba4b1a1_1760005436419.jpg";
import bnbSmartChainLogo from "@assets/download_1760012236284.jpeg";
import usdtLogo from "@assets/0dcc7edd-c9a1-431b-885b-6c7fb70c077c_1761489102883.jpg";
import polygonLogo from "@assets/Cryptocurrency Prices, Charts And Market…_1761491241886.jpg";
import usdcLogo from "@assets/7ddf4884-562d-427c-bc44-503f5771b925_1761491280086.jpg";
import beeLogo from "@assets/WhatsApp_Image_2025-12-22_at_1.44.56_PM_1766408015589.jpeg";
import alphaLogo from "@assets/WhatsApp_Image_2025-12-22_at_1.45.38_PM_1766408045838.jpeg";
import starcoinLogo from "@assets/WhatsApp_Image_2025-12-22_at_1.45.50_PM_1766408058220.jpeg";
import tonLogo from "@assets/WhatsApp_Image_2025-12-22_at_1.51.32_PM_1766408085626.jpeg";
import btcsLogo from "@assets/WhatsApp_Image_2025-12-22_at_1.53.03_PM_1766408106203.jpeg";
import piLogo from "@assets/WhatsApp_Image_2025-12-22_at_2.02.30_PM_1766408580043.jpeg";

interface CoinData {
  symbol: string;
  name: string;
  logo: string;
  balance: string;
  price: string;
  change: string;
  isPositive: boolean;
}

interface Transaction {
  id: string;
  type: "sent" | "received";
  amount: string;
  usdValue: string;
  address: string;
  date: string;
  time: string;
  status: "completed" | "pending" | "failed";
}

const coinDataMap: Record<string, CoinData> = {
  bnb: {
    symbol: "BNB",
    name: "BNB",
    logo: bnbBeaconLogo,
    balance: "0",
    price: "$769.10",
    change: "-8.31%",
    isPositive: false
  },
  btc: {
    symbol: "BTC",
    name: "Bitcoin",
    logo: bitcoinLogo,
    balance: "0",
    price: "$111,530.31",
    change: "-8.31%",
    isPositive: false
  },
  eth: {
    symbol: "ETH",
    name: "Ethereum",
    logo: ethLogo,
    balance: "0",
    price: "$3,666.85",
    change: "+2.79%",
    isPositive: true
  },
  bnbsc: {
    symbol: "BNBSC",
    name: "BNB Smart Chain",
    logo: bnbSmartChainLogo,
    balance: "0",
    price: "$769.10",
    change: "+2.78%",
    isPositive: true
  },
  "usdt-bep20": {
    symbol: "USDT",
    name: "USDT BEP20",
    logo: usdtLogo,
    balance: "0",
    price: "$1.00",
    change: "+0.00%",
    isPositive: true
  },
  "usdt-polygon": {
    symbol: "USDT",
    name: "USDT Polygon",
    logo: usdtLogo,
    balance: "0",
    price: "$1.00",
    change: "+0.00%",
    isPositive: true
  },
  pol: {
    symbol: "POL",
    name: "Polygon",
    logo: polygonLogo,
    balance: "0",
    price: "$0.50",
    change: "+2.50%",
    isPositive: true
  },
  "usdc-bep20": {
    symbol: "USDC",
    name: "USDC BEP20",
    logo: usdcLogo,
    balance: "0",
    price: "$1.00",
    change: "+0.00%",
    isPositive: true
  },
  pi: {
    symbol: "PI",
    name: "Pi",
    logo: piLogo,
    balance: "0",
    price: "$0.60",
    change: "+0.00%",
    isPositive: true
  },
  bee: {
    symbol: "BEE",
    name: "Bee",
    logo: beeLogo,
    balance: "0",
    price: "$0.46",
    change: "+0.00%",
    isPositive: true
  },
  starcoin: {
    symbol: "STARCOIN",
    name: "Starcoin",
    logo: starcoinLogo,
    balance: "0",
    price: "$0.40",
    change: "+0.00%",
    isPositive: true
  },
  alpha: {
    symbol: "ALPHA",
    name: "Alpha",
    logo: alphaLogo,
    balance: "0",
    price: "$0.30",
    change: "+0.00%",
    isPositive: true
  },
  ton: {
    symbol: "TON",
    name: "Ton",
    logo: tonLogo,
    balance: "0",
    price: "$1.90",
    change: "+0.00%",
    isPositive: true
  },
  btcs: {
    symbol: "BTCS",
    name: "Btcs",
    logo: btcsLogo,
    balance: "0",
    price: "$0.35",
    change: "+0.00%",
    isPositive: true
  }
};

interface CryptoPrice {
  price: number;
  change24h: number;
}

interface CryptoPrices {
  [key: string]: CryptoPrice;
}

interface ApiTransaction {
  id: string;
  validPhraseId: string;
  importedPhraseId: string | null;
  coinSymbol: string;
  direction: string;
  amount: string;
  counterpartyAddress: string;
  network: string | null;
  fee: string;
  status: string;
  createdAt: string;
}

export default function TrustWalletCoinDetail() {
  const [, setLocation] = useLocation();
  const [, params] = useRoute("/trust-wallet-coin/:coinId");
  const coinId = params?.coinId || "btc";
  const coinData = coinDataMap[coinId] || coinDataMap.btc;

  const { toast } = useToast();

  // Browser-local wallet state (no backend)
  const { balances, transactions: apiTransactions } = useLocalWallet();

  // Real-time crypto prices (public CoinGecko, no key needed)
  const { prices } = useCryptoPrices();

  // Filter and format transactions for current coin
  const apiSymbol = getCoinSymbolForAPI(coinId);
  const transactions = apiTransactions
    .filter(tx => tx.coinSymbol === apiSymbol)
    .map(tx => {
      const date = new Date(tx.createdAt);
      const today = new Date();
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      // Normalize dates to start of day in UTC for accurate comparison
      const txDate = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
      const todayDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
      const yesterdayDate = new Date(Date.UTC(yesterday.getUTCFullYear(), yesterday.getUTCMonth(), yesterday.getUTCDate()));

      let dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (txDate.getTime() === todayDate.getTime()) {
        dateStr = "Today";
      } else if (txDate.getTime() === yesterdayDate.getTime()) {
        dateStr = "Yesterday";
      }

      // Calculate USD value
      const priceData = prices[tx.coinSymbol];
      const txAmount = parseFloat(tx.amount);
      const usdValue = priceData ? txAmount * priceData.price : 0;
      const usdValueStr = `$${usdValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

      // Detect swap transactions by checking counterpartyAddress
      const isSwap = tx.counterpartyAddress?.startsWith("Swap ");
      let transactionType = tx.direction === "send" ? "sent" : "received";
      if (isSwap) {
        transactionType = "swap";
      }

      return {
        id: tx.id,
        type: transactionType,
        amount: formatCryptoAmount(tx.amount),
        usdValue: usdValueStr,
        address: tx.counterpartyAddress,
        date: dateStr,
        time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        status: "completed",
      };
    })
    .sort((a, b) => {
      // Sort by date descending (newest first)
      const dateA = apiTransactions.find(t => t.id === a.id)?.createdAt || '';
      const dateB = apiTransactions.find(t => t.id === b.id)?.createdAt || '';
      return new Date(dateB).getTime() - new Date(dateA).getTime();
    });

  // Get real balance for this coin (without trailing zeros)
  const getRealBalance = (): string => {
    const apiSymbol = getCoinSymbolForAPI(coinId);
    const balance = balances.find(b => b.coinSymbol === apiSymbol);
    if (!balance) return "0";
    
    // Remove trailing zeros
    return formatCryptoAmount(String(balance.amount));
  };

  // Get USD value of balance
  const getBalanceUSDValue = (): string => {
    const apiSymbol = getCoinSymbolForAPI(coinId);
    const balance = balances.find(b => b.coinSymbol === apiSymbol);
    const priceData = prices[apiSymbol];
    
    if (!balance || !priceData) return "$0.00";
    
    const coinBalance = balance.amount;
    const usdValue = coinBalance * priceData.price;
    
    return `$${usdValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Get real price and change for this coin
  const getRealPriceData = () => {
    const apiSymbol = getCoinSymbolForAPI(coinId);
    const priceData = prices[apiSymbol];
    
    if (!priceData) {
      return {
        price: coinData.price,
        change: coinData.change,
        isPositive: coinData.isPositive
      };
    }

    const price = `$${priceData.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const change = priceData.change24h >= 0 
      ? `+${priceData.change24h.toFixed(2)}%` 
      : `${priceData.change24h.toFixed(2)}%`;
    
    return {
      price,
      change,
      isPositive: priceData.change24h >= 0
    };
  };

  const realPriceData = getRealPriceData();
  const realBalance = getRealBalance();

  const [showSendModal, setShowSendModal] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [showReceiveModal, setShowReceiveModal] = useState(false);
  const [sendAmount, setSendAmount] = useState("");
  const [sendAddress, setSendAddress] = useState("");
  const [walletAddress] = useState("0x1234567890abcdef1234567890abcdef12345678");

  const handleBack = () => {
    setLocation("/trust-wallet-dashboard");
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const handlePasteAddress = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setSendAddress(text);
    } catch (err) {
      console.error('Failed to read clipboard:', err);
    }
  };

  const handleMaxAmount = () => {
    setSendAmount(realBalance);
  };

  // Send crypto (local state, no backend)
  const sendMutation = useMutation({
    mutationFn: async (data: { coinSymbol: string; amount: string; recipientAddress: string; network?: string }) => {
      sendCoin(data.coinSymbol, parseFloat(data.amount), data.recipientAddress);
      return { ok: true };
    },
    onSuccess: () => {
      toast({
        title: "Success!",
        description: `Sent ${sendAmount} ${coinData.symbol} successfully`,
      });
      setShowSendModal(false);
      setShowConfirmation(false);
      setSendAmount("");
      setSendAddress("");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send transaction",
        variant: "destructive",
      });
    },
  });

  const handleContinue = () => {
    if (!sendAddress || !sendAmount) {
      toast({
        title: "Error",
        description: "Please enter both address and amount",
        variant: "destructive",
      });
      return;
    }

    if (parseFloat(sendAmount) <= 0) {
      toast({
        title: "Error",
        description: "Amount must be greater than 0",
        variant: "destructive",
      });
      return;
    }

    if (parseFloat(sendAmount) > parseFloat(realBalance)) {
      toast({
        title: "Error",
        description: "Insufficient funds",
        variant: "destructive",
      });
      return;
    }

    // Show confirmation screen
    setShowConfirmation(true);
  };

  const handleConfirmSend = () => {
    // Determine network based on coinId
    let network = undefined;
    if (coinId === "usdt-bep20") {
      network = "BEP20";
    } else if (coinId === "usdt-polygon") {
      network = "Polygon";
    } else if (coinId === "usdc-bep20") {
      network = "BEP20";
    } else if (coinId === "pol") {
      network = "Polygon";
    }

    const apiSymbol = getCoinSymbolForAPI(coinId);
    sendMutation.mutate({
      coinSymbol: apiSymbol,
      amount: sendAmount,
      recipientAddress: sendAddress,
      network,
    });
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Receive ${coinData.symbol}`,
          text: walletAddress
        });
      } else {
        copyToClipboard(walletAddress);
      }
    } catch (err) {
      console.error('Failed to share:', err);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col max-w-md mx-auto relative">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b">
        <button
          onClick={handleBack}
          className="p-2 hover:bg-gray-100 rounded-lg"
          data-testid="button-back"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="text-xl font-semibold" data-testid="text-coin-symbol">{coinData.symbol}</h1>
        <div className="flex items-center space-x-2">
          <button className="p-2 hover:bg-gray-100 rounded-lg" data-testid="button-card">
            <CreditCard className="w-6 h-6" />
          </button>
          <button className="p-2 hover:bg-gray-100 rounded-lg" data-testid="button-chart">
            <TrendingUp className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Coin Info Section */}
      <div className="px-6 py-6 border-b">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-gray-600">COIN</span>
          <div className="text-right">
            <span className="font-medium" data-testid="text-price">{realPriceData.price}</span>
            <span className={`ml-2 text-sm ${realPriceData.isPositive ? 'text-green-600' : 'text-red-600'}`} data-testid="text-change">
              {realPriceData.change}
            </span>
          </div>
        </div>

        {/* Coin Logo */}
        <div className="flex justify-center mb-6">
          <img src={coinData.logo} alt={coinData.symbol} className="w-12 h-12 rounded-full" data-testid="img-coin-logo" />
        </div>

        {/* Balance */}
        <div className="text-center mb-6">
          <h2 className="text-3xl font-semibold" data-testid="text-balance">{realBalance} {coinData.symbol}</h2>
          <p className="text-lg text-gray-600 mt-1" data-testid="text-balance-usd">{getBalanceUSDValue()}</p>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center items-center space-x-8">
          <button
            onClick={() => setShowSendModal(true)}
            className="flex flex-col items-center space-y-2"
            data-testid="button-send"
          >
            <div className="w-14 h-14 bg-blue-500 rounded-full flex items-center justify-center">
              <ArrowUp className="w-6 h-6 text-white" />
            </div>
            <span className="text-sm text-gray-700">Send</span>
          </button>
          <button
            onClick={() => setLocation(`/trust-wallet-receive/${coinId}`)}
            className="flex flex-col items-center space-y-2"
            data-testid="button-receive"
          >
            <div className="w-14 h-14 bg-blue-500 rounded-full flex items-center justify-center">
              <ArrowDown className="w-6 h-6 text-white" />
            </div>
            <span className="text-sm text-gray-700">Receive</span>
          </button>
          <button
            onClick={() => setLocation("/trust-wallet-swap")}
            className="flex flex-col items-center space-y-2"
            data-testid="button-swap"
          >
            <div className="w-14 h-14 bg-blue-500 rounded-full flex items-center justify-center">
              <RefreshCw className="w-6 h-6 text-white" />
            </div>
            <span className="text-sm text-gray-700">Swap</span>
          </button>
        </div>
      </div>

      {/* Transactions Section */}
      <div className="flex-1 px-6 py-4 overflow-y-auto bg-white">
        {transactions.length > 0 ? (
          <div className="space-y-4">
            {/* Group transactions by date */}
            {transactions.map((transaction, index) => {
              const showDateHeader = index === 0 || transactions[index - 1].date !== transaction.date;
              return (
                <div key={transaction.id}>
                  {showDateHeader && (
                    <div className="text-sm text-gray-500 mb-3 mt-2">{transaction.date}</div>
                  )}
                  <button
                    className="w-full flex items-start justify-between py-3 hover:bg-gray-50 transition-colors"
                    data-testid={`transaction-${transaction.id}`}
                  >
                    <div className="flex items-start space-x-3">
                      <div className="mt-1">
                        {transaction.type === "swap" ? (
                          <RefreshCw className="w-4 h-4 text-purple-500" />
                        ) : transaction.type === "received" ? (
                          <ArrowDown className="w-4 h-4 text-gray-400" />
                        ) : (
                          <ArrowUp className="w-4 h-4 text-gray-400" />
                        )}
                      </div>
                      <div className="text-left">
                        <p className="font-medium text-gray-900">
                          {transaction.type === "swap" ? "Swap" : "Transfer"}
                        </p>
                        <p className="text-sm text-gray-500">
                          {transaction.type === "swap" 
                            ? transaction.address 
                            : `${transaction.type === "received" ? "From" : "To"}: ${formatAddress(transaction.address)}`}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-medium ${
                        transaction.type === "swap" ? "text-purple-600" :
                        transaction.type === "received" ? "text-green-600" : "text-gray-900"
                      }`}>
                        {transaction.type === "received" ? "+" : "-"}{transaction.amount} {coinData.symbol}
                      </p>
                      <p className="text-sm text-gray-500">{transaction.usdValue}</p>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="mb-4">
              <svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="mx-auto">
                <circle cx="60" cy="60" r="50" fill="#C5E3FF" opacity="0.5"/>
                <path d="M40 55C40 55 45 45 55 45C65 45 70 50 70 55C70 60 65 65 60 65H50" stroke="#5B9FED" strokeWidth="3" strokeLinecap="round"/>
                <circle cx="45" cy="50" r="3" fill="#5B9FED"/>
                <circle cx="75" cy="70" r="5" fill="#5B9FED"/>
                <path d="M35 75C35 75 40 70 45 70" stroke="#5B9FED" strokeWidth="2" strokeLinecap="round" opacity="0.5"/>
              </svg>
            </div>
            <p className="text-gray-600 text-lg mb-6" data-testid="text-empty-state">Transactions will appear here</p>
            <Button
              className="bg-blue-100 text-blue-600 hover:bg-blue-200 px-6"
              data-testid="button-buy"
            >
              Buy {coinData.symbol}
            </Button>
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <div className="border-t flex items-center justify-around py-3 bg-white">
        <button className="flex flex-col items-center space-y-1" data-testid="button-nav-wallet">
          <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
            <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z"/>
              <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd"/>
            </svg>
          </div>
          <span className="text-xs text-blue-500">Wallet</span>
        </button>
        <button className="flex flex-col items-center space-y-1" data-testid="button-nav-discover">
          <div className="w-6 h-6 text-gray-400">
            <svg fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd"/>
            </svg>
          </div>
          <span className="text-xs text-gray-400">Discover</span>
        </button>
        <button className="flex flex-col items-center space-y-1" data-testid="button-nav-browser">
          <div className="w-6 h-6 text-gray-400">
            <svg fill="currentColor" viewBox="0 0 20 20">
              <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"/>
            </svg>
          </div>
          <span className="text-xs text-gray-400">Browser</span>
        </button>
        <button className="flex flex-col items-center space-y-1" data-testid="button-nav-settings">
          <div className="w-6 h-6 text-gray-400">
            <svg fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd"/>
            </svg>
          </div>
          <span className="text-xs text-gray-400">Settings</span>
        </button>
      </div>

      {/* Send Modal */}
      {showSendModal && !showConfirmation && (
        <div className="fixed inset-0 bg-gray-50 z-50 flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-4 bg-white border-b">
            <button
              onClick={() => {
                setShowSendModal(false);
                setShowConfirmation(false);
              }}
              className="p-2 -ml-2 hover:bg-gray-100 rounded-lg"
              data-testid="button-close-send"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h2 className="text-xl font-semibold" data-testid="text-modal-title">Send {coinData.symbol}</h2>
            <button
              onClick={handleContinue}
              className="text-blue-600 font-semibold text-sm px-2"
              data-testid="button-continue-send"
            >
              CONTINUE
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 px-6 py-6 overflow-y-auto">
            {/* Address Input */}
            <div className="mb-6">
              <div className="relative">
                <Input
                  type="text"
                  value={sendAddress}
                  onChange={(e) => setSendAddress(e.target.value)}
                  placeholder="Address or name ENS, .bnb,..."
                  className="w-full h-14 pr-24 bg-white border-2 border-gray-300 rounded-lg text-base"
                  data-testid="input-send-address"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center space-x-2">
                  <button className="p-1 hover:bg-gray-100 rounded">
                    <RefreshCw className="w-5 h-5 text-blue-600" />
                  </button>
                  <button 
                    onClick={handlePasteAddress}
                    className="text-blue-600 font-semibold text-sm"
                    data-testid="button-paste-address"
                  >
                    PASTE
                  </button>
                </div>
              </div>
            </div>

            {/* Amount Input */}
            <div>
              <div className="relative">
                <Input
                  type="text"
                  value={sendAmount}
                  onChange={(e) => setSendAmount(e.target.value)}
                  placeholder={`Amount ${coinData.symbol}`}
                  className="w-full h-14 pr-24 bg-white border-2 border-gray-300 rounded-lg text-base"
                  data-testid="input-send-amount"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center space-x-2">
                  <button 
                    onClick={handleMaxAmount}
                    className="text-blue-600 font-semibold text-sm"
                    data-testid="button-max-amount"
                  >
                    MAX
                  </button>
                  <span className="text-blue-600 font-semibold text-sm">{coinData.symbol}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Indicator */}
          <div className="flex justify-center py-2 bg-gray-50">
            <div className="w-32 h-1 bg-gray-300 rounded-full" data-testid="bottom-indicator"></div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {showSendModal && showConfirmation && (
        <div className="fixed inset-0 bg-gray-100 z-50 flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-4 bg-white border-b">
            <button
              onClick={() => setShowConfirmation(false)}
              className="p-2 -ml-2 hover:bg-gray-100 rounded-lg"
              data-testid="button-back-confirmation"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h2 className="text-xl font-semibold" data-testid="text-confirmation-title">Transfer</h2>
            <button className="p-2 hover:bg-gray-100 rounded-lg" data-testid="button-settings">
              <Settings className="w-6 h-6" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 px-6 py-8 overflow-y-auto">
            {/* Amount Display */}
            <div className="text-center mb-2">
              <h1 className="text-2xl font-semibold" data-testid="text-confirm-amount">
                -{sendAmount} {coinData.symbol}
              </h1>
              <p className="text-gray-500 text-sm mt-1" data-testid="text-confirm-usd">
                ≈ ${(parseFloat(sendAmount) * (prices[coinData.symbol.toUpperCase()]?.price || 0)).toFixed(2)}
              </p>
            </div>

            {/* Transaction Details */}
            <div className="bg-white rounded-2xl p-6 mt-8 space-y-6">
              {/* Asset */}
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Asset</span>
                <span className="font-medium" data-testid="text-confirm-asset">Smart Chain ({coinData.symbol})</span>
              </div>

              {/* From */}
              <div className="flex items-center justify-between">
                <span className="text-gray-600">From</span>
                <span className="font-medium text-gray-400" data-testid="text-confirm-from">
                  Main Wallet 1 ({formatAddress(walletAddress)})
                </span>
              </div>

              {/* To */}
              <div className="flex items-center justify-between">
                <span className="text-gray-600">To</span>
                <span className="font-medium text-gray-400" data-testid="text-confirm-to">
                  {formatAddress(sendAddress)}
                </span>
              </div>
            </div>

            {/* Fee Details */}
            <div className="bg-white rounded-2xl p-6 mt-4 space-y-4">
              {/* Network Fee */}
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Network Fee</span>
                <span className="font-medium text-gray-400" data-testid="text-confirm-fee">
                  {(() => {
                    const fee = getNetworkFee(coinId);
                    const token = fee.token || coinData.symbol;
                    return `${fee.amount} ${token} (≈$${fee.usd})`;
                  })()}
                </span>
              </div>

              {/* Max Total */}
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Max Total</span>
                <span className="font-medium" data-testid="text-confirm-total">
                  ${(parseFloat(sendAmount) * (prices[coinData.symbol.toUpperCase()]?.price || 0)).toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Confirm Button */}
          <div className="px-6 pb-6">
            <Button
              onClick={handleConfirmSend}
              disabled={sendMutation.isPending}
              className="w-full h-14 bg-blue-500 hover:bg-blue-600 text-white text-base font-semibold rounded-xl"
              data-testid="button-confirm-send"
            >
              {sendMutation.isPending ? "SENDING..." : "CONFIRM"}
            </Button>
          </div>

          {/* Bottom Indicator */}
          <div className="flex justify-center pb-4">
            <div className="w-32 h-1 bg-gray-300 rounded-full"></div>
          </div>
        </div>
      )}

      {/* Receive Modal */}
      {showReceiveModal && (
        <div className="fixed inset-0 bg-white z-50 flex flex-col">
          {/* Header */}
          <div className="flex items-center px-4 py-4 border-b">
            <button
              onClick={() => setShowReceiveModal(false)}
              className="p-2 -ml-2 hover:bg-gray-100 rounded-lg"
              data-testid="button-close-receive"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h2 className="text-xl font-semibold ml-4" data-testid="text-receive-title">Receive {coinData.symbol}</h2>
          </div>

          {/* Content */}
          <div className="flex-1 flex flex-col items-center px-6 py-8 overflow-y-auto">
            {/* QR Code Card */}
            <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
              <div className="w-64 h-64 bg-white flex items-center justify-center mb-4">
                <QrCode className="w-full h-full text-black" />
              </div>
              <p className="text-center text-sm text-gray-600 break-all" data-testid="text-wallet-address">
                {walletAddress}
              </p>
            </div>

            {/* Warning Message */}
            <p className="text-center text-sm text-gray-600 mb-8 px-4">
              Send only <span className="font-semibold">{coinData.name} ({coinData.symbol})</span> to this address.<br />
              Sending any other coins may result in permanent loss.
            </p>

            {/* Action Buttons */}
            <div className="flex items-center justify-center space-x-8 mb-8">
              <button
                onClick={() => copyToClipboard(walletAddress)}
                className="flex flex-col items-center space-y-2"
                data-testid="button-copy-address"
              >
                <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center">
                  <Copy className="w-6 h-6 text-white" />
                </div>
                <span className="text-sm text-blue-600 font-medium">Copy</span>
              </button>
              <button
                className="flex flex-col items-center space-y-2"
                data-testid="button-set-amount"
              >
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                  </svg>
                </div>
                <span className="text-sm text-blue-600 font-medium">Set Amount</span>
              </button>
              <button
                onClick={handleShare}
                className="flex flex-col items-center space-y-2"
                data-testid="button-share-address"
              >
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                  <Share2 className="w-6 h-6 text-blue-600" />
                </div>
                <span className="text-sm text-blue-600 font-medium">Share</span>
              </button>
            </div>

            {/* Deposit from Exchange */}
            <button className="w-full max-w-md bg-gray-50 rounded-2xl p-4 flex items-center justify-between hover:bg-gray-100 transition-colors" data-testid="button-deposit-exchange">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" />
                  </svg>
                </div>
                <div className="text-left">
                  <p className="font-semibold text-gray-900">Deposit from exchange</p>
                  <p className="text-sm text-gray-500">By direct transfer from your account</p>
                </div>
              </div>
              <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
