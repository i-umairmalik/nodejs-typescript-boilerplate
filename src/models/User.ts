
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
