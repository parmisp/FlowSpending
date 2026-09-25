# Connect accounts and saved plans

The interface works in guest mode without configuration. Account forms remain disabled until a Supabase project is connected. No passwords are saved by FlowSpending itself; Supabase Auth handles them.

1. Create a Supabase project at https://supabase.com/dashboard (or use an existing one).
2. In its SQL Editor, run `supabase/schema.sql` once. It creates one plan per user and policies that restrict reads and writes to that user.
3. Enable email/password authentication. Keep email confirmation enabled and set a minimum password length of at least 8.
4. Set the Auth Site URL to `https://flowspending.vercel.app`. Allow that URL and your local development origin (for example `http://127.0.0.1:5174`) in Auth redirect URLs.
5. Copy `.env.example` to `.env.local`. Fill in the project URL and **publishable** key from Supabase's Connect dialog. Never put a secret or service-role key in a VITE variable; these values are visible in the browser.
6. Add the same two variables in Vercel's project environment settings and redeploy. Restart the local Vite server after changing local variables.
7. For public signup, configure a production SMTP provider in Supabase; its default email service is restricted. See https://supabase.com/docs/guides/auth/auth-smtp.

## Verify before release

- Create an account, confirm its email, sign in, enter a plan and click Save plan.
- Sign out and sign in again, then check from a second browser/device.
- Create a second test account and confirm it starts with an empty plan and cannot read or update the first account's row (test the RLS policies with the second user's authenticated client).
- Test incorrect passwords, password reset, network failures, unsaved changes and sign out.
- Confirm a failed plan load offers Retry and does not overwrite existing data.

Guest plans remain in browser localStorage. They are not automatically copied to a signed-in account, so an existing account's saved plan is never replaced by guest sample data. Account plans are saved only when Save plan is clicked. Concurrent devices use the last saved version; real-time merging is not implemented.
