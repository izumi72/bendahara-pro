-- Jalankan seluruh query ini di SQL Editor dashboard Neon Anda

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) DEFAULT 'ANGGOTA', -- 'BENDAHARA' atau 'ANGGOTA'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pockets (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  target_amount BIGINT DEFAULT 0,
  balance BIGINT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS transactions (
  id SERIAL PRIMARY KEY,
  pocket_id INT REFERENCES pockets(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL, -- 'IN' atau 'OUT'
  category VARCHAR(50) NOT NULL,
  amount BIGINT NOT NULL,
  description TEXT,`
  created_by VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS rabs (
  id SERIAL PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  status VARCHAR(20) DEFAULT 'DRAFT', -- 'DRAFT' atau 'REALIZED'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS rab_items (
  id SERIAL PRIMARY KEY,
  rab_id INT REFERENCES rabs(id) ON DELETE CASCADE,
  item_name VARCHAR(150) NOT NULL,
  volume INT NOT NULL,
  unit VARCHAR(30) NOT NULL,
  unit_price BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS member_dues (
  id SERIAL PRIMARY KEY,
  member_name VARCHAR(100) NOT NULL,
  period VARCHAR(50) NOT NULL,
  amount BIGINT NOT NULL,
  is_paid BOOLEAN DEFAULT FALSE,
  paid_at TIMESTAMP
);

-- Data awal pos tabungan
INSERT INTO pockets (name, target_amount, balance)
SELECT 'Kas Utama Kelompok', 5000000, 0
WHERE NOT EXISTS (SELECT 1 FROM pockets);
