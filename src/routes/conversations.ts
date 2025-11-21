import { Hono } from 'hono'
import { generateUUID } from '../utils/uuid.js'
import {
  createConversation,
  getConversations,
  getConversationById,
  getMessagesByConversationId,
  updateConversationTitle,
  deleteConversation
} from '../services/db.js'
import type {
  CreateConversationRequest,
  CreateConversationResponse,
  GetConversationsResponse,
  GetConversationDetailResponse,
  GetMessagesResponse,
  UpdateConversationRequest,
  UpdateConversationResponse
} from '../types/index.js'

const conversations = new Hono()

/**
 * POST /api/conversations
 * 新しい会話を作成
 */
conversations.post('/', async (c) => {
  try {
    const body: CreateConversationRequest = await c.req.json().catch(() => ({}))
    const title = body.title || '新しいチャット'

    const conversationId = generateUUID()
    const conversation = await createConversation(conversationId, title)

    const response: CreateConversationResponse = {
      conversation_id: conversation.id,
      title: conversation.title,
      created_at: conversation.created_at.toISOString()
    }

    return c.json(response)
  } catch (error) {
    console.error('Error in POST /api/conversations:', error)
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

/**
 * GET /api/conversations
 * 会話一覧を取得
 */
conversations.get('/', async (c) => {
  try {
    const limit = parseInt(c.req.query('limit') || '20')
    const offset = parseInt(c.req.query('offset') || '0')

    const { conversations: convList, total } = await getConversations(limit, offset)

    const response: GetConversationsResponse = {
      conversations: convList.map((conv: any) => ({
        conversation_id: conv.id,
        title: conv.title,
        created_at: conv.created_at.toISOString(),
        updated_at: conv.updated_at.toISOString(),
        message_count: conv.message_count
      })),
      total
    }

    return c.json(response)
  } catch (error) {
    console.error('Error in GET /api/conversations:', error)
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

/**
 * GET /api/conversations/:id
 * 特定の会話情報を取得（メッセージは含まない）
 */
conversations.get('/:id', async (c) => {
  try {
    const id = c.req.param('id')

    const conversation = await getConversationById(id)
    if (!conversation) {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Conversation not found' } }, 404)
    }

    const response: GetConversationDetailResponse = {
      conversation_id: conversation.id,
      title: conversation.title,
      created_at: conversation.created_at.toISOString(),
      updated_at: conversation.updated_at.toISOString()
    }

    return c.json(response)
  } catch (error) {
    console.error('Error in GET /api/conversations/:id:', error)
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

/**
 * GET /api/conversations/:id/messages
 * 特定の会話のメッセージ一覧を取得
 */
conversations.get('/:id/messages', async (c) => {
  try {
    const id = c.req.param('id')

    // 会話が存在するか確認
    const conversation = await getConversationById(id)
    if (!conversation) {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Conversation not found' } }, 404)
    }

    const messages = await getMessagesByConversationId(id)

    const response: GetMessagesResponse = {
      messages: messages.map((msg) => ({
        message_id: msg.id,
        role: msg.role,
        content: msg.content,
        created_at: msg.created_at.toISOString()
      }))
    }

    return c.json(response)
  } catch (error) {
    console.error('Error in GET /api/conversations/:id/messages:', error)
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

/**
 * PUT /api/conversations/:id
 * 会話のタイトルを更新
 */
conversations.put('/:id', async (c) => {
  try {
    const id = c.req.param('id')
    const body: UpdateConversationRequest = await c.req.json()

    if (!body.title || body.title.trim() === '') {
      return c.json({ error: { code: 'INVALID_REQUEST', message: 'Title is required' } }, 400)
    }

    const conversation = await getConversationById(id)
    if (!conversation) {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Conversation not found' } }, 404)
    }

    await updateConversationTitle(id, body.title)

    // 更新後の会話を取得
    const updatedConversation = await getConversationById(id)

    const response: UpdateConversationResponse = {
      conversation_id: updatedConversation!.id,
      title: updatedConversation!.title,
      updated_at: updatedConversation!.updated_at.toISOString()
    }

    return c.json(response)
  } catch (error) {
    console.error('Error in PUT /api/conversations/:id:', error)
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

/**
 * DELETE /api/conversations/:id
 * 会話を削除
 */
conversations.delete('/:id', async (c) => {
  try {
    const id = c.req.param('id')

    const conversation = await getConversationById(id)
    if (!conversation) {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Conversation not found' } }, 404)
    }

    await deleteConversation(id)

    return c.json({ message: 'Conversation deleted successfully' })
  } catch (error) {
    console.error('Error in DELETE /api/conversations/:id:', error)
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

export default conversations