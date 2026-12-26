CREATE TABLE IF NOT EXISTS users (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(60) NOT NULL CHECK (char_length(name)>=2),
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS galleries (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(100) NOT NULL,
  description VARCHAR(800) NOT NULL,
  category VARCHAR(30) NOT NULL CHECK (category IN ('Abstract','Landscape','Minimalism','Photography','Mixed media')),
  theme VARCHAR(20) NOT NULL CHECK (theme IN ('Ivory','Charcoal','Terracotta')),
  published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS artworks (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  gallery_id INTEGER NOT NULL REFERENCES galleries(id) ON DELETE CASCADE,
  title VARCHAR(100) NOT NULL,
  artist VARCHAR(100) NOT NULL,
  description VARCHAR(500) NOT NULL,
  image_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS favorites (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  gallery_id INTEGER NOT NULL REFERENCES galleries(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id,gallery_id)
);
CREATE INDEX IF NOT EXISTS art_gallery_idx ON artworks(gallery_id,id);
CREATE INDEX IF NOT EXISTS gallery_owner_idx ON galleries(owner_id);
