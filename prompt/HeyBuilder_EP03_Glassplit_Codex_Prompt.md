# Build Glassplit for Hey Builder · Episode 03

Build and verify a complete, runnable, mobile-first web app named **Glassplit**. A group at a café photographs a receipt, checks the extracted items, taps who had what, and sees exactly what each person owes. A viewer watching the app silently should understand the transformation from paper receipt to personal totals. Use English for the interface and US dollars (USD) for every amount. Make the experience beautiful enough to film on a phone and a desktop.

Work in the current repository. Inspect its instructions and stack first. For a new project use Next.js App Router, React, and TypeScript with CSS variables or Tailwind. Follow existing conventions when the project already has an equivalent stack. Implement the app, run it, test the real flows, and fix issues you find. Keep setup simple enough for a creator to open locally and record immediately.

## The first frame

Open directly on the receipt workspace. The primary action is **Scan a receipt**. Offer **Upload photo**, **Try café receipt**, and a quieter **Enter manually** path. The first screen should already feel like a finished product. On desktop, pair the actions with a large, warm ivory receipt on a smoky glass tray. Its line items, dollar prices, subtle paper grain, and torn lower edge introduce the actual sample used in the demo. On mobile, put the main actions within easy reach and keep enough of the receipt visible to establish what the app does.

## Art direction

- Aim for a late-night Yerevan café seen through glass. Use midnight teal as the background, soft pools of reflected jade and warm amber light, translucent smoky panels, and an off-white paper receipt. Keep the receipt, amount due, and active control as the brightest points. Use a restrained frosted edge, a fine top highlight, and shallow shadows to make the glass look tangible.
- Use large glass surfaces for the work area and bottom sheet. Keep the receipt opaque and the type sharp. Create depth through overlap and light, leaving quieter solid areas behind small text. Add an opaque fallback when backdrop blur is unavailable and check the contrast of both states.
- Use Manrope or DM Sans for interface text and IBM Plex Mono with tabular figures for money and receipt rows, with local fallbacks. Use a consistent icon family. Reserve a strong mint fill for the primary action. Each diner gets a name, initial, and accent color so their identity stays clear in grayscale.
- Give desktop a two-column workbench with the receipt on the left and the active task on the right. For phones, use one column with a compact step label, a bottom sheet for assignment, and a sticky action bar that clears the keyboard and device safe area. At 360 px width, every amount and action must remain reachable.
- Make one interaction memorable. When the user assigns the $6.00 fries to Sam and Nico, the row briefly highlights, a $3.00 chip settles into each of their cards, and both totals update together. Keep all five names readable on a phone. Use short transform and opacity transitions. Provide the same feedback instantly with reduced motion. Show a scan line only while recognition is running. Every visible action must work by tap and keyboard.

## The working flow

1. **Capture.** Support camera capture on compatible phones and image upload on desktop and mobile. Accept common JPEG, PNG, and WebP receipt images. Handle camera refusal, unreadable images, cancellation, and retry. Keep a visible alternative input path. Process the photo locally using a real OCR engine such as Tesseract.js. Lazy-load the worker, show actual progress when available, and clean it up. Support English and Armenian printed receipts, including Latin and Armenian item names on receipts priced in USD. If a receipt is explicitly labeled with a different currency, explain that only USD receipts are supported and allow the user to choose another receipt. Ask for confirmation when the currency is ambiguous. Document how the OCR assets load. Make the standard path usable without an API key.
2. **Review.** Show the photo and its editable interpretation. Extract item descriptions, extended line amounts, and the printed total when legible. Treat quantity × unit price as one extended amount. Distinguish item rows from subtotal, total, adjustments, cash tendered, and change. Flag unclear or missing values. Let users rename, add, edit, or remove rows, correct the total, and enter tax, service, tip, or discount explicitly. If a printed total includes tax, give users a way to mark it as already included. For a mismatch, show the exact difference and allow correction before finalizing. If extraction fails, preserve the photo and offer manual entry. Built-in example data belongs exclusively to the labeled demo.
3. **Assign.** Add or rename diners. Tap an item to choose one person, a subset, or everyone. Shared rows divide equally among selected diners. Assignments and live totals must update after editing a row, changing its owners, or removing a diner. Show any newly unassigned items and the remaining amount. Allow back navigation without losing edits.
4. **Settle.** Show each person’s name, itemized share, allocated adjustments, and amount due. Make the sum across diners visible beside the confirmed bill total. Show an equal-split comparison so the difference is obvious on camera. Provide **Copy summary**, an accessible fallback when clipboard access is unavailable, and **Start a new bill**. Preserve the current draft on refresh on the same device. Store only necessary structured data and make it clear if a refresh requires reattaching the original photo.

