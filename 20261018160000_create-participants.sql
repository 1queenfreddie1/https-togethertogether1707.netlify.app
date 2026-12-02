CREATE TABLE participants (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  pseudonyme TEXT NOT NULL,
  zone TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
