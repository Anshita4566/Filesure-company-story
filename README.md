# A Company’s Story

A company intelligence dashboard for **Tarangini Packaging Private Limited**, built from its filing records. The company and every figure are made up.

## Run it

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev      # start locally
npm test         # run the tests
npm run build    # production build
```

Built with React, Vite, Tailwind CSS, Recharts, Lucide React and Vitest.

## What it shows

Company overview, financial performance, a year-by-year timeline, business insights and a data quality report with an audit trail.

## How data flows

`filings.json → normalise → dedupe → revisions → checks → metrics → insights → screens`

The logic is in `src/lib` and the screens are in `src/components`. The source JSON is never edited.

## Data decisions

- **Units:** money is converted to rupees using each filing’s stated unit.
- **Missing values:** shown as not available, never as zero.
- **Duplicates:** same ID and content, ignoring date format. Counted once and kept in the audit trail.
- **Revisions:** used when marked “Revised” and filed after the other versions. Otherwise no version is chosen.
- **S1239:** the filing says lakhs, so ₹8.91 lakh is official. It is flagged, and ₹891 lakh appears only as an unverified hypothesis.
- **Loan:** the repayment (S1190) is dated before the registration (S1102). Dates are unchanged and repayment is unconfirmed.
- **Growth:** calculated only between two consecutive, unflagged years.

## Judgment calls

These are project choices, not accounting or legal standards.

- Unusual revenue: 10 times lower or higher than both comparison years.
- Late-looking accounts: first filed after 31 December following the year end.
- A year is reported as absent only after 31 October following its end.
- Loans are matched by lender and amount.

## Assumptions and limits

- The financial year runs April to March.
- A filed date may differ from the date the event happened.
- Accounts and annual returns appear under the year they report on; other events under the year filed.
- Insights are rule-based and do not explain why something happened.
