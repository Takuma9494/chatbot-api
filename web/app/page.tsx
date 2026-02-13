"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// バックエンドが3000番なので、ここを3000に設定
const API_BASE_URL = "http://localhost:3000"; 

export default function Home() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<any[]>([]);
  const [conversations, setConversations] = useState<any[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitleValue, setEditingTitleValue] = useState("");

  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (currentId) {
      fetchMessages(currentId);
    } else {
      setMessages([]);
    }
  }, [currentId]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // --- API操作 ---

  const fetchConversations = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/conversations`);
      const data = await res.json();
      setConversations(data.conversations || []);
    } catch (err) {
      console.error("Failed to fetch conversations", err);
    }
  };

  const fetchMessages = async (id: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/conversations/${id}/messages`);
      const data = await res.json();
      setMessages(data.messages || []);
    } catch (err) {
      console.error("Failed to fetch messages", err);
    }
  };

  const createNewChat = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/conversations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "新しいチャット" }),
      });
      const data = await res.json();
      setCurrentId(data.conversation_id);
      fetchConversations();
    } catch (err) {
      console.error("Failed to create chat", err);
    }
  };

  const handleUpdateTitle = async (id: string) => {
    if (!editingTitleValue.trim()) {
      setEditingId(null);
      return;
    }
    try {
      const res = await fetch(`${API_BASE_URL}/api/conversations/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: editingTitleValue }),
      });
      if (res.ok) fetchConversations();
    } catch (err) {
      console.error("Failed to update title", err);
    } finally {
      setEditingId(null);
    }
  };

  const handleDeleteConversation = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm("この会話を削除してもよろしいですか？")) return;

    try {
      const res = await fetch(`${API_BASE_URL}/api/conversations/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        if (currentId === id) setCurrentId(null);
        fetchConversations();
      }
    } catch (err) {
      console.error("Failed to delete conversation", err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    let activeId = currentId;
    if (!activeId) {
      try {
        const res = await fetch(`${API_BASE_URL}/api/conversations`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: input.substring(0, 15) }),
        });
        const data = await res.json();
        activeId = data.conversation_id;
        setCurrentId(activeId);
        fetchConversations();
      } catch (err) { return; }
    }

    setMessages((prev) => [...prev, { role: "user", content: input }]);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversation_id: activeId, message: input }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "assistant", content: data.content }]);
    } catch (err) { console.error(err); } finally { setIsLoading(false); }
  };

  return (
    <div className="flex h-screen bg-white dark:bg-black text-zinc-900 dark:text-zinc-100 font-sans">
      
      {/* サイドバー */}
      <aside className="w-72 border-r dark:border-zinc-800 flex flex-col bg-zinc-50 dark:bg-zinc-950">
        <div className="p-4">
          <button
            onClick={createNewChat}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-zinc-300 dark:border-zinc-700 p-3 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-all text-sm font-semibold"
          >
            + New Chat
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto px-3 space-y-1">
          {conversations.map((conv) => (
            <div
              key={conv.conversation_id}
              onClick={() => setCurrentId(conv.conversation_id)}
              className={`group flex items-center justify-between p-3 rounded-xl text-sm cursor-pointer transition-all ${
                currentId === conv.conversation_id 
                  ? "bg-zinc-200 dark:bg-zinc-800" 
                  : "hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-600 dark:text-zinc-400"
              }`}
            >
              {editingId === conv.conversation_id ? (
                <input
                  autoFocus
                  className="bg-white dark:bg-zinc-700 px-1 rounded w-full outline-none"
                  value={editingTitleValue}
                  onChange={(e) => setEditingTitleValue(e.target.value)}
                  onBlur={() => handleUpdateTitle(conv.conversation_id)}
                  onKeyDown={(e) => e.key === 'Enter' && handleUpdateTitle(conv.conversation_id)}
                />
              ) : (
                <span className="truncate flex-1">{conv.title}</span>
              )}

              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-2">
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingId(conv.conversation_id);
                    setEditingTitleValue(conv.title);
                  }}
                  className="p-1 hover:text-blue-500"
                >
                  <PencilIcon />
                </button>
                <button 
                  onClick={(e) => handleDeleteConversation(e, conv.conversation_id)}
                  className="p-1 hover:text-red-500"
                >
                  <TrashIcon />
                </button>
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* メインエリア */}
      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b dark:border-zinc-800 flex items-center px-6 justify-between bg-white/80 dark:bg-black/80 backdrop-blur-md z-10">
          <h2 className="font-bold truncate max-w-md">
            {conversations.find(c => c.conversation_id === currentId)?.title || "Chatbot"}
          </h2>
          <Image className="dark:invert opacity-30" src="/next.svg" alt="Logo" width={60} height={15} />
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
          {messages.length === 0 && !isLoading && (
            <div className="h-full flex flex-col items-center justify-center text-zinc-400">
              <p className="text-lg font-medium">どのようなお手伝いができますか？</p>
            </div>
          )}
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-5 py-3 shadow-sm ${
                msg.role === "user" 
                  ? "bg-blue-100 text-white dark:bg-zinc-100 dark:text-black" 
                  : "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200"
              }`}>
                <div className="prose prose-slate !bg-none !shadow-none !bg-transparent dark:prose-invert max-w-none">
                  {msg.role === "assistant" ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {msg.content.trim()}
                    </ReactMarkdown>
                  ) : (
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  )}
                </div>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-zinc-100 dark:bg-zinc-800 rounded-2xl px-5 py-3 animate-pulse text-zinc-400">
                AIが思考中...
              </div>
            </div>
          )}
          <div ref={scrollEndRef} />
        </div>

        <div className="p-4 md:p-6 bg-gradient-to-t from-white dark:from-black">
          <form onSubmit={handleSubmit} className="max-w-3xl mx-auto relative">
            <input
              className="w-full rounded-2xl border border-zinc-300 dark:border-zinc-700 px-5 py-4 pr-14 focus:outline-none focus:ring-2 focus:ring-zinc-500 dark:bg-zinc-900 shadow-lg"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="メッセージを入力..."
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-xl bg-zinc-900 text-white disabled:bg-zinc-200 dark:bg-zinc-100 dark:text-black dark:disabled:bg-zinc-800 transition-colors"
            >
              <ArrowUpIcon />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

// アイコン類
function PencilIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>
    </svg>
  );
}
function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
    </svg>
  );
}
function ArrowUpIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>
    </svg>
  );
}
