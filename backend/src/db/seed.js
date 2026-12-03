// Seeds the same demo data the frontend currently keeps in localStorage.
// Safe to run repeatedly: skips if villages already exist.
const bcrypt = require('bcryptjs');
const db = require('../config/db');

(async () => {
  try {
    const { rows } = await db.query('SELECT count(*)::int AS n FROM villages');
    if (rows[0].n > 0) {
      console.log('Data already present, skipping seed.');
      return;
    }

    const v = async (name, taluka, district, population, land, households, barren, resid, forest) =>
      (await db.query(
        `INSERT INTO villages (name, taluka, district, population, land, households, barren_land, residential_land, forest_land)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
        [name, taluka, district, population, land, households, barren, resid, forest]
      )).rows[0].id;

    const shirur = await v('Shirur', 'Shirur', 'Pune', 4500, 1240, 452, 177, 89, 266);
    const wagholi = await v('Wagholi', 'Haveli', 'Pune', 12000, 850, 1100, 120, 200, 90);

    const f = (name, vid, land, livestock, fam) =>
      db.query('INSERT INTO farmers (name, village_id, land, livestock, family_size) VALUES ($1,$2,$3,$4,$5)',
        [name, vid, land, livestock, fam]);
    await f('Ramesh Patil', shirur, 4.5, 3, 5);
    await f('Suresh Deshmukh', shirur, 2.0, 1, 3);
    await f('Vijay Kale', wagholi, 6.2, 5, 6);

    const c = (vid, crop, season, area, yld, status, year) =>
      db.query('INSERT INTO crops (village_id, crop, season, area, yield, status, year) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [vid, crop, season, area, yld, status, year]);
    await c(shirur, 'Wheat', 'Rabi', 350, '15 Qt/Acre', 'Growing', 2023);
    await c(shirur, 'Cotton', 'Kharif', 420, '8 Qt/Acre', 'Harvested', 2023);
    await c(shirur, 'Soybean', 'Kharif', 210, '10 Qt/Acre', 'Harvested', 2023);
    await c(shirur, 'Vegetables', 'Zaid', 110, 'Varies', 'Growing', 2023);
    for (const [yr, y] of [[2019, 12], [2020, 13.5], [2021, 13], [2022, 14.2]]) {
      await c(shirur, 'Wheat', 'Rabi', 330, `${y} Qt/Acre`, 'Harvested', yr);
    }

    const r = (vid, name, type, status, cap, ben) =>
      db.query('INSERT INTO resources (village_id, name, type, status, capacity, beneficiaries) VALUES ($1,$2,$3,$4,$5,$6)',
        [vid, name, type, status, cap, ben]);
    await r(shirur, 'Ghod River Canal', 'Canal', 'Active', 'High', 120);
    await r(shirur, 'Village Central Well', 'Groundwater', 'Depleted', 'Low', 45);

    const hash = await bcrypt.hash('Admin@123', 10);
    await db.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ('Admin', 'admin@sar.local', $1, 'admin')
       ON CONFLICT DO NOTHING`, [hash]);

    console.log('Seeded. Demo login: admin@sar.local / Admin@123');
  } catch (e) {
    console.error('Seed failed:', e.message);
    process.exitCode = 1;
  } finally {
    await db.pool.end();
  }
})();
