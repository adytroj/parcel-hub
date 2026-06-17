-- Settings table for the admin dashboard
CREATE TABLE IF NOT EXISTS settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  holding_period_hours INT DEFAULT 72,
  max_call_attempts_per_day INT DEFAULT 5,
  call_retry_interval_hours INT DEFAULT 2,
  max_hold_extension_days INT DEFAULT 7,
  commission_rate DECIMAL(10,3) DEFAULT 1.000,
  debt_threshold INT DEFAULT 50,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Admin only
CREATE POLICY "settings_admin_all" ON settings
  FOR ALL USING (get_current_role() = 'admin')
  WITH CHECK (get_current_role() = 'admin');

-- Insert default row
INSERT INTO settings (holding_period_hours, max_call_attempts_per_day, call_retry_interval_hours, max_hold_extension_days, commission_rate, debt_threshold)
VALUES (72, 5, 2, 7, 1.000, 50);
