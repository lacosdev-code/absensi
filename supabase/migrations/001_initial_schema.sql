-- 1. Tim Table
CREATE TABLE tim (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nama_tim TEXT NOT NULL,
  deskripsi TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Lokasi Kerja Table
CREATE TABLE lokasi_kerja (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nama_lokasi TEXT NOT NULL,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  radius_meter INTEGER DEFAULT 100,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Profiles Table (extends auth.users)
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('admin', 'technician')),
  full_name TEXT NOT NULL,
  tim_id UUID REFERENCES tim(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Absensi Table
CREATE TABLE absensi (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  clock_in_time TIMESTAMPTZ,
  clock_out_time TIMESTAMPTZ,
  overtime_clock_out_time TIMESTAMPTZ,
  lokasi_id UUID REFERENCES lokasi_kerja(id),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  selfie_url TEXT,
  status TEXT CHECK (status IN ('hadir', 'terlambat', 'alpa', 'cuti')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date) -- One attendance record per user per day
);

-- 5. Rekap Mingguan Table (Optional: Usually computed, but added as requested)
CREATE TABLE rekap_mingguan (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) NOT NULL,
  week_start_date DATE NOT NULL,
  week_end_date DATE NOT NULL,
  total_hadir INTEGER DEFAULT 0,
  total_terlambat INTEGER DEFAULT 0,
  total_alpa INTEGER DEFAULT 0,
  total_cuti INTEGER DEFAULT 0,
  total_jam_kerja DOUBLE PRECISION DEFAULT 0.0,
  total_jam_lembur DOUBLE PRECISION DEFAULT 0.0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, week_start_date)
);

-- Enable RLS
ALTER TABLE tim ENABLE ROW LEVEL SECURITY;
ALTER TABLE lokasi_kerja ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE absensi ENABLE ROW LEVEL SECURITY;
ALTER TABLE rekap_mingguan ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Allow all authenticated users to view tim and lokasi_kerja
CREATE POLICY "View tim" ON tim FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "View lokasi_kerja" ON lokasi_kerja FOR SELECT USING (auth.role() = 'authenticated');

-- Technicians can read/update their own profiles
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
-- Admins can read all profiles
CREATE POLICY "Admins can view all profiles" ON profiles FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Technicians can manage their own attendances
CREATE POLICY "Users can manage own absensi" ON absensi FOR ALL USING (auth.uid() = user_id);
-- Admins can view all attendances
CREATE POLICY "Admins can view all absensi" ON absensi FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Admins manage all tables
CREATE POLICY "Admins manage tim" ON tim FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
CREATE POLICY "Admins manage lokasi_kerja" ON lokasi_kerja FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
CREATE POLICY "Admins manage rekap_mingguan" ON rekap_mingguan FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
CREATE POLICY "Users view own rekap_mingguan" ON rekap_mingguan FOR SELECT USING (auth.uid() = user_id);
