const db = require('../config/db');

exports.findByEmail = async (email) =>
  (await db.query('SELECT id, name, email, password_hash, role FROM users WHERE lower(email)=lower($1)', [email])).rows[0];

exports.findById = async (id) =>
  (await db.query('SELECT id, name, email, role FROM users WHERE id=$1', [id])).rows[0];

exports.create = async ({ name, email, passwordHash }) =>
  (await db.query(
    'INSERT INTO users (name, email, password_hash) VALUES ($1,$2,$3) RETURNING id, name, email, role',
    [name, email, passwordHash])).rows[0];
