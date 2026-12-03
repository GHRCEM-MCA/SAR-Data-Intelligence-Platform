const db = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const resolveVillage = require('../utils/resolveVillage');

const pct = (n, total) => (total > 0 ? Math.round((n / total) * 1000) / 10 : 0);

// Powers the Dashboard page: summary cards + crop bar chart + land-utilization doughnut.
// ?village=<name|id> selects a village; omit for totals across all villages.
exports.overview = asyncHandler(async (req, res) => {
  const v = await resolveVillage(req.validatedQuery);
  const p = v ? [v.id] : [];
  const vf = v ? 'WHERE village_id = $1' : '';
  const vfAnd = v ? 'AND village_id = $1' : '';

  const [villages, land, farmers, water, crops] = await Promise.all([
    db.query('SELECT id, name FROM villages ORDER BY name'),
    db.query(`SELECT COALESCE(sum(households),0)::int AS households, COALESCE(sum(land),0)::float AS agri,
                COALESCE(sum(barren_land),0)::float AS barren, COALESCE(sum(residential_land),0)::float AS resid,
                COALESCE(sum(forest_land),0)::float AS forest
              FROM villages ${v ? 'WHERE id = $1' : ''}`, p),
    db.query(`SELECT count(*)::int AS n FROM farmers ${vf}`, p),
    db.query(`SELECT count(*)::int AS n FROM resources WHERE status = 'Active' ${vfAnd}`, p),
    // current area per crop = records from each crop's most recent year (in scope)
    db.query(`SELECT c.crop, sum(c.area)::float AS area FROM crops c
              WHERE c.year = (SELECT max(c2.year) FROM crops c2
                              WHERE c2.crop = c.crop AND c2.village_id IS NOT DISTINCT FROM c.village_id)
              ${v ? 'AND c.village_id = $1' : ''}
              GROUP BY c.crop ORDER BY area DESC`, p),
  ]);

  const l = land.rows[0];
  const total = l.agri + l.barren + l.resid + l.forest;
  res.json({
    village: v ? { id: v.id, name: v.name } : null,
    villages: villages.rows,
    stats: {
      totalHouseholds: l.households,
      totalFarmers: farmers.rows[0].n,
      agriculturalLand: l.agri,            // acres
      activeWaterResources: water.rows[0].n,
    },
    cropDistribution: { labels: crops.rows.map((r) => r.crop), data: crops.rows.map((r) => r.area) },
    landUtilization: {
      labels: ['Cultivated', 'Barren', 'Residential', 'Forest'],
      data: [pct(l.agri, total), pct(l.barren, total), pct(l.resid, total), pct(l.forest, total)],
    },
  });
});
