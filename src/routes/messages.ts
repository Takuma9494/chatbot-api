import { Hono } from 'hono'
import { generateUUID } from '../utils/uuid.js'
import { sendMessageToOpenAI } from '../services/openai.js'
import {
  getConversationById,
  createMessage,
  getConversationHistory
} from '../services/db.js'
import type { SendMessageRequest, SendMessageResponse } from '../types/index.js'

const messages = new Hono()

/**
 * POST /api/messages
 * メッセージを送信し、AIの応答を取得
 */
messages.post('/', async (c) => {
  try {
    const body: SendMessageRequest = await c.req.json()
    const { conversation_id, message } = body

    // バリデーション
    if (!conversation_id || conversation_id.trim() === '') {
      return c.json(
        { error: { code: 'INVALID_REQUEST', message: 'conversation_id is required' } },
        400
      )
    }

    if (!message || message.trim() === '') {
      return c.json({ error: { code: 'INVALID_REQUEST', message: 'message is required' } }, 400)
    }

    // 会話が存在するか確認
    const conversation = await getConversationById(conversation_id)
    if (!conversation) {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Conversation not found' } }, 404)
    }

    // ユーザーメッセージを保存
    const userMessageId = generateUUID()
    await createMessage(userMessageId, conversation_id, 'user', message)

    // 会話履歴を取得してOpenAI APIに送信
    const conversationHistory = await getConversationHistory(conversation_id)

    

    const aiResponse = await sendMessageToOpenAI(conversationHistory)

    // AIの応答を保存
    const assistantMessageId = generateUUID()
    const assistantMessage = await createMessage(
      assistantMessageId,
      conversation_id,
      'assistant',
      aiResponse
    )

    // レスポンスを返す
    const response: SendMessageResponse = {
      message_id: assistantMessage.id,
      conversation_id: assistantMessage.conversation_id,
      role: 'assistant',
      content: assistantMessage.content,
      created_at: assistantMessage.created_at.toISOString()
    }

    return c.json(response)
  } catch (error) {
    console.error('Error in POST /api/messages:', error)
    return c.json(
      {
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error'
        }
      },
      500
    )
  }
})

export default messages