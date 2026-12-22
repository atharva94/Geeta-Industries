# Geeta Industries

Company website and private owner workspace built with React, Vite and Supabase.

## Run locally

Requires Node.js 22.12 or newer.

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

The public website works without Supabase. Login is disabled, with setup guidance, until the environment is configured. Do not put an owner password in source code or environment variables.

## Supabase setup

1. Create a Supabase project. In **Authentication > Sign In / Providers**, enable email/password and disable public sign-ups.
2. Create your owner account in **Authentication > Users**, with a confirmed email and a strong password. Copy its user UUID.
3. Run [supabase/schema.sql](supabase/schema.sql) in the SQL Editor against a new database. It creates the owner allowlist, orders, transactions, indexes, grants and row-level security policies.
   Then run [supabase/inquiries.sql](supabase/inquiries.sql) once to enable public inquiries and the private inbox. Existing installations only need this second script; do not rerun the original schema.
4. Run this separately, replacing the UUID with your owner's actual user UUID:

   ```sql
   insert into public.app_owners (user_id) values ('YOUR-OWNER-USER-UUID');
   ```

5. Set the following in `.env.local` locally, or in your deployment's build environment:

   ```dotenv
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-public-publishable-key
   ```

   Use the **publishable** key from the project's API settings. A legacy public `anon` key also works. Never use a secret or `service_role` key in a Vite application. Public keys are embedded in the frontend build; RLS and the owner allowlist protect records.

6. Restart Vite after changing environment variables. Production deployments must be rebuilt.
7. Open **Owner login** and sign in with the account created above.

For stay-signed-in behaviour, leave Supabase session time-boxing and inactivity timeouts disabled. The SDK stores the session in browser local storage and automatically renews access tokens. There is no application inactivity logout. The **Log out** button ends this browser's session. Clearing browser data, private browsing, a revoked session, or provider-enforced restrictions can still require signing in again. Only use persistent login on a trusted device. Password recovery is managed through Supabase user management.

Only allowlisted owners can access the workspace or create/read/update their own orders and transactions. The database enforces ownership even when accessed outside the UI. Anonymous visitors cannot access business records.

## Pages

- **Company website**: capabilities, workshop photos, client names, contact information and workshop address. Optimized WebP copies keep the original supplied images untouched.
- **Inquiry** (`#inquiry`): a public, phone/tablet-friendly requirement form linked from the landing-page navigation and project/service buttons. Collects name, phone, type of work and requirements, with optional company, email, material and quantity. Saves directly to Supabase without an account; confirmation appears only after a successful insert. Failed submissions retain the entered details. There are no uploads or automatic email notifications.
- **Create invoice** (`#invoices`): inline editor, customer profiles, GST calculation, A4 printing and PDF export. Phones and tablets up to 1,024 px open in the touch-friendly edit form; desktop opens the sheet. Switch views at any time. Sheet previews fit the actual available width and retain full A4 size for printing/PDF export.
- **All business** (`#business`): create/edit orders, track job status, dates and notes, search/filter records, record individual payments and categorized expenses, and remove incorrect entries after confirmation. Orders reflow into readable cards on phones and tablets, with a table on larger screens.
- **Inquiries** (`#inquiries`, owner only): paginated customer inbox with contact links, full requirements and New / Reviewed / Closed status updates. Only allowlisted owners can read inquiries or change their status. Anonymous visitors can insert only the public form fields, not IDs, timestamps or review status; they cannot read any inquiry.

Inquiry contact details are not stored in browser local storage. Until Supabase is configured, the form shows phone/email alternatives instead of pretending to send. Apply the inquiry SQL before using the form. Public inserts are intentionally allowed; this does not provide spam/rate-limit protection. Before advertising the form broadly, add server-verified CAPTCHA/rate limiting through a server endpoint and restrict direct anonymous inserts. Set an appropriate retention process for customer contact details.

Order totals cover all registered orders, including cancelled orders, so historical cash movements remain visible. Reads are paginated to avoid silently truncating totals at Supabase's response row limit. Outstanding is calculated per order; overpayments do not hide amounts owed on other orders. Cash remaining means payments received minus recorded expenses, not accounting profit. Values are in INR with two decimal places. Ledger mutations are saved immediately to Supabase and failures are shown explicitly. Refresh the register to retrieve changes made on another device.

**Invoice storage is unchanged:** current invoice drafts and added customer profiles remain in this browser's local storage under the existing keys. They are not synced to Supabase. Orders, payments and expenses are stored in Supabase and available across devices. Logging out does not erase browser-local invoice drafts.

## Verification

```powershell
npm run lint
npm test
npm run build
```

The focused unit tests cover cash-flow arithmetic, split payments, expenses, overpayments, empty ledgers, complete paginated reads beyond 1,000 records, and inquiry validation/field limits. Verify real login, session renewal, anonymous inquiry submission and database RLS against your configured Supabase project before deployment, including that anonymous and non-owner accounts cannot read inquiries or update their status.

Deploy the generated `dist` folder to a static host. Navigation uses hashes, so no server-side route rewrites are required. The company website's address follows the supplied signboard; the invoice template's existing company details are preserved.
