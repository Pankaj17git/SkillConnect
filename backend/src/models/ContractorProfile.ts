// backend/src/models/ContractorProfile.ts
import mongoose from 'mongoose';

export interface IContractorProfile extends mongoose.Document {
  userId: mongoose.Types.ObjectId;
  companyName: string;
  gstNumber: string;
  verified: boolean;
  totalProjects: number;
  createdAt: Date;
}

const contractorProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  companyName: { type: String, required: true },
  gstNumber: { type: String },
  verified: { type: Boolean, default: false },
  totalProjects: { type: Number, default: 0 }
}, { timestamps: true });

export const ContractorProfile = mongoose.model<IContractorProfile>('ContractorProfile', contractorProfileSchema);