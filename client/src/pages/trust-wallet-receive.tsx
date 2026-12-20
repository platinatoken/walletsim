import { useRoute, useLocation } from "wouter";
import { useState, useEffect } from "react";
import { ArrowLeft, Copy, Share2, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { QRCodeSVG } from "qrcode.react";
import walletIconImage from "../assets/trust-wallet-shield.png";

const coinNames: Record<string, string> = {
  btc: "Bitcoin",
  eth: "Ethereum",
  bnb: "Smart Chain",
  bnbsc: "Smart Chain",
  "usdt-bep20": "USDT",
  "usdt-polygon": "USDT",
  pol: "Polygon",
  "usdc-bep20": "USDC",
  pi: "Pi",
  bee: "Bee",
  starcoin: "Starcoin",
  alpha: "Alpha",
  ton: "Ton",
  btcs: "Btcs",
};

const coinNetworks: Record<string, string> = {
  btc: "Bitcoin (BTC)",
  eth: "Ethereum (ETH)",
  bnb: "Smart Chain (BNB)",
  bnbsc: "Smart Chain (BNB)",
  "usdt-bep20": "BNB Smart Chain (BEP20)",
  "usdt-polygon": "Polygon Network",
  pol: "Polygon Network",
  "usdc-bep20": "BNB Smart Chain (BEP20)",
  pi: "Pi Network",
  bee: "Bee Network",
  starcoin: "Starcoin Network",
  alpha: "Alpha Network",
  ton: "Ton Network",
  btcs: "Btcs Network",
};

const coinAddressFields: Record<string, string> = {
  btc: "btcAddress",
  eth: "ethAddress",
  bnb: "bnbAddress",
  bnbsc: "bnbAddress",
  "usdt-bep20": "usdtBep20Address",
  "usdt-polygon": "usdtPolygonAddress",
  pol: "polygonAddress",
  "usdc-bep20": "usdcBep20Address",
  pi: "piAddress",
  bee: "beeAddress",
  starcoin: "starcoinAddress",
  alpha: "alphaAddress",
  ton: "tonAddress",
  btcs: "btcsAddress",
};

import { usePhraseAddress } from "@/lib/address";

export default function TrustWalletReceive() {
  const [, params] = useRoute("/trust-wallet-receive/:coinId");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const coinId = params?.coinId || "bnb";

  // Addresses now come from the visitor's own phrase, derived locally
  const { address } = usePhraseAddress(coinId);
  const coinName = coinNames[coinId] || "BNB";
  const networkName = coinNetworks[coinId] || "Smart Chain (BNB)";

  const copyToClipboard = async () => {
    if (address) {
      await navigator.clipboard.writeText(address);
      toast({
        title: "Copied!",
        description: "Address copied to clipboard",
      });
    }
  };

  const shareAddress = async () => {
    if (address && navigator.share) {
      try {
        await navigator.share({
          title: `Receive ${coinName}`,
          text: address,
        });
      } catch (error) {
        // User cancelled or error occurred
        console.log("Share cancelled");
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-white px-4 py-4 flex items-center">
        <button 
          onClick={() => setLocation(`/trust-wallet-coin/${coinId}`)} 
          className="p-2 -ml-2"
          data-testid="button-back"
        >
          <ArrowLeft className="w-6 h-6 text-gray-900" />
        </button>
        <h1 className="text-xl font-semibold text-gray-900 ml-3" data-testid="text-title">
          Receive {coinName === "Smart Chain" ? "BNB" : coinName}
        </h1>
      </div>

      {/* QR Code Section */}
      <div className="flex-1 flex flex-col items-center px-5 pt-16 pb-8">
        {address ? (
          <div className="w-full flex flex-col items-center">
            {/* QR Code Container */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-7 mb-12 mx-4" data-testid="qr-code-container" style={{ maxWidth: '360px', width: '90%' }}>
              <div className="flex justify-center mb-6">
                <QRCodeSVG 
                  value={address} 
                  size={260}
                  level="H"
                  includeMargin={false}
                  imageSettings={{
                    src: walletIconImage,
                    height: 50,
                    width: 50,
                    excavate: true,
                  }}
                />
              </div>
              <div className="text-center px-1">
                <p className="text-xs text-gray-600 font-mono break-all leading-relaxed tracking-tight" data-testid="text-address">
                  {address}
                </p>
              </div>
            </div>

            {/* Warning */}
            <div className="text-center mb-12 px-8">
              <p className="text-gray-700 text-sm leading-relaxed">
                Send only <span className="font-semibold">{networkName}</span> to this address.
              </p>
              <p className="text-gray-500 text-sm mt-1 leading-relaxed">
                Sending any other coins may result in permanent loss.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-center items-start gap-12 mb-10">
              <button 
                onClick={copyToClipboard}
                className="flex flex-col items-center gap-2.5"
                data-testid="button-copy"
              >
                <div className="w-16 h-16 rounded-full bg-blue-600 flex items-center justify-center shadow-sm">
                  <Copy className="w-5 h-5 text-white" strokeWidth={2} />
                </div>
                <span className="text-sm text-blue-600 font-medium">Copy</span>
              </button>

              <button 
                className="flex flex-col items-center gap-2.5"
                data-testid="button-set-amount"
              >
                <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center shadow-sm">
                  <Tag className="w-5 h-5 text-blue-400" strokeWidth={2} />
                </div>
                <span className="text-sm text-blue-400 font-medium">Set Amount</span>
              </button>

              <button 
                onClick={shareAddress}
                className="flex flex-col items-center gap-2.5"
                data-testid="button-share"
              >
                <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center shadow-sm">
                  <Share2 className="w-5 h-5 text-blue-400" strokeWidth={2} />
                </div>
                <span className="text-sm text-blue-400 font-medium">Share</span>
              </button>
            </div>

            {/* Deposit Info */}
            <div className="w-full px-4" style={{ maxWidth: '440px' }}>
              <div className="bg-white rounded-2xl p-4 flex items-center space-x-3 shadow-sm border border-gray-100">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center">
                    <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                    </svg>
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-base font-semibold text-gray-900 mb-0.5">Deposit from exchange</h3>
                  <p className="text-sm text-gray-500">By direct transfer from your account</p>
                </div>
                <button className="flex-shrink-0">
                  <ArrowLeft className="w-5 h-5 text-gray-400 transform rotate-180" />
                </button>
              </div>
            </div>
            
            {/* Bottom Indicator */}
            <div className="mt-8 flex justify-center">
              <div className="w-32 h-1 bg-gray-300 rounded-full"></div>
            </div>
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-600 text-lg mb-4">No address set for {coinName}</p>
            <p className="text-gray-500 text-sm">
              Please contact the administrator to set up the wallet address.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
