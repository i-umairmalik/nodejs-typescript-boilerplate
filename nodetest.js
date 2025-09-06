// package.json
{
  "name": "nodejs-functional-di-app",
  "version": "1.0.0",
  "description": "Functional Node.js TypeScript app with DI, Socket.IO, MongoDB, and Redis",
  "main": "dist/index.js",
  "scripts": {
    "build": "tsc",
    "start": "node dist/index.js",
    "dev": "ts-node src/index.ts",
    "dev:watch": "nodemon --exec ts-node src/index.ts"
  },
  "dependencies": {
    "express": "^4.18.2",
    "socket.io": "^4.7.2",
    "mongoose": "^7.4.0",
    "redis": "^4.6.7",
    "awilix": "^10.0.1",
    "cors": "^2.8.5",
    "helmet": "^7.0.0",
    "dotenv": "^16.3.1",
    "joi": "^17.9.2",
    "ramda": "^0.29.0"
  },
  "devDependencies": {
    "@types/express": "^4.17.17",
    "@types/cors": "^2.8.13",
    "@types/node": "^20.4.2",
    "@types/ramda": "^0.29.3",
    "typescript": "^5.1.6",
    "ts-node": "^10.9.1",
    "nodemon": "^3.0.1"
  }
}

// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}

// .env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/nodejs-functional-app
REDIS_URL=redis://localhost:6379
NODE_ENV=development
JWT_SECRET=your-secret-key

// src/types/index.ts
import { Request, Response } from 'express';
import { Server } from 'socket.io';
import { RedisClientType } from 'redis';
import mongoose from 'mongoose';

