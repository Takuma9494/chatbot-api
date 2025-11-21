# Chatbot API

Hono + MySQL + OpenAI APIを使用したチャットボットAPI

## 必要な環境

- Node.js 18以上
- MySQL 8.0以上
- OpenAI API Key

## セットアップ手順

### 1. 依存パッケージのインストール

```bash
npm install
```

### 2. 環境変数の設定

`.env.example`を`.env`にコピーして編集:

```bash
cp .env.example .env
```

`.env`ファイルを編集:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=chatbot_db
OPENAI_API_KEY=your_openai_api_key
PORT=3000
```

### 3. データベースの初期化

MySQLにログイン:
```bash
mysql -u root -p
```

スキーマファイルを実行:
```sql
source db/schema.sql;
```

または、コマンドラインから:
```bash
mysql -u root -p < db/schema.sql
```

### 4. 開発サーバーの起動

```bash
npm run dev
```

サーバーが起動したら、http://localhost:3000 でアクセスできます。

## APIエンドポイント

### 会話管理

#### POST /api/conversations
新しい会話を作成

**リクエスト:**
```json
{
  "title": "Pythonについて質問"
}
```
※titleは省略可（デフォルト: "新しいチャット"）

**レスポンス:**
```json
{
  "conversation_id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Pythonについて質問",
  "created_at": "2025-11-07T10:00:00Z"
}
```

#### GET /api/conversations
会話一覧を取得

**クエリパラメータ:**
- `limit`: 取得件数（デフォルト: 20）
- `offset`: オフセット（デフォルト: 0）

**レスポンス:**
```json
{
  "conversations": [
    {
      "conversation_id": "uuid",
      "title": "会話タイトル",
      "created_at": "2025-11-07T10:00:00Z",
      "updated_at": "2025-11-07T10:30:00Z",
      "message_count": 5
    }
  ],
  "total": 10
}
```

#### GET /api/conversations/:id
特定の会話情報を取得

#### GET /api/conversations/:id/messages
特定の会話のメッセージ一覧を取得

#### PUT /api/conversations/:id
会話のタイトルを更新

**リクエスト:**
```json
{
  "title": "新しいタイトル"
}
```

#### DELETE /api/conversations/:id
会話を削除

### メッセージ

#### POST /api/messages
メッセージを送信し、AIの応答を取得

**リクエスト:**
```json
{
  "conversation_id": "550e8400-e29b-41d4-a716-446655440000",
  "message": "Pythonでループを書く方法は?"
}
```

**レスポンス:**
```json
{
  "message_id": "msg-002",
  "conversation_id": "550e8400-e29b-41d4-a716-446655440000",
  "role": "assistant",
  "content": "Pythonでループを書くには for 文を使います...",
  "created_at": "2025-11-07T10:00:15Z"
}
```

## 利用フロー

### 新しい会話を始める場合:

1. **会話を作成**
```bash
curl -X POST http://localhost:3000/api/conversations \
  -H "Content-Type: application/json" \
  -d '{"title": "Python学習"}'
```

2. **メッセージを送信**
```bash
curl -X POST http://localhost:3000/api/messages \
  -H "Content-Type: application/json" \
  -d '{"conversation_id": "取得した会話ID", "message": "Pythonについて教えて"}'
```

3. **会話履歴を取得**
```bash
curl http://localhost:3000/api/conversations/会話ID/messages
```

## プロジェクト構造

```
chatbot/
├── src/
│   ├── index.ts              # エントリーポイント
│   ├── routes/
│   │   ├── conversations.ts  # 会話管理API
│   │   └── messages.ts       # メッセージAPI
│   ├── services/
│   │   ├── openai.ts         # OpenAI API呼び出し
│   │   └── db.ts             # データベース操作
│   ├── types/
│   │   └── index.ts          # 型定義
│   └── utils/
│       └── uuid.ts           # UUID生成
├── db/
│   └── schema.sql            # テーブル定義
├── .env                      # 環境変数
├── package.json
└── tsconfig.json
```

## トラブルシューティング

### データベース接続エラー
- MySQLが起動しているか確認
- `.env`の接続情報が正しいか確認

### OpenAI APIエラー
- APIキーが正しく設定されているか確認
- APIの利用制限に達していないか確認
- クレジットが残っているか確認

### ポートが使用中
- 別のプロセスがポート3000を使用している場合、`.env`で別のポートを指定