import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { MapPin, Camera, Clock, CheckCircle2, LogOut } from 'lucide-react';

export default function Absensi() {
  const { user, logout } = useAuthStore();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [locations, setLocations] = useState<any[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [attendance, setAttendance] = useState<any>(null);
  
  // Geolocation state
  const [locationCoords, setLocationCoords] = useState<{lat: number, lng: number} | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    fetchLocations();
    checkTodayAttendance();
    // Request GPS
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocationCoords({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => console.error("Error getting location", error),
        { enableHighAccuracy: true }
      );
    }
  }, [user]);

  const fetchLocations = async () => {
    const { data } = await supabase.from('lokasi_kerja').select('*');
    if (data) setLocations(data);
  };

  const checkTodayAttendance = async () => {
    if (!user) return;
    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase
      .from('absensi')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', today)
      .single();
    
    if (data) setAttendance(data);
  };

  const handleCheckIn = async () => {
    if (!selectedLocation || !user) return alert("Pilih lokasi terlebih dahulu!");
    
    setLoading(true);
    const now = new Date();
    // Simple logic: if after 08:00 AM, marked as 'terlambat', else 'hadir'
    const status = now.getHours() >= 8 ? 'terlambat' : 'hadir';

    const { data, error } = await supabase.from('absensi').insert({
      user_id: user.id,
      lokasi_id: selectedLocation,
      clock_in_time: now.toISOString(),
      status: status,
      latitude: locationCoords?.lat,
      longitude: locationCoords?.lng
    }).select().single();

    if (!error && data) {
      setAttendance(data);
      alert("Check In Berhasil!");
    } else {
      alert("Gagal Check In: " + error?.message);
    }
    setLoading(false);
  };

  const handleCheckOut = async () => {
    if (!attendance || !user) return;
    setLoading(true);
    
    const now = new Date();
    
    const { data, error } = await supabase.from('absensi').update({
      clock_out_time: now.toISOString(),
    }).eq('id', attendance.id).select().single();

    if (!error && data) {
      setAttendance(data);
      alert("Check Out Berhasil!");
    } else {
      alert("Gagal Check Out");
    }
    setLoading(false);
  };
  
  const handleLogout = async () => {
    await supabase.auth.signOut();
    logout();
  }

  return (
    <div className="min-h-screen bg-absensi-bg pb-20">
      {/* Header */}
      <header className="bg-absensi-primary text-white p-6 rounded-b-3xl shadow-md">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h1 className="text-xl font-bold">Halo, {user?.full_name}</h1>
            <p className="text-sm opacity-90">{user?.team_name || 'Teknisi Lapangan'}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={handleLogout} className="text-white hover:bg-white/20">
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
        
        <div className="bg-white/10 rounded-xl p-4 flex items-center justify-between backdrop-blur-sm">
          <div>
            <p className="text-sm opacity-80">{format(currentTime, 'EEEE, dd MMM yyyy', { locale: id })}</p>
            <p className="text-3xl font-bold tracking-wider mt-1">{format(currentTime, 'HH:mm:ss')}</p>
          </div>
          <Clock className="w-8 h-8 opacity-80" />
        </div>
      </header>

      {/* Main Content */}
      <main className="p-4 -mt-4 relative z-10 space-y-4">
        
        {/* Status Badge if Checked In */}
        {attendance && (
          <div className="flex items-center justify-center p-3 bg-white rounded-lg shadow-sm border border-absensi-border gap-2 text-absensi-success">
            <CheckCircle2 className="w-5 h-5" />
            <span className="font-semibold">
              Sudah Check In ({format(new Date(attendance.clock_in_time), 'HH:mm')})
            </span>
          </div>
        )}

        <Card className="shadow-sm border-absensi-border">
          <CardHeader>
            <CardTitle className="text-lg">Lokasi Pekerjaan</CardTitle>
            <CardDescription>Pilih lokasi tempat Anda bekerja hari ini</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-absensi-bg rounded-lg border border-absensi-border">
              <MapPin className="text-absensi-primary w-5 h-5" />
              <div className="flex-1">
                <select 
                  className="w-full bg-transparent border-none focus:ring-0 text-sm font-medium"
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  disabled={!!attendance} // Disable if already checked in
                >
                  <option value="">-- Pilih Lokasi --</option>
                  {locations.map(loc => (
                    <option key={loc.id} value={loc.id}>{loc.nama_lokasi}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Selfie Section */}
            {!attendance && (
               <div className="border-2 border-dashed border-absensi-border rounded-lg p-4 text-center">
                 <input type="file" accept="image/*" capture="user" className="hidden" id="camera-input" />
                 <label htmlFor="camera-input" className="flex flex-col items-center justify-center cursor-pointer text-absensi-textSecondary hover:text-absensi-primary transition-colors">
                   <div className="w-12 h-12 bg-absensi-bg rounded-full flex items-center justify-center mb-2">
                     <Camera className="w-6 h-6" />
                   </div>
                   <span className="text-sm font-medium">Ambil Selfie (Opsional)</span>
                 </label>
               </div>
            )}
          </CardContent>
        </Card>

        {/* Action Button */}
        <div className="pt-4">
          {!attendance ? (
            <Button 
              size="lg" 
              className="w-full h-16 rounded-2xl text-lg font-bold shadow-lg bg-absensi-primary hover:bg-absensi-primaryLight transition-all active:scale-95"
              onClick={handleCheckIn}
              disabled={loading || !selectedLocation}
            >
              {loading ? 'Memproses...' : 'CHECK IN SEKARANG'}
            </Button>
          ) : !attendance.clock_out_time ? (
            <Button 
              size="lg" 
              variant="outline"
              className="w-full h-16 rounded-2xl text-lg font-bold shadow-lg border-2 border-absensi-danger text-absensi-danger hover:bg-red-50 transition-all active:scale-95"
              onClick={handleCheckOut}
              disabled={loading}
            >
              {loading ? 'Memproses...' : 'CHECK OUT'}
            </Button>
          ) : (
            <div className="text-center p-4 bg-gray-50 rounded-xl border border-gray-200">
              <p className="font-medium text-gray-600">Terima kasih atas kerja keras Anda hari ini!</p>
              <p className="text-sm text-gray-500 mt-1">Selesai pada {format(new Date(attendance.clock_out_time), 'HH:mm')}</p>
            </div>
          )}
        </div>

      </main>
    </div>
  );
}
