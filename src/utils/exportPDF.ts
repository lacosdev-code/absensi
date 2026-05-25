import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';

export const exportToPDF = (data: any[], filename: string) => {
  const doc = new jsPDF();
  
  doc.setFontSize(18);
  doc.text('Laporan Absensi Teknisi', 14, 22);
  
  doc.setFontSize(11);
  doc.text(`Dicetak pada: ${format(new Date(), 'dd MMM yyyy HH:mm')}`, 14, 30);

  const tableColumn = ["Teknisi", "Tanggal", "Check In", "Check Out", "Status"];
  const tableRows: any[] = [];

  data.forEach(item => {
    const rowData = [
      item.profiles?.full_name || '-',
      format(new Date(item.date), 'dd MMM yyyy'),
      item.clock_in_time ? format(new Date(item.clock_in_time), 'HH:mm') : '-',
      item.clock_out_time ? format(new Date(item.clock_out_time), 'HH:mm') : '-',
      item.status ? item.status.toUpperCase() : '-'
    ];
    tableRows.push(rowData);
  });

  autoTable(doc, {
    head: [tableColumn],
    body: tableRows,
    startY: 40,
    theme: 'grid',
    styles: { fontSize: 10, cellPadding: 3 },
    headStyles: { fillColor: [5, 150, 105] }, // Emerald 600
  });

  doc.save(`${filename}.pdf`);
};
