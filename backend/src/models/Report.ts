// backend/src/models/Report.ts
import mongoose from 'mongoose';

export interface IReport extends mongoose.Document {
  reporterId: mongoose.Types.ObjectId;
  reportedId: mongoose.Types.ObjectId;
  jobId?: mongoose.Types.ObjectId;
  type: 'user' | 'job' | 'review' | 'payment';
  reason: string;
  description: string;
  evidence?: string[];
  status: 'pending' | 'investigating' | 'resolved' | 'dismissed';
  resolution?: string;
  resolvedBy?: mongoose.Types.ObjectId;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const reportSchema = new mongoose.Schema({
  reporterId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  reportedId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  jobId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Job' 
  },
  type: { 
    type: String, 
    enum: ['user', 'job', 'review', 'payment'], 
    required: true 
  },
  reason: { 
    type: String, 
    required: true 
  },
  description: { 
    type: String, 
    required: true 
  },
  evidence: [{ 
    type: String 
  }],
  status: { 
    type: String, 
    enum: ['pending', 'investigating', 'resolved', 'dismissed'], 
    default: 'pending' 
  },
  resolution: { 
    type: String 
  },
  resolvedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },
  resolvedAt: { 
    type: Date 
  }
}, { 
  timestamps: true 
});

// Indexes for better query performance
reportSchema.index({ reporterId: 1 });
reportSchema.index({ reportedId: 1 });
reportSchema.index({ status: 1 });
reportSchema.index({ createdAt: -1 });

export const Report = mongoose.model<IReport>('Report', reportSchema);
