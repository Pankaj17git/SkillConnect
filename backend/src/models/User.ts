// backend/src/models/User.ts
import mongoose from 'mongoose';

export interface IUser extends mongoose.Document {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: 'worker' | 'customer' | 'contractor' | 'admin';
  location: {
    type: string;
    coordinates: [number, number];
    address: string;
  };
  rating: number;
  totalReviews: number;
  isVerified: boolean;
  isSuspended: boolean;
  suspensionReason?: string;
  suspendedAt?: Date;
  isBlocked: boolean;
  blockedReason?: string;
  blockedAt?: Date;
  warnings: Array<{ reason: string; date: Date }>;
  contractorId?: mongoose.Types.ObjectId;
  profileImage?: string;
  createdAt: Date;
}

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['worker', 'customer', 'contractor', 'admin'], required: true },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true },
    address: { type: String, required: true }
  },
  rating: { type: Number, default: 0 },
  totalReviews: { type: Number, default: 0 },
  isVerified: { type: Boolean, default: false },
  isSuspended: { type: Boolean, default: false },
  suspensionReason: { type: String },
  suspendedAt: { type: Date },
  isBlocked: { type: Boolean, default: false },
  blockedReason: { type: String },
  blockedAt: { type: Date },
  warnings: [{
    reason: { type: String },
    date: { type: Date, default: Date.now }
  }],
  contractorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  profileImage: { type: String }
}, { timestamps: true });

userSchema.index({ location: '2dsphere' });

export const User = mongoose.model<IUser>('User', userSchema);