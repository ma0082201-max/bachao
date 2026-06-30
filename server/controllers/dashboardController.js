import HelpRequest from '../models/HelpRequest.js';
import Donation from '../models/Donation.js';
import DistributionLog from '../models/DistributionLog.js';
import Shelter from '../models/Shelter.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// @route  GET /api/dashboard/impact  (public)
// Feature 24: area-wise impact dashboard — totals and per-district breakdown.
export const getImpact = asyncHandler(async (req, res) => {
  const [totalRequests, openRequests, served, peopleAgg, donationAgg, byDistrict, byNeedType, shelters] =
    await Promise.all([
      HelpRequest.countDocuments({}),
      HelpRequest.countDocuments({ status: 'open' }),
      HelpRequest.countDocuments({ status: { $in: ['fulfilled', 'closed'] } }),
      HelpRequest.aggregate([
        { $match: { status: { $in: ['fulfilled', 'closed'] } } },
        { $group: { _id: null, people: { $sum: '$peopleAffected' } } },
      ]),
      Donation.aggregate([{ $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
      HelpRequest.aggregate([
        {
          $group: {
            _id: { $ifNull: ['$location.district', 'Unknown'] },
            total: { $sum: 1 },
            served: { $sum: { $cond: [{ $in: ['$status', ['fulfilled', 'closed']] }, 1, 0] } },
            people: { $sum: '$peopleAffected' },
          },
        },
        { $sort: { total: -1 } },
      ]),
      HelpRequest.aggregate([{ $group: { _id: '$needType', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Shelter.aggregate([
        {
          $group: {
            _id: null,
            capacity: { $sum: '$capacity' },
            occupancy: { $sum: '$currentOccupancy' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

  const distributions = await DistributionLog.aggregate([
    { $group: { _id: null, count: { $sum: 1 }, peopleHelped: { $sum: '$peopleHelped' } } },
  ]);

  res.json({
    totals: {
      totalRequests,
      openRequests,
      served,
      peopleHelped: peopleAgg[0]?.people || 0,
      donationsTotal: donationAgg[0]?.total || 0,
      donationsCount: donationAgg[0]?.count || 0,
      distributions: distributions[0]?.count || 0,
      shelterCapacity: shelters[0]?.capacity || 0,
      shelterOccupancy: shelters[0]?.occupancy || 0,
      shelterCount: shelters[0]?.count || 0,
    },
    byDistrict: byDistrict.map((d) => ({
      district: d._id || 'Unknown',
      total: d.total,
      served: d.served,
      people: d.people,
    })),
    byNeedType: byNeedType.map((n) => ({ needType: n._id, count: n.count })),
  });
});

// @route  GET /api/dashboard/heatmap  (public)
// Feature 11: area heatmap of unmet needs — points weighted by open requests.
export const getHeatmap = asyncHandler(async (req, res) => {
  const open = await HelpRequest.find({ status: 'open' }).select('location urgency');
  const weightByUrgency = { normal: 0.4, high: 0.7, sos: 1 };
  const points = open
    .filter((r) => Array.isArray(r.location?.coords) && r.location.coords.length === 2)
    .map((r) => ({
      lat: r.location.coords[1],
      lng: r.location.coords[0],
      weight: weightByUrgency[r.urgency] || 0.4,
    }));
  res.json(points);
});
