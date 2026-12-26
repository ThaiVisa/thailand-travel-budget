export type Locale = 'en' | 'zh' | 'ja' | 'ru';

export interface BudgetEstimate {
  /** Breakdown in THB: [accommodation, food, transport, other]. */
  items: [number, number, number, number];
  /** Total group trip cost in THB. */
  total: number;
  /** Unrounded per-person share in THB. */
  share: number;
}

export declare function estimate(
  inputs: readonly [
    people: number,
    nights: number,
    rooms: number,
    ratePerNight: number,
    foodPerPersonPerDay: number,
    dailyGroupTransport: number,
    otherGroupCosts: number,
  ],
): BudgetEstimate;

export declare function budget(host: HTMLElement, lang?: Locale | string): void;
