-- SAR Data Intelligence Platform: PostgreSQL schema
-- Hierarchy: Village -> Farmer/Household -> Land / Crops / Livestock ; Resources per village

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  email         VARCHAR(255) NOT NULL,
  password_hash TEXT NOT NULL,
  role          VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx ON users (lower(email));

CREATE TABLE IF NOT EXISTS villages (
  id               SERIAL PRIMARY KEY,
  name             VARCHAR(120) NOT NULL,
  taluka           VARCHAR(120) NOT NULL,
  district         VARCHAR(120) NOT NULL,
  population       INTEGER NOT NULL DEFAULT 0 CHECK (population >= 0),
  land             NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (land >= 0),          -- agricultural land (acres)
  households       INTEGER NOT NULL DEFAULT 0 CHECK (households >= 0),
  barren_land      NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (barren_land >= 0),
  residential_land NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (residential_land >= 0),
  forest_land      NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (forest_land >= 0),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS villages_name_lower_idx ON villages (lower(name));

CREATE TABLE IF NOT EXISTS farmers (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(120) NOT NULL,
  village_id  INTEGER NOT NULL REFERENCES villages(id) ON DELETE CASCADE,
  land        NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (land >= 0),             -- acres
  livestock   INTEGER NOT NULL DEFAULT 0 CHECK (livestock >= 0),
  family_size INTEGER NOT NULL DEFAULT 1 CHECK (family_size >= 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS farmers_village_idx ON farmers (village_id);
CREATE INDEX IF NOT EXISTS farmers_name_idx ON farmers (lower(name));

CREATE TABLE IF NOT EXISTS crops (
  id         SERIAL PRIMARY KEY,
  village_id INTEGER REFERENCES villages(id) ON DELETE CASCADE,
  farmer_id  INTEGER REFERENCES farmers(id) ON DELETE SET NULL,
  crop       VARCHAR(120) NOT NULL,
  season     VARCHAR(20) NOT NULL DEFAULT 'Kharif' CHECK (season IN ('Kharif', 'Rabi', 'Zaid')),
  area       NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (area >= 0),               -- acres
  yield      VARCHAR(60) NOT NULL DEFAULT '',                                  -- free text, e.g. "15 Qt/Acre"
  status     VARCHAR(20) NOT NULL DEFAULT 'Growing' CHECK (status IN ('Growing', 'Harvested', 'Planned', 'Failed')),
  year       INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM now())::int,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS crops_village_idx ON crops (village_id);

CREATE TABLE IF NOT EXISTS resources (
  id            SERIAL PRIMARY KEY,
  village_id    INTEGER REFERENCES villages(id) ON DELETE CASCADE,
  name          VARCHAR(160) NOT NULL,
  type          VARCHAR(40) NOT NULL DEFAULT 'Groundwater',
  status        VARCHAR(20) NOT NULL DEFAULT 'Active',
  capacity      VARCHAR(20) NOT NULL DEFAULT 'Medium' CHECK (capacity IN ('Low', 'Medium', 'High')),
  beneficiaries INTEGER NOT NULL DEFAULT 0 CHECK (beneficiaries >= 0),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS resources_village_idx ON resources (village_id);
