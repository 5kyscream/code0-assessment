const mongoose = require('mongoose');
const Application = require('../models/Application');
const { APPLICATION_STATUSES } = require('../models/Application');
const AppError = require('../utils/AppError');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function ensureValidObjectId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid application ID format', 400);
  }
}

async function listApplications(req, res) {
  const { status, search, sort } = req.validatedQuery || {
    status: 'All',
    search: '',
    sort: 'newest',
  };

  const filter = { user: req.user.id };

  if (status && status !== 'All') {
    filter.status = status;
  }

  if (search) {
    const safePattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ company: safePattern }, { role: safePattern }];
  }

  const sortMap = {
    newest: { appliedDate: -1, createdAt: -1 },
    oldest: { appliedDate: 1, createdAt: 1 },
    company: { company: 1, createdAt: -1 },
  };

  const applications = await Application.find(filter)
    .sort(sortMap[sort] || sortMap.newest)
    .lean();

  res.status(200).json({
    applications,
    total: applications.length,
  });
}

async function getStats(req, res) {
  const ownerId = new mongoose.Types.ObjectId(req.user.id);

  const grouped = await Application.aggregate([
    { $match: { user: ownerId } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const counts = APPLICATION_STATUSES.reduce((acc, status) => {
    acc[status] = 0;
    return acc;
  }, {});

  let total = 0;
  for (const row of grouped) {
    if (Object.prototype.hasOwnProperty.call(counts, row._id)) {
      counts[row._id] = row.count;
      total += row.count;
    }
  }

  const responses = counts.Interview + counts.Offer + counts.Rejected;
  const responseRate = total > 0 ? Math.round((responses / total) * 100) : 0;

  res.status(200).json({
    total,
    counts,
    responseRate,
  });
}

async function createApplication(req, res) {
  const payload = {
    ...req.body,
    user: req.user.id,
  };

  if (!payload.appliedDate) {
    delete payload.appliedDate;
  }

  const application = await Application.create(payload);

  res.status(201).json({ application });
}

async function getApplicationById(req, res) {
  ensureValidObjectId(req.params.id);

  const application = await Application.findOne({
    _id: req.params.id,
    user: req.user.id,
  });

  if (!application) {
    throw new AppError('Application not found', 404);
  }

  res.status(200).json({ application });
}

async function updateApplication(req, res) {
  ensureValidObjectId(req.params.id);

  const updates = {};
  for (const [key, value] of Object.entries(req.body)) {
    if (value !== undefined) {
      updates[key] = value;
    }
  }

  const application = await Application.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!application) {
    throw new AppError('Application not found', 404);
  }

  res.status(200).json({ application });
}

async function deleteApplication(req, res) {
  ensureValidObjectId(req.params.id);

  const application = await Application.findOneAndDelete({
    _id: req.params.id,
    user: req.user.id,
  });

  if (!application) {
    throw new AppError('Application not found', 404);
  }

  res.status(200).json({
    message: 'Application deleted successfully',
    id: application._id,
  });
}

module.exports = {
  listApplications,
  getStats,
  createApplication,
  getApplicationById,
  updateApplication,
  deleteApplication,
};
