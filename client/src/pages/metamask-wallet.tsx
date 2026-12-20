import { useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, MoreVertical, Copy, ChevronDown, ArrowUp, ArrowDown, RefreshCw } from "lucide-react";
import SendReceiveModal from "@/components/send-receive-modal";
import { metamaskWalletData } from "@/lib/wallet-data";

export default function MetaMaskWallet() {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"send" | "receive">("send");
  const [activeTab, setActiveTab] = useState<"assets" | "activity">("assets");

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
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-metamask-orange rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-bold">M</span>
            </div>
            <h1 className="font-semibold text-lg text-gray-800">MetaMask</h1>
          </div>
          <button className="p-2">
            <MoreVertical className="text-xl text-gray-700 w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Network & Account */}
      <div className="p-4 bg-gray-50 border-b border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2 bg-white rounded-full px-3 py-1 border">
            <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
            <span className="text-sm text-gray-700">Ethereum Mainnet</span>
            <ChevronDown className="text-xs text-gray-400 w-3 h-3" />
          </div>
          <button className="bg-white rounded-full p-2 border">
            <Copy className="text-gray-600 w-4 h-4" />
          </button>
        </div>
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full mx-auto mb-2 flex items-center justify-center">
            <span className="text-white font-bold text-xl">A1</span>
          </div>
          <p className="text-sm text-gray-600">Account 1</p>
          <p className="text-xs text-gray-400 font-mono">0x742d...92f3</p>
        </div>
      </div>

      {/* Balance */}
      <div className="p-6 text-center">
        <h2 className="text-3xl font-bold text-gray-800 mb-1">{metamaskWalletData.totalBalance}</h2>
        <p className="text-gray-500 mb-4">≈ $4,295.60 USD</p>
        
        <div className="flex justify-center space-x-4">
          <button
            onClick={() => openModal("send")}
            className="bg-metamask-orange text-white rounded-full px-6 py-3 font-medium"
          >
            Send
          </button>
          <button
            onClick={() => openModal("receive")}
            className="bg-gray-200 text-gray-700 rounded-full px-6 py-3 font-medium"
          >
            Receive
          </button>
          <button className="bg-gray-200 text-gray-700 rounded-full px-6 py-3 font-medium">
            Swap
          </button>
        </div>
      </div>

      {/* Assets & Activity Tabs */}
      <div className="px-4 pb-20">
        <div className="flex border-b border-gray-200 mb-4">
          <button
            onClick={() => setActiveTab("assets")}
            className={`flex-1 py-3 text-center font-medium ${
              activeTab === "assets"
                ? "text-metamask-orange border-b-2 border-metamask-orange"
                : "text-gray-500"
            }`}
          >
            Assets
          </button>
          <button
            onClick={() => setActiveTab("activity")}
            className={`flex-1 py-3 text-center font-medium ${
              activeTab === "activity"
                ? "text-metamask-orange border-b-2 border-metamask-orange"
                : "text-gray-500"
            }`}
          >
            Activity
          </button>
        </div>

        {/* Token List */}
        {activeTab === "assets" && (
          <div className="space-y-3">
            {metamaskWalletData.assets.map((asset) => (
              <div
                key={asset.id}
                className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50"
              >
                <div className="flex items-center space-x-3">
                  <div className={`w-10 h-10 ${asset.color} rounded-full flex items-center justify-center`}>
                    <span className="text-white font-bold">{asset.icon}</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-800">{asset.name}</p>
                    <p className="text-sm text-gray-500">{asset.symbol}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gray-800">{asset.balance}</p>
                  <p className="text-sm text-gray-500">{asset.usdValue}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "activity" && (
          <div className="text-center py-8">
            <p className="text-gray-500">No recent activity</p>
          </div>
        )}
      </div>

      <SendReceiveModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        mode={modalMode}
        walletType="metamask"
      />
    </div>
  );
}
