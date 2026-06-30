import mongoose from 'mongoose';
import Rating from '../models/Rating.js';
import HelpRequest from '../models/HelpRequest.js';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notify } from '../utils/notify.js';

// @route  POST /api/ratings  (citizen)
// Feature 10: the affected user confirms help received and rates the volunteer.
// This also closes the request lifecycle (fulfilled -> closed).
export const confirmAndRate = asyncHandler(async (req, res) => {
  const { requestId, stars, comment } = req.body;

  const request = await HelpRequest.findById(requestId);
  if (!request) {
    res.status(404);
    throw new Error('Request not found');
  }
  if (String(request.createdBy) !== String(req.user._id)) {
    res.status(403);
    throw new Error('Only the person who posted the request can confirm it');
  }
  if (!request.claimedBy) {
    res.status(400);
    throw new Error('No volunteer claimed this request yet');
  }
  if (request.status !== 'fulfilled') {
    res.status(400);
    throw new Error('You can only confirm a request once the volunteer marks it fulfilled');
  }

  const numStars = Number(stars);
  if (!(numStars >= 1 && numStars <= 5)) {
    res.status(400);
    throw new Error('Stars must be between 1 and 5');
  }

  // Create the rating (unique per request+rater).
  const rating = await Rating.create({
    request: request._id,
    ratedBy: req.user._id,
    ratedUser: request.claimedBy,
    stars: numStars,
    comment: comment || '',
  });

  // Close the request.
  request.status = 'closed';
  request.confirmedByCitizen = true;
  await request.save();

  // Recompute the volunteer's average rating from all their ratings.
  const agg = await Rating.aggregate([
    { $match: { ratedUser: new mongoose.Types.ObjectId(request.claimedBy) } },
    { $group: { _id: '$ratedUser', avg: { $avg: '$stars' }, count: { $sum: 1 } } },
  ]);
  if (agg.length) {
    await User.findByIdAndUpdate(request.claimedBy, {
      ratingAvg: Math.round(agg[0].avg * 10) / 10,
      ratingCount: agg[0].count,
    });
  }

  await notify(
    request.claimedBy,
    `You received a ${numStars}★ rating for helping with a ${request.needType} request.`,
    'status',
    '/volunteer'
  );

  res.status(201).json({ rating, request });
});

// @route  GET /api/ratings/user/:id  (public)
export const getUserRatings = asyncHandler(async (req, res) => {
  const ratings = await Rating.find({ ratedUser: req.params.id })
    .populate('ratedBy', 'name')
    .populate('request', 'needType')
    .sort({ createdAt: -1 });
  res.json(ratings);
});
