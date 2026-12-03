import { test } from "node:test";
import assert from "node:assert/strict";
import { calculate, example, people, distribute, parse, cents } from "./bill";
const owners = [[0], [1], [2], [3], [4], [1, 3], [2, 3, 4]];
test("the Night Owl check", () => {
  const bill = calculate(
    example.map((x, i) => ({ ...x, owners: owners[i] })),
    people,
    [],
    false,
  );
  assert.deepEqual(bill.totals, [350, 1700, 1425, 1350, 875]);
  assert.equal(bill.total, 5700);
  assert.equal(bill.left, 0);
});
test("remainder and proportional allocations", () => {
  assert.deepEqual(distribute(1000, [1, 1, 1]), [334, 333, 333]);
  assert.deepEqual(distribute(-400, [1200, 400]), [-300, -100]);
  const lunch = [
    { name: "Coffee", price: "4", owners: [0] },
    { name: "Sandwich", price: "12", owners: [1] },
  ];
  assert.deepEqual(
    calculate(lunch, ["A", "B"], ["2", "2"], true).totals,
    [450, 1350],
  );
  for (let n = 1; n < 1000; n++)
    assert.equal(
      distribute(n, [13, 5, 7, 13, 9]).reduce((a, b) => a + b),
      n,
    );
  assert.ok(isNaN(cents("12.345")));
});
test("parse receipt labels, quantities and the total", () => {
  const bill = parse(
    "2 x Tea @ 3.00 6.00\nSubtotal 6.00\nService 1.00\nTOTAL $7.00\nCash 10.00\nChange 3.00",
  );
  assert.equal(bill.rows.length, 1);
  assert.equal(bill.rows[0].price, "6.00");
  assert.equal(bill.printed, "7.00");
  assert.equal(bill.fees[1], "1.00");
  assert.equal(parse("Espresso 450 AMD").foreign, true);
  assert.equal(parse("Սուրճ 3.50").rows[0].price, "3.50");
});
