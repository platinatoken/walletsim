import { useState } from "react";
import { useLocation } from "wouter";
import { Bell, Menu, ArrowUpCircle, ArrowDownCircle, CreditCard, RefreshCw } from "lucide-react";
import bitcoinLogo from "@assets/WhatsApp Image 2025-10-09 at 11.57.38_268eff84_1760007554160.jpg";
import ethereumLogo from "@assets/WhatsApp Image 2025-10-07 at 07.14.04_6ba4b1a1_1760005436419.jpg";
import bnbLogo from "@assets/WhatsApp Image 2025-10-07 at 07.14.12_e0448d8c_1760006933760.jpg";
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
import { useCryptoPrices } from "@/lib/prices";
import { useLocalWallet } from "@/lib/wallet-local";

interface CryptoPrice {
  price: number;
  change24h: number;
}

interface CryptoPrices {
  [key: string]: CryptoPrice;
}

export default function TrustWalletDashboard() {
  const [, setLocation] = useLocation();

  // Browser-local balances (no backend)
  const { balances } = useLocalWallet();
  const { prices } = useCryptoPrices();

  // Helper to get balance for a specific coin
  const getBalance = (coinSymbol: string): string => {
    const balance = balances.find(b => b.coinSymbol === coinSymbol);
    return balance ? String(balance.amount) : "0";
  };

  // Helper to format balance for dashboard display (simplified decimals)
  const formatBalanceForDisplay = (coinSymbol: string): string => {
    const balance = getBalance(coinSymbol);
    const numBalance = parseFloat(balance);
    
    if (numBalance === 0) return "0";
    
    // Remove trailing zeros and unnecessary decimals
    // If balance is whole number, show as is (e.g., "5")
    // If has decimals, show up to 4 significant decimals without trailing zeros (e.g., "5.4", "0.0012")
    if (Number.isInteger(numBalance)) {
      return numBalance.toString();
    }
    
    // Remove trailing zeros from decimal
    return parseFloat(numBalance.toFixed(8)).toString();
  };

  // Helper to format price display
  const formatPrice = (coinSymbol: string) => {
    const priceData = prices[coinSymbol];
    if (!priceData) return { price: "$0.00", change: "+0.00%" };
    
    const price = `$${priceData.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const change = priceData.change24h >= 0 
      ? `+${priceData.change24h.toFixed(2)}%` 
      : `${priceData.change24h.toFixed(2)}%`;
    
    return { price, change, isPositive: priceData.change24h >= 0 };
  };

  // Helper to get USD value for a coin balance
  const getUSDValue = (coinSymbol: string): string => {
    const balance = getBalance(coinSymbol);
    const priceData = prices[coinSymbol];
    
    if (!priceData) return "$0.00";
    
    const coinBalance = parseFloat(balance);
    const usdValue = coinBalance * priceData.price;
    
    return `$${usdValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Helper to get numeric USD value for sorting
  const getNumericUSDValue = (coinSymbol: string): number => {
    const balance = getBalance(coinSymbol);
    const priceData = prices[coinSymbol];
    
    if (!priceData) return 0;
    
    const coinBalance = parseFloat(balance);
    return coinBalance * priceData.price;
  };

  // Define all coins with their data
  const coins = [
    { symbol: "BTC", name: "Bitcoin", logo: bitcoinLogo, route: "/trust-wallet-coin/btc" },
    { symbol: "ETH", name: "Ethereum", logo: ethereumLogo, route: "/trust-wallet-coin/eth" },
    { symbol: "BNB", name: "BNB", logo: bnbLogo, route: "/trust-wallet-coin/bnb" },
    { symbol: "BNBSC", name: "BNB Smart Chain", logo: bnbSmartChainLogo, route: "/trust-wallet-coin/bnbsc", id: "bnbsc" },
    { symbol: "USDTBEP20", name: "USDT BEP20", logo: usdtLogo, route: "/trust-wallet-coin/usdt-bep20", id: "usdt-bep20" },
    { symbol: "USDTPOLYGON", name: "USDT Polygon", logo: usdtLogo, route: "/trust-wallet-coin/usdt-polygon", id: "usdt-polygon" },
    { symbol: "POL", name: "Polygon", logo: polygonLogo, route: "/trust-wallet-coin/pol", id: "pol" },
    { symbol: "USDCBEP20", name: "USDC BEP20", logo: usdcLogo, route: "/trust-wallet-coin/usdc-bep20", id: "usdc-bep20" },
    { symbol: "PI", name: "Pi", logo: piLogo, route: "/trust-wallet-coin/pi", id: "pi" },
    { symbol: "BEE", name: "Bee", logo: beeLogo, route: "/trust-wallet-coin/bee", id: "bee" },
    { symbol: "STARCOIN", name: "Starcoin", logo: starcoinLogo, route: "/trust-wallet-coin/starcoin", id: "starcoin" },
    { symbol: "ALPHA", name: "Alpha", logo: alphaLogo, route: "/trust-wallet-coin/alpha", id: "alpha" },
    { symbol: "TON", name: "Ton", logo: tonLogo, route: "/trust-wallet-coin/ton", id: "ton" },
    { symbol: "BTCS", name: "Btcs", logo: btcsLogo, route: "/trust-wallet-coin/btcs", id: "btcs" },
  ];

  // Sort coins by USD value (highest first)
  const sortedCoins = [...coins].sort((a, b) => {
    const valueA = getNumericUSDValue(a.symbol);
    const valueB = getNumericUSDValue(b.symbol);
    return valueB - valueA;
  });

  // Calculate total balance in USD using real prices
  const totalBalance = balances.reduce((sum, b) => {
    const coinBalance = b.amount || 0;
    const coinPrice = prices[b.coinSymbol]?.price || 0;
    return sum + (coinBalance * coinPrice);
  }, 0);

  const formattedTotalBalance = totalBalance.toLocaleString('en-US', { 
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2 
  });

  return (
    <div className="min-h-screen bg-white flex flex-col pb-20">
      {/* Header */}
      <div className="bg-white px-6 py-4 flex items-center justify-between border-b border-gray-100">
        <button className="p-2" data-testid="button-notifications">
          <Bell className="w-6 h-6 text-gray-700" />
        </button>
        <button className="p-2" data-testid="button-menu">
          <Menu className="w-6 h-6 text-gray-700" />
        </button>
      </div>

      {/* Balance Section */}
      <div className="px-6 py-8 text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-2" data-testid="text-balance">
          {`$${formattedTotalBalance}`}
        </h1>
        <p className="text-gray-500 text-sm" data-testid="text-wallet-name">Main Wallet 1</p>
      </div>

      {/* Action Buttons */}
      <div className="px-6 pb-6">
        <div className="flex justify-center gap-4">
          <button 
            className="flex flex-col items-center gap-2"
            data-testid="button-send"
          >
            <div className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center">
              <ArrowUpCircle className="w-6 h-6 text-white" />
            </div>
            <span className="text-xs text-blue-500 font-medium">Send</span>
          </button>
          
          <button 
            onClick={() => setLocation("/trust-wallet-receive/bnb")}
            className="flex flex-col items-center gap-2"
            data-testid="button-receive"
          >
            <div className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center">
              <ArrowDownCircle className="w-6 h-6 text-white" />
            </div>
            <span className="text-xs text-blue-500 font-medium">Receive</span>
          </button>
          
          <button 
            className="flex flex-col items-center gap-2"
            data-testid="button-buy"
          >
            <div className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center">
              <CreditCard className="w-6 h-6 text-white" />
            </div>
            <span className="text-xs text-blue-500 font-medium">Buy</span>
          </button>
          
          <button 
            onClick={() => setLocation("/trust-wallet-swap")}
            className="flex flex-col items-center gap-2"
            data-testid="button-swap"
          >
            <div className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center">
              <RefreshCw className="w-6 h-6 text-white" />
            </div>
            <span className="text-xs text-blue-500 font-medium">Swap</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button className="flex-1 py-3 text-blue-500 border-b-2 border-blue-500 font-medium" data-testid="tab-tokens">
          Tokens
        </button>
        <button className="flex-1 py-3 text-gray-500 font-medium" data-testid="tab-nfts">
          NFTs
        </button>
      </div>

      {/* Token List - Sorted by Balance */}
      <div className="flex-1 px-6 py-4 overflow-y-auto">
        {sortedCoins.map((coin) => {
          const testId = coin.id || coin.symbol.toLowerCase();
          return (
            <button 
              key={coin.route}
              onClick={() => setLocation(coin.route)}
              className="w-full flex items-center justify-between py-4 hover:bg-gray-50 rounded-lg px-2"
              data-testid={`button-coin-${testId}`}
            >
              <div className="flex items-center gap-3">
                {coin.logo ? (
                  <img src={coin.logo} alt={coin.name} className="w-10 h-10 rounded-full" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 flex items-center justify-center">
                    <span className="text-white text-xl font-bold">{(coin as any).textLogo || coin.symbol[0]}</span>
                  </div>
                )}
                <div className="text-left">
                  <p className="font-medium text-gray-900">{coin.name}</p>
                  <p className="text-sm text-gray-500">
                    {formatPrice(coin.symbol).price}{" "}
                    <span className={formatPrice(coin.symbol).isPositive ? "text-green-500" : "text-red-500"}>
                      {formatPrice(coin.symbol).change}
                    </span>
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-medium text-gray-900">{formatBalanceForDisplay(coin.symbol)}</p>
                <p className="text-sm text-gray-500">{getUSDValue(coin.symbol)}</p>
              </div>
            </button>
          );
        })}

        {/* Add Tokens */}
        <button 
          className="w-full flex items-center gap-3 py-4 hover:bg-gray-50 rounded-lg px-2 mt-2"
          data-testid="button-add-tokens"
        >
          <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center">
            <span className="text-blue-500 text-2xl">+</span>
          </div>
          <span className="text-blue-500 font-medium">Add Tokens</span>
        </button>
      </div>

      {/* Floating Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 border-t border-gray-200 bg-white shadow-lg z-50">
        <div className="flex justify-around py-3">
          <button className="flex flex-col items-center gap-1 text-blue-500" data-testid="nav-wallet">
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M21 18v1c0 1.1-.9 2-2 2H5c-1.11 0-2-.9-2-2V5c0-1.1.89-2 2-2h14c1.1 0 2 .9 2 2v1h-9c-1.11 0-2 .9-2 2v8c0 1.1.89 2 2 2h9zm-9-2h10V8H12v8zm4-2.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>
            </svg>
            <span className="text-xs">Wallet</span>
          </button>
          
          <button className="flex flex-col items-center gap-1 text-gray-400" data-testid="nav-discover">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span className="text-xs">Discover</span>
          </button>
          
          <button className="flex flex-col items-center gap-1 text-gray-400" data-testid="nav-browser">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            <span className="text-xs">Browser</span>
          </button>
          
          <button className="flex flex-col items-center gap-1 text-gray-400" data-testid="nav-settings">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className="text-xs">Settings</span>
          </button>
        </div>
      </div>
    </div>
  );
}
