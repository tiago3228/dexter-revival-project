<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep optional Vivian deduction exercises in a separate source-driven module and desk component; they interpret existing records without changing canon, scoring, dialogue, or audio.
- Extend the existing Vivian save with optional fields and normalize them on read; preserve previously saved investigation progress.
- The phone app lives in `expo/` and reads game content and progress only through operations under `src/routes/api/public/` (generated client `expo/lib/api.gen.ts`); game content stays in `src/game` as the single source, never copied into `expo/`.
- Shared progress is the `player_saves` table (one row per browser save key). The website syncs whole keys via `src/lib/cloudSave.ts`; the phone only adds completed quick cases through a server-side merge, so it can never overwrite a website save.