export interface User {
  _id?: string;
  name: string;
  email: string;
  age: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface UserDocument extends User, mongoose.Document {}

export interface DatabaseConnection {
  mongo: typeof mongoose;
  redis: RedisClientType;
}

export interface CacheService {
  get: <T>(key: string) => Promise<T | null>;
  set: (key: string, value: any, ttl?: number) => Promise<void>;
  del: (key: string) => Promise<void>;
  invalidatePattern: (pattern: string) => Promise<void>;
}

export interface SocketService {
  emit: (event: string, data: any) => void;
  emitToRoom: (room: string, event: string, data: any) => void;
  getConnectedClients: () => number;
}

export interface UserRepository {
  create: (userData: Omit<User, '_id'>) => Promise<UserDocument>;
  findById: (id: string) => Promise<UserDocument | null>;
  findByEmail: (email: string) => Promise<UserDocument | null>;
  findAll: (page: number, limit: number) => Promise<UserDocument[]>;
  update: (id: string, userData: Partial<User>) => Promise<UserDocument | null>;
  delete: (id: string) => Promise<boolean>;
  count: () => Promise<number>;
}

export interface UserService {
  createUser: (userData: Omit<User, '_id'>) => Promise<UserDocument>;
  getUserById: (id: string) => Promise<UserDocument | null>;
  getAllUsers: (page: number, limit: number) => Promise<{ users: UserDocument[], total: number }>;
  updateUser: (id: string, userData: Partial<User>) => Promise<UserDocument | null>;
  deleteUser: (id: string) => Promise<boolean>;
}

export interface UserController {
  createUser: (req: Request, res: Response) => Promise<void>;
  getUser: (req: Request, res: Response) => Promise<void>;
  getAllUsers: (req: Request, res: Response) => Promise<void>;
  updateUser: (req: Request, res: Response) => Promise<void>;
  deleteUser: (req: Request, res: Response) => Promise<void>;
}

export interface AppContainer {
  userService: UserService;
  userController: UserController;
  userRepository: UserRepository;
  cacheService: CacheService;
  socketService: SocketService;
  databaseConnection: DatabaseConnection;
}

// src/utils/functional.ts
import * as R from 'ramda';

// Functional utilities
export const pipe = R.pipe;
export const compose = R.compose;
export const curry = R.curry;
export const map = R.map;
export const filter = R.filter;
export const reduce = R.reduce;

// Maybe monad for handling null/undefined
export type Maybe<T> = T | null | undefined;

export const maybe = <T, U>(fn: (value: T) => U) => (value: Maybe<T>): Maybe<U> => {
  return value != null ? fn(value) : null;
};

// Either monad for error handling
export type Either<L, R> = { type: 'left'; value: L } | { type: 'right'; value: R };

export const left = <L>(value: L): Either<L, never> => ({ type: 'left', value });
export const right = <R>(value: R): Either<never, R> => ({ type: 'right', value });

export const mapEither = <L, R, R2>(fn: (value: R) => R2) => (either: Either<L, R>): Either<L, R2> => {
  return either.type === 'right' ? right(fn(either.value)) : either;
};

export const chainEither = <L, R, R2>(fn: (value: R) => Either<L, R2>) => (either: Either<L, R>): Either<L, R2> => {
  return either.type === 'right' ? fn(either.value) : either;
};

// Async utilities
export const tryCatch = <T>(fn: () => Promise<T>) => async (): Promise<Either<Error, T>> => {
  try {
    const result = await fn();
    return right(result);
  } catch (error) {
    return left(error as Error);
  }
};

export const asyncPipe = (...fns: Array<(arg: any) => Promise<any>>) => 
  (initialValue: any) => fns.reduce(async (acc, fn) => fn(await acc), Promise.resolve(initialValue));

// src/config/database.ts
import mongoose from 'mongoose';
import { createClient, RedisClientType } from 'redis';
import { DatabaseConnection } from '../types';
import { tryCatch, Either, right } from '../utils/functional';

// MongoDB connection factory
export const createMongoConnection = () => tryCatch(async () => {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/nodejs-functional-app';
  const connection = await mongoose.connect(mongoUri);
  console.log('✅ MongoDB connected successfully');
  return connection;
});

// Redis connection factory
export const createRedisConnection = () => tryCatch(async () => {
  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  const client = createClient({ url: redisUrl });
  
  client.on('error', (err) => {
    console.error('❌ Redis Client Error:', err);
  });

  await client.connect();
  console.log('✅ Redis connected successfully');
  return client;
});

// Database service factory
export const createDatabaseConnection = async (): Promise<Either<Error, DatabaseConnection>> => {
  const mongoResult = await createMongoConnection()();
  if (mongoResult.type === 'left') return mongoResult;

  const redisResult = await createRedisConnection()();
  if (redisResult.type === 'left') return redisResult;

  return right({
    mongo: mongoResult.value,
    redis: redisResult.value
  });
};

// Cleanup function
export const disconnectDatabases = (connection: DatabaseConnection) => async (): Promise<void> => {
  await mongoose.disconnect();
  await connection.redis.disconnect();
  console.log('Databases disconnected');
};

// src/models/User.ts
import mongoose, { Document, Schema } from 'mongoose';
import { User, UserDocument } from '../types';

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  age: { type: Number, required: true, min: 0 }
}, {
  timestamps: true
});

export const UserModel = mongoose.model<UserDocument>('User', userSchema);

// src/services/cache.ts
import { RedisClientType } from 'redis';
import { CacheService } from '../types';
import { tryCatch, maybe } from '../utils/functional';

// Cache service factory using closure
export const createCacheService = (redisClient: RedisClientType): CacheService => {
  
  const get = async <T>(key: string): Promise<T | null> => {
    const getData = tryCatch(async () => {
      const data = await redisClient.get(key);
      return data ? JSON.parse(data) : null;
    });
    
    const result = await getData();
    if (result.type === 'left') {
      console.error('Cache get error:', result.value);
      return null;
    }
    return result.value;
  };

  const set = async (key: string, value: any, ttl: number = 3600): Promise<void> => {
    const setData = tryCatch(async () => {
      await redisClient.setEx(key, ttl, JSON.stringify(value));
    });
    
    const result = await setData();
    if (result.type === 'left') {
      console.error('Cache set error:', result.value);
    }
  };

  const del = async (key: string): Promise<void> => {
    const deleteData = tryCatch(async () => {
      await redisClient.del(key);
    });
    
    const result = await deleteData();
    if (result.type === 'left') {
      console.error('Cache delete error:', result.value);
    }
  };

  const invalidatePattern = async (pattern: string): Promise<void> => {
    const invalidateKeys = tryCatch(async () => {
      const keys = await redisClient.keys(pattern);
      if (keys.length > 0) {
        await redisClient.del(keys);
      }
    });
    
    const result = await invalidateKeys();
    if (result.type === 'left') {
      console.error('Cache invalidate pattern error:', result.value);
    }
  };

  return {
    get,
    set,
    del,
    invalidatePattern
  };
};

