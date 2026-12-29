# 秘書室

余白Lab. の仕事管理アプリ。`public/` をそのまま配信する静的アプリで、ビルドは要りません。

- 置き場所：Cloudflare Workers の `yohakulab`（Root directory `secretary-app`、Build command なし、Deploy command `npx wrangler deploy`）。`wrangler.jsonc` の `name` は変えません
- データ：Supabase の `yl_desk_items`。行を読めるのは、ログインした本人だけです（`schema.sql`）
- 新規登録の画面はありません。ユーザーは Supabase の Authentication でつくります
- `public/config.js` に入れるのは公開キー（`sb_publishable_`）だけ。秘密のキーは置きません
- 更新したら `public/sw.js` の `NAME` の番号を上げます
