CREATE TABLE IF NOT EXISTS uploads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  storage_path text NOT NULL,
  original_filename text NOT NULL,
  mime_type text NOT NULL,
  file_size integer NOT NULL,
  image_width integer NOT NULL DEFAULT 0,
  image_height integer NOT NULL DEFAULT 0,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_uploads_uploaded_at ON uploads (uploaded_at DESC);

CREATE TABLE IF NOT EXISTS extractions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  upload_id uuid REFERENCES uploads(id) ON DELETE SET NULL,
  confidence real NOT NULL DEFAULT 0,
  text_length integer NOT NULL DEFAULT 0,
  line_count integer NOT NULL DEFAULT 0,
  duration_ms integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_extractions_created_at ON extractions (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_extractions_upload_id ON extractions (upload_id);

CREATE TABLE IF NOT EXISTS admin_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT 'null',
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO admin_settings (key, value) VALUES
  ('max_file_size', '10'),
  ('accepted_formats', '["image/png","image/jpeg","image/webp"]'),
  ('min_dimension', '200')
ON CONFLICT (key) DO NOTHING;