// src/services/socket.ts
import { Server, Socket } from 'socket.io';
import { Server as HttpServer } from 'http';
import { SocketService } from '../types';

// Socket service factory using closure
export const createSocketService = (): SocketService & { initialize: (httpServer: HttpServer) => void } => {
  let io: Server | null = null;

  const initialize = (httpServer: HttpServer): void => {
    io = new Server(httpServer, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    });

    const handleConnection = (socket: Socket) => {
      console.log(`Client connected: ${socket.id}`);

      const joinRoom = (room: string) => {
        socket.join(room);
        console.log(`Client ${socket.id} joined room: ${room}`);
      };

      const leaveRoom = (room: string) => {
        socket.leave(room);
        console.log(`Client ${socket.id} left room: ${room}`);
      };

      const handleMessage = (data: any) => {
        console.log('Message received:', data);
        io?.emit('message:broadcast', {
          from: socket.id,
          message: data.message,
          timestamp: new Date()
        });
      };

      const handleDisconnect = () => {
        console.log(`Client disconnected: ${socket.id}`);
      };

      // Register event handlers
      socket.on('join:room', joinRoom);
      socket.on('leave:room', leaveRoom);
      socket.on('message', handleMessage);
      socket.on('disconnect', handleDisconnect);
    };

    io.on('connection', handleConnection);
    console.log('✅ Socket.IO initialized');
  };

  const emit = (event: string, data: any): void => {
    maybe((ioInstance: Server) => ioInstance.emit(event, data))(io);
  };

  const emitToRoom = (room: string, event: string, data: any): void => {
    maybe((ioInstance: Server) => ioInstance.to(room).emit(event, data))(io);
  };

  const getConnectedClients = (): number => {
    return io?.engine?.clientsCount || 0;
  };

  return {
    initialize,
    emit,
    emitToRoom,
    getConnectedClients
  };
};

// src/repositories/user.ts
import { UserModel } from '../models/User';
import { User, UserDocument, UserRepository } from '../types';
import { tryCatch, Either, right, left } from '../utils/functional';

// User repository factory using closures
export const createUserRepository = (): UserRepository => {
  
  const create = async (userData: Omit<User, '_id'>): Promise<UserDocument> => {
    const user = new UserModel(userData);
    return await user.save();
  };

  const findById = async (id: string): Promise<UserDocument | null> => {
    return await UserModel.findById(id);
  };

  const findByEmail = async (email: string): Promise<UserDocument | null> => {
    return await UserModel.findOne({ email });
  };

  const findAll = async (page: number = 1, limit: number = 10): Promise<UserDocument[]> => {
    const skip = (page - 1) * limit;
    return await UserModel.find().skip(skip).limit(limit).sort({ createdAt: -1 });
  };

  const update = async (id: string, userData: Partial<User>): Promise<UserDocument | null> => {
    return await UserModel.findByIdAndUpdate(id, userData, { new: true });
  };

  const deleteUser = async (id: string): Promise<boolean> => {
    const result = await UserModel.findByIdAndDelete(id);
    return !!result;
  };

  const count = async (): Promise<number> => {
    return await UserModel.countDocuments();
  };

  return {
    create,
    findById,
    findByEmail,
    findAll,
    update,
    delete: deleteUser,
    count
  };
};

