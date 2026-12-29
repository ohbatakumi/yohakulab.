# 秘書室

余白Lab. の仕事管理アプリ。`public/` をそのまま配信する静的アプリで、ビルドは要りません。

- 置き場所：Cloudflare（Build command なし、出力先 `secretary-app/public`）
- データ：Supabase の `yl_desk_items`。行を読めるのは、ログインした本人だけです（`schema.sql`）
- 新規登録の画面はありません。ユーザーは Supabase の Authentication でつくります
- `public/config.js` に入れるのは公開キー（`sb_publishable_`）だけ。秘密のキーは置きません
- 更新したら `public/sw.js` の `NAME` の番号を上げます
