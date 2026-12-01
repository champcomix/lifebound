# LIFEBOUND — GitHub Pages browser game (v0.11)

## Quick publish (GitHub Pages)

1. Make a **public** GitHub repository named `lifebound`.
2. Choose **Add file > Upload files** and upload **all the contents of this directory**, keeping the `assets/` directory structure. Uploading the ZIP itself is **not** enough.
3. Commit the files to `main`.
4. Visit **Settings > Pages**. For Build and deployment, select **Deploy from a branch**, branch `main`, folder `/(root)`, then Save.
5. When publishing finishes, find the link shown on **Settings > Pages**. Open in Safari.
6. On iPhone: use Safari **Share > Add to Home Screen**.

IMPORTANT: Offline/AI battles, care, quests, steps, level unlocks are included. Real two-phone battles, community quests and global leaderboard need an independently created Supabase backend: create a project, run `supabase/schema.sql` using the Supabase SQL Editor, set your public Supabase URL and *publishable/anon* key in `config.js`, and allowlist the GitHub Pages HTTPS URL for authentication. **Never** include service_role/secret keys. The online parts have not been independently deployed or end-to-end tested.

Backup: if moving to a new domain, first export your existing save from the old game in Profile, then import it at the new URL. Saves from a different domain do not transfer automatically.
