import { Link } from "wouter";
import { Shield, Coins, VenetianMask, Ghost, Settings } from "lucide-react";

export default function Home() {
  const wallets = [
    {
      id: "trust",
      name: "Trust Wallet",
      description: "The most trusted crypto wallet",
      icon: Shield,
      color: "bg-trust-blue",
      route: "/trust-wallet-onboarding"
    },
    {
      id: "coinbase",
      name: "Coinbase Wallet",
      description: "Your key to the world of crypto",
      icon: Coins,
      color: "bg-coinbase-blue",
      route: "/coinbase-wallet"
    },
    {
      id: "metamask",
      name: "MetaMask",
      description: "A crypto wallet & gateway to Web3",
      icon: VenetianMask,
      color: "bg-metamask-orange",
      route: "/metamask-wallet"
    },
    {
      id: "phantom",
      name: "Phantom",
      description: "A friendly Solana wallet",
      icon: Ghost,
      color: "bg-phantom-purple",
      route: "/phantom-wallet"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col">
      <div className="flex-1 flex flex-col justify-center items-center p-6">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Crypto Wallet Simulator
          </h1>
          <p className="text-gray-600">Choose a wallet to simulate</p>
        </div>
        
        <div className="grid grid-cols-1 gap-4 w-full max-w-sm">
          {wallets.map((wallet) => {
            const IconComponent = wallet.icon;
            return (
              <Link
                key={wallet.id}
                href={wallet.route}
                className="block"
              >
                <button className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-200 border border-gray-200 w-full">
                  <div className="flex items-center space-x-4">
                    <div className={`w-12 h-12 ${wallet.color} rounded-xl flex items-center justify-center`}>
                      <IconComponent className="text-white text-xl w-6 h-6" />
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-gray-800">{wallet.name}</h3>
                      <p className="text-sm text-gray-500">{wallet.description}</p>
                    </div>
                  </div>
                </button>
              </Link>
            );
          })}
        </div>
        
        {/* Admin Panel Link */}
        <div className="mt-8">
          <Link href="/admin">
            <button 
              className="flex items-center space-x-2 text-gray-500 hover:text-gray-700 transition-colors text-sm"
              data-testid="admin-panel-link"
            >
              <Settings className="w-4 h-4" />
              <span>Admin Panel</span>
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}
