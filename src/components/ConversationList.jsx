import { useState } from 'react';
import './ConversationList.css';

/**
 * 会话列表侧边栏
 */
export default function ConversationList({
  conversations,
  currentConversationId,
  onSelect,
  onNew,
  onDelete,
  loading,
}) {
  const [collapsed, setCollapsed] = useState(false);

  if (collapsed) {
    return (
      <div className="conversation-sidebar collapsed" onClick={() => setCollapsed(false)}>
        <span className="collapse-toggle">▶</span>
      </div>
    );
  }

  return (
    <div className="conversation-sidebar">
      <div className="sidebar-header">
        <h2 className="sidebar-title">对话记录</h2>
        <button className="collapse-btn" onClick={() => setCollapsed(true)} title="收起侧边栏">
          ◀
        </button>
      </div>

      <button className="new-chat-btn" onClick={onNew} disabled={loading}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="12" y1="5" x2="12" y2="19"></line>
          <line x1="5" y1="12" x2="19" y2="12"></line>
        </svg>
        新对话
      </button>

      <div className="conversation-list">
        {loading ? (
          <div className="sidebar-loading">加载中...</div>
        ) : conversations.length === 0 ? (
          <div className="sidebar-empty">暂无对话记录</div>
        ) : (
          conversations.map((conv) => (
            <div
              key={conv.id}
              className={`conversation-item ${currentConversationId === conv.id ? 'active' : ''}`}
              onClick={() => onSelect(conv.id)}
            >
              <div className="conv-info">
                <span className="conv-icon">💬</span>
                <div className="conv-details">
                  <span className="conv-name">{conv.name || '新对话'}</span>
                  <span className="conv-time">{formatDate(conv.created_at || conv.updated_at)}</span>
                </div>
              </div>
              <button
                className="conv-delete-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(conv.id);
                }}
                title="删除对话"
              >
                ×
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function formatDate(timestamp) {
  if (!timestamp) return '';
  const date = new Date(timestamp * 1000);
  const now = new Date();
  const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return '今天';
  if (diffDays === 1) return '昨天';
  if (diffDays < 7) return `${diffDays}天前`;
  return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
}