## Money and receipt rules

Use USD throughout the app, receipt fixtures, screenshots, copied summaries, tests, and README. Store all amounts as integer cents and use en-US currency formatting with a dollar sign and two decimal places, including $0.00. Avoid currency conversion or a currency selector. Apply shared-row remainders deterministically in stable diner order. For bill-wide adjustments, distribute proportionally to assigned food shares using the largest-remainder method with the same stable tie break. Show how each charge or discount is distributed. For a zero allocation base, require an explicit assignment or correction. Never finalize with unmatched totals, invalid amounts, or unassigned items. A receipt photo is private by default; keep it out of logs and analytics.

## Filmable sample for five friends

Set the demo at a fictional café after an open-mic night. Seed these five fictional friends in the demo only. Use first names and distinct initials on the cards. Let the orders tell their story on screen. Keep these character notes in the filming walkthrough.

- **Jules**, the sound engineer, drops by for a double espresso before packing up the stage.
- **Sam**, the drummer, orders a smash burger after the set and shares fries with Nico.
- **Cleo**, the illustrator sketching the band, orders mushroom toast and joins the dessert split.
- **Nico**, the host, orders tomato soup and is the only person who shares both the fries and dessert.
- **Bea**, the poet who closed the show, orders an iced chai and stays for brownie bites.

**Try café receipt** opens the following editable receipt with five diner chips and every item awaiting assignment. Bundle a legible image of the same receipt for testing the real upload/OCR path. The receipt shows items and prices. The assignment column below guides the walkthrough and tests.

| Receipt item | Price | Who had it |
| --- | ---: | --- |
| Double espresso | $3.50 | Jules |
| Smash burger | $14.00 | Sam |
| Mushroom toast | $11.25 | Cleo |
| Tomato soup | $7.50 | Nico |
| Iced chai | $5.75 | Bea |
| Basket of fries | $6.00 | Sam + Nico |
| Brownie bites | $9.00 | Cleo + Nico + Bea |
| **Bill total** | **$57.00** | |

The receipt has no added tax, service charge, or tip. The fries add $3.00 each to Sam and Nico. The brownie bites add $3.00 each to Cleo, Nico, and Bea. Use these expected totals to verify the interactive result.

| Diner | Owes |
| --- | ---: |
| Jules | $3.50 |
| Sam | $17.00 |
| Cleo | $14.25 |
| Nico | $13.50 |
| Bea | $8.75 |
| **Combined** | **$57.00** |

The equal-split comparison is **$11.40 per person**. For the final reveal, show both amounts beside Jules’s espresso: **Ordered $3.50 · Equal split $11.40**. All five totals should be easy to read in a vertical screen recording. Keep the interface free of creator instructions, tutorial overlays, marketing filler, and nonfunctional controls.

## Verify and deliver

- Test the exact café example, a USD 10.00 item shared by three people (3.34, 3.33, 3.33), and unequal item shares with tax or discount. Assert that the final shares always add up to the confirmed total. Also test removing a diner, correcting an OCR price, and resuming a draft.
- Exercise the full experience with an actual image upload independently from the seeded demo. Include an Armenian receipt fixture with Armenian item names and USD prices, and check that the review screen permits correction of any recognition errors. Verify unreadable-image recovery and manual entry.
- Run the app and inspect the initial screen, assignment interaction, and result at mobile and desktop sizes. Check text contrast, focus, dialogs, horizontal overflow, button reachability, and reduced motion. Run relevant tests, type checking, and the production build.
- Deliver the working source and a concise README with exact install/run/test commands, a short filming walkthrough, and any environmental prerequisites for camera or OCR. Report what you actually verified and any remaining limitations.
