import * as XLSX from 'xlsx';
import { format } from 'date-fns';

export const exportToExcel = (data: any[], filename: string) => {
  const formattedData = data.map(item => ({
    'Nama Teknisi': item.profiles?.full_name || '-',
    'Tanggal': format(new Date(item.date), 'dd MMM yyyy'),
    'Check In': item.clock_in_time ? format(new Date(item.clock_in_time), 'HH:mm') : '-',
    'Check Out': item.clock_out_time ? format(new Date(item.clock_out_time), 'HH:mm') : '-',
    'Status': item.status ? item.status.toUpperCase() : '-'
  }));

  const worksheet = XLSX.utils.json_to_sheet(formattedData);
  const workbook = XLSX.utils.book_new();
  
  // Auto-size columns
  const wscols = [
    { wch: 25 },
    { wch: 15 },
    { wch: 10 },
    { wch: 10 },
    { wch: 15 }
  ];
  worksheet['!cols'] = wscols;

  XLSX.utils.book_append_sheet(workbook, worksheet, 'Rekap Absensi');
  
  XLSX.writeFile(workbook, `${filename}.xlsx`);
};
