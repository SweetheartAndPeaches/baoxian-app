import { WebSocketServer, WebSocket } from 'ws';

interface ClientConnection {
  userId: string;
  ws: WebSocket;
}

// 存储客户端连接，key 为 userId
const clients = new Map<string, WebSocket>();

let wss: WebSocketServer | null = null;

/**
 * 初始化 WebSocket 服务器
 */
export function initializeWebSocketServer(server: any) {
  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws: WebSocket, req: any) => {
    // 从 URL 中获取 userId
    const url = new URL(req.url, `http://${req.headers.host}`);
    const userId = url.searchParams.get('userId');

    if (!userId) {
      console.error('WebSocket 连接缺少 userId');
      ws.close();
      return;
    }

    console.log(`WebSocket 连接建立: userId=${userId}`);

    // 存储连接
    clients.set(userId, ws);

    ws.on('message', (data: string) => {
      console.log(`收到消息 from ${userId}:`, data);
    });

    ws.on('close', () => {
      console.log(`WebSocket 连接关闭: userId=${userId}`);
      clients.delete(userId);
    });

    ws.on('error', (error: Error) => {
      console.error(`WebSocket 错误 userId=${userId}:`, error);
      clients.delete(userId);
    });

    // 发送连接成功消息
    ws.send(JSON.stringify({
      type: 'connected',
      userId,
      timestamp: new Date().toISOString(),
    }));
  });

  console.log('WebSocket 服务器已初始化');
}

/**
 * 向指定用户发送消息
 */
export function notifyClients(userId: string, message: any) {
  const client = clients.get(userId);
  if (client && client.readyState === WebSocket.OPEN) {
    client.send(JSON.stringify({
      ...message,
      timestamp: new Date().toISOString(),
    }));
    console.log(`已向用户 ${userId} 发送消息:`, message.type);
  } else {
    console.log(`用户 ${userId} 未连接 WebSocket，消息未发送`);
  }
}

/**
 * 获取在线用户数
 */
export function getOnlineUserCount(): number {
  return clients.size;
}

/**
 * 获取在线用户 ID 列表
 */
export function getOnlineUsers(): string[] {
  return Array.from(clients.keys());
}
