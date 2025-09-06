
// src/container.ts
import { createContainer, asValue, InjectionMode } from 'awilix';
import { createDatabaseConnection } from './config/database';
import { createCacheService } from './services/cache';
import { createSocketService } from './services/socket';
import { createUserRepository } from './repositories/User';
import { createUserService } from './services/User';
import { createUserController } from './controllers/User';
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