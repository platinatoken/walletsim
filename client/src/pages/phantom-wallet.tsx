import { useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, Settings, Copy, ArrowUp, ArrowDown, RefreshCw, Wallet, Image, Clock } from "lucide-react";
import SendReceiveModal from "@/components/send-receive-modal";
import { phantomWalletData } from "@/lib/wallet-data";

export default function PhantomWallet() {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"send" | "receive">("send");

  const openModal = (mode: "send" | "receive") => {
    setModalMode(mode);
    setModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Header */}
      <div className="bg-black p-4 border-b border-gray-800">
        <div className="flex items-center justify-between">
          <Link href="/">
            <button className="p-2">
              <ArrowLeft className="text-xl text-white w-6 h-6" />
            </button>
          </Link>
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-r from-phantom-purple to-phantom-dark rounded-full flex items-center justify-center">
              <span className="text-white text-sm">👻</span>
            </div>
            <h1 className="font-semibold text-lg">Phantom</h1>
          </div>
          <button className="p-2">
            <Settings className="text-xl text-white w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Wallet Address */}
      <div className="p-4 text-center border-b border-gray-800">
        <div className="w-20 h-20 bg-gradient-to-br from-phantom-purple to-phantom-dark rounded-full mx-auto mb-3 flex items-center justify-center">
          <span className="text-white font-bold text-2xl">👻</span>
        </div>
        <p className="text-sm text-gray-400 font-mono">7xKP...m9Qw</p>
        <button className="text-phantom-purple text-sm mt-1 flex items-center justify-center mx-auto">
          <Copy className="mr-1 w-3 h-3" />
          Copy Address
        </button>
      </div>

      {/* Balance */}
      <div className="p-6 text-center">
        <h2 className="text-4xl font-bold mb-1">{phantomWalletData.totalBalance}</h2>
        <p className="text-gray-400 mb-6">≈ $892.50 USD</p>
        
        <div className="flex justify-center space-x-3">
          <button
            onClick={() => openModal("send")}
            className="bg-phantom-purple text-white rounded-2xl px-8 py-3 font-medium"
          >
            Send
          </button>
          <button
            onClick={() => openModal("receive")}
            className="bg-gray-800 text-white rounded-2xl px-8 py-3 font-medium"
          >
            Receive
          </button>
          <button className="bg-gray-800 text-white rounded-2xl px-8 py-3 font-medium">
            Swap
          </button>
        </div>
      </div>

      {/* Tokens */}
      <div className="px-4 pb-24">
        <h3 className="font-semibold text-white mb-4">Tokens</h3>
        
        <div className="space-y-3">
          {phantomWalletData.assets.map((asset) => (
            <div
              key={asset.id}
              className="flex items-center justify-between p-4 bg-gray-900 rounded-xl"
            >
              <div className="flex items-center space-x-3">
                <div className={`w-12 h-12 ${asset.color} rounded-full flex items-center justify-center`}>
                  <span className="text-white font-bold">{asset.icon}</span>
                </div>
                <div>
                  <p className="font-medium text-white">{asset.name}</p>
                  <p className="text-sm text-gray-400">{asset.symbol}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-medium text-white">{asset.balance}</p>
                <p className="text-sm text-gray-400">{asset.usdValue}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-black border-t border-gray-800 p-4">
        <div className="flex justify-around">
          <button className="flex flex-col items-center space-y-1 text-phantom-purple">
            <Wallet className="text-xl w-6 h-6" />
            <span className="text-xs">Tokens</span>
          </button>
          <button className="flex flex-col items-center space-y-1 text-gray-400">
            <Image className="text-xl w-6 h-6" />
            <span className="text-xs">NFTs</span>
          </button>
          <button className="flex flex-col items-center space-y-1 text-gray-400">
            <RefreshCw className="text-xl w-6 h-6" />
            <span className="text-xs">Swap</span>
          </button>
          <button className="flex flex-col items-center space-y-1 text-gray-400">
            <Clock className="text-xl w-6 h-6" />
            <span className="text-xs">Activity</span>
          </button>
        </div>
      </div>

      <SendReceiveModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        mode={modalMode}
        walletType="phantom"
      />
    </div>
  );
}
