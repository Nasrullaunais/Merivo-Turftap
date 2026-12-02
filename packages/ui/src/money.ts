import type { Money } from "@turftap/contract";

export { formatMoney } from "@turftap/contract";

const CENTS_PER_UNIT = 100;

/** A price typed in whole rupees, such as "4500", as the API's Money. */
export const lkr = (rupees: number): Money => ({
  amount: rupees * CENTS_PER_UNIT,
  currency: "LKR",
});

export const rupeesOf = (money: Money) => money.amount / CENTS_PER_UNIT;
