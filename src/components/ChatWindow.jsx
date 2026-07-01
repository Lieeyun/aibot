import { useState, useEffect, useRef, useCallback } from 'react';
import ChatMessage from './ChatMessage';
import ChatInput from './ChatInput';
import ConversationList from './ConversationList';
import {
  sendChatMessageStream,
  getConversations,
  getConversationMessages,
  deleteConversation,
} from '../services/difyApi';
import './ChatWindow.css';

const USER_ID = 'web-chatbot-user-' + Math.random().toString(36).substring(2, 8);

/**
 * 主聊天窗口组件
 */
export default function ChatWindow() {
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [currentConversationId, setCurrentConversationId] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [convLoading, setConvLoading] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);
  const abortRef = useRef(null);

  // 滚动到底部
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // 加载会话列表
  const loadConversations = useCallback(async () => {
    setConvLoading(true);
    try {
      const data = await getConversations(USER_ID);
      setConversations(data.data || []);
    } catch (e) {
      console.error('加载会话列表失败:', e);
    } finally {
      setConvLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // 加载会话历史消息
  const loadMessages = useCallback(async (convId) => {
    if (!convId) return;
    try {
      const data = await getConversationMessages(convId, USER_ID);
      const msgs = (data.data || [])
        .sort((a, b) => a.created_at - b.created_at)
        .flatMap((msg) => [
          { id: msg.id + '-q', role: 'user', content: msg.query, timestamp: msg.created_at * 1000 },
          { id: msg.id + '-a', role: 'assistant', content: msg.answer, timestamp: msg.created_at * 1000 },
        ]);
      setMessages(msgs);
    } catch (e) {
      console.error('加载消息失败:', e);
      setError('加载历史消息失败');
    }
  }, []);

  // 选择会话
  const handleSelectConversation = (convId) => {
    setCurrentConversationId(convId);
    setError('');
    loadMessages(convId);
  };

  // 新建会话
  const handleNewConversation = () => {
    setCurrentConversationId('');
    setMessages([]);
    setError('');
    // 取消正在进行的请求
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
      setIsStreaming(false);
    }
  };

  // 删除会话
  const handleDeleteConversation = async (convId) => {
    if (!confirm('确定要删除这个对话吗？')) return;
    try {
      await deleteConversation(convId, USER_ID);
      setConversations((prev) => prev.filter((c) => c.id !== convId));
      if (currentConversationId === convId) {
        handleNewConversation();
      }
    } catch (e) {
      console.error('删除失败:', e);
      alert('删除失败: ' + e.message);
    }
  };

  // 发送消息
  const handleSend = async (query) => {
    if (isStreaming || !query.trim()) return;
    setError('');

    // 添加用户消息
    const userMsg = {
      id: 'user-' + Date.now(),
      role: 'user',
      content: query,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);

    // 添加助手消息（占位）
    const assistantMsgId = 'assistant-' + Date.now();
    setMessages((prev) => [
      ...prev,
      {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        timestamp: Date.now(),
      },
    ]);

    setIsStreaming(true);

    let fullContent = '';

    abortRef.current = sendChatMessageStream(
      query,
      USER_ID,
      currentConversationId,
      {
        onMessage: (chunk, accumulated) => {
          fullContent = accumulated;
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMsgId
                ? { ...msg, content: accumulated }
                : msg
            )
          );
        },
        onMessageEnd: (finalAnswer, metadata) => {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMsgId
                ? { ...msg, content: finalAnswer, timestamp: Date.now() }
                : msg
            )
          );
          // 更新会话ID
          if (metadata?.conversation_id && !currentConversationId) {
            setCurrentConversationId(metadata.conversation_id);
          }
          setIsStreaming(false);
          abortRef.current = null;
          // 刷新会话列表
          loadConversations();
        },
        onError: (err) => {
          console.error('流式响应错误:', err);
          setError('请求失败: ' + err.message);
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMsgId
                ? { ...msg, content: '抱歉，请求失败了，请重试。错误: ' + err.message }
                : msg
            )
          );
          setIsStreaming(false);
          abortRef.current = null;
        },
      }
    );
  };

  return (
    <div className="chat-window">
      <ConversationList
        conversations={conversations}
        currentConversationId={currentConversationId}
        onSelect={handleSelectConversation}
        onNew={handleNewConversation}
        onDelete={handleDeleteConversation}
        loading={convLoading}
      />

      <div className="chat-main">
        <div className="chat-header">
          <h1 className="chat-title">Dify AI 助手</h1>
          <span className="chat-status">
            {isStreaming ? '正在回复...' : '在线'}
            <span className={`status-dot ${isStreaming ? 'streaming' : 'online'}`}></span>
          </span>
        </div>

        <div className="chat-messages">
          {messages.length === 0 ? (
            <div className="welcome-screen">
              <div className="welcome-icon">🤖</div>
              <h2>欢迎使用 Dify AI 助手</h2>
              <p>我是基于 Dify 平台的 AI 聊天助手，可以回答您的各种问题。</p>
              <div className="welcome-suggestions">
                <button onClick={() => handleSend('你好，请介绍一下你自己')} className="suggestion-chip">
                  你是谁？
                </button>
                <button onClick={() => handleSend('你能帮我做什么？')} className="suggestion-chip">
                  你能做什么？
                </button>
                <button onClick={() => handleSend('用一句话介绍人工智能')} className="suggestion-chip">
                  介绍人工智能
                </button>
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <ChatMessage
                key={msg.id}
                role={msg.role}
                content={msg.content}
                isStreaming={
                  isStreaming &&
                  msg.role === 'assistant' &&
                  msg.id === messages[messages.length - 1]?.id
                }
                timestamp={msg.timestamp}
              />
            ))
          )}
          {error && <div className="error-banner">{error}</div>}
          <div ref={messagesEndRef} />
        </div>

        <ChatInput onSend={handleSend} disabled={isStreaming} />
      </div>
    </div>
  );
}
