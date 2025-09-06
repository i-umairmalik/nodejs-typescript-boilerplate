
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