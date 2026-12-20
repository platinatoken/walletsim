import { useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, Bell, ArrowUp, ArrowDown, Wallet, RefreshCw, TrendingUp, Settings } from "lucide-react";
import SendReceiveModal from "@/components/send-receive-modal";
import { trustWalletData } from "@/lib/wallet-data";

export default function TrustWallet() {
  const [, setLocation] = useLocation();
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"send" | "receive">("send");

  const openModal = (mode: "send" | "receive") => {
    setModalMode(mode);
    setModalOpen(true);
  };

  const getCoinId = (assetId: string): string | null => {
    const mapping: Record<string, string> = {
      'bitcoin': 'btc',
      'ethereum': 'eth',
      'bnb': 'bnb',
      'bnbsc': 'bnbsc',
    };
    return mapping[assetId] || null;
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-trust-blue text-white p-4">
        <div className="flex items-center justify-between">
          <Link href="/">
            <button className="p-2">
              <ArrowLeft className="text-xl w-6 h-6" />
            </button>
          </Link>
          <h1 className="font-semibold text-lg">Trust Wallet</h1>
          <button className="p-2">
            <Bell className="text-xl w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Balance Section */}
      <div className="bg-trust-blue text-white p-6 pb-8">
        <div className="text-center">
          <p className="text-sm opacity-80 mb-1">Total Balance</p>
          <h2 className="text-3xl font-bold mb-4">{trustWalletData.totalBalance}</h2>
          <div className="flex justify-center space-x-4">
            <button
              onClick={() => openModal("send")}
              className="bg-white bg-opacity-20 rounded-full px-6 py-3 flex items-center space-x-2"
            >
              <ArrowUp className="w-4 h-4" />
              <span>Send</span>
            </button>
            <button
              onClick={() => openModal("receive")}
              className="bg-white bg-opacity-20 rounded-full px-6 py-3 flex items-center space-x-2"
            >
              <ArrowDown className="w-4 h-4" />
              <span>Receive</span>
            </button>
          </div>
        </div>
      </div>

      {/* Assets List */}
      <div className="p-4 pb-24">
        <h3 className="font-semibold text-gray-800 mb-4">Assets</h3>
        <div className="space-y-3">
          {trustWalletData.assets.map((asset) => {
            const coinId = getCoinId(asset.id);
            return (
            <button
              key={asset.id}
              onClick={() => {
                if (coinId) {
                  setLocation(`/trust-wallet-coin/${coinId}`);
                }
              }}
              className="w-full flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
              data-testid={`button-asset-${asset.id}`}
              disabled={!coinId}
            >
              <div className="flex items-center space-x-3">
                <div className={`w-10 h-10 ${asset.color} rounded-full flex items-center justify-center`}>
                  <span className="text-white font-bold">{asset.icon}</span>
                </div>
                <div className="text-left">
                  <p className="font-medium">{asset.name}</p>
                  <p className="text-sm text-gray-500">{asset.balance} {asset.symbol}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-medium">{asset.usdValue}</p>
                <p className={`text-sm ${
                  asset.changePercent.startsWith('+') 
                    ? 'text-green-500' 
                    : asset.changePercent.startsWith('-')
                    ? 'text-red-500'
                    : 'text-gray-500'
                }`}>
                  {asset.changePercent}
                </p>
              </div>
            </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4">
        <div className="flex justify-around">
          <button className="flex flex-col items-center space-y-1 text-trust-blue">
            <Wallet className="text-xl w-6 h-6" />
            <span className="text-xs">Wallet</span>
          </button>
          <button className="flex flex-col items-center space-y-1 text-gray-400">
            <RefreshCw className="text-xl w-6 h-6" />
            <span className="text-xs">Swap</span>
          </button>
          <button className="flex flex-col items-center space-y-1 text-gray-400">
            <TrendingUp className="text-xl w-6 h-6" />
            <span className="text-xs">DeFi</span>
          </button>
          <button className="flex flex-col items-center space-y-1 text-gray-400">
            <Settings className="text-xl w-6 h-6" />
            <span className="text-xs">Settings</span>
          </button>
        </div>
      </div>

      <SendReceiveModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        mode={modalMode}
        walletType="trust"
      />
    </div>
  );
}
