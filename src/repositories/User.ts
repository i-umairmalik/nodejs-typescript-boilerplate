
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
