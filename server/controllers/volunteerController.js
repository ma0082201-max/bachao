import HelpRequest from '../models/HelpRequest.js';
import DistributionLog from '../models/DistributionLog.js';
import InventoryItem from '../models/InventoryItem.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notify } from '../utils/notify.js';

// @route  PUT /api/volunteer/requests/:id/claim  (volunteer)
// Feature 6: a volunteer claims an open request (open -> claimed).
export const claimRequest = asyncHandler(async (req, res) => {
  const request = await HelpRequest.findById(req.params.id);
  if (!request) {
    res.status(404);
    throw new Error('Request not found');
  }
  if (request.status !== 'open') {
    res.status(400);
    throw new Error(`Cannot claim — request is already ${request.status}`);
  }

  request.status = 'claimed';
  request.claimedBy = req.user._id;
  await request.save();

  await notify(
    request.createdBy,
    `${req.user.name} has claimed your ${request.needType} request and is on the way.`,
    'status',
    '/my-requests'
  );

  const populated = await request.populate('claimedBy', 'name phone ratingAvg');
  res.json(populated);
});

// @route  GET /api/volunteer/tasks  (volunteer)
// Feature 7: a volunteer's active task list.
export const getMyTasks = asyncHandler(async (req, res) => {
  const tasks = await HelpRequest.find({ claimedBy: req.user._id })
    .populate('createdBy', 'name phone')
    .sort({ updatedAt: -1 });
  res.json(tasks);
});

// @route  PUT /api/volunteer/requests/:id/status  (volunteer)
// Feature 8: advance the lifecycle. Volunteer moves claimed -> fulfilled.
export const updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const request = await HelpRequest.findById(req.params.id);
  if (!request) {
    res.status(404);
    throw new Error('Request not found');
  }
  if (String(request.claimedBy) !== String(req.user._id)) {
    res.status(403);
    throw new Error('Only the volunteer who claimed this request can update it');
  }

  // Allowed forward transitions for a volunteer.
  const allowed = { claimed: ['fulfilled'], fulfilled: ['claimed'] };
  if (!allowed[request.status]?.includes(status)) {
    res.status(400);
    throw new Error(`Cannot move from ${request.status} to ${status}`);
  }

  request.status = status;
  await request.save();

  if (status === 'fulfilled') {
    await notify(
      request.createdBy,
      `Your ${request.needType} request has been marked fulfilled. Please confirm and rate your volunteer.`,
      'status',
      '/my-requests'
    );
  }
  res.json(request);
});

// @route  POST /api/volunteer/distributions  (volunteer/org_admin)
// Feature 9: log a distribution. Optionally decrements org inventory (Feature 19).
export const logDistribution = asyncHandler(async (req, res) => {
  const { request, itemsGiven, quantity, peopleHelped, area, campaign } = req.body;
  if (!itemsGiven) {
    res.status(400);
    throw new Error('Please describe the items given');
  }

  const log = await DistributionLog.create({
    actor: req.user._id,
    request: request || undefined,
    campaign: campaign || undefined,
    itemsGiven,
    quantity: quantity || 1,
    peopleHelped: peopleHelped || 0,
    area: area || req.user.location?.district || '',
  });

  // Feature 19: auto-decrement matching inventory item for the volunteer's org.
  if (req.user.organization) {
    const item = await InventoryItem.findOne({
      organization: req.user.organization,
      itemName: new RegExp(`^${itemsGiven}$`, 'i'),
    });
    if (item) {
      item.quantity = Math.max(0, item.quantity - (quantity || 1));
      await item.save();
    }
  }

  res.status(201).json(log);
});

// @route  GET /api/volunteer/distributions  (protected)
export const getDistributions = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.mine === 'true') filter.actor = req.user._id;
  if (req.query.request) filter.request = req.query.request;
  const logs = await DistributionLog.find(filter)
    .populate('actor', 'name')
    .populate('request', 'needType location')
    .sort({ createdAt: -1 })
    .limit(200);
  res.json(logs);
});
