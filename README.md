# Ledgerline

Private development copy of the Ledgerline SME credit desk. Use synthetic data only. The application supports financial spreading, statement reconciliation, three-year forecasts, working-capital estimates, repayment schedules, scenario comparisons, case review and credit memos.

## Run locally

Use Node 24 and npm. Run these commands from the repository root. Apply the migration once per new local database.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_military_jimmy_woo.sql
npm run dev
```

Open the local address shown by the development server. Development uses a shared preview identity. Keep the server local. Start with a sample case and change a forecast assumption to see its effect on repayment capacity.

## Tests

```sh
node finance-test.mjs
node plan-test.mjs
node --import tsx evidence-test.mjs
```

These checks cover financial calculations, repayment schedules, evidence processing and simulated review permissions. Independent validation is still required before live lending use.

## Storage and deployment

The private hosted app uses platform sign-in and a D1 database for case revisions. Authorised users share the same case ledger. Snapshots use a separate Supabase table for aggregate counts and amounts. The hosted project identifier, runtime secrets, database contents and borrower files are excluded from this copy. Snapshot calls require hosted authentication and the existing server-side LL_ENDPOINT, LL_KEY and LL_ACCESS configuration. Keep these values out of source control.

GitHub changes do not deploy automatically. This snapshot corresponds to the interface released from site source 1071013.
