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
   Then run [supabase/inquiries.sql](supabase/inquiries.sql), [supabase/business_companies.sql](supabase/business_companies.sql), [supabase/business_expenses_gst.sql](supabase/business_expenses_gst.sql), [supabase/monthly_expense_checklist.sql](supabase/monthly_expense_checklist.sql), and [supabase/monthly_extra_payments.sql](supabase/monthly_extra_payments.sql) once, in that order. Existing installations must run only the scripts they have not already applied; do not rerun the original schema. Back up the database before migrating existing records.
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
- **All business** (`#business`): add and edit company contact details, select a company to see only its orders and totals, and track each order's work location. Filter by order month, status, location, payment status, due dates or order value. Open an order in a popup and close it to return to the filtered list. Create/edit orders, track job status, dates and notes, record individual payments and categorized expenses, and remove incorrect entries after confirmation. Orders reflow into readable cards on phones and tablets, with a table on larger screens.
- **Inquiries** (`#inquiries`, owner only): paginated customer inbox with contact links, full requirements and New / Reviewed / Closed status updates. Only allowlisted owners can read inquiries or change their status. Anonymous visitors can insert only the public form fields, not IDs, timestamps or review status; they cannot read any inquiry.

Inquiry contact details are not stored in browser local storage. Until Supabase is configured, the form shows phone/email alternatives instead of pretending to send. Apply the inquiry SQL before using the form. Public inserts are intentionally allowed; this does not provide spam/rate-limit protection. Before advertising the form broadly, add server-verified CAPTCHA/rate limiting through a server endpoint and restrict direct anonymous inserts. Set an appropriate retention process for customer contact details.

Order totals cover all registered orders, including cancelled orders, so historical cash movements remain visible. Estimated earnings are total order value minus recorded expenses, regardless of payments received; they include cancelled orders and do not account for unrecorded costs. This is not accounting profit. Reads are paginated to avoid silently truncating totals at Supabase's response row limit. Outstanding is calculated per order; overpayments do not hide amounts owed on other orders. The cash remaining shown in order details means payments received minus recorded expenses. Values are in INR with two decimal places. Ledger mutations are saved immediately to Supabase and failures are shown explicitly. Refresh the register to retrieve changes made on another device.

The order month filter defaults to all months and applies to the order date, not transaction dates. The financial cards include all recorded payments and expenses for the selected company's orders in that month, including entries made in other months. Search, status and the additional table filters do not change the cards. Payment status is based on the order's outstanding balance: zero-value orders and overpaid orders have no balance due. Due-date filters exclude orders without a due date.

The Other expenses view records general business costs separately from order expenses. In All companies, these costs are included in money spent and deducted from estimated earnings, filtered by expense date. They are excluded from company-specific totals because they are not allocated to a company.

The Monthly checklist tracks recurring business or personal items, a target for each month, and multiple partial payments. Add each item once with its default monthly target; it appears from the selected start month onward. Edit a target for a particular month without changing other months. Extra payments are one-off business or personal payments: they increase Paid but do not change targets or remaining amounts. A payment belongs to the selected checklist month, but business-wide cards include it by its actual payment date, not the checklist month. Personal and savings payments do not affect business totals; company-specific cards exclude all checklist payments. Do not enter a checklist payment again under Other expenses. Overpayments are shown, not carried forward. To correct a payment, delete it and record it again. Items with recorded payments cannot be deleted until their payments are removed. The checklist has its own month selector, independent of the order month selector used by the cards. Apply the extra-payments migration and update all clients before recording extra payments; older clients do not include them in totals.

Set each order to GST or non-GST/cash. GST orders use an order value before tax, with 18% added to the amount to collect; estimated earnings exclude GST. The GST card sums 18% of GST order values in the selected order month, including cancelled orders, without input tax credits or payments to the tax authority. It is not the actual GST payable. Existing orders have unknown GST status until reviewed; their GST estimate and balance omit any unknown tax. Review any imported PDF amount before entering it as the pre-GST order value.

The add-order form can read a purchase order PDF locally, including English scanned pages, and suggest one order from it. The PDF is not saved or sent to an OCR service. Recognition and field extraction are best effort: check all suggestions against the original, select the company yourself, and enter missing or uncertain values before saving. Recognised text is available for review only while the dialog is open. PDFs are limited to 20 MB and 20 pages; the browser downloads the app's local OCR resources when needed.

The company migration groups existing order client names by owner and case-insensitive trimmed name, creating a profile for each group without changing the orders or transactions. Contact details and work locations start empty. Review the resulting profiles after migration, especially where spelling differs or separate companies have the same name. New company names must be unique per owner ignoring case and surrounding whitespace. Selecting a company limits the displayed orders and financial totals to that company; choosing All companies restores the full register.

**Invoice storage is unchanged:** current invoice drafts and added customer profiles remain in this browser's local storage under the existing keys. They are not synced to Supabase. Orders, payments and expenses are stored in Supabase and available across devices. Logging out does not erase browser-local invoice drafts.

## Verification

```powershell
npm run lint
npm test
npm run build
```

The focused unit tests cover cash-flow arithmetic, split payments, expenses, overpayments, empty ledgers, complete paginated reads beyond 1,000 records, and inquiry validation/field limits. Verify real login, session renewal, anonymous inquiry submission and database RLS against your configured Supabase project before deployment, including that anonymous and non-owner accounts cannot read inquiries or update their status.

Deploy the generated `dist` folder to a static host. Navigation uses hashes, so no server-side route rewrites are required. The company website's address follows the supplied signboard; the invoice template's existing company details are preserved.
