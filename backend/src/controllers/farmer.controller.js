const Farmer = require('../models/farmer.model');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const resolveVillage = require('../utils/resolveVillage');

const notFound = () => new ApiError(404, 'Farmer not found.');

// Supports ?search= (alias ?name=), ?village=, ?minLand=, ?maxLand= : covers Farmers + Search & Filter pages
exports.list = asyncHandler(async (req, res) => {
  const q = req.validatedQuery;
  const v = await resolveVillage(q);
  res.json(await Farmer.findAll({
    search: q.search || q.name, villageId: v?.id, minLand: q.minLand, maxLand: q.maxLand,
  }));
});

exports.get = asyncHandler(async (req, res) => {
  const f = await Farmer.findById(req.params.id);
  if (!f) throw notFound();
  res.json(f);
});

exports.create = asyncHandler(async (req, res) => {
  const v = await resolveVillage(req.body, { required: true });
  const { village, villageId, ...rest } = req.body;
  res.status(201).json(await Farmer.create({ ...rest, villageId: v.id }));
});

exports.update = asyncHandler(async (req, res) => {
  const { village, villageId, ...rest } = req.body;
  const v = await resolveVillage({ village, villageId });
  const f = await Farmer.update(req.params.id, { ...rest, ...(v ? { villageId: v.id } : {}) });
  if (!f) throw notFound();
  res.json(f);
});

exports.remove = asyncHandler(async (req, res) => {
  if (!(await Farmer.remove(req.params.id))) throw notFound();
  res.status(204).end();
});
