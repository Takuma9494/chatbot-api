// src/types/index.ts

// --- 既存の定義 ---
export interface SendMessageRequest {
  conversation_id: string;
  message: string;
}

export interface CreateConversationRequest {
  title?: string;
}

// --- 今回追加する定義 ---
export interface SendMessageResponse {
  message_id: string;
  conversation_id: string;
  role: 'assistant' | 'user';
  content: string;
  created_at: string;
}