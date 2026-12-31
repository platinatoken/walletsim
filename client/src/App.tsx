import { Switch, Route, Router as WouterRouter } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Home from "@/pages/home";
import TrustWallet from "@/pages/trust-wallet";
import TrustWalletOnboarding from "@/pages/trust-wallet-onboarding";
import TrustWalletDashboard from "@/pages/trust-wallet-dashboard";
import TrustWalletCoinDetail from "@/pages/trust-wallet-coin-detail";
import TrustWalletReceive from "@/pages/trust-wallet-receive";
import TrustWalletImportSuccess from "@/pages/trust-wallet-import-success";
import TrustWalletSwap from "@/pages/trust-wallet-swap";
import CoinbaseWallet from "@/pages/coinbase-wallet";
import MetaMaskWallet from "@/pages/metamask-wallet";
import PhantomWallet from "@/pages/phantom-wallet";
import AdminPanel from "@/pages/admin";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/trust-wallet-onboarding" component={TrustWalletOnboarding} />
      <Route path="/trust-wallet-dashboard" component={TrustWalletDashboard} />
      <Route path="/trust-wallet-import-success" component={TrustWalletImportSuccess} />
      <Route path="/trust-wallet-receive/:coinId" component={TrustWalletReceive} />
      <Route path="/trust-wallet-swap" component={TrustWalletSwap} />
      <Route path="/trust-wallet-coin/:coinId" component={TrustWalletCoinDetail} />
      <Route path="/trust-wallet" component={TrustWallet} />
      <Route path="/coinbase-wallet" component={CoinbaseWallet} />
      <Route path="/metamask-wallet" component={MetaMaskWallet} />
      <Route path="/phantom-wallet" component={PhantomWallet} />
      <Route path="/admin" component={AdminPanel} />
      <Route component={NotFound} />
    </Switch>
  );
}

// Derived at runtime from where the app is actually served, so the same build
// works on /walletsim/ (github.io) and on / (custom domain) without a rebase.
const ROUTER_BASE = (() => {
  const marker = "/walletsim/";
  const path = window.location.pathname;
  const cut = path.indexOf(marker);
  return cut === -1 ? "/" : path.slice(0, cut + marker.length - 1);
})();

function App() {
  return (
    <WouterRouter base={ROUTER_BASE}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </QueryClientProvider>
    </WouterRouter>
  );
}

export default App;
