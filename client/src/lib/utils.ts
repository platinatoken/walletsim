import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCryptoAmount(amount: string | number): string {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  if (isNaN(numAmount) || numAmount === 0) return "0";
  
  if (Number.isInteger(numAmount)) {
    return numAmount.toString();
  }
  
  return parseFloat(numAmount.toFixed(8)).toString();
}

export function formatAddress(address: string): string {
  if (!address || address.length < 16) return address;
  
  const first9 = address.slice(0, 9);
  const last6 = address.slice(-6);
  
  return `${first9}...${last6}`;
}
