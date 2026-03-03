import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import usersRouter from "./routes/users";
import contentRouter from "./routes/content";
import videoRouter from "./routes/video";
import scenariosRouter from "./routes/scenarios";
import ordersRouter from "./routes/orders";
import templatesRouter from "./routes/templates";
import favoritesRouter from "./routes/favorites";
import paymentRouter from "./routes/payment";
import feedbackRouter from "./routes/feedback";
import { initializeWebSocketServer } from "./services/websocket.service";
import { startOrderTimeoutChecker } from "./services/orderTimeout.service";
import { startOrderQueryService } from "./services/orderQuery.service";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const app = express();
const port = process.env.PORT || 9091;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Health check
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/v1/users', usersRouter);
app.use('/api/v1/content', contentRouter);
app.use('/api/v1/video', videoRouter);
app.use('/api/v1/scenarios', scenariosRouter);
app.use('/api/v1/orders', ordersRouter);
app.use('/api/v1/templates', templatesRouter);
app.use('/api/v1/favorites', favoritesRouter);
app.use('/api/v1/payment', paymentRouter);
app.use('/api/v1/feedback', feedbackRouter);

// Error handling
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found', path: req.path });
});

const server = app.listen(port, () => {
  console.log(`Server listening at http://localhost:${port}/`);
});

// 初始化 WebSocket 服务器
initializeWebSocketServer(server);

// 启动订单超时检查服务
startOrderTimeoutChecker();

// 启动定时查单服务
startOrderQueryService();
