const Village = require('../models/village.model');
const ApiError = require('./ApiError');

// Accepts a village name (as the frontend sends) or numeric id. Returns the village row, or null if none given.
module.exports = async ({ village, villageId }, { required = false } = {}) => {
  if (!village && !villageId) {
    if (required) throw new ApiError(400, 'village or villageId is required.');
    return null;
  }
  let row;
  if (villageId) row = await Village.findById(villageId);
  else if (/^\d+$/.test(village)) row = await Village.findById(Number(village));
  else row = await Village.findByName(village);
  if (!row) throw new ApiError(404, `Village "${village ?? villageId}" not found. Add the village first.`);
  return row;
};
