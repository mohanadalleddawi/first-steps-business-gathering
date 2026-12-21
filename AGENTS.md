<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Every signed-in page lives under `src/routes/_authenticated/` and renders client-side (`ssr: false`); why: the session is in the browser.
- Data access goes through `src/lib/data.ts` (`useRows`, `useSave`, `useRemove`) with RLS as the user; why: one place for demo filtering, toasts and cache invalidation.
- Every user table has `user_id` and `is_demo`; demo rows are read-only via RLS and hidden when the user turns demo content off; why: sample data must stay separate from real data.
- Provider API keys are written only through the `save_provider_key` database function into `provider_secrets`, which no client can read; why: keys must never reach the browser again.
- Uploaded files go to the private `media` bucket under `<user id>/…` and are shown via signed URLs (`src/lib/media.tsx`); demo images are CDN asset URLs.
- Create/edit forms use `FormDialog` with a field list (`src/components/studio/form-dialog.tsx`); why: shared validation and cleaning.
- Derived business rules (pipeline progress, provider status) live in `src/lib/pipeline.ts` and are tested in `src/test/studio-rules.test.ts`.
- The app is dark-only; colors are tokens in `src/styles.css`.
