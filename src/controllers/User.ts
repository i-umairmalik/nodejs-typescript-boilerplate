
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
    // const handleUserCreation = pipe(
    //   validateUserData,
    //   chainEither(async (userData) => {
    //     try {
    //       const user = await userService.createUser(userData);
    //       return right(user);
    //     } catch (error) {
    //       return left(error as Error);
    //     }
    //   })
    // );
const handleUserCreation = async (data: any) => {
  // Step 1: Validate synchronously
  const validationResult = validateUserData(data);
  if (validationResult.type === 'left') {
    return validationResult;
  }

  // Step 2: Handle async operation
  try {
    const user = await userService.createUser(validationResult.value);
    return right(user);
  } catch (error) {
    return left(error as Error);
  }
};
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
    // const handleUserUpdate = pipe(
    //   validateUpdateData,
    //   chainEither(async (userData) => {
    //     try {
    //       const user = await userService.updateUser(req.params.id, userData);
    //       return user ? right(user) : left(new Error('User not found'));
    //     } catch (error) {
    //       return left(error as Error);
    //     }
    //   })
    // );
  const handleUserUpdate = async (data: any) => {
    // Step 1: Validate synchronously
    const validationResult = validateUpdateData(data);
    if (validationResult.type === 'left') {
      return validationResult;
    }

    // Step 2: Handle async operation
    try {
      const user = await userService.updateUser(req.params.id, validationResult.value);
      return user ? right(user) : left(new Error('User not found'));
    } catch (error) {
      return left(error as Error);
    }
  };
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