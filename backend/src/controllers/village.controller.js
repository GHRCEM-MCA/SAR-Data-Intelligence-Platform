const Village = require('../models/village.model');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const db = require('../config/db');

const notFound = () => new ApiError(404, 'Village not found.');

exports.list = asyncHandler(async (req, res) => res.json(await Village.findAll({ search: req.query.search })));

exports.get = asyncHandler(async (req, res) => {
  const v = await Village.findById(req.params.id);
  if (!v) throw notFound();
  res.json(v);
});

exports.create = asyncHandler(async (req, res) => res.status(201).json(await Village.create(req.body)));

exports.update = asyncHandler(async (req, res) => {
  const v = await Village.update(req.params.id, req.body);
  if (!v) throw notFound();
  res.json(v);
});

exports.remove = asyncHandler(async (req, res) => {
  if (!(await Village.remove(req.params.id))) throw notFound();
  res.status(204).end();
});

// Drill-down: village totals with farmer/crop/livestock/resource counts
exports.summary = asyncHandler(async (req, res) => {
  const v = await Village.findById(req.params.id);
  if (!v) throw notFound();
  const id = v.id;
  const [f, c, r] = await Promise.all([
    db.query(`SELECT count(*)::int AS farmers, COALESCE(sum(land),0)::float AS "farmerLand",
              COALESCE(sum(livestock),0)::int AS livestock, COALESCE(sum(family_size),0)::int AS "familyMembers"
              FROM farmers WHERE village_id=$1`, [id]),
    db.query('SELECT count(*)::int AS crops FROM crops WHERE village_id=$1', [id]),
    db.query('SELECT count(*)::int AS resources FROM resources WHERE village_id=$1', [id]),
  ]);
  res.json({ village: v, ...f.rows[0], ...c.rows[0], ...r.rows[0] });
});
