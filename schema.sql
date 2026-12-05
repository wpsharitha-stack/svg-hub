DROP TABLE IF EXISTS svgs;

CREATE TABLE svgs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  tags TEXT DEFAULT '',
  description TEXT DEFAULT '',
  file_key TEXT NOT NULL,
  downloads INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_svgs_category ON svgs(category);

-- Sample rows (replace with your own designs; file_key = file name in the R2 bucket)
INSERT INTO svgs (title, category, tags, description, file_key) VALUES
('Simple Heart', 'Shapes', 'heart,love,valentine', 'A clean heart shape, free for personal and commercial use.', 'simple-heart.svg'),
('Mountain Sunrise', 'Nature', 'mountain,sun,landscape', 'Minimal mountain landscape with a rising sun.', 'mountain-sunrise.svg'),
('Floral Wreath', 'Flowers', 'flower,wreath,wedding', 'Hand-drawn floral wreath, great for invitations.', 'floral-wreath.svg');
