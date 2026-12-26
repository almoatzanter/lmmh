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

## Game architecture
- Keep game rules in client-safe pure modules and game sessions in React components; all gameplay must be fully offline without server calls.
- Register generated offline workers only through the guarded offline wrapper; previews never register a service worker.
- Keep game audio in the shared lazy browser-only synthesizer so every game obeys the same mute control and requires no network assets.
- Keep each game’s session, pure rules, and styles in `src/games/<game>/`; import rules locally and include game styles from the root stylesheet to preserve SSR and offline loading. Shared UI styles, audio, and types stay shared; `src/lib/game-rules.ts` is a compatibility re-export only.

- Keep optional offline device progress in client-safe helpers; read and write browser storage after hydration only, and never let storage failures block gameplay. This preserves offline use without accounts.
