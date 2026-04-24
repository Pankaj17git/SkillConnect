// backend/src/models/Review.ts
import mongoose from 'mongoose';

export interface IReview extends mongoose.Document {
  jobId: mongoose.Types.ObjectId;
  reviewerId: mongoose.Types.ObjectId;
  workerId: mongoose.Types.ObjectId;
  rating: number;
  comment: string;
  createdAt: Date;
}

const reviewSchema = new mongoose.Schema({
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true, unique: true },
  reviewerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  workerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true, maxlength: 500 }
}, { timestamps: true });

export const Review = mongoose.model<IReview>('Review', reviewSchema);