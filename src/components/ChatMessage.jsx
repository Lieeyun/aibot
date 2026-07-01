import { useState } from 'react';
import './ChatMessage.css';

/**
 * 聊天消息组件
 * @param {Object} props
 * @param {string} props.role - 'user' | 'assistant'
 * @param {string} props.content - 消息内容
 * @param {boolean} props.isStreaming - 是否正在流式输出
 * @param {number} props.timestamp - 时间戳
 */
export default function ChatMessage({ role, content, isStreaming, timestamp }) {
  const isUser = role === 'user';

  return (
    <div className={`chat-message ${isUser ? 'user-message' : 'assistant-message'}`}>
      <div className="message-avatar">
        {isUser ? '👤' : '🤖'}
      </div>
      <div className="message-bubble-wrapper">
        <div className={`message-bubble ${isUser ? 'user-bubble' : 'assistant-bubble'}`}>
          <div className="message-content">
            {content || (isStreaming ? '思考中...' : '')}
            {isStreaming && content && <span className="typing-cursor">▊</span>}
          </div>
        </div>
        {timestamp && (
          <div className="message-time">{formatTime(timestamp)}</div>
        )}
      </div>
    </div>
  );
}

function formatTime(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now - date;
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return '刚刚';
  if (diffMin < 60) return `${diffMin}分钟前`;

  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}
