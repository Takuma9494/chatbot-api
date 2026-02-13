import type { OpenAIMessage, OpenAIAPIResponse } from '../types/index.js'

const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions'
const OPENAI_API_KEY = process.env.OPENAI_API_KEY

if (!OPENAI_API_KEY) {
  throw new Error('OPENAI_API_KEY is not set in environment variables')
}

/**
 * OpenAI APIを呼び出してメッセージを送信
 */
export async function sendMessageToOpenAI(messages: OpenAIMessage[]): Promise<string> {
  const response = await fetch(OPENAI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: messages
    })
  })
console.log (JSON.stringify({
      model: 'gpt-4o',
      messages: messages
    }))

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`OpenAI API error: ${response.status} ${errorText}`)
  }

  const data: OpenAIAPIResponse = await response.json()
  
  // レスポンスからテキストを抽出
  return data.choices[0].message.content
}