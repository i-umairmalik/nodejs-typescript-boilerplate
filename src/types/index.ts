import { Request, Response } from "express";
import { Server } from "socket.io";
import { RedisClientType } from "redis";
import mongoose from "mongoose";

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
  initialize: any;
  emit: (event: string, data: any) => void;
  emitToRoom: (room: string, event: string, data: any) => void;
  getConnectedClients: () => number;
}

export interface UserRepository {
  create: (userData: Omit<User, "_id">) => Promise<UserDocument>;
  findById: (id: string) => Promise<UserDocument | null>;
  findByEmail: (email: string) => Promise<UserDocument | null>;
  findAll: (page: number, limit: number) => Promise<UserDocument[]>;
  update: (id: string, userData: Partial<User>) => Promise<UserDocument | null>;
  delete: (id: string) => Promise<boolean>;
  count: () => Promise<number>;
}

export interface UserService {
  createUser: (userData: Omit<User, "_id">) => Promise<UserDocument>;
  getUserById: (id: string) => Promise<UserDocument | null>;
  getAllUsers: (
    page: number,
    limit: number
  ) => Promise<{ users: UserDocument[]; total: number }>;
  updateUser: (
    id: string,
    userData: Partial<User>
  ) => Promise<UserDocument | null>;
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
