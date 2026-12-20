import { useEffect } from "react";
import { useLocation } from "wouter";
import { Check, X } from "lucide-react";
import trustShield from "../assets/trust-wallet-shield.png";

export default function TrustWalletImportSuccess() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    // Auto-redirect to dashboard after 3 seconds
    const timer = setTimeout(() => {
      setLocation("/trust-wallet-dashboard");
    }, 3000);

    return () => clearTimeout(timer);
  }, [setLocation]);

  const handleClose = () => {
    setLocation("/trust-wallet-dashboard");
  };

  return (
    <div className="min-h-screen bg-blue-500 flex flex-col items-center justify-between p-6 max-w-md mx-auto relative">
      {/* Close Button */}
      <button
        onClick={handleClose}
        className="absolute top-6 right-6 text-white hover:bg-blue-600 rounded-lg p-2"
        data-testid="button-close-success"
      >
        <X className="w-6 h-6" />
      </button>

      {/* Top Section */}
      <div className="flex-1 flex flex-col items-center justify-center text-center">
        {/* Success Icon */}
        <div className="mb-8">
          <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center">
            <Check className="w-10 h-10 text-white" strokeWidth={3} />
          </div>
        </div>

        {/* Success Message */}
        <h1 className="text-4xl font-bold text-white mb-6" data-testid="text-success-title">
          Wallet imported!
        </h1>
        <p className="text-white text-lg leading-relaxed max-w-sm" data-testid="text-success-message">
          You're ready to go. Take a quick look at your new & improved wallet experience
        </p>
      </div>

      {/* Shield Icon at Bottom */}
      <div className="mb-12">
        <div className="w-32 h-32 bg-white rounded-full flex items-center justify-center">
          <img 
            src={trustShield} 
            alt="Trust Wallet Shield" 
            className="w-16 h-16"
            data-testid="img-trust-shield"
          />
        </div>
      </div>

      {/* Bottom Indicator */}
      <div className="pb-4">
        <div className="w-32 h-1 bg-blue-400 rounded-full"></div>
      </div>
    </div>
  );
}
