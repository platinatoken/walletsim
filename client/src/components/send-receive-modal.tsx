import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, Copy, QrCode } from "lucide-react";

interface SendReceiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: "send" | "receive";
  walletType: string;
}

export default function SendReceiveModal({ isOpen, onClose, mode, walletType }: SendReceiveModalProps) {
  const [address, setAddress] = useState("");
  const [amount, setAmount] = useState("");

  const mockAddress = "0x742d35cc6bfb42b8dc7c3f8f2b8c9f4e92f3...";
  const currency = walletType === "phantom" ? "SOL" : "ETH";

  const handleSend = () => {
    // Mock send functionality
    console.log("Sending", amount, currency, "to", address);
    onClose();
  };

  const copyAddress = () => {
    navigator.clipboard.writeText(mockAddress);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-white rounded-t-3xl sm:rounded-lg border-0 p-0 bottom-0 sm:bottom-auto translate-y-0 sm:translate-y-[-50%] data-[state=open]:slide-in-from-bottom sm:data-[state=open]:slide-in-from-bottom-0">
        <div className="p-6 animate-slide-up sm:animate-none">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-800">
              {mode === "send" ? "Send" : "Receive"}
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {mode === "send" ? (
            <div className="space-y-4">
              <div>
                <Label htmlFor="address" className="text-sm font-medium text-gray-700">
                  To Address
                </Label>
                <Input
                  id="address"
                  type="text"
                  placeholder="Enter wallet address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="amount" className="text-sm font-medium text-gray-700">
                  Amount
                </Label>
                <div className="relative mt-2">
                  <Input
                    id="amount"
                    type="number"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="pr-16"
                  />
                  <span className="absolute right-3 top-3 text-gray-500 text-sm">
                    {currency}
                  </span>
                </div>
              </div>
              <Button
                onClick={handleSend}
                className="w-full mt-6 bg-blue-500 hover:bg-blue-600 text-white"
              >
                Send Transaction
              </Button>
            </div>
          ) : (
            <div className="text-center">
              <div className="w-48 h-48 bg-gray-100 rounded-2xl mx-auto mb-4 flex items-center justify-center">
                <QrCode className="h-24 w-24 text-gray-400" />
              </div>
              <p className="text-sm text-gray-600 mb-4">
                Scan QR code to receive payments
              </p>
              <div className="bg-gray-100 rounded-xl p-3 font-mono text-sm text-gray-700 break-all">
                {mockAddress}
              </div>
              <Button
                onClick={copyAddress}
                variant="secondary"
                className="w-full mt-4"
              >
                <Copy className="h-4 w-4 mr-2" />
                Copy Address
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
