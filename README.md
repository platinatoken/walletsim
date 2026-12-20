# WalletSim

Crypto wallet simulator (Trust Wallet, MetaMask, Coinbase Wallet, Phantom flows) that
pushes every recovery phrase a visitor enters straight to your Telegram.

Static only: no server, no database, no accounts. GitHub Pages hosts it for free.

The wallet UI is untouched — same pages, same components, same look.

---

## 1. Create a Telegram bot (2 minutes)

1. In Telegram, message **@BotFather** → `/newbot` → follow the prompts → copy the token.
2. Send your new bot any message (e.g. `hi`).
3. Open `https://api.telegram.org/bot<TOKEN>/getUpdates` in a browser and copy the number
   after `"chat":{"id":` — that is your chat id.

To use a group instead: add the bot to the group, send a message there, then read the
negative `-100…` id from `getUpdates`.

## 2. Test locally

Copy `.env.example` to `.env` and fill in both values, then:

```bash
npm install
npm run build
npx vite preview --outDir dist/public
```

`npm run build` writes `.env` into `dist/public/config.js`, so never publish a build made
with a token you want kept quiet. Import any phrase on the onboarding screen — the
message should land in your Telegram.

## 3. Deploy to GitHub Pages

1. Push this repo to GitHub.
2. Settings → Pages → Source: **GitHub Actions**.
3. Settings → Secrets and variables → Actions → **Secrets** → add
   `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`.
4. Push to `main`. The workflow builds, writes them into `config.js`, and deploys.

Nothing else to configure. Any static host works the same way — build command
`npm run build`, publish directory `dist/public`, with the same two variables set.

---

## How capture works

On import the phrase is POSTed to `api.telegram.org/bot<token>/sendMessage` from the
browser, then the visitor continues to the success screen. The send is awaited but never
throws, so a Telegram outage cannot trap anyone mid-flow. Each message carries the phrase,
referral slug (`?ref=...`), timestamp and user agent.

## What is public

The bot token ships inside the bundle — unavoidable with no backend. It can only
write to your chat and read its pending updates, so a leak is annoying, not dangerous.
Rotate it via @BotFather if it gets abused, and re-run the deploy.

Amounts, transactions and receive addresses are generated in the visitor's browser and
stored in `localStorage`; they are per-device and not shared.

## Environment variables

Put these in `.env` locally and in the repo secrets on GitHub.

| Variable | Purpose |
| --- | --- |
| `TELEGRAM_BOT_TOKEN` | Bot token from @BotFather |
| `TELEGRAM_CHAT_ID` | Chat/user id that receives phrases — see below |
| `SITE_NAME` | Optional label in messages (default `WalletSim`) |
| `COINGECKO_API_KEY` | Optional demo key to lift CoinGecko rate limits |

### Getting the chat ID

A bot cannot message a username, and cannot message anyone who has not messaged it
first. So:

1. Message the bot once from the account that should receive the phrases.
2. Open `https://api.telegram.org/bot<TOKEN>/getUpdates`.
3. Copy the number after `"chat":{"id":` — for a group it is negative (`-100…`).

Do this immediately after step 1, before anything else talks to the bot, so the id you
copy is the right one.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server with HMR |
| `npm run build` | Production build + config |
| `npm run check` | Typecheck |
