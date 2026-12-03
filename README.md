# Glassplit ☕
**Hey Builder on YouTube · Episode 03** &nbsp; / &nbsp; Next.js • TypeScript • Browser OCR

> Five friends owe $57. Jules only ordered a $3.50 espresso. Should that coffee cost $11.40?

Glassplit reads a café receipt, lets everyone claim their dishes, and accounts for every cent. Try the Night Owl example, then change who shares the fries.

![Glassplit showing the Night Owl receipt and scanner](code/public/preview.jpg)

## Pick your starting point

- **Build it with Codex** — [open the episode prompt](prompt/HeyBuilder_EP03_Glassplit_Codex_Prompt.md) and give it to your coding agent in a fresh project.
- **Run the finished app** — [explore the source](code/) or use the commands below with Node.js 22 or 24 and npm.

```sh
git clone https://github.com/MoAshouri/glassplit.git
cd glassplit/code
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). For a production build, run `npm run build` followed by `npm start`. Run `npm test` to check the receipt parser and allocation rules.

## Try it in a minute

1. Choose **Try café receipt** for an editable example. To test recognition yourself, upload the [English receipt](code/public/receipt.png) or [Armenian receipt](code/public/armenian.png) instead. Both are in USD.
2. Change the $14 burger to $40. Look for a $26 mismatch, then restore the price.
3. Assign each item below and open **See the split**. Expand any name for a breakdown, then copy the summary to your group chat.

| Friend | Order | Total |
| --- | --- | ---: |
| Jules | Double espresso | $3.50 |
| Sam | Smash burger + half the fries | $17.00 |
| Cleo | Mushroom toast + a third of the brownies | $14.25 |
| Nico | Soup + half the fries + a third of the brownies | $13.50 |
| Bea | Iced chai + a third of the brownies | $8.75 |
| **Table** | **Equal split would be $11.40 each** | **$57.00** |

## How it works

The dev and build scripts copy the Tesseract.js worker, WebAssembly engines and English and Armenian language data into `public/ocr`. These files load on demand from the app’s own origin. Images are processed locally. Review item names, amounts and currency before splitting, especially on faint or mixed-language receipts. Use a mobile browser with camera access or upload an existing image. If refreshing loses the preview, reattach the photo. Structured draft data stays in local storage until you start a new bill.

[The allocation engine](code/lib/bill.ts) uses integer cents. Selected diners share each item equally. Service, extra tax, tip and discounts follow food shares. Largest remainders receive any leftover cents, with ties settled in diner order. For $10 shared three ways the result is $3.34, $3.33 and $3.33.

## From the Hey Builder workbench

Search **Hey Builder Glassplit** on YouTube for the build walkthrough. Try a twist for your own fork — how would you split a pizza when one person eats five slices and the other eats three?
