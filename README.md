# TrueCost

**Every other tool helps you buy. We help you not lose money on what you buy.**

TrueCost shows the *real* cost of owning electronics (laptops, phones, tablets, TVs, fridges, washing machines, ACs):
resale value over time, repair costs, electricity bill, fake-discount check, and whether a newer model is about to launch.
After purchase, the Vault reminds you about return windows and warranty, and tells you the best time to sell.

Built for PS-03: Reimagining Shopping with AI. Live: https://truecost-the-tafel.vercel.app

## What's inside
- `app/` — Next.js web app (landing, report, compact embed for the extension, Vault, extension page)
- `app/api/report` — report API: curated demo data, or live research (Tavily web search + Gemini)
- `lib/calc.js` — all money maths (real cost per year, electricity, expected repairs): fixed formulas, no AI
- `extension/` — Chrome extension (Manifest V3) for Amazon.in and Flipkart

## Run locally
```
npm install
npm run dev
```
Environment variables (set in Vercel, never commit them):
- `GEMINI_API_KEY` — reads the search results and writes the report
- `TAVILY_API_KEY` — free web search (1,000 searches/month) so reports are based on current web pages
- `GROQ_API_KEY` — optional fallback model

Without keys, the demo products still work fully.

## Install the extension
Download `public/truecost-extension.zip` (or open `/extension` on the live site), unzip, open `chrome://extensions`,
turn on Developer mode, click **Load unpacked** and select the unzipped folder.
