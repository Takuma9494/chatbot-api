import 'dotenv/config'
import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import conversations from './routes/conversations.js'
import messages from './routes/messages.js'

const app = new Hono()

// CORS設定
app.use('/*', cors())

// ルート
app.route('/api/conversations', conversations)
app.route('/api/messages', messages)

// ヘルスチェック
app.get('/', (c) => {
  return c.json({ message: 'Chatbot API is running', version: '1.0.0' })
})

// サーバー起動
const port = parseInt(process.env.PORT || '3000')

serve({
  fetch: app.fetch,
  port
})

console.log(`Server is running on http://localhost:${port}`)