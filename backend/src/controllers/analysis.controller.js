const db = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const resolveVillage = require('../utils/resolveVillage');

// Average yield per year for a crop (parses the number out of text like "15 Qt/Acre").
exports.yieldTrends = asyncHandler(async (req, res) => {
  const { crop } = req.validatedQuery;
  const v = await resolveVillage(req.validatedQuery);
  const params = [crop]; let vf = '';
  if (v) { params.push(v.id); vf = 'AND village_id = $2'; }
  const { rows } = await db.query(
    `SELECT year, round(avg((substring(yield from '[0-9]+(?:\\.[0-9]+)?'))::numeric), 2)::float AS avg_yield
     FROM crops
     WHERE lower(crop) = lower($1) AND substring(yield from '[0-9]+(?:\\.[0-9]+)?') IS NOT NULL ${vf}
     GROUP BY year ORDER BY year`, params);
  res.json({
    crop, village: v?.name ?? null,
    labels: rows.map((r) => String(r.year)),
    datasets: [{ label: `Average ${crop} Yield (Qt/Acre)`, data: rows.map((r) => r.avg_yield) }],
  });
});

// Avg land & livestock per farmer for each village (Village Asset Comparison chart).
exports.villageComparison = asyncHandler(async (_req, res) => {
  const { rows } = await db.query(
    `SELECT v.name, COUNT(f.id)::int AS farmers,
            COALESCE(round(avg(f.land), 2), 0)::float AS avg_land,
            COALESCE(round(avg(f.livestock), 2), 0)::float AS avg_livestock
     FROM villages v LEFT JOIN farmers f ON f.village_id = v.id
     GROUP BY v.id ORDER BY v.name`);
  res.json({
    labels: rows.map((r) => r.name),
    datasets: [
      { label: 'Avg Land (Acres)', data: rows.map((r) => r.avg_land) },
      { label: 'Avg Livestock', data: rows.map((r) => r.avg_livestock) },
    ],
    farmers: rows.map((r) => r.farmers),
  });
});
