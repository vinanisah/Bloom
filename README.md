# Bloom · Planner Harianku

Ekstrak ZIP dan buka **MULAI-DI-SINI.html** dari laptop. Panduan berbahasa Indonesia ini berisi skrip yang bisa langsung disalin dan formulir untuk mengunduh config.js. Untuk pemasangan pertama gunakan proyek Supabase baru khusus Bloom.

## Memperbarui Bloom yang sudah terpasang

Buat cadangan .bloom terlebih dulu. Simpan config.js yang sudah diisi dan pertahankan proyek Supabase serta akun yang sama. Ganti berkas web di repositori dengan isi paket baru, kecuali config.js. Jika kamu memakai versi Jadwal Otomatis atau Peta Kehidupan, tidak perlu menjalankan SQL lagi. Jangan unggah cadangan atau laporan pribadi ke GitHub.

- Momen penting terhubung ke kalender dan hitung mundur Study Hub. Sematkan satu acara ke beranda. Pilih tanggal, jam opsional, dan foto. Jadikan momen sesudah waktunya tiba.
- Ketuk angka di logo untuk memilih tahun. Pilih Hari ini untuk mengikuti tanggal wilayah dan pergantian tahun otomatis.
- Pengaturan → Roda warna & hiasan menyediakan kode HEX, kecerahan, mode terang atau gelap, serta 11 ornamen dan opsi polos.
- Ekspor laporan menyaring tanggal dan kategori ke PDF, XLSX, DOCX atau JSON biasa. File ini dapat dibaca tanpa sandi. Mimpi hanya disertakan jika dipilih dan dibuka. Gunakan file .bloom untuk pemulihan.
- Folder cadangan dapat menulis .bloom ke folder lokal, termasuk folder yang disinkronkan oleh Google Drive untuk desktop, jika browser mendukung dan izin diberikan. Selama Bloom aktif, salinan dibuat setelah data tersinkron. Browser mengingat folder dan kunci untuk penulisan di perangkat ini. Periksa status unggahan dan kuota folder secara berkala. Lihat panduan untuk pilihan sambungan Google Drive langsung.

## Pemasangan

1. Jalankan `supabase/setup.sql` di SQL Editor Supabase. Buat akun email pribadi di Authentication, konfirmasi email, dan nonaktifkan pendaftaran umum.
2. Isi `config.js` dengan **Project URL** dan **Publishable key** milikmu. Kolom Google Client ID opsional. Seluruh kode di GitHub Pages dapat dilihat pengunjung. Jangan pernah memasukkan service_role, secret key, sandi, token akses, file cadangan, atau data pribadi ke repo.
3. Unggah isi folder ini ke tingkat teratas repositori. Aktifkan GitHub Pages dari branch main dan folder /(root). Gunakan HTTPS. Kode siap tayang tanpa proses build di GitHub.
4. Buka tautan web, masuk menggunakan email dan sandi akun planner lalu buat sandi Bloom. Simpan kode pemulihan. Gunakan akun yang sama dari perangkat lain. Sesi login disimpan di memori tab dan perlu login ulang setelah refresh.
5. Bila ingin pindah dari Bloom lama, buat cadangan terenkripsi di situs lama. Gunakan **Pengaturan → Impor file .bloom** di versi baru. Lakukan pada akun kosong. Periksa data dan tunggu status **Tersinkron**. Surat yang belum jatuh tempo tidak ikut pindah. Teks tetap bisa dicadangkan tanpa foto bila ukuran total foto melebihi 36 MB.
6. Jika ingin menggunakan Google Drive, daftarkan OAuth Client ID web sesuai panduan. Pilih unggah manual atau cadangan otomatis di Pengaturan. Keduanya memakai izin drive.file. Cadangan otomatis bersifat opsional, per sesi dan hanya saat tab aktif. Masuk kembali setelah mengunci, memuat ulang, atau saat izin habis. Sandi cadangan tidak dapat dipulihkan.
7. Cadangan otomatis membuat file terpisah sesudah sinkronisasi jika ada perubahan, dengan jeda minimum dua menit per jenis file. File umum tidak memuat mimpi. Centang opsi mimpi lalu buka jurnal dan tunggu status berhasil untuk mendapat file dengan mimpi. Foto opsional hingga 36 MB. Surat tersegel tetap di asal. Cek ruang Drive dan simpan salinan lain secara berkala.

## Peta Kehidupan

Jika sudah memasang edisi Jadwal Otomatis, pertahankan config.js milikmu dan perbarui berkas web seperti biasa. Peta ini tidak memerlukan SQL baru.

