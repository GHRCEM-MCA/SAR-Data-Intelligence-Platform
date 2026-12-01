const db = require('../config/db');

const COLS = `id, name, taluka, district, population, land::float AS land, households,
  barren_land::float AS "barrenLand", residential_land::float AS "residentialLand", forest_land::float AS "forestLand"`;

exports.findAll = async ({ search } = {}) => {
  const params = [];
  let where = '';
  if (search) { params.push(`%${search}%`); where = 'WHERE name ILIKE $1 OR taluka ILIKE $1 OR district ILIKE $1'; }
  return (await db.query(`SELECT ${COLS} FROM villages ${where} ORDER BY name`, params)).rows;
};

exports.findById = async (id) => (await db.query(`SELECT ${COLS} FROM villages WHERE id=$1`, [id])).rows[0];

exports.findByName = async (name) =>
  (await db.query(`SELECT ${COLS} FROM villages WHERE lower(name)=lower($1)`, [name])).rows[0];

exports.create = async (v) =>
  (await db.query(
    `INSERT INTO villages (name, taluka, district, population, land, households, barren_land, residential_land, forest_land)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING ${COLS}`,
    [v.name, v.taluka, v.district, v.population, v.land, v.households, v.barrenLand, v.residentialLand, v.forestLand]
  )).rows[0];

const FIELD_MAP = {
  name: 'name', taluka: 'taluka', district: 'district', population: 'population', land: 'land',
  households: 'households', barrenLand: 'barren_land', residentialLand: 'residential_land', forestLand: 'forest_land',
};

exports.update = async (id, patch) => {
  const sets = []; const params = [];
  for (const [k, col] of Object.entries(FIELD_MAP)) {
    if (patch[k] !== undefined) { params.push(patch[k]); sets.push(`${col}=$${params.length}`); }
  }
  if (!sets.length) return exports.findById(id);
  params.push(id);
  return (await db.query(`UPDATE villages SET ${sets.join(', ')} WHERE id=$${params.length} RETURNING ${COLS}`, params)).rows[0];
};

exports.remove = async (id) => (await db.query('DELETE FROM villages WHERE id=$1', [id])).rowCount > 0;
