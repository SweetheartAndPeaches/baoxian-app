import { useEffect, useRef, useState, useCallback } from 'react';
import { Platform } from 'react-native';

/* eslint-disable react-hooks/exhaustive-deps */

interface WebSocketMessage {
  type: string;
  timestamp?: string;
  [key: string]: any;
}

export function useWebSocket(userId: string | null) {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttempts = useRef(0);
  const MAX_RECONNECT_ATTEMPTS = 5;

  const disconnect = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsConnected(false);
  }, []);

  const connect = useCallback(() => {
    if (!userId) return;

    // 关闭现有连接
    if (wsRef.current) {
      wsRef.current.close();
    }

    try {
      const wsUrl = `${process.env.EXPO_PUBLIC_BACKEND_BASE_URL?.replace('http', 'ws') || 'ws://localhost:9091'}/ws?userId=${userId}`;
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        console.log('WebSocket 连接成功');
        setIsConnected(true);
        reconnectAttempts.current = 0;
      };

      wsRef.current.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          console.log('收到 WebSocket 消息:', message);
          setLastMessage(message);
        } catch (error) {
          console.error('解析 WebSocket 消息失败:', error);
        }
      };

      wsRef.current.onclose = () => {
        console.log('WebSocket 连接关闭');
        setIsConnected(false);

        // 自动重连
        if (reconnectAttempts.current < MAX_RECONNECT_ATTEMPTS) {
          reconnectAttempts.current++;
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000); // 指数退避
          console.log(`${delay / 1000} 秒后尝试重连 (${reconnectAttempts.current}/${MAX_RECONNECT_ATTEMPTS})...`);
          reconnectTimerRef.current = setTimeout(() => connect(), delay);
        }
      };

      wsRef.current.onerror = (event: Event) => {
        console.error('WebSocket 错误:', event);
      };
    } catch (error) {
      console.error('创建 WebSocket 连接失败:', error);
    }
  }, [userId]);

  const sendMessage = useCallback((message: any) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket 未连接，无法发送消息');
    }
  }, []);

  const clearLastMessage = useCallback(() => {
    setLastMessage(null);
  }, []);

  useEffect(() => {
    if (userId) {
      connect();
    }

    return () => {
      disconnect();
    };
  }, [userId, connect, disconnect]);

  return {
    isConnected,
    lastMessage,
    sendMessage,
    clearLastMessage,
    reconnect: connect,
  };
}
