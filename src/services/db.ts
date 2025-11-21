import mysql from 'mysql2/promise'
import type { Conversation, Message } from '../types/index.js'

// データベース接続プールの作成
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'chatbot_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
})

// === Conversations ===

/**
 * 新しい会話を作成
 */
export async function createConversation(id: string, title: string = '新しいチャット'): Promise<Conversation> {
  await pool.execute(
    'INSERT INTO conversations (id, title) VALUES (?, ?)',
    [id, title]
  )
  
  const [rows] = await pool.execute<mysql.RowDataPacket[]>(
    'SELECT * FROM conversations WHERE id = ?',
    [id]
  )
  
  return rows[0] as Conversation
}

/**
 * 会話一覧を取得
 */
export async function getConversations(limit: number = 20, offset: number = 0) {
  const [conversations] = await pool.query<mysql.RowDataPacket[]>(
    `SELECT 
      c.id,
      c.title,
      c.created_at,
      c.updated_at,
      COUNT(m.id) as message_count
    FROM conversations c
    LEFT JOIN messages m ON c.id = m.conversation_id
    GROUP BY c.id
    ORDER BY c.updated_at DESC
    LIMIT ${limit} OFFSET ${offset}`
  )
  
  // 全体の件数を取得
  const [countResult] = await pool.query<mysql.RowDataPacket[]>(
    'SELECT COUNT(*) as total FROM conversations'
  )
  
  return {
    conversations,
    total: countResult[0].total
  }
}

/**
 * 特定の会話を取得
 */
export async function getConversationById(id: string): Promise<Conversation | null> {
  const [rows] = await pool.execute<mysql.RowDataPacket[]>(
    'SELECT * FROM conversations WHERE id = ?',
    [id]
  )
  
  return rows.length > 0 ? (rows[0] as Conversation) : null
}

/**
 * 会話のタイトルを更新
 */
export async function updateConversationTitle(id: string, title: string): Promise<void> {
  await pool.execute(
    'UPDATE conversations SET title = ? WHERE id = ?',
    [title, id]
  )
}

/**
 * 会話を削除
 */
export async function deleteConversation(id: string): Promise<void> {
  await pool.execute('DELETE FROM conversations WHERE id = ?', [id])
}

// === Messages ===

/**
 * メッセージを作成
 */
export async function createMessage(
  id: string,
  conversationId: string,
  role: 'user' | 'assistant',
  content: string
): Promise<Message> {
  await pool.execute(
    'INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, ?, ?)',
    [id, conversationId, role, content]
  )
  
  const [rows] = await pool.execute<mysql.RowDataPacket[]>(
    'SELECT * FROM messages WHERE id = ?',
    [id]
  )
  
  return rows[0] as Message
}

/**
 * 会話のメッセージ一覧を取得
 */
export async function getMessagesByConversationId(conversationId: string): Promise<Message[]> {
  const [rows] = await pool.execute<mysql.RowDataPacket[]>(
    'SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC',
    [conversationId]
  )
  
  return rows as Message[]
}

/**
 * 会話の全メッセージを取得（OpenAI API用のフォーマット）
 */
export async function getConversationHistory(conversationId: string) {
  const messages = await getMessagesByConversationId(conversationId)
  
  return messages.map(msg => ({
    role: msg.role as 'user' | 'assistant',
    content: msg.content
  }))
}

export default pool