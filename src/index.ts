
// src/index.ts
import dotenv from 'dotenv';
import { createAppContainer } from './container';
import { createApp } from './app';
import { disconnectDatabases } from './config/database';
import { pipe } from './utils/functional';

dotenv.config();

const PORT = process.env.PORT || 3000;

// Main bootstrap function using functional composition
const bootstrap = async () => {
  try {
    console.log('🚀 Starting functional application...');

    const { container, socketService } = await createAppContainer();
    console.log('📦 Container created with functional services');

    const server = createApp(container, socketService);

    server.listen(PORT, () => {
      console.log(`🌟 Server running on port ${PORT}`);
      console.log(`📡 Socket.IO server ready`);
      console.log(`🔗 API endpoints available at http://localhost:${PORT}/api`);
      console.log(`🧬 Functional architecture loaded`);
    });

    // Graceful shutdown using functional composition
    const gracefulShutdown = pipe(
      () => console.log('🔄 Shutting down gracefully...'),
      async () => {
        const dbConnection = container.resolve('databaseConnection');
        await disconnectDatabases(dbConnection)();
      },
      () => process.exit(0)
    );

    process.on('SIGTERM', gracefulShutdown);
    process.on('SIGINT', gracefulShutdown);

  } catch (error) {
    console.error('❌ Failed to start functional application:', error);
    process.exit(1);
  }
};

// Start the application
bootstrap();