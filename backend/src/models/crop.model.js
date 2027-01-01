const db = require('../config/db');

const COLS = `c.id, c.village_id AS "villageId", c.farmer_id AS "farmerId", c.crop, c.season,
  c.area::float AS area, c.yield, c.status, c.year`;

exports.findAll = async ({ villageId, season, status, year }) => {
  const where = []; const params = [];
  const add = (sql, val) => { params.push(val); where.push(sql.replace('?', `$${params.length}`)); };
  if (villageId) add('c.village_id = ?', villageId);
  if (season) add('c.season = ?', season);
  if (status) add('c.status = ?', status);
  if (year) add('c.year = ?', year);
  return (await db.query(
    `SELECT ${COLS} FROM crops c ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY c.year DESC, c.id`, params)).rows;
};

exports.findById = async (id) => (await db.query(`SELECT ${COLS} FROM crops c WHERE c.id=$1`, [id])).rows[0];

exports.create = async (c) =>
  (await db.query(
    `INSERT INTO crops (village_id, farmer_id, crop, season, area, yield, status, year)
     VALUES ($1,$2,$3,$4,$5,$6,$7,COALESCE($8, EXTRACT(YEAR FROM now())::int))
     RETURNING id, village_id AS "villageId", farmer_id AS "farmerId", crop, season, area::float AS area, yield, status, year`,
    [c.villageId ?? null, c.farmerId ?? null, c.crop, c.season, c.area, c.yield, c.status, c.year ?? null]
  )).rows[0];

const FIELD_MAP = { villageId: 'village_id', farmerId: 'farmer_id', crop: 'crop', season: 'season', area: 'area', yield: 'yield', status: 'status', year: 'year' };

exports.update = async (id, patch) => {
  const sets = []; const params = [];
  for (const [k, col] of Object.entries(FIELD_MAP)) {
    if (patch[k] !== undefined) { params.push(patch[k]); sets.push(`${col}=$${params.length}`); }
  }
  if (sets.length) {
    params.push(id);
    const r = await db.query(`UPDATE crops SET ${sets.join(', ')} WHERE id=$${params.length}`, params);
    if (!r.rowCount) return undefined;
  }
  return exports.findById(id);
};

exports.remove = async (id) => (await db.query('DELETE FROM crops WHERE id=$1', [id])).rowCount > 0;