// src/services/user.ts
import { UserRepository, CacheService, SocketService, UserService, User, UserDocument } from '../types';
import { pipe, maybe, tryCatch } from '../utils/functional';

// User service factory with dependency injection through closure
export const createUserService = (
  userRepository: UserRepository,
  cacheService: CacheService,
  socketService: SocketService
): UserService => {

  const createUser = async (userData: Omit<User, '_id'>): Promise<UserDocument> => {
    // Check if user exists
    const existingUser = await userRepository.findByEmail(userData.email);
    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    const user = await userRepository.create(userData);
    
    // Side effects composition
    const performSideEffects = pipe(
      () => cacheService.invalidatePattern('users:*'),
      () => socketService.emit('user:created', {
        id: user._id,
        name: user.name,
        email: user.email
      })
    );

    await performSideEffects();
    return user;
  };

  const getUserById = async (id: string): Promise<UserDocument | null> => {
    const cacheKey = `user:${id}`;
    
    // Try cache first
    const cachedUser = await cacheService.get<UserDocument>(cacheKey);
    if (cachedUser) return cachedUser;

    // Get from database and cache
    const user = await userRepository.findById(id);
    if (user) {
      await cacheService.set(cacheKey, user, 3600);
    }

    return user;
  };

  const getAllUsers = async (page: number = 1, limit: number = 10) => {
    const cacheKey = `users:page:${page}:limit:${limit}`;
    
    // Try cache first
    const cachedResult = await cacheService.get<{ users: UserDocument[], total: number }>(cacheKey);
    if (cachedResult) return cachedResult;

    // Get from database
    const [users, total] = await Promise.all([
      userRepository.findAll(page, limit),
      userRepository.count()
    ]);

    const result = { users, total };
    await cacheService.set(cacheKey, result, 600);
    
    return result;
  };

  const updateUser = async (id: string, userData: Partial<User>): Promise<UserDocument | null> => {
    const user = await userRepository.update(id, userData);
    
    if (user) {
      const performSideEffects = pipe(
        () => cacheService.set(`user:${id}`, user, 3600),
        () => cacheService.invalidatePattern('users:page:*'),
        () => socketService.emit('user:updated', {
          id: user._id,
          name: user.name,
          email: user.email
        })
      );

      await performSideEffects();
    }

    return user;
  };

  const deleteUser = async (id: string): Promise<boolean> => {
    const success = await userRepository.delete(id);
    
    if (success) {
      const performSideEffects = pipe(
        () => cacheService.del(`user:${id}`),
        () => cacheService.invalidatePattern('users:page:*'),
        () => socketService.emit('user:deleted', { id })
      );

      await performSideEffects();
    }

    return success;
  };

  return {
    createUser,
    getUserById,
    getAllUsers,
    updateUser,
    deleteUser
  };
};

// src/controllers/user.ts
import { Request, Response } from 'express';
import { UserService, UserController } from '../types';
import Joi from 'joi';
import { pipe, tryCatch, mapEither, chainEither, right, left } from '../utils/functional';

const userSchema = Joi.object({
  name: Joi.string().min(2).max(50).required(),
  email: Joi.string().email().required(),
  age: Joi.number().integer().min(0).max(120).required()
});

const updateUserSchema = Joi.object({
  name: Joi.string().min(2).max(50),
  email: Joi.string().email(),
  age: Joi.number().integer().min(0).max(120)
}).min(1);

// Validation helper functions
const validateUserData = (data: any) => {
  const { error, value } = userSchema.validate(data);
  return error ? left(new Error(error.details[0].message)) : right(value);
};

const validateUpdateData = (data: any) => {
  const { error, value } = updateUserSchema.validate(data);
  return error ? left(new Error(error.details[0].message)) : right(value);
};

// Response helper functions
const sendSuccess = (res: Response) => (data: any, message?: string, statusCode: number = 200) => {
  res.status(statusCode).json({
    success: true,
    data,
    ...(message && { message })
  });
};

