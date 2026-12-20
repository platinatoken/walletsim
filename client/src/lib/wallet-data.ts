export interface Asset {
  id: string;
  name: string;
  symbol: string;
  balance: string;
  usdValue: string;
  changePercent: string;
  icon: string;
  color: string;
}

export interface WalletData {
  totalBalance: string;
  totalChangePercent?: string;
  totalChangeValue?: string;
  assets: Asset[];
}

export const trustWalletData: WalletData = {
  totalBalance: "$4,827.39",
  assets: [
    {
      id: "bitcoin",
      name: "Bitcoin",
      symbol: "BTC",
      balance: "0.0543",
      usdValue: "$2,341.52",
      changePercent: "+2.45%",
      icon: "₿",
      color: "bg-orange-500"
    },
    {
      id: "ethereum",
      name: "Ethereum",
      symbol: "ETH",
      balance: "1.234",
      usdValue: "$2,485.87",
      changePercent: "-1.23%",
      icon: "Ξ",
      color: "bg-blue-600"
    },
    {
      id: "bnb",
      name: "BNB",
      symbol: "BNB",
      balance: "3.456",
      usdValue: "$2,658.00",
      changePercent: "+3.12%",
      icon: "B",
      color: "bg-yellow-500"
    },
    {
      id: "bnbsc",
      name: "BNB Smart Chain",
      symbol: "BNB",
      balance: "2.789",
      usdValue: "$2,145.00",
      changePercent: "+2.78%",
      icon: "B",
      color: "bg-yellow-600"
    },
    {
      id: "usdt",
      name: "Tether",
      symbol: "USDT",
      balance: "2,000",
      usdValue: "$2,000.00",
      changePercent: "0.00%",
      icon: "₮",
      color: "bg-green-500"
    }
  ]
};

export const coinbaseWalletData: WalletData = {
  totalBalance: "$7,234.12",
  totalChangePercent: "+2.01%",
  totalChangeValue: "+$142.34",
  assets: [
    {
      id: "ethereum",
      name: "Ethereum",
      symbol: "ETH",
      balance: "2.1478",
      usdValue: "$4,295.60",
      changePercent: "+1.8%",
      icon: "Ξ",
      color: "bg-gray-800"
    },
    {
      id: "bitcoin",
      name: "Bitcoin",
      symbol: "BTC",
      balance: "0.0675",
      usdValue: "$2,938.52",
      changePercent: "+2.4%",
      icon: "₿",
      color: "bg-orange-500"
    },
    {
      id: "usdc",
      name: "USD Coin",
      symbol: "USDC",
      balance: "1,000",
      usdValue: "$1,000.00",
      changePercent: "0.0%",
      icon: "$",
      color: "bg-blue-500"
    }
  ]
};

export const metamaskWalletData: WalletData = {
  totalBalance: "2.1478 ETH",
  assets: [
    {
      id: "ethereum",
      name: "Ethereum",
      symbol: "ETH",
      balance: "2.1478",
      usdValue: "$4,295.60",
      changePercent: "",
      icon: "Ξ",
      color: "bg-gray-800"
    },
    {
      id: "usdc",
      name: "USD Coin",
      symbol: "USDC",
      balance: "500.00",
      usdValue: "$500.00",
      changePercent: "",
      icon: "$",
      color: "bg-blue-500"
    },
    {
      id: "uni",
      name: "Uniswap",
      symbol: "UNI",
      balance: "25.0",
      usdValue: "$150.75",
      changePercent: "",
      icon: "🦄",
      color: "bg-pink-500"
    }
  ]
};

export const phantomWalletData: WalletData = {
  totalBalance: "12.45 SOL",
  assets: [
    {
      id: "solana",
      name: "Solana",
      symbol: "SOL",
      balance: "12.45",
      usdValue: "$892.50",
      changePercent: "",
      icon: "◎",
      color: "bg-gradient-to-r from-purple-400 to-blue-500"
    },
    {
      id: "usdc",
      name: "USD Coin",
      symbol: "USDC",
      balance: "250.00",
      usdValue: "$250.00",
      changePercent: "",
      icon: "$",
      color: "bg-blue-500"
    },
    {
      id: "ray",
      name: "Raydium",
      symbol: "RAY",
      balance: "45.20",
      usdValue: "$67.80",
      changePercent: "",
      icon: "⚡",
      color: "bg-gradient-to-r from-blue-400 to-cyan-400"
    }
  ]
};
