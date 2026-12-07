# 401(k) Retirement Planner

[![CI](https://github.com/sxp9387/retirement-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/sxp9387/retirement-planner/actions/workflows/ci.yml)

**Live demo:** https://sxp9387.github.io/retirement-planner/

A single-page React + TypeScript app that projects a 401(k) balance from today to retirement. It models salary growth, employee contributions capped at 2026 IRS limits, employer matching, compound growth, and inflation, then estimates the monthly income the balance can support. It also compares Roth and traditional contributions on an after-tax basis, so you can see which one leaves you better off given your tax rate now and in retirement. All of the math lives in a small, fully unit-tested library, separate from the UI.

*Personal project. This is an educational estimate, not financial advice.*

## Features

- **Year-by-year projection** with salary raises, contribution rate, starting balance and expected return
- **Employer match** calculated on what you actually defer, with a configurable match rate and cap (for example, 50% of the first 6%)
- **2026 IRS limits**: the $24,500 elective deferral limit, the age-50 catch-up, the SECURE 2.0 super catch-up at ages 60–63, and the $72,000 Section 415(c) limit on combined additions
- **Inflation-adjusted results**: switch the chart between today's dollars and future dollars
- **Retirement income estimate** from an annuity drawdown using the real (Fisher) return during retirement
- **Roth vs. traditional comparison** that credits the traditional saver for investing their yearly tax savings, with capital gains tax on that side account
- **Accessible charts**: a hover breakdown for every year, a legend, and a full year-by-year table view
- **Inline validation**: invalid inputs are flagged next to the field, and results are hidden until they're fixed

## Tech stack

| Area | Tools |
|---|---|
| UI | React 19, TypeScript, Vite |
| Charts | Recharts (lazy-loaded to keep the first bundle small) |
| Testing | Vitest, React Testing Library, V8 coverage |
| Linting | Oxlint |
| CI/CD | GitHub Actions → GitHub Pages |

## Architecture

```mermaid
flowchart LR
    subgraph UI["React components"]
        IP[InputPanel] -->|PlanInputs| APP[App]
        APP --> ST[SummaryTiles]
        APP --> GC[GrowthChart]
        APP --> TC[TaxComparison]
        APP --> PT[ProjectionTable]
    end

    subgraph LIB["src/lib (pure functions, unit-tested)"]
        V[validation.ts]
        R["retirement.ts<br/>projectAccumulation<br/>compareTaxTreatment<br/>summarizePlan"]
        F["finance.ts<br/>annuity, real rate,<br/>inflation"]
        L["irsLimits.ts<br/>2026 limits"]
        R --> F
        R --> L
    end

    APP --> V
    APP --> R

    subgraph CICD["GitHub Actions"]
        T[lint + test + build] --> D[Deploy to GitHub Pages]
    end
```

The UI never does any math itself. `App` validates the inputs, calls the pure functions in `src/lib`, and passes the results down to components that only render. That split keeps the financial logic easy to test on its own.

## Getting started

Requires Node.js 20 or newer. One command installs and starts the dev server:

```bash
npm install && npm run dev    # http://localhost:5173/retirement-planner/
```

Other scripts:

```bash
npm test           # run the test suite once
npm run coverage   # tests + coverage report for src/lib
npm run build      # type-check and build to dist/
npm run lint
```

No API keys or environment variables are needed. `.env.example` is included only for consistency with my other projects.

## How the math works

| Concept | Implementation |
|---|---|
| Growth | `balance = balance × (1 + r) + employee + match`, with contributions at the end of each year |
| Match | `salary × min(deferral ÷ salary, cap) × matchRate`, limited by the room left under 415(c) |
| Today's dollars | `nominal ÷ (1 + inflation)^years` |
| Real return | `(1 + r) ÷ (1 + inflation) − 1` (Fisher equation) |
| Income | Level annuity payment that draws the real balance to zero by the "plan until" age |
| Roth vs. traditional | Same deferral in both. Traditional pays tax at withdrawal but invests its yearly tax savings, and only those gains are taxed (15%). With equal tax rates and untaxed gains, both come out exactly equal, and a unit test checks this. |

## Testing

The test suite has 40 tests: 36 unit tests for the calculation and validation library, plus 4 component tests that drive the UI through React Testing Library. On the last run, coverage of `src/lib` was **100% of lines and 98% of branches** (`npm run coverage`).

The tests check against independent sources: closed-form future-value formulas, a financial-calculator annuity value, IRS limit boundaries at ages 49, 50, 59, 60, 63 and 64, and the Roth/traditional equivalence described above.

## Screenshots

![Retirement planner showing projected balance, growth chart and Roth vs traditional comparison](docs/screenshot.png)

## What I learned

- **Small rules change the result.** Basing the employer match on the *capped* deferral, and leaving catch-up contributions out of the 415(c) limit, both change the final number. A test at each age boundary (49/50, 59/60, 63/64) pins those rules down, so they're safe to update when the IRS limits change.
- **A fair Roth vs. traditional comparison needs a careful setup.** Comparing raw balances always makes traditional look worse. Investing the tax savings, and proving equivalence when tax rates are equal, made the comparison trustworthy.
- **Real vs. nominal dollars.** Showing $2.9M in future dollars next to $1.1M in today's dollars makes the effect of inflation obvious. Using the Fisher equation instead of simply subtracting inflation from the return keeps the income estimate accurate.
- **Keep the logic out of components.** With pure functions in `src/lib`, I could reach full coverage of the math without rendering anything, and each React component stayed small.
- **Bundle size matters.** Lazy-loading the charting library cut the initial JavaScript bundle from about 660 KB to 234 KB.

## License

[MIT](LICENSE)
