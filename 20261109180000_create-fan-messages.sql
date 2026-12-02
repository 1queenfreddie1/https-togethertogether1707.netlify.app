CREATE TABLE fan_messages (
  id SERIAL PRIMARY KEY,
  pseudonyme TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
