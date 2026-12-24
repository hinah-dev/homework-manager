# Homework Manager

自作の問題と解答をブラウザで編集し、選んだ問題を1つのPDFにまとめるアプリです。
どの生徒に、いつ、どの問題を出したかと、出力したPDFが履歴に残ります。使うのは教師だけです。

## 問題の書き方

MarkdownとLaTeXで書きます。

| 書き方                       | 表示                            |
| ---------------------------- | ------------------------------- |
| `$x^2$`                      | 文中の数式                      |
| `$$x^2$$`（1行に単独で書く） | 別行立ての数式                  |
| `1. ` で始まる行             | 小問 (1)、(2)、…                |
| `(i) ` で始まる行            | 小問の中の場合分け (i)、(ii)、… |
| `<svg …>` から `</svg>`      | 図（図形と文字だけ）            |
| `$\ans{アイ}$`               | 枠付きの解答欄                  |
| 画像の貼り付け               | 図                              |
| `[題名](visual:番号)`        | 動かせる図のリンク              |

## 公開の準備

### Supabase

1. プロジェクトを作ります（リージョンは東京）。
2. SQL Editorで `supabase/migrations/` のSQLを実行します。
3. Authenticationの設定で、新しいユーザーの登録を止めます。
4. Authenticationのユーザー一覧から、自分のメールアドレスとパスワードでユーザーを作ります。
5. SQL Editorで、そのユーザーを、先生を追加できるAdminとして登録します。ほかの先生は、公開した後にアプリの「設定」から追加します。

   ```sql
   insert into teachers (user_id, is_admin)
   select id, true from auth.users where email = '自分のメールアドレス';
   ```

6. 先生を追加する関数を公開します。

   ```sh
   npx supabase functions deploy create-teacher
   ```

### Vercel

1. このリポジトリを読み込みます。
2. `.env.example` にある `NEXT_PUBLIC_` の2つの環境変数を設定します。
3. 公開し、アプリの「設定」で、作成者として載せる名前と、表紙の注意事項を登録します。
4. 宿題を1つ作ってPDFが出ることを確かめます。

問題の中身、生徒の情報、接続キーはリポジトリに入れないでください。

## 開発

Node.js 22以上とDockerが必要です。

```sh
npm install
npx supabase start          # 手元の試験環境。表示されたURLとキーを .env.local に書く
npm run dev
npx supabase functions serve # 先生を追加する関数。テストでも使う
```

| コマンド                            | 内容                                           |
| ----------------------------------- | ---------------------------------------------- |
| `npm test`                          | 表示とPDFのテスト                              |
| `npm run test:db`                   | 閲覧制限と履歴のテスト（手元のSupabaseが必要） |
| `npm run test:e2e`                  | ブラウザでの一連の操作のテスト（同上）         |
| `npm run lint`、`npm run typecheck` | コードの検査                                   |
| `npm run db:types`                  | DB定義を変えた後の型の更新                     |

`katex` の版は `rehype-katex` が使う版と揃えてください。違うと数式の表示が崩れます。
