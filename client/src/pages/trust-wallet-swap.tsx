import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, ArrowDownUp, ChevronDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useCryptoPrices } from "@/lib/prices";
import { swapCoins, useLocalWallet } from "@/lib/wallet-local";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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

interface CryptoPrice {
  price: number;
  change24h: number;
}

interface CryptoPrices {
  [key: string]: CryptoPrice;
}

const coinsList = [
  { symbol: "BTC", name: "Bitcoin", logo: bitcoinLogo },
  { symbol: "ETH", name: "Ethereum", logo: ethereumLogo },
  { symbol: "BNB", name: "BNB", logo: bnbLogo },
  { symbol: "BNBSC", name: "BNB Smart Chain", logo: bnbSmartChainLogo },
  { symbol: "USDTBEP20", name: "USDT BEP20", logo: usdtLogo },
  { symbol: "USDTPOLYGON", name: "USDT Polygon", logo: usdtLogo },
  { symbol: "POL", name: "Polygon", logo: polygonLogo },
  { symbol: "USDCBEP20", name: "USDC BEP20", logo: usdcLogo },
  { symbol: "PI", name: "Pi", logo: piLogo },
  { symbol: "BEE", name: "Bee", logo: beeLogo },
  { symbol: "STARCOIN", name: "Starcoin", logo: starcoinLogo },
  { symbol: "ALPHA", name: "Alpha", logo: alphaLogo },
  { symbol: "TON", name: "Ton", logo: tonLogo },
  { symbol: "BTCS", name: "Btcs", logo: btcsLogo },
];


