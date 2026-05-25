import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { LogOut, Search, Download, FileText, Filter } from 'lucide-react';
import { format, subDays, startOfWeek, endOfWeek } from 'date-fns';
import { id } from 'date-fns/locale';

import { exportToPDF } from '@/utils/exportPDF';
import { exportToExcel } from '@/utils/exportExcel';

export default function Dashboard() {
  const { user, logout } = useAuthStore();
  const [attendances, setAttendances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [dateRange, setDateRange] = useState<'mingguan' | '28hari' | 'bulanan'>('mingguan');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTeam, setSelectedTeam] = useState<string>('');
  const [teams, setTeams] = useState<any[]>([]);

  useEffect(() => {
    fetchTeams();
    fetchData();
  }, [dateRange, selectedTeam]);

  const fetchTeams = async () => {
    const { data } = await supabase.from('tim').select('*');
    if (data) setTeams(data);
  };

  const fetchData = async () => {
    setLoading(true);
    let startDate = new Date();
    let endDate = new Date();

    if (dateRange === 'mingguan') {
      startDate = startOfWeek(new Date(), { weekStartsOn: 1 });
      endDate = endOfWeek(new Date(), { weekStartsOn: 1 });
    } else if (dateRange === '28hari') {
      startDate = subDays(new Date(), 28);
    } else if (dateRange === 'bulanan') {
      startDate = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      endDate = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0);
    }

    let query = supabase
      .from('absensi')
      .select(`
        *,
        profiles ( full_name, tim_id, role )
      `)
      .gte('date', format(startDate, 'yyyy-MM-dd'))
      .lte('date', format(endDate, 'yyyy-MM-dd'))
      .order('date', { ascending: false });

    const { data, error } = await query;
    if (!error && data) {
      let filteredData = data;
      // Note: we filter team and search on client-side for simplicity in this demo,
      // but in production it should be done via PostgREST RPC or inner join filters
      if (selectedTeam) {
        filteredData = filteredData.filter((a: any) => a.profiles?.tim_id === selectedTeam);
      }
      setAttendances(filteredData);
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    logout();
  };

  const filteredAttendances = attendances.filter((a: any) => 
    a.profiles?.full_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleExportPDF = () => {
    exportToPDF(filteredAttendances, `Rekap_Absensi_${format(new Date(), 'yyyyMMdd_HHmm')}`);
  };

  const handleExportExcel = () => {
    exportToExcel(filteredAttendances, `Rekap_Absensi_${format(new Date(), 'yyyyMMdd_HHmm')}`);
  };

  return (
    <div className="min-h-screen bg-absensi-bg">
      {/* Navbar */}
      <header className="bg-white border-b border-absensi-border sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-absensi-primary rounded-lg flex items-center justify-center">
              <span className="text-white font-bold">A</span>
            </div>
            <h1 className="text-xl font-bold text-absensi-text">Portal Admin</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-absensi-textSecondary hidden md:inline-block">
              {user?.full_name}
            </span>
            <Button variant="outline" size="sm" onClick={handleLogout} className="text-absensi-danger border-absensi-danger hover:bg-red-50">
              <LogOut className="w-4 h-4 mr-2" /> Keluar
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 space-y-6">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-absensi-text">Rekap Absensi</h2>
            <p className="text-sm text-absensi-textSecondary mt-1">Kelola dan unduh laporan kehadiran teknisi lapangan.</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleExportExcel} className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm">
              <Download className="w-4 h-4 mr-2" /> Export Excel
            </Button>
            <Button onClick={handleExportPDF} className="bg-red-600 hover:bg-red-700 text-white shadow-sm">
              <FileText className="w-4 h-4 mr-2" /> Export PDF
            </Button>
          </div>
        </div>

        {/* Filters */}
        <Card className="shadow-sm border-absensi-border">
          <CardContent className="p-4 flex flex-col md:flex-row gap-4 items-end">
            <div className="space-y-1.5 w-full md:w-auto">
              <label className="text-xs font-semibold text-absensi-textSecondary uppercase tracking-wider">Rentang Waktu</label>
              <select 
                className="w-full h-10 px-3 rounded-md border border-absensi-border bg-white text-sm focus:ring-2 focus:ring-absensi-primary outline-none transition-all"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as any)}
              >
                <option value="mingguan">Minggu Ini</option>
                <option value="28hari">28 Hari Terakhir</option>
                <option value="bulanan">Bulan Ini</option>
              </select>
            </div>

            <div className="space-y-1.5 w-full md:w-auto">
              <label className="text-xs font-semibold text-absensi-textSecondary uppercase tracking-wider">Tim Teknisi</label>
              <select 
                className="w-full h-10 px-3 rounded-md border border-absensi-border bg-white text-sm focus:ring-2 focus:ring-absensi-primary outline-none transition-all"
                value={selectedTeam}
                onChange={(e) => setSelectedTeam(e.target.value)}
              >
                <option value="">Semua Tim</option>
                {teams.map(t => (
                  <option key={t.id} value={t.id}>{t.nama_tim}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 w-full md:flex-1 relative">
               <label className="text-xs font-semibold text-absensi-textSecondary uppercase tracking-wider">Pencarian</label>
               <div className="relative">
                 <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                 <Input 
                   placeholder="Cari nama teknisi..." 
                   className="pl-9 h-10 bg-white"
                   value={searchQuery}
                   onChange={(e) => setSearchQuery(e.target.value)}
                 />
               </div>
            </div>
          </CardContent>
        </Card>

        {/* Data Table */}
        <Card className="shadow-sm border-absensi-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 border-b border-absensi-border text-xs uppercase text-absensi-textSecondary">
                <tr>
                  <th className="px-6 py-4 font-semibold">Teknisi</th>
                  <th className="px-6 py-4 font-semibold">Tanggal</th>
                  <th className="px-6 py-4 font-semibold">Check In</th>
                  <th className="px-6 py-4 font-semibold">Check Out</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-absensi-border">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-gray-500">Memuat data...</td>
                  </tr>
                ) : filteredAttendances.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-gray-500">Tidak ada data absensi ditemukan</td>
                  </tr>
                ) : (
                  filteredAttendances.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4 font-medium text-absensi-text">
                        {item.profiles?.full_name}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {format(new Date(item.date), 'dd MMM yyyy', { locale: id })}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {item.clock_in_time ? format(new Date(item.clock_in_time), 'HH:mm') : '-'}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {item.clock_out_time ? format(new Date(item.clock_out_time), 'HH:mm') : '-'}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                          item.status === 'hadir' ? 'bg-emerald-100 text-emerald-800' :
                          item.status === 'terlambat' ? 'bg-amber-100 text-amber-800' :
                          item.status === 'alpa' ? 'bg-red-100 text-red-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {item.status ? item.status.charAt(0).toUpperCase() + item.status.slice(1) : '-'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

      </main>
    </div>
  );
}
