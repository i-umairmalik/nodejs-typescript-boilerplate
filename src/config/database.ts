// src/config/database.ts
import mongoose from "mongoose";
import { createClient, RedisClientType } from "redis";
import { DatabaseConnection } from "../types";
import { tryCatch, Either, right } from "../utils/functional";

// MongoDB connection factory
export const createMongoConnection = () =>
  tryCatch(async () => {
    const mongoUri =
      process.env.MONGODB_URI ||
      "mongodb+srv://test:xPw52ythM9xxRTx2@cluster0.hunac11.mongodb.net/";
    const connection = await mongoose.connect(mongoUri);
    console.log("✅ MongoDB connected successfully");
    return connection;
  });

// Redis connection factory
export const createRedisConnection = () =>
  tryCatch(async () => {
    const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
 const client = createClient({ url: redisUrl }) as RedisClientType;

    client.on("error", (err) => {
      console.error("❌ Redis Client Error:", err);
    });

    await client.connect();
    console.log("✅ Redis connected successfully");
    return client;
  });

// Database service factory
export const createDatabaseConnection = async (): Promise<
  Either<Error, DatabaseConnection>
> => {
  const mongoResult = await createMongoConnection()();
  if (mongoResult.type === "left") return mongoResult;

  const redisResult = await createRedisConnection()();
  if (redisResult.type === "left") return redisResult;

  return right({
    mongo: mongoResult.value,
    redis: redisResult.value,
  });
};

// Cleanup function
export const disconnectDatabases =
  (connection: DatabaseConnection) => async (): Promise<void> => {
    await mongoose.disconnect();
    await connection.redis.disconnect();
    console.log("Databases disconnected");
  };