Buka **Life Timeline**. Pilih Tahunan, Bulanan, Mingguan atau Harian lalu ketuk titik di jalur gunung. **Atur rentang** mendukung jangka panjang dengan maksimal 12 titik per halaman. Tekan satu titik untuk menulis cerita atau memilih satu kenangan lama. Bintang menandai pilihanmu. Centang menunjukkan saran otomatis dari kenangan favorit atau terbaru. Tanggal mendatang belum bisa diisi.

Pilihan di setiap skala tersimpan terpisah. Mengosongkan titik mempertahankan catatan di daftar. Mengedit cerita mengubah catatan asal. Catatan tanpa tanggal persis tetap tersimpan di Life Timeline. Cerita bertanggal lengkap juga muncul dalam Kalender Momen. Lihat panduan dalam MULAI-DI-SINI.html.

## Pembaruan jadwal NU Online

**Dari versi sebelum Jadwal Otomatis** — Unduh cadangan .bloom, pertahankan config.js, akun dan proyek Supabase yang sama. Buka SQL Editor, jalankan isi supabase/jadwal-nu.sql satu kali lalu perbarui berkas situs dan seluruh folder public. Muat ulang saat GitHub Pages siap. Untuk pemasangan awal, skrip lengkap di panduan sudah mencakup fungsi tersebut.

Di **Ibadah harian → Ubah lokasi**, pilih kota atau kabupaten lalu simpan. Zona waktu mengikuti wilayah. **Gunakan lokasiku** memeriksa sekali. **Ikuti lokasi di perangkat ini** memeriksa saat Bloom dibuka dan setiap 30 menit saat aktif. Lokasi memerlukan HTTPS dan izin browser. Peta perkiraan ada di public/batas-nu.json dan sumber di public/Sumber-wilayah.txt. Koordinat diproses di perangkat. Pilihan tetap tersinkron lewat akun.

Fungsi bloom_jadwal memerlukan sesi utama dan ekstensi http di skema extensions. Fungsi hanya meminta tabel bulanan dari https://jadwalsholat.nu.or.id/ untuk kode wilayah yang ada di daftar. Bloom memeriksa asal tabel, bulan, zona waktu, hari, jumlah baris dan urutan jam. Pembaruan butuh internet dan ketersediaan tabel NU. Tabel yang lolos disimpan terenkripsi per wilayah dan bulan di browser. Tabel bawaan Kota dan Kabupaten Semarang 2027 serta opsi impor pribadi tetap tersedia. Lihat **Tur singkat** di panduan untuk cara beralih dari impor dan mengatasi kendala.

Kalender mendukung 1900–2200. Kalender libur bawaan mencakup 2026–2027.

## File

- Berkas web siap unggah meliputi index.html, bloom.js, bloom.css, config.js, drive.html, drive.js, izin-drive.html, izin-drive.js, MULAI-DI-SINI.html, LICENSES.txt dan seluruh folder public. Pertahankan letak relatifnya.
- Kode sumber React dan TypeScript ada di app. Skrip SQL menyiapkan fungsi RPC terbatas pada akun terautentikasi dan akses foto berdasarkan pemilik. Berkas sumber, pengujian, dan SQL boleh disimpan lokal.
- Jika mengubah kode sumber, gunakan Node.js 24, lalu jalankan `npm ci`, `npm test` dan `npm run build`. Jika mengubah SQL, samakan pula salinan skrip di panduan HTML.
- Uji lokal memakai PostgreSQL PGlite dan tiruan layanan Auth serta Storage. Uji ini tidak melakukan koneksi ke akun Supabase atau Google yang sebenarnya.

## Catatan privasi

Entri, surat dan foto diproses menggunakan AES-GCM dengan kunci data yang dikelola di proyek Supabase. Nama bidang, sebagian tanggal dan metadata akses tetap terlihat di database. Administrator proyek memegang kendali atas data dan kunci. Batasi izin admin. Cadangan .bloom punya sandi sendiri dan tidak menyimpan sandi akun atau kode pemulihan. Hindari membagikan ekspor JSON karena isinya bisa dibaca tanpa sandi.

Jika memakai GitHub Pages di alamat yang sama dengan proyek lain, pastikan seluruh kode yang dijalankan di alamat tersebut tepercaya. Gunakan domain tersendiri bila memungkinkan. Aktifkan autentikasi dua faktor untuk akun pengelola layanan. Periksa status sinkronisasi sebelum menghapus data browser.

## Batas penghitungan

Angka sisa qada hanya mencerminkan utang yang kamu masukkan. +1 mengurangi utang salat yang sama dengan tanggal paling lambat tanggal pembayaran. Prioritas diurutkan lebih dulu, kemudian tanggal terlama. Jika tidak ada utang yang sesuai, +1 hanya menambah riwayat. Sinkronkan dulu jika mencatat pembayaran dari dua perangkat supaya kamu tidak mencatat satu pembayaran dua kali.
