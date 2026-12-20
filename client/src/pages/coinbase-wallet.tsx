import { useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, QrCode, ArrowUp, ArrowDown, CreditCard, RefreshCw, Home, BarChart3, Clock, User } from "lucide-react";
import SendReceiveModal from "@/components/send-receive-modal";
import { coinbaseWalletData } from "@/lib/wallet-data";

export default function CoinbaseWallet() {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"send" | "receive">("send");

  const openModal = (mode: "send" | "receive") => {
    setModalMode(mode);
    setModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <Link href="/">
            <button className="p-2">
              <ArrowLeft className="text-xl text-gray-700 w-6 h-6" />
            </button>
          </Link>
          <h1 className="font-semibold text-lg text-gray-800">Coinbase Wallet</h1>
          <button className="p-2">
            <QrCode className="text-xl text-gray-700 w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Portfolio Value */}
      <div className="p-6 text-center">
        <p className="text-sm text-gray-500 mb-1">Portfolio Value</p>
        <h2 className="text-4xl font-bold text-gray-800 mb-2">{coinbaseWalletData.totalBalance}</h2>
        <p className="text-green-500 font-medium">
          {coinbaseWalletData.totalChangeValue} ({coinbaseWalletData.totalChangePercent}) today
        </p>
      </div>

      {/* Action Buttons */}
      <div className="px-6 mb-6">
        <div className="grid grid-cols-4 gap-3">
          <button
            onClick={() => openModal("send")}
            className="flex flex-col items-center p-4 bg-coinbase-blue rounded-2xl text-white"
          >
            <ArrowUp className="text-xl mb-2 w-6 h-6" />
            <span className="text-xs">Send</span>
          </button>
          <button
            onClick={() => openModal("receive")}
            className="flex flex-col items-center p-4 bg-gray-100 rounded-2xl text-gray-700"
          >
            <ArrowDown className="text-xl mb-2 w-6 h-6" />
            <span className="text-xs">Receive</span>
          </button>
          <button className="flex flex-col items-center p-4 bg-gray-100 rounded-2xl text-gray-700">
            <CreditCard className="text-xl mb-2 w-6 h-6" />
            <span className="text-xs">Buy</span>
          </button>
          <button className="flex flex-col items-center p-4 bg-gray-100 rounded-2xl text-gray-700">
            <RefreshCw className="text-xl mb-2 w-6 h-6" />
            <span className="text-xs">Convert</span>
          </button>
        </div>
      </div>

      {/* Assets */}
      <div className="px-6 pb-24">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-800">Your assets</h3>
          <button className="text-coinbase-blue text-sm">View all</button>
        </div>
        
        <div className="space-y-4">
          {coinbaseWalletData.assets.map((asset) => (
            <div key={asset.id} className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className={`w-12 h-12 ${asset.color} rounded-full flex items-center justify-center`}>
                  <span className="text-white text-xl font-bold">{asset.icon}</span>
                </div>
                <div>
                  <p className="font-medium text-gray-800">{asset.name}</p>
                  <p className="text-sm text-gray-500">{asset.balance} {asset.symbol}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-medium text-gray-800">{asset.usdValue}</p>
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
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4">
        <div className="flex justify-around">
          <button className="flex flex-col items-center space-y-1 text-coinbase-blue">
            <Home className="text-xl w-6 h-6" />
            <span className="text-xs">Home</span>
          </button>
          <button className="flex flex-col items-center space-y-1 text-gray-400">
            <BarChart3 className="text-xl w-6 h-6" />
            <span className="text-xs">Assets</span>
          </button>
          <button className="flex flex-col items-center space-y-1 text-gray-400">
            <Clock className="text-xl w-6 h-6" />
            <span className="text-xs">Activity</span>
          </button>
          <button className="flex flex-col items-center space-y-1 text-gray-400">
            <User className="text-xl w-6 h-6" />
            <span className="text-xs">Profile</span>
          </button>
        </div>
      </div>

      <SendReceiveModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        mode={modalMode}
        walletType="coinbase"
      />
    </div>
  );
}
