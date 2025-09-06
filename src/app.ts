// // src/app.ts
// import express from 'express';
// import { createServer } from 'http';
// import cors from 'cors';
// import helmet from 'helmet';
// import { AwilixContainer } from 'awilix';
// import { AppContainer, SocketService } from './types';
// import { createUserRoutes } from './routes/User';
// import { createHealthRoutes } from './routes/Health';

// // Application factory function
// export const createApp = (container: AwilixContainer<AppContainer>, socketService: SocketService) => {
//   const app = express();
//   const server = createServer(app);

//   // Initialize Socket.IO
//   socketService.initialize(server);

//   // Middleware pipeline
//   const setupMiddleware = (app: express.Application) => {
//     app.use(helmet());
//     app.use(cors());
//     app.use(express.json({ limit: '10mb' }));
//     app.use(express.urlencoded({ extended: true }));
//     return app;
//   };

//   // Routes setup
//   const setupRoutes = (app: express.Application) => {
//     const userController = container.resolve('userController');
//     const cacheService = container.resolve('cacheService');
    
//     app.use('/api/users', createUserRoutes(userController));
//     app.use('/api/health', createHealthRoutes(cacheService, socketService));

//     // Root route
//     app.get('/', (req, res) => {
//       res.json({
//         message: 'Functional Node.js TypeScript App with DI, Socket.IO, MongoDB & Redis',
//         version: '1.0.0',
//         architecture: 'Functional Programming',
//         endpoints: {
//           users: '/api/users',
//           health: '/api/health'
//         }
//       });
//     });

//     return app;
//   };

//   // Error handling
//   const setupErrorHandling = (app: express.Application) => {
//     app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
//       console.error('Error:', error);
//       res.status(error.status || 500).json({
//         success: false,
//         message: error.message || 'Internal server error'
//       });
//     });

//     app.use('*', (req, res) => {
//       res.status(404).json({
//         success: false,
//         message: 'Route not found'
//       });
//     });

//     return app;
//   };

//   // Application composition using function pipeline
//   const composedApp = [setupMiddleware, setupRoutes, setupErrorHandling]
//     .reduce((app, setupFn) => setupFn(app), app);

//   return server;
// };

// src/app.ts
import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import { AwilixContainer } from 'awilix';
import { AppContainer, SocketService } from './types';
import { createUserRoutes } from './routes/User';
import { createHealthRoutes } from './routes/Health';

// Type for setup functions
type SetupFunction = (app: express.Application) => express.Application;

// Application factory function
export const createApp = (container: AwilixContainer<AppContainer>, socketService: SocketService) => {
  const app = express();
  const server = createServer(app);

  // Initialize Socket.IO
  socketService.initialize(server);

  // Middleware pipeline
  const setupMiddleware: SetupFunction = (app: express.Application) => {
    app.use(helmet());
    app.use(cors());
    app.use(express.json({ limit: '10mb' }));
    app.use(express.urlencoded({ extended: true }));
    return app;
  };

  // Routes setup
  const setupRoutes: SetupFunction = (app: express.Application) => {
    const userController = container.resolve('userController');
    const cacheService = container.resolve('cacheService');
    
    app.use('/api/users', createUserRoutes(userController));
    app.use('/api/health', createHealthRoutes(cacheService, socketService));

    // Root route
    app.get('/', (req, res) => {
      res.json({
        message: 'Functional Node.js TypeScript App with DI, Socket.IO, MongoDB & Redis',
        version: '1.0.0',
        architecture: 'Functional Programming',
        endpoints: {
          users: '/api/users',
          health: '/api/health'
        }
      });
    });

    return app;
  };

  // Error handling
  const setupErrorHandling: SetupFunction = (app: express.Application) => {
    app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
      console.error('Error:', error);
      res.status(error.status || 500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    });

    app.use('*', (req, res) => {
      res.status(404).json({
        success: false,
        message: 'Route not found'
      });
    });

    return app;
  };

  // Application composition using function pipeline
  const setupFunctions: SetupFunction[] = [setupMiddleware, setupRoutes, setupErrorHandling];
  
  const composedApp = setupFunctions.reduce(
    (currentApp: express.Application, setupFn: SetupFunction) => setupFn(currentApp),
    app
  );

  return server;
};