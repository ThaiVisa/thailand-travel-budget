# thailand-travel-budget

Zero-dependency JavaScript/TypeScript trip budget estimator in Thai baht (THB), featuring exact safe-integer arithmetic and a built-in 4-language accessible DOM widget (`en`, `zh`, `ja`, `ru`).

- **Interactive Demo (GitHub Pages):** [Live Demo →](https://thaivisa.github.io/thailand-travel-budget/demo/)
- **Live tools & Baht converter:** [ThaiVisa.net Tools](https://thaivisa.net/tools/developer/) · [Baht Currency Converter](https://thaivisa.net/tools/currency-converter/)

## Features

- **Pure calculation function (`estimate`)**: computes accommodation, food, transport, other costs, total, and unrounded per-person share with exact integer precision up to max bounds.
- **Accessible drop-in widget (`budget`)**: mounts directly into any container with `aria-live="polite"`, `aria-invalid` validation, reset button, and native locale formatting (`Intl.NumberFormat`).
- **Four built-in locales**: English (`en`), Simplified Chinese (`zh`), Japanese (`ja`), and Russian (`ru`).
- **Zero dependencies**, pure ES modules, TypeScript declarations (`index.d.ts`), and full Node test suite.

## Usage

### Pure estimator

```js
import { estimate } from 'thailand-travel-budget';

// [people, nights, rooms, roomRateTHB, foodPerPersonPerDayTHB, dailyGroupTransportTHB, otherGroupCostsTHB]
const res = estimate([2, 3, 1, 1200, 400, 300, 0]);
console.log(res);
// { items: [3600, 3200, 1200, 0], total: 8000, share: 4000 }
```

### Drop-in browser widget

```js
import { budget } from 'thailand-travel-budget';

budget(document.getElementById('trip-budget'), 'en'); // 'en' | 'zh' | 'ja' | 'ru'
```

See [demo/index.html](./demo/index.html) for a standalone browser demo.

## Running Tests

```bash
npm test
```

## License

MIT © [ThaiVisa.net](https://thaivisa.net/)
