import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { swaggerUi, swaggerSpec } from './config/swagger';
import { errorHandler } from './middlewares/error.middleware';
import { notFoundHandler } from './middlewares/notFound.middleware';
import authRoutes from './routes/auth.routes';
import gateRoutes from './routes/gate.routes';
import poiRoutes from './routes/poi.routes';
import interactionRoutes from './routes/interaction.routes';
import routeRoutes from './routes/route.routes';
import uploadRoutes from './routes/upload.routes';
import miscRoutes from './routes/misc.routes';
import { env } from './config/env';
import { success } from './utils/response';

const app = express();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

/** 健康检查 */
app.get('/health', (_req, res) => {
  res.json(success({ status: 'running', version: '1.0.0' }));
});

app.use('/api/auth', authRoutes);
app.use('/api/gates', gateRoutes);
app.use('/api/pois', poiRoutes);
app.use('/api', interactionRoutes); // comments / favorites / checkins
app.use('/api/routes', routeRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api', miscRoutes); // nearby / rankings / home

// Swagger 文档
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// 404 与全局错误处理
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`校园生活指南后端运行中: http://localhost:${env.port}`);
  console.log(`Swagger 文档: http://localhost:${env.port}/api-docs`);
});