const sendError = (res: Response) => (error: Error, statusCode: number = 500) => {
  res.status(statusCode).json({
    success: false,
    message: error.message
  });
};

// User controller factory with dependency injection
export const createUserController = (userService: UserService): UserController => {
  
  const createUser = async (req: Request, res: Response): Promise<void> => {
    const handleUserCreation = pipe(
      validateUserData,
      chainEither(async (userData) => {
        try {
          const user = await userService.createUser(userData);
          return right(user);
        } catch (error) {
          return left(error as Error);
        }
      })
    );

    const result = await handleUserCreation(req.body);
    
    if (result.type === 'left') {
      const statusCode = result.value.message.includes('already exists') ? 400 : 500;
      sendError(res)(result.value, statusCode);
    } else {
      sendSuccess(res)(result.value, 'User created successfully', 201);
    }
  };

  const getUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = await userService.getUserById(req.params.id);
      
      if (!user) {
        sendError(res)(new Error('User not found'), 404);
        return;
      }

      sendSuccess(res)(user);
    } catch (error) {
      sendError(res)(error as Error);
    }
  };

  const getAllUsers = async (req: Request, res: Response): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      
      const result = await userService.getAllUsers(page, limit);
      
      res.json({
        success: true,
        data: result.users,
        pagination: {
          page,
          limit,
          total: result.total,
          pages: Math.ceil(result.total / limit)
        }
      });
    } catch (error) {
      sendError(res)(error as Error);
    }
  };

  const updateUser = async (req: Request, res: Response): Promise<void> => {
    const handleUserUpdate = pipe(
      validateUpdateData,
      chainEither(async (userData) => {
        try {
          const user = await userService.updateUser(req.params.id, userData);
          return user ? right(user) : left(new Error('User not found'));
        } catch (error) {
          return left(error as Error);
        }
      })
    );

    const result = await handleUserUpdate(req.body);
    
    if (result.type === 'left') {
      const statusCode = result.value.message === 'User not found' ? 404 : 400;
      sendError(res)(result.value, statusCode);
    } else {
      sendSuccess(res)(result.value, 'User updated successfully');
    }
  };

  const deleteUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const success = await userService.deleteUser(req.params.id);
      
      if (!success) {
        sendError(res)(new Error('User not found'), 404);
        return;
      }

      res.json({
        success: true,
        message: 'User deleted successfully'
      });
    } catch (error) {
      sendError(res)(error as Error);
    }
  };

  return {
    createUser,
    getUser,
    getAllUsers,
    updateUser,
    deleteUser
  };
};

// src/routes/user.ts
import { Router } from 'express';
import { UserController } from '../types';

export const createUserRoutes = (userController: UserController): Router => {
  const router = Router();

  router.post('/', userController.createUser);
  router.get('/', userController.getAllUsers);
  router.get('/:id', userController.getUser);
  router.put('/:id', userController.updateUser);
  router.delete('/:id', userController.deleteUser);

  return router;
};

// src/routes/health.ts
import { Router, Request, Response } from 'express';
import { CacheService, SocketService } from '../types';

