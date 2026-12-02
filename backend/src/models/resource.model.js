const db = require('../config/db');

const COLS = `id, village_id AS "villageId", name, type, status, capacity, beneficiaries`;

exports.findAll = async ({ villageId, type, status }) => {
  const where = []; const params = [];
  const add = (sql, val) => { params.push(val); where.push(sql.replace('?', `$${params.length}`)); };
  if (villageId) add('village_id = ?', villageId);
  if (type) add('type = ?', type);
  if (status) add('status = ?', status);
  return (await db.query(`SELECT ${COLS} FROM resources ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY id`, params)).rows;
};

exports.findById = async (id) => (await db.query(`SELECT ${COLS} FROM resources WHERE id=$1`, [id])).rows[0];

exports.create = async (r) =>
  (await db.query(
    `INSERT INTO resources (village_id, name, type, status, capacity, beneficiaries)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING ${COLS}`,
    [r.villageId ?? null, r.name, r.type, r.status, r.capacity, r.beneficiaries]
  )).rows[0];

const FIELD_MAP = { villageId: 'village_id', name: 'name', type: 'type', status: 'status', capacity: 'capacity', beneficiaries: 'beneficiaries' };

exports.update = async (id, patch) => {
  const sets = []; const params = [];
  for (const [k, col] of Object.entries(FIELD_MAP)) {
    if (patch[k] !== undefined) { params.push(patch[k]); sets.push(`${col}=$${params.length}`); }
  }
  if (sets.length) {
    params.push(id);
    const r = await db.query(`UPDATE resources SET ${sets.join(', ')} WHERE id=$${params.length}`, params);
    if (!r.rowCount) return undefined;
  }
  return exports.findById(id);
};

exports.remove = async (id) => (await db.query('DELETE FROM resources WHERE id=$1', [id])).rowCount > 0;
