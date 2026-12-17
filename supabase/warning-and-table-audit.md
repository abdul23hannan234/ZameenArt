# Supabase warning and table audit

## Scope and limits

The pasted text is a schema snapshot. Its opening `WARNING: This schema is for context only...` describes how the exported SQL should be interpreted; it is not a Supabase Security Advisor warning and the snapshot should not be run as a migration. It contains table definitions, but not the live project's advisor rows, full RLS policies, or live database state. I could not inspect the live Supabase page from this turn's available browser session, so this audit cannot claim that all dashboard warnings have been removed.

No app screen, click handler, or navigation file was changed for this audit.

## Search path findings fixed in the repository

Several `SECURITY DEFINER` routines declared `search_path` with `public` (and sometimes `auth`). If an attacker can make an object resolve earlier in a routine's search path, a privileged routine can execute against the wrong object. These routines already schema-qualify their application tables and auth calls, so an empty search path is the safer setting and preserves their intended table/function targets.

I changed the relevant source SQL in:

- `architect-joined-date.sql`
- `architect-profile-views.sql`
- `recreate-architect-profile-views.sql`
- `fix-user-metadata-rls.sql`
- `profile-complaints.sql`
- `ai-design-chat-image-limit.sql`
- `ai-design-chat-history.sql`
- `ai-design-generation-limit.sql`

The live-database migration is `fix-mutable-search-path-warnings.sql`. It updates only the named existing `public` functions' configuration. It does not edit data, table definitions, RLS policies, grants, or UI/navigation. Run this migration in the Supabase SQL editor, then re-run Security Advisor and inspect the remaining warnings. This migration does not prove those warnings have cleared until the live advisor confirms it.

## Repeated table declarations found in repository SQL

Repeated `CREATE TABLE IF NOT EXISTS` statements are repeated setup definitions, not proof that duplicate physical tables exist. Since they use the same `public` table name, they resolve to one table. Do not drop any of them to “deduplicate” the schema.

| Table | Files that define it | Safe interpretation |
|---|---|---|
| `admin_accounts` | `admin-accounts.sql`, `all-supabase-sql.sql` | Standalone and consolidated copies. |
| `ai_design_chat_image_locks`, `ai_design_chat_image_usage` | `ai-design-chat-history.sql`, `ai-design-chat-image-limit.sql` | Feature setup overlaps; use the canonical migration once. |
| `architect_profile_views` | `architect-profile-views.sql`, `recreate-architect-profile-views.sql` | The `recreate` script explicitly drops the table and all view history. Do not run it as routine cleanup. |
| `expo_push_tokens` | `push-notifications.sql`, `all-supabase-sql.sql` | Standalone and consolidated copies. |
| `profiles` | `profiles-setup.sql`, `signup-profile-sync.sql`, `all-supabase-sql.sql` | Multiple setup variants; compare columns and triggers before deciding a canonical migration. Do not drop/recreate the live table. |

## Similar-purpose tables that are not safe to merge based on names

- `profiles`, `users`, `client_profile`, `public_profile`, and `architect_profile` are all referenced by app code for different identity, public-facing profile, or role-specific profile queries. Consolidating them would require a planned data and code migration.
- `payment_receipts` stores submitted client receipt evidence; `architect_payouts` stores architect payout/settlement entries; `earnings` is queried separately by the freelancer dashboard. They are not interchangeable records.
- `ai_generated_designs` is the table read by the app for generated designs. Other AI-related tables track chat, quota/locks, or image outputs and have separate purposes.

## Live Security Advisor findings observed

I opened the connected production project’s Advisor panel. The visible live report showed 54 warnings in the Security Advisor. The list contains these classes (repeated per entity/policy):

1. **Auth RLS Initialization Plan** — policy calls to `auth.uid()` / `auth.jwt()` are being evaluated per row. The Advisor’s recommendation is to wrap them as `(select auth.uid())` / `(select auth.jwt())`. This is generally a performance fix; the ownership predicate must remain identical.
2. **Function Search Path Mutable** — `public.set_project_timestamps`, `public.set_task_done_at`, and `public.get_architect_project_stats` were listed. Their bodies must be checked for unqualified table/function names before pinning the path; blindly setting it empty could break an existing routine.
3. **Leaked Password Protection Disabled** — Auth is not checking new passwords against known breached-password sets. Enabling it strengthens sign-up/password-change checks, but is an Auth setting rather than a table migration.
4. **Multiple Permissive Policies** — overlapping policies appear on tables including `admin_accounts`, `admin_users`, `ai_designs`, `ai_generated_designs`, `architect_profile`, `architect_requests`, `architect_reviews`, `conversations`, `messages`, `notifications`, `payment_accounts`, `payment_receipts`, `payments`, `profiles`, `project_progress`, `project_requests`, `public_profile`, `user_settings`, and `users`. PostgreSQL combines permissive policies with OR; merging/removing them without comparing each predicate could broaden or block access.
5. **Public Bucket Allows Listing** — `architect-uploads`, `chat-images`, and `public-profile`. Listing exposure should be checked against intended public profile and chat image behavior before changing bucket settings.
6. **RLS Policy Always True** — `public.project_progress`; the policy predicate and the project parties’ existing access flow need review before replacing it.
7. **Public Can Execute SECURITY DEFINER Function** and **Signed-In Users Can Execute SECURITY DEFINER Function** — the live list includes privileged routines such as `add_earning_on_complete`, `auto_complete_project`, `capture_admin_event`, `capture_admin_review_update`, `create_default_tasks`, `create_project_progress_for_accepted_request`, `is_admin_owner`, `is_architect_approved`, `is_architect_listed`, `notify_client_on_request_response`, `publish_admin_event`, `record_template_usage`, `set_template_saved_time`, and `admin_dashboard_stats`. Access grants should match each routine’s caller and whether it is also invoked by a trigger.
8. **Duplicate Index** — shown for `architect_reviews` and `conversations`; verify the exact indexed columns and constraints before dropping an index.

I did not apply live database changes in this pass: browser control detected concurrent user input and stopped UI actions. The project’s live SQL editor and Auth settings therefore remain unchanged. The attached schema itself cannot show these RLS bodies/grants. The repository has `rls-warning-diagnostics.sql` for read-only inspection, but its target list covers only five named tables and is not a complete 54-warning report.

Do not run `security-advisor-hardening.sql` blindly: it rewrites matching policies across `public` and `storage`, replaces all policies on `project_progress`, changes grants/policies on reviews/progress, and revokes CREATE on `public`. Those changes can alter existing access behavior. They need comparison against the actual live policies and app requirements first.

## Verification performed

- Static scan of repository SQL confirmed all source `SECURITY DEFINER` routines now declare an explicit search path; the changed routines use the empty path.
- Counted repeated table declarations and checked app queries for the profile/payment/AI tables listed above.
- No tests were run and no app/navigation files were changed.
