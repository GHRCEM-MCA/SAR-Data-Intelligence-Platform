const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const resolveVillage = require('../utils/resolveVillage');

// Builds list/create/update/remove handlers for entities that optionally belong to a village.
module.exports = (Model, label) => ({
  list: asyncHandler(async (req, res) => {
    const q = req.validatedQuery;
    const v = await resolveVillage(q);
    const { village, villageId, ...filters } = q;
    res.json(await Model.findAll({ ...filters, villageId: v?.id }));
  }),

  create: asyncHandler(async (req, res) => {
    const { village, villageId, ...rest } = req.body;
    const v = await resolveVillage({ village, villageId });
    res.status(201).json(await Model.create({ ...rest, villageId: v?.id }));
  }),

  update: asyncHandler(async (req, res) => {
    const { village, villageId, ...rest } = req.body;
    const v = await resolveVillage({ village, villageId });
    const row = await Model.update(req.params.id, { ...rest, ...(v ? { villageId: v.id } : {}) });
    if (!row) throw new ApiError(404, `${label} not found.`);
    res.json(row);
  }),

  remove: asyncHandler(async (req, res) => {
    if (!(await Model.remove(req.params.id))) throw new ApiError(404, `${label} not found.`);
    res.status(204).end();
  }),
});