export const createHealthRoutes = (
  cacheService: CacheService,
  socketService: SocketService
): Router => {
  const router = Router();

  router.get('/', (req: Request, res: Response) => {
    res.json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      services: {
        database: 'Connected',
        cache: 'Connected',
        socket: {
          status: 'Connected',
          clients: socketService.getConnectedClients()
        }
      }
    });
  });

  router.get('/cache-test', async (req: Request, res: Response) => {
    try {
      const testKey = 'test:cache';
      const testValue = { message: 'Cache is working!', timestamp: new Date() };
      
      await cacheService.set(testKey, testValue, 60);
      const cachedValue = await cacheService.get(testKey);
      
      res.json({
        success: true,
        cached: cachedValue,
        message: 'Cache test completed'
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  });

  return router;
};

// src/container.ts
import { createContainer, asValue, InjectionMode } from 'awilix';
import { createDatabaseConnection } from './config/database';
import { createCacheService } from './services/cache';
import { createSocketService } from './services/socket';
import { createUserRepository } from './repositories/user';
import { createUserService } from './services/user';
import { createUserController } from './controllers/user';
import { AppContainer } from './types';

// Functional dependency injection container
export const createAppContainer = async () => {
  const container = createContainer<AppContainer>({
    injectionMode: InjectionMode.CLASSIC
  });

  // Initialize database connections
  const dbResult = await createDatabaseConnection();
  if (dbResult.type === 'left') {
    throw dbResult.value;
  }

  const { mongo, redis } = dbResult.value;

  // Create services using factory functions
  const cacheService = createCacheService(redis);
  const socketService = createSocketService();
  const userRepository = createUserRepository();
  const userService = createUserService(userRepository, cacheService, socketService);
  const userController = createUserController(userService);

  // Register services in container
  container.register({
    databaseConnection: asValue({ mongo, redis }),
    cacheService: asValue(cacheService),
    socketService: asValue(socketService),
    userRepository: asValue(userRepository),
    userService: asValue(userService),
    userController: asValue(userController)
  });

  return { container, socketService };
};

// src/app.ts
import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import { AwilixContainer } from 'awilix';
import { AppContainer, SocketService } from './types';
import { createUserRoutes } from './routes/user';
import { createHealthRoutes } from './routes/health';

// Application factory function
export const createApp = (container: AwilixContainer<AppContainer>, socketService: SocketService) => {
  const app = express();
  const server = createServer(app);

  // Initialize Socket.IO
  socketService.initialize(server);

  // Middleware pipeline
  const setupMiddleware = (app: express.Application) => {
    app.use(helmet());
    app.use(cors());
    app.use(express.json({ limit: '10mb' }));
    app.use(express.urlencoded({ extended: true }));
    return app;
  };

  // Routes setup
  const setupRoutes = (app: express.Application) => {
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
  const setupErrorHandling = (app: express.Application) => {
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
  const composedApp = [setupMiddleware, setupRoutes, setupErrorHandling]
    .reduce((app, setupFn) => setupFn(app), app);

  return server;
};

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

// src/examples/functional-examples.ts
import * as R from 'ramda';
import { pipe, compose, curry, map, filter, reduce } from '../utils/functional';

// Example of functional composition for data processing
export const processUsers = pipe(
  filter((user: any) => user.age >= 18), // Adults only
  map((user: any) => ({ ...user, category: 'adult' })), // Add category
  R.sortBy(R.prop('name')) // Sort by name
);

// Example of curried functions for flexible validation
export const validateAge = curry((min: number, max: number, age: number) => 
  age >= min && age <= max
);

export const validateAdult = validateAge(18, 120);
export const validateMinor = validateAge(0, 17);

// Example of functional error handling
export const safeJsonParse = (str: string) => {
  try {
    return { success: true, data: JSON.parse(str) };
  } catch (error) {
    return { success: false, error: error as Error };
  }
};

// Example of functional async operations
export const fetchAndProcessUser = async (userId: string) => {
  return pipe(
    async (id: string) => ({ id, name: 'John', age: 30 }), // Mock fetch
    async (user: any) => ({ ...user, processed: true }),
    async (user: any) => user
  )(userId);
};

// Example of higher-order functions for middleware creation
export const createLogger = (prefix: string) => 
  (message: string) => 
    console.log(`[${prefix}] ${new Date().toISOString()} - ${message}`);

export const userLogger = createLogger('USER_SERVICE');
export const cacheLogger = createLogger('CACHE_SERVICE');

// Example of functional validation pipeline
export const validateUserPipeline = pipe(
  (data: any) => data.name ? data : { ...data, errors: ['Name required'] },
  (data: any) => data.email?.includes('@') ? data : { ...data, errors: [...(data.errors || []), 'Invalid email'] },
  (data: any) => data.age >= 0 ? data : { ...data, errors: [...(data.errors || []), 'Invalid age'] },
  (data: any) => data.errors ? { valid: false, errors: data.errors } : { valid: true, data }
);
