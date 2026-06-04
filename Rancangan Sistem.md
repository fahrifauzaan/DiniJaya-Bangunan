Berikut adalah rancangan detail per fitur dari Sistem Manajemen Inventaris berbasis web untuk Toko Bangunan Dini Jaya. Rincian ini disusun agar tim pengembang (agent) Anda memiliki acuan arsitektur yang jelas untuk dibangun dan dikembangkan lebih lanjut:

**1. Modul Manajemen Inventaris & Pergudangan**

* **Konversi Satuan Ukur Dinamis (Unit of Measure/UOM):** Fitur krusial untuk mencegah kebingungan stok. Sistem harus mampu melacak konversi barang dari satuan pembelian grosir (misal: palet atau dus) menjadi satuan penjualan eceran (misal: sak, keping, atau liter) secara otomatis tanpa membuat entri produk ganda.


* **Manajemen Multi-Gudang:** Dasbor pelacakan ketersediaan stok fisik secara waktu nyata yang terdistribusi di area rak pajangan toko maupun di gudang penyimpanan terpisah.
* **Peringatan Ambang Batas (Low-Stock Alerts) & Backorder:** Algoritma yang memberikan notifikasi otomatis ketika barang *fast-moving* menyentuh batas minimum. Fitur ini juga mencakup manajemen pemesanan *indent* (backorder) di mana pesanan pelanggan dapat langsung dikonsolidasikan dengan Pesanan Pembelian (PO) ke pemasok.
* **Penghitungan Siklus (Cycle Counting):** Modul audit stok harian yang menginstruksikan penghitungan fisik secara parsial berdasarkan volume atau nilai barang, sehingga meminimalisir keharusan menutup toko sepenuhnya untuk *stock opname*.



**2. Modul Kasir Interaktif (Point of Sale / POS)**

* **Ketahanan Luring (Offline Auto-Sync):** Modul kasir harus memiliki kemampuan menyimpan data secara lokal pada memori perangkat jika koneksi internet terputus, dan secara otomatis melakukan sinkronisasi asinkron ke *server* awan saat jaringan kembali stabil.


* **Pembayaran Fleksibel & Terbagi (Split Payment):** Dukungan pemrosesan satu faktur transaksi menggunakan berbagai metode sekaligus (contoh: sebagian tunai, sebagian transfer, dan sisanya dicatat sebagai utang piutang).
* **Penetapan Harga Bertingkat (Multi-Price List):** Sistem yang secara otomatis membaca profil pelanggan dan mengaplikasikan matriks harga yang berbeda (seperti harga eceran standar, harga mandor, atau harga grosir kontraktor) pada satu SKU yang sama tanpa input manual dari kasir.



**3. Modul Akuntansi & Manajemen Piutang (Account Receivable)**

* **Otomatisasi Tagihan Termin & Batas Kredit:** Fitur untuk mencatat transaksi proyek kontraktor secara bertahap. Terdapat peringatan umur piutang (*aging report*) otomatis dan sistem blokir pesanan baru (*credit limit*) jika pelanggan memiliki tunggakan yang melampaui batas.


* **Entri Jurnal Otomatis (Auto-Journal):** Integrasi langsung antara bagian operasional dan keuangan. Setiap barang yang terjual, terkirim, atau diretur akan secara instan membentuk jurnal akuntansi dan memengaruhi Laporan Laba-Rugi tanpa perlu proses *double entry* manual.
* **Integrasi e-Faktur Pajak:** Kalkulasi Pajak Pertambahan Nilai (PPN) secara otomatis pada faktur yang telah disesuaikan dengan regulasi Direktorat Jenderal Pajak (DJP).



**4. Modul Distribusi & Manajemen Armada**

* **Sinkronisasi Surat Jalan (Delivery Order):** Penyelarasan otomatis antara Pesanan Penjualan (SO), faktur komersial, dan Surat Jalan untuk memastikan tidak ada selisih jumlah material yang dipesan dan yang dimuat ke truk.


* **Aplikasi Pengemudi & Bukti Kirim (Proof of Delivery):** Antarmuka sederhana bagi pengemudi armada untuk melihat rute pengiriman yang optimal. Setibanya di lokasi proyek, pengemudi dapat mengunggah foto material dan meminta tanda tangan digital penerima sebagai bukti serah terima sah yang langsung tersinkronisasi ke sistem pusat.



**5. Modul Customer Relationship Management (CRM) & Notifikasi**

* **Profil Interaksi Pelanggan:** Pangkalan data yang merekam seluruh riwayat transaksi, sisa piutang, serta produk yang paling sering dibeli oleh mitra kontraktor.


* **Otomatisasi WhatsApp API:** Modul ini bertugas menggantikan pekerjaan admin manual dengan mengirimkan notifikasi *real-time* kepada pelanggan, seperti pembaruan status pengiriman barang, pengiriman struk digital, hingga pesan pengingat halus saat tagihan utang termin mendekati tanggal jatuh tempo.



**6. Keamanan & Kontrol Hak Akses (Role-Based Access Control)**

* **Otorisasi Berbasis Peran:** Pembatasan visibilitas antarmuka yang sangat ketat. Misalnya, kasir tidak diberikan hak untuk melihat rasio harga modal/HPP, sedangkan pembatalan faktur (*void*) atau pengesahan retur barang wajib meminta persetujuan dan kata sandi digital dari tingkat manajer atau pemilik.
* **Log Aktivitas Transparan (Activity Logs):** Sistem wajib merekam seluruh rekam jejak pengguna—termasuk aktivitas edit data atau penghapusan—yang dilengkapi dengan penanda waktu (*timestamp*) spesifik untuk keperluan audit keamanan.