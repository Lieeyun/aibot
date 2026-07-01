/**
 * Dify API 服务层
 * 封装与 Dify Chat API 的通信
 */

const BASE_URL = 'https://api.dify.ai/v1';
const API_KEY = 'app-GzEWKIOSa77EZbEmUhIIi9h9';

/**
 * 发送聊天消息（阻塞模式）
 * @param {string} query - 用户消息
 * @param {string} user - 用户唯一标识
 * @param {string} [conversationId] - 会话ID（可选，用于继续已有会话）
 * @returns {Promise<Object>} 响应数据
 */
export async function sendChatMessage(query, user, conversationId = '') {
  const response = await fetch(`${BASE_URL}/chat-messages`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query,
      inputs: {},
      user,
      response_mode: 'blocking',
      conversation_id: conversationId || '',
      auto_generate_name: true,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }

  return response.json();
}

/**
 * 发送聊天消息（流式模式 SSE）
 * @param {string} query - 用户消息
 * @param {string} user - 用户唯一标识
 * @param {string} [conversationId] - 会话ID
 * @param {Object} callbacks - 回调函数集合
 * @param {Function} callbacks.onMessage - 收到消息片段时调用
 * @param {Function} callbacks.onMessageEnd - 消息完整结束时调用
 * @param {Function} callbacks.onError - 错误时调用
 * @returns {AbortController} 用于取消请求
 */
export function sendChatMessageStream(query, user, conversationId = '', callbacks = {}) {
  const { onMessage, onMessageEnd, onError, onAgentThought } = callbacks;
  const abortController = new AbortController();

  fetch(`${BASE_URL}/chat-messages`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query,
      inputs: {},
      user,
      response_mode: 'streaming',
      conversation_id: conversationId || '',
      auto_generate_name: true,
    }),
    signal: abortController.signal,
  })
    .then(async (response) => {
      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: response.statusText }));
        throw new Error(error.message || `HTTP ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let fullAnswer = '';
      let messageMetadata = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        // 保留最后一个不完整的行
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const jsonStr = line.slice(6).trim();
            if (!jsonStr) continue;

            try {
              const event = JSON.parse(jsonStr);

              switch (event.event) {
                case 'message':
                  // 完整消息块
                  fullAnswer += event.answer || '';
                  onMessage && onMessage(event.answer, fullAnswer);
                  break;
                case 'agent_message':
                  fullAnswer += event.answer || '';
                  onMessage && onMessage(event.answer, fullAnswer);
                  break;
                case 'agent_thought':
                  onAgentThought && onAgentThought(event);
                  break;
                case 'message_end':
                  messageMetadata = event;
                  break;
                case 'error':
                  throw new Error(event.message || 'Stream error');
                default:
                  break;
              }
            } catch (parseError) {
              // 忽略解析错误，继续处理
              if (parseError.message && !parseError.message.includes('JSON')) {
                throw parseError;
              }
            }
          }
        }
      }

      // 处理缓冲区剩余数据
      if (buffer.startsWith('data: ')) {
        const jsonStr = buffer.slice(6).trim();
        if (jsonStr) {
          try {
            const event = JSON.parse(jsonStr);
            if (event.event === 'message_end') {
              messageMetadata = event;
            }
          } catch (e) {
            // ignore
          }
        }
      }

      onMessageEnd && onMessageEnd(fullAnswer, messageMetadata);
    })
    .catch((error) => {
      if (error.name === 'AbortError') return;
      onError && onError(error);
    });

  return abortController;
}

/**
 * 获取会话列表
 * @param {string} user - 用户唯一标识
 * @param {number} [limit=20] - 返回数量
 * @param {string} [lastId] - 上一页最后一条ID
 * @returns {Promise<Object>}
 */
export async function getConversations(user, limit = 20, lastId = '') {
  const params = new URLSearchParams({
    user,
    limit: String(limit),
  });
  if (lastId) params.append('last_id', lastId);

  const response = await fetch(`${BASE_URL}/conversations?${params}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }

  return response.json();
}

/**
 * 获取会话历史消息
 * @param {string} conversationId - 会话ID
 * @param {string} user - 用户唯一标识
 * @param {string} [firstId] - 第一页第一条ID
 * @param {number} [limit=20] - 返回数量
 * @returns {Promise<Object>}
 */
export async function getConversationMessages(conversationId, user, firstId = '', limit = 20) {
  const params = new URLSearchParams({
    conversation_id: conversationId,
    user,
    limit: String(limit),
  });
  if (firstId) params.append('first_id', firstId);

  const response = await fetch(`${BASE_URL}/messages?${params}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }

  return response.json();
}

/**
 * 删除会话
 * @param {string} conversationId - 会话ID
 * @param {string} user - 用户唯一标识
 * @returns {Promise<Object>}
 */
export async function deleteConversation(conversationId, user) {
  const response = await fetch(`${BASE_URL}/conversations/${conversationId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ user }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }

  return response.json();
}

/**
 * 获取应用参数（获取inputs变量定义）
 * @returns {Promise<Object>}
 */
export async function getAppParameters() {
  const response = await fetch(`${BASE_URL}/parameters`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }

  return response.json();
}
