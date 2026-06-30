import Campaign from '../models/Campaign.js';
import Donation from '../models/Donation.js';
import HelpRequest from '../models/HelpRequest.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notify } from '../utils/notify.js';

// Rough cost-to-cover estimate per affected person, by need type (in BDT).
// Used only by the matching view to suggest which requests a campaign can fund.
const COST_PER_PERSON = { food: 300, water: 100, medicine: 500, rescue: 1000, shelter: 800, resource: 1500 };

// @route  POST /api/campaigns  (donor/org_admin/admin)
// Feature 12: create a relief campaign.
export const createCampaign = asyncHandler(async (req, res) => {
  const { title, description, goalAmount, type, district } = req.body;
  if (!title) {
    res.status(400);
    throw new Error('A campaign title is required');
  }
  const campaign = await Campaign.create({
    title,
    description: description || '',
    organizer: req.user._id,
    goalAmount: goalAmount || 0,
    type: ['money', 'goods'].includes(type) ? type : 'money',
    district: district || '',
  });
  res.status(201).json(campaign);
});

// @route  GET /api/campaigns  (public)
export const getCampaigns = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const campaigns = await Campaign.find(filter)
    .populate('organizer', 'name')
    .sort({ createdAt: -1 });
  res.json(campaigns);
});

// @route  GET /api/campaigns/:id  (public)
export const getCampaignById = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id).populate('organizer', 'name');
  if (!campaign) {
    res.status(404);
    throw new Error('Campaign not found');
  }
  res.json(campaign);
});

// @route  POST /api/campaigns/:id/donate  (donor/any logged-in user)
// Feature 12: contribute to a campaign (ledger). Increases raisedAmount.
export const donate = asyncHandler(async (req, res) => {
  const { amount, itemDescription } = req.body;
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) {
    res.status(404);
    throw new Error('Campaign not found');
  }
  if (campaign.status !== 'active') {
    res.status(400);
    throw new Error('This campaign is closed');
  }

  const numAmount = Number(amount) || 0;
  if (campaign.type === 'money' && numAmount <= 0) {
    res.status(400);
    throw new Error('Donation amount must be greater than zero');
  }

  const donation = await Donation.create({
    campaign: campaign._id,
    donor: req.user._id,
    amount: numAmount,
    itemDescription: itemDescription || '',
  });

  campaign.raisedAmount += numAmount;
  await campaign.save();

  await notify(
    campaign.organizer,
    `${req.user.name} donated ${numAmount ? '৳' + numAmount : itemDescription} to "${campaign.title}".`,
    'donation',
    '/campaigns'
  );

  res.status(201).json({ donation, campaign });
});

// @route  GET /api/campaigns/:id/donations  (public)
export const getCampaignDonations = asyncHandler(async (req, res) => {
  const donations = await Donation.find({ campaign: req.params.id })
    .populate('donor', 'name')
    .sort({ createdAt: -1 });
  res.json(donations);
});

// @route  PUT /api/campaigns/:id/distribute  (organizer/admin)
// Feature 13: record funds distributed (drives the transparency tracker).
export const recordDistribution = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) {
    res.status(404);
    throw new Error('Campaign not found');
  }
  const isOrganizer = String(campaign.organizer) === String(req.user._id);
  if (!isOrganizer && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Only the organizer or an admin can record distributions');
  }

  const amount = Number(req.body.amount) || 0;
  if (amount <= 0) {
    res.status(400);
    throw new Error('Distribution amount must be greater than zero');
  }
  if (campaign.distributedAmount + amount > campaign.raisedAmount) {
    res.status(400);
    throw new Error('Cannot distribute more than has been raised');
  }

  campaign.distributedAmount += amount;
  await campaign.save();
  res.json(campaign);
});

// @route  GET /api/campaigns/:id/matches  (public)
// Feature 14: needs <-> donations matching. Lists open requests this campaign
// can still afford to cover, in the campaign's district where set.
export const getMatches = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) {
    res.status(404);
    throw new Error('Campaign not found');
  }

  const remaining = Math.max(0, campaign.raisedAmount - campaign.distributedAmount);
  const filter = { status: 'open' };
  if (campaign.district) filter['location.district'] = new RegExp(`^${campaign.district}$`, 'i');

  const open = await HelpRequest.find(filter)
    .populate('createdBy', 'name')
    .sort({ urgency: -1, createdAt: 1 });

  // Greedily mark which requests this campaign's remaining funds can cover.
  let budget = remaining;
  const matches = open.map((r) => {
    const estimatedCost = (COST_PER_PERSON[r.needType] || 500) * (r.peopleAffected || 1);
    const coverable = budget >= estimatedCost;
    if (coverable) budget -= estimatedCost;
    return { request: r, estimatedCost, coverable };
  });

  res.json({ remaining, matches });
});
