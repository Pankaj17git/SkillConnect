// backend/src/models/Application.ts
import mongoose from 'mongoose';

export interface IApplication extends mongoose.Document {
  jobId: mongoose.Types.ObjectId;
  workerId: mongoose.Types.ObjectId;
  coverLetter: string;
  expectedPrice: number;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: Date;
}

const applicationSchema = new mongoose.Schema({
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  workerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  coverLetter: { type: String, maxlength: 1000 },
  expectedPrice: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' }
}, { timestamps: true });

applicationSchema.index({ jobId: 1, workerId: 1 }, { unique: true });

export const Application = mongoose.model<IApplication>('Application', applicationSchema);