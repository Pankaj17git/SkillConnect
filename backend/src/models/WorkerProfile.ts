// backend/src/models/WorkerProfile.ts
import mongoose from 'mongoose';

export interface IWorkerProfile extends mongoose.Document {
  userId: mongoose.Types.ObjectId;
  skills: string[];
  experience: number;
  pricePerDay: number;
  pricePerHour: number;
  portfolio: Array<{
    url: string;
    title: string;
    description: string;
  }>;
  availability: boolean;
  isAadhaarVerified: boolean;
  bio: string;
  languages: string[];
}

const workerProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  skills: [{ type: String, required: true }],
  experience: { type: Number, required: true },
  pricePerDay: { type: Number, required: true },
  pricePerHour: { type: Number, required: true },
  portfolio: [{
    url: String,
    title: String,
    description: String
  }],
  availability: { type: Boolean, default: true },
  isAadhaarVerified: { type: Boolean, default: false },
  bio: { type: String, maxlength: 500 },
  languages: [{ type: String }]
}, { timestamps: true });

export const WorkerProfile = mongoose.model<IWorkerProfile>('WorkerProfile', workerProfileSchema);