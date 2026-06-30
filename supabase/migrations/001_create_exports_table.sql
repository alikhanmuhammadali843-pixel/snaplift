-- Create exports table for tracking rendered presentations
CREATE TABLE IF NOT EXISTS exports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  original_filename TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  template_name TEXT NOT NULL,
  background_name TEXT NOT NULL,
  frame_name TEXT NOT NULL,
  padding INTEGER NOT NULL DEFAULT 32,
  corner_radius INTEGER NOT NULL DEFAULT 20,
  shadow_style TEXT NOT NULL,
  image_width INTEGER NOT NULL,
  image_height INTEGER NOT NULL,
  export_format TEXT DEFAULT 'PNG',
  status TEXT DEFAULT 'processing',
  export_path TEXT
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_exports_created_at ON exports(created_at);
CREATE INDEX IF NOT EXISTS idx_exports_status ON exports(status);
CREATE INDEX IF NOT EXISTS idx_exports_template ON exports(template_name);

-- Constraints
ALTER TABLE exports DROP CONSTRAINT IF EXISTS chk_padding;
ALTER TABLE exports ADD CONSTRAINT chk_padding CHECK (padding >= 0);

ALTER TABLE exports DROP CONSTRAINT IF EXISTS chk_corner_radius;
ALTER TABLE exports ADD CONSTRAINT chk_corner_radius CHECK (corner_radius >= 0);

ALTER TABLE exports DROP CONSTRAINT IF EXISTS chk_status;
ALTER TABLE exports ADD CONSTRAINT chk_status CHECK (status IN ('processing', 'completed', 'failed'));

-- Storage bucket setup (run via Supabase dashboard or CLI)
-- CREATE POLICY "Public Uploads" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'launchshot');
-- CREATE POLICY "Public Read" ON storage.objects FOR SELECT USING (bucket_id = 'launchshot');
