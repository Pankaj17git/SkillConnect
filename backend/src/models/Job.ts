// backend/src/models/Job.ts
import mongoose from 'mongoose';

export interface IJob extends mongoose.Document {
  customerId: mongoose.Types.ObjectId;
  workerId?: mongoose.Types.ObjectId;
  contractorId?: mongoose.Types.ObjectId;
  title: string;
  description: string;
  location: {
    coordinates: [number, number];
    address: string;
  };
  skills: string[];
  budget: number;
  duration: string;
  status: 'pending' | 'accepted' | 'in-progress' | 'completed' | 'cancelled';
  createdAt: Date;
  scheduledDate: Date;
  completedAt?: Date;
  ratingGiven?: number;
  review?: string;
}

const jobSchema = new mongoose.Schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  workerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  contractorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  title: { type: String, required: true },
  description: { type: String, required: true },
  location: {
    coordinates: { type: [Number], required: true },
    address: { type: String, required: true }
  },
  skills: [{ type: String, required: true }],
  budget: { type: Number, required: true },
  duration: { type: String, required: true },
  status: { type: String, enum: ['pending', 'accepted', 'in-progress', 'completed', 'cancelled'], default: 'pending' },
  scheduledDate: { type: Date, required: true },
  completedAt: Date,
  ratingGiven: Number,
  review: String
}, { timestamps: true });

export const Job = mongoose.model<IJob>('Job', jobSchema);