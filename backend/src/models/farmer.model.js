const db = require('../config/db');

// "village" is returned as the village name because the frontend displays/filters on it.
const SELECT = `SELECT f.id, f.name, v.name AS village, f.village_id AS "villageId",
  f.land::float AS land, f.livestock, f.family_size AS "familySize"
  FROM farmers f JOIN villages v ON v.id = f.village_id`;

exports.findAll = async ({ search, villageId, minLand, maxLand }) => {
  const where = []; const params = [];
  const add = (sql, val) => { params.push(val); where.push(sql.replace('?', `$${params.length}`)); };
  if (search) add('f.name ILIKE ?', `%${search}%`);
  if (villageId) add('f.village_id = ?', villageId);
  if (minLand !== undefined) add('f.land >= ?', minLand);
  if (maxLand !== undefined) add('f.land <= ?', maxLand);
  const sql = `${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY f.id`;
  return (await db.query(sql, params)).rows;
};

exports.findById = async (id) => (await db.query(`${SELECT} WHERE f.id=$1`, [id])).rows[0];

exports.create = async (f) => {
  const { rows } = await db.query(
    'INSERT INTO farmers (name, village_id, land, livestock, family_size) VALUES ($1,$2,$3,$4,$5) RETURNING id',
    [f.name, f.villageId, f.land, f.livestock, f.familySize]);
  return exports.findById(rows[0].id);
};

const FIELD_MAP = { name: 'name', villageId: 'village_id', land: 'land', livestock: 'livestock', familySize: 'family_size' };

exports.update = async (id, patch) => {
  const sets = []; const params = [];
  for (const [k, col] of Object.entries(FIELD_MAP)) {
    if (patch[k] !== undefined) { params.push(patch[k]); sets.push(`${col}=$${params.length}`); }
  }
  if (sets.length) {
    params.push(id);
    const r = await db.query(`UPDATE farmers SET ${sets.join(', ')} WHERE id=$${params.length}`, params);
    if (!r.rowCount) return undefined;
  }
  return exports.findById(id);
};

exports.remove = async (id) => (await db.query('DELETE FROM farmers WHERE id=$1', [id])).rowCount > 0;
