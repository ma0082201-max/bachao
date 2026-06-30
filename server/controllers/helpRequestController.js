import HelpRequest from '../models/HelpRequest.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const NEED_TYPES = ['food', 'water', 'medicine', 'rescue', 'shelter', 'resource'];

// @route  POST /api/requests  (protected)
// Feature 1: post a help request.
export const createRequest = asyncHandler(async (req, res) => {
  const { needType, description, peopleAffected, location, urgency, isResourceNeed } = req.body;

  if (!NEED_TYPES.includes(needType)) {
    res.status(400);
    throw new Error('A valid need type is required');
  }
  if (!location || !Array.isArray(location.coords) || location.coords.length !== 2) {
    res.status(400);
    throw new Error('Please pin a location on the map');
  }

  const request = await HelpRequest.create({
    createdBy: req.user._id,
    needType,
    description: description || '',
    peopleAffected: peopleAffected || 1,
    location,
    urgency: ['normal', 'high', 'sos'].includes(urgency) ? urgency : 'normal',
    isResourceNeed: !!isResourceNeed,
  });

  res.status(201).json(request);
});

// @route  POST /api/requests/sos  (protected)
// Feature 2: one-tap SOS — auto-flagged highest priority.
export const createSOS = asyncHandler(async (req, res) => {
  const { location, needType, description } = req.body;
  if (!location || !Array.isArray(location.coords) || location.coords.length !== 2) {
    res.status(400);
    throw new Error('Location is required for an SOS');
  }

  const request = await HelpRequest.create({
    createdBy: req.user._id,
    needType: NEED_TYPES.includes(needType) ? needType : 'rescue',
    description: description || 'SOS — urgent help needed',
    peopleAffected: req.body.peopleAffected || 1,
    location,
    urgency: 'sos',
  });

  res.status(201).json(request);
});

// @route  GET /api/requests  (public)
// Feature 3 & 4: live list of requests for the map, with optional filters.
export const getRequests = asyncHandler(async (req, res) => {
  const { district, needType, urgency, status, resourceOnly } = req.query;
  const filter = {};

  if (district) filter['location.district'] = new RegExp(`^${district}$`, 'i');
  if (needType) filter.needType = needType;
  if (urgency) filter.urgency = urgency;
  if (status) filter.status = status;
  else filter.status = { $in: ['open', 'claimed', 'fulfilled'] }; // active by default
  if (resourceOnly === 'true') filter.isResourceNeed = true;

  const requests = await HelpRequest.find(filter)
    .populate('createdBy', 'name phone')
    .populate('claimedBy', 'name phone ratingAvg')
    .sort({ urgency: -1, createdAt: -1 });

  res.json(requests);
});

// @route  GET /api/requests/mine  (protected)
// Feature 5: track your own requests.
export const getMyRequests = asyncHandler(async (req, res) => {
  const requests = await HelpRequest.find({ createdBy: req.user._id })
    .populate('claimedBy', 'name phone ratingAvg ratingCount')
    .sort({ createdAt: -1 });
  res.json(requests);
});

// @route  GET /api/requests/:id  (public)
export const getRequestById = asyncHandler(async (req, res) => {
  const request = await HelpRequest.findById(req.params.id)
    .populate('createdBy', 'name phone')
    .populate('claimedBy', 'name phone ratingAvg ratingCount');
  if (!request) {
    res.status(404);
    throw new Error('Request not found');
  }
  res.json(request);
});
