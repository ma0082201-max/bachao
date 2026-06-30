import mongoose from 'mongoose';

const ratingSchema = new mongoose.Schema(
  {
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'HelpRequest', required: true },
    ratedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    ratedUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    stars: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '' },
  },
  { timestamps: true }
);

// One rating per request (a citizen rates the volunteer who helped them once).
ratingSchema.index({ request: 1, ratedBy: 1 }, { unique: true });

export default mongoose.model('Rating', ratingSchema);