export default function TrustWalletSwap() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [fromCoin, setFromCoin] = useState("BTC");
  const [toCoin, setToCoin] = useState("ETH");
  const [fromAmount, setFromAmount] = useState("");
  const [toAmount, setToAmount] = useState("");
  const [isSwapping, setIsSwapping] = useState(false);
  const [swapProgress, setSwapProgress] = useState(0);

  const { data: swapDelaySetting } = useQuery<{ key: string; value: string }>({
    queryKey: ["swap-delay"],
    queryFn: async () => ({ key: "swapDelaySeconds", value: "6" }),
    staleTime: Infinity,
  });
  const parsedDelay = parseInt(swapDelaySetting?.value || "6");
  const swapDelaySeconds = isNaN(parsedDelay) || parsedDelay < 1 ? 6 : parsedDelay;

  const { prices: cryptoPrices } = useCryptoPrices();

  const { balances } = useLocalWallet();

  const getPrice = (symbol: string): number => {
    const priceSymbol = symbol === "BNBSC" ? "BNB" : 
                       symbol === "USDTBEP20" || symbol === "USDTPOLYGON" ? "USDT" :
                       symbol === "USDCBEP20" ? "USDC" : symbol;
    return cryptoPrices[priceSymbol]?.price || 0;
  };

  const getBalance = (symbol: string): number => {
    if (!balances || balances.length === 0) return 0;
    const balance = balances.find(b => b.coinSymbol === symbol);
    if (!balance) return 0;
    return balance.amount || 0;
  };

  useEffect(() => {
    if (fromAmount && parseFloat(fromAmount) > 0) {
      const fromPrice = getPrice(fromCoin);
      const toPrice = getPrice(toCoin);
      if (fromPrice > 0 && toPrice > 0) {
        const usdValue = parseFloat(fromAmount) * fromPrice;
        const toValue = usdValue / toPrice;
        setToAmount(toValue.toFixed(8));
      }
    } else {
      setToAmount("");
    }
  }, [fromAmount, fromCoin, toCoin, cryptoPrices]);

  const swapMutation = useMutation({
    mutationFn: async (data: { fromCoin: string; toCoin: string; fromAmount: string; toAmount: string }) => {
      swapCoins(data.fromCoin, data.toCoin, parseFloat(data.fromAmount), parseFloat(data.toAmount));
      return { ok: true };
    },
    onSuccess: () => {
      setIsSwapping(false);
      setSwapProgress(0);
      toast({
        title: "Swap Successful",
        description: `Swapped ${fromAmount} ${fromCoin} for ${toAmount} ${toCoin}`,
      });
      setFromAmount("");
      setToAmount("");
    },
    onError: (error: Error) => {
      setIsSwapping(false);
      setSwapProgress(0);
      toast({
        title: "Swap Failed",
        description: error.message || "Failed to complete swap",
        variant: "destructive",
      });
    },
  });

  const handleSwap = () => {
    if (!fromAmount || parseFloat(fromAmount) <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid amount to swap",
        variant: "destructive",
      });
      return;
    }

    const balance = getBalance(fromCoin);
    if (parseFloat(fromAmount) > balance) {
      toast({
        title: "Insufficient Balance",
        description: `You don't have enough ${fromCoin} to complete this swap`,
        variant: "destructive",
      });
      return;
    }

    if (fromCoin === toCoin) {
      toast({
        title: "Same Coin",
        description: "Cannot swap to the same coin",
        variant: "destructive",
      });
      return;
    }

    // Start loading animation
    setIsSwapping(true);
    setSwapProgress(0);
    
    const startTime = Date.now();
    const duration = swapDelaySeconds * 1000;
    
    const progressInterval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min((elapsed / duration) * 100, 100);
      setSwapProgress(progress);
      
      if (progress >= 100) {
        clearInterval(progressInterval);
        // Execute the actual swap
        swapMutation.mutate({
          fromCoin,
          toCoin,
          fromAmount,
          toAmount,
        });
      }
    }, 50);
  };

  const handleSwitchCoins = () => {
    const tempCoin = fromCoin;
    setFromCoin(toCoin);
    setToCoin(tempCoin);
    setFromAmount("");
    setToAmount("");
  };

  const handleMaxClick = () => {
    const balance = getBalance(fromCoin);
    setFromAmount(balance.toString());
  };

  const fromCoinData = coinsList.find(c => c.symbol === fromCoin);
  const toCoinData = coinsList.find(c => c.symbol === toCoin);

  const fromPrice = getPrice(fromCoin);
  const toPrice = getPrice(toCoin);
  const rate = fromPrice && toPrice ? (fromPrice / toPrice).toFixed(8) : "0";

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-[#3375BB] text-white p-4">
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate("/trust-wallet-dashboard")}
            className="p-2"
            data-testid="button-back"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1 className="text-lg font-semibold">Swap</h1>
          <div className="w-10" />
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div className="bg-gray-50 rounded-xl p-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-500">From</span>
            <span className="text-sm text-gray-500">
              Balance: {getBalance(fromCoin).toFixed(8)} {fromCoin}
            </span>
          </div>
          
          <div className="flex items-center space-x-3">
            <Select value={fromCoin} onValueChange={setFromCoin}>
              <SelectTrigger className="w-[140px] border-0 bg-transparent" data-testid="select-from-coin">
                <div className="flex items-center space-x-2">
                  {fromCoinData?.logo && (
                    <img src={fromCoinData.logo} alt={fromCoin} className="w-6 h-6 rounded-full" />
                  )}
                  <SelectValue />
                </div>
              </SelectTrigger>
              <SelectContent>
                {coinsList.map((coin) => (
                  <SelectItem key={coin.symbol} value={coin.symbol}>
                    <div className="flex items-center space-x-2">
                      <img src={coin.logo} alt={coin.name} className="w-5 h-5 rounded-full" />
                      <span>{coin.symbol}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <div className="flex-1">
              <Input
                type="number"
                step="0.00000001"
                placeholder="0.00"
                value={fromAmount}
                onChange={(e) => setFromAmount(e.target.value)}
                className="text-right text-xl border-0 bg-transparent focus-visible:ring-0"
                data-testid="input-from-amount"
              />
            </div>
          </div>
          
          <div className="flex justify-between items-center mt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleMaxClick}
              className="text-[#3375BB] text-sm h-6 px-2"
              data-testid="button-max"
            >
              MAX
            </Button>
            <span className="text-sm text-gray-500">
              ≈ ${fromAmount ? (parseFloat(fromAmount) * fromPrice).toFixed(2) : "0.00"}
            </span>
          </div>
        </div>

        <div className="flex justify-center">
          <Button
            variant="outline"
            size="icon"
            className="rounded-full border-2 border-[#3375BB]"
            onClick={handleSwitchCoins}
            data-testid="button-switch-coins"
          >
            <ArrowDownUp className="w-5 h-5 text-[#3375BB]" />
          </Button>
        </div>

        <div className="bg-gray-50 rounded-xl p-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-500">To</span>
            <span className="text-sm text-gray-500">
              Balance: {getBalance(toCoin).toFixed(8)} {toCoin}
            </span>
          </div>
          
          <div className="flex items-center space-x-3">
            <Select value={toCoin} onValueChange={setToCoin}>
              <SelectTrigger className="w-[140px] border-0 bg-transparent" data-testid="select-to-coin">
                <div className="flex items-center space-x-2">
                  {toCoinData?.logo && (
                    <img src={toCoinData.logo} alt={toCoin} className="w-6 h-6 rounded-full" />
                  )}
                  <SelectValue />
                </div>
              </SelectTrigger>
              <SelectContent>
                {coinsList.map((coin) => (
                  <SelectItem key={coin.symbol} value={coin.symbol}>
                    <div className="flex items-center space-x-2">
                      <img src={coin.logo} alt={coin.name} className="w-5 h-5 rounded-full" />
                      <span>{coin.symbol}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <div className="flex-1">
              <Input
                type="text"
                placeholder="0.00"
                value={toAmount}
                readOnly
                className="text-right text-xl border-0 bg-transparent focus-visible:ring-0"
                data-testid="input-to-amount"
              />
            </div>
          </div>
          
          <div className="flex justify-end mt-2">
            <span className="text-sm text-gray-500">
              ≈ ${toAmount ? (parseFloat(toAmount) * toPrice).toFixed(2) : "0.00"}
            </span>
          </div>
        </div>

        <div className="bg-gray-100 rounded-lg p-3">
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-500">Exchange Rate</span>
            <span className="text-gray-800">1 {fromCoin} = {rate} {toCoin}</span>
          </div>
        </div>

        {isSwapping ? (
          <div className="space-y-3">
            <div className="flex items-center justify-center space-x-3 py-4">
              <Loader2 className="w-6 h-6 animate-spin text-[#3375BB]" />
              <span className="text-lg font-medium text-gray-700">Processing swap...</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-[#3375BB] h-2 rounded-full transition-all duration-100"
                style={{ width: `${swapProgress}%` }}
              />
            </div>
            <p className="text-center text-sm text-gray-500">Please wait while we process your swap</p>
          </div>
        ) : (
          <Button
            onClick={handleSwap}
            disabled={!fromAmount || parseFloat(fromAmount) <= 0 || swapMutation.isPending || fromCoin === toCoin}
            className="w-full bg-[#3375BB] hover:bg-[#2860a0] text-white py-6 text-lg"
            data-testid="button-swap"
          >
            {swapMutation.isPending ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Completing...
              </>
            ) : (
              "Swap"
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
