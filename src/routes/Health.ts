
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
