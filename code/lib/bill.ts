export type Item = { name: string; price: string; owners: number[] };
export const items = [
  "Double espresso",
  "Smash burger",
  "Mushroom toast",
  "Tomato soup",
  "Iced chai",
  "Basket of fries",
  "Brownie bites",
];
export const people = ["Jules", "Sam", "Cleo", "Nico", "Bea"];
export const example = items.map((name, i): Item => ({
  name,
  price: ["3.50", "14.00", "11.25", "7.50", "5.75", "6.00", "9.00"][i],
  owners: [],
}));
export function cents(value: string) {
  if (!/^\d{1,7}(\.\d{0,2})?$/.test(value)) return NaN;
  const [a, b = ""] = value.split(".");
  return Number(a) * 100 + Number(b.padEnd(2, "0"));
}
export const usd = (n: number) =>
  Number.isFinite(n)
    ? (n / 100).toLocaleString("en-US", { style: "currency", currency: "USD" })
    : "—";
export function distribute(amount: number, weights: number[]) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!sum || !Number.isFinite(amount)) return weights.map(() => 0);
  const total = BigInt(sum);
  const products = weights.map((w) => BigInt(w) * BigInt(Math.abs(amount)));
  const parts = products.map((p) => Number(p / total));
  const order = products
    .map((_, i) => i)
    .sort((a, b) => Number((products[b] % total) - (products[a] % total)));
  const left = Math.abs(amount) - parts.reduce((a, b) => a + b, 0);
  for (const index of order.slice(0, left)) parts[index]++;
  return parts.map((v) => (amount < 0 ? -v : v));
}
export function calculate(
  rows: Item[],
  names: string[],
  fees: string[],
  included: boolean,
) {
  const prices = rows.map((x) => cents(x.price));
  const charges = fees.map((x, i) =>
    i === 0 && included ? 0 : cents(x || "0") * (i === 3 ? -1 : 1),
  );
  const subtotal = prices.reduce((a, b) => a + b, 0);
  const total = charges.reduce((a, b) => a + b, subtotal);
  const matrix = rows.map((x, i) =>
    distribute(
      prices[i],
      names.map((_, k) => Number(x.owners.includes(k))),
    ),
  );
  const food = names.map((_, i) => matrix.reduce((s, row) => s + row[i], 0));
  const adjustments = charges.map((v) => distribute(v, food));
  const totals = food.map((v, i) =>
    adjustments.reduce((s, row) => s + row[i], v),
  );
  const left = subtotal - food.reduce((s, v) => s + v, 0);
  return { matrix, food, totals, total, adjustments, subtotal, left, charges };
}
export function parse(text: string) {
  const rows: Item[] = [];
  const fees = ["", "", "", ""];
  let printed = "";
  const foreign =
    /[֏€£₹₽¥₩₺₾]|\b(AMD|EUR|GBP|CAD|AUD|JPY|RUB|INR|GEL|CNY|CHF|MXN|TRY)\b|դրամ/iu.test(
      text,
    );
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const match = line.match(
      /(-?)\s*\$?\s*(\d+(?:,\d{3})*(?:[.,]\d{2})?)\s*(?:USD)?$/i,
    );
    if (!match) continue;
    const key = line.slice(0, match.index).trim();
    const price = match[2].replace(/,(\d{2})$/, ".$1").replaceAll(",", "");
    if (
      !key ||
      /subtotal|sub total|cash|change|tender|visa|balance paid|mastercard|կանխիկ|մանր|ենթագումար/i.test(
        key,
      )
    )
      continue;
    if (/^(grand\s*)?total\b|amount due|ընդամենը|գումար վճարման/i.test(key)) {
      printed = price;
      continue;
    }
    const fee = [
      /tax|vat|հարկ|աահ/i,
      /service|սպասարկ/i,
      /tip|gratuity|թեյավճար/i,
      /discount|coupon|զեղչ/i,
    ].findIndex((r) => r.test(key));
    if (fee >= 0) {
      fees[fee] = price;
      continue;
    }
    if (
      !/[a-zԱ-ֆ]/i.test(key) ||
      /receipt|table|order #|date|phone|check #|guest/i.test(key)
    )
      continue;
    const quantity = key.match(/(?:^|\s)(\d+)\s*[x×]\s*(.+)/i);
    const onlyUnit = quantity && !/\d+[.,]\d\d/.test(key);
    rows.push({
      name: key
        .replace(/([Ա-ֆ])\s+Ֆ$/u, "$1")
        .replace(/\s+@?\s*\$?\d+[.,]\d\d\s*$/, "")
        .trim(),
      price: onlyUnit
        ? ((Number(quantity[1]) * cents(price)) / 100).toFixed(2)
        : match[1] + price,
      owners: [],
    });
  }
  return { rows, fees, printed, foreign, confirmed: /\bUSD\b/i.test(text) };
}
