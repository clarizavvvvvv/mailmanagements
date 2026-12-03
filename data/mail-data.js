// Data default untuk pertama kali
const defaultMailData = {
  incoming: [
    {
      id: 1,
      nomor: '001/SM-08/2026',
      tanggal: '2026-08-01',
      pengirim: 'PT. Maju Jaya',
      perihal: 'Pengajuan Kerjasama Proyek',
      status: 'belum dibaca',
      ttd: false
    },
    {
      id: 2,
      nomor: '002/SM-08/2026',
      tanggal: '2026-08-02',
      pengirim: 'Dinas Pendidikan',
      perihal: 'Undangan Rapat Koordinasi',
      status: 'sudah dibaca',
      ttd: true
    },
    {
      id: 3,
      nomor: '003/SM-08/2026',
      tanggal: '2026-08-03',
      pengirim: 'CV. Kreatif Mandiri',
      perihal: 'Penawaran Jasa Konsultasi',
      status: 'belum dibaca',
      ttd: false
    }
  ],
  archive: [
    {
      id: 4,
      nomor: '004/SM-07/2026',
      tanggal: '2026-07-28',
      pengirim: 'Bank BNI',
      perihal: 'Konfirmasi Rekening Perusahaan',
      status: 'sudah dibaca',
      ttd: true,
      archiveDate: '2026-08-01'
    }
  ]
};

// Simpan ke localStorage jika belum ada
if (!localStorage.getItem('mailData')) {
  localStorage.setItem('mailData', JSON.stringify(defaultMailData));
}