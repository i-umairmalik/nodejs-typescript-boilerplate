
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