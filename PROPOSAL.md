# BISA (BUSINESS INTELLIGENCE & SMART AUTOMATION): PLATFORM ORKESTRASI MULTI-AGEN AI ADAPTIF UNTUK OTOMASI PROSES BISNIS UMKM BERBASIS HUMAN-IN-THE-LOOP
RUSTMAGEDDON 
![image](https://cdn-mineru.openxlab.org.cn/result/2026-12-31/7c5b0959-2dd0-4030-b070-c70a2c393859/f7fa384aabebdd7584f313e2311a9739a17bdd37b1c4b10ee8e7ce0b8f613a48.jpg)

TECH LEAGUE 
Proposal ini ditulis oleh: 
Muhammad Agus Priyanto Muhammad Zhiya Ulhaq Afridho Nur Zaki Akhmad Fauzan 
UNIVERSITAS AMIKOM PURWOKERTO PURWOKERTO 2026 
## A. Latar Belakang Masalah
Perkembangan kecerdasan buatan (Artificial Intelligence) di sektor ekonomi digital telah bergeser dari model bahasa generatif untuk tugas tunggal menuju sistem otonom yang mampu melakukan penalaran multilangkah, perencanaan, pengelolaan memori, serta eksekusi aksi di lingkungan nyata [1], [2]. Namun, mayoritas solusi AI bisnis saat ini masih mengandalkan Large Language Models (LLM) konvensional yang bekerja secara reaktif (prompt-driven) tanpa memori persisten maupun kemampuan memicu aksi sistem secara mandiri [2]. Model generatif tersebut bekerja secara statistik tanpa pemahaman konteks operasional ("agency without intelligence"), sehingga rentan mengalami halusinasi saat menghadapi kondisi di luar data latihnya [3], [4]. Akibatnya, chatbot tanya-jawab biasa tidak memadai untuk alur kerja bisnis yang menuntut kueri data real-time dan integrasi API [5]. 
Kesenjangan ini berdampak langsung pada pelaku Usaha Mikro, Kecil, dan Menengah (UMKM / SMMEs) yang memiliki keterbatasan sumber daya teknis tetapi harus mengelola inventaris, layanan pelanggan, rekonsiliasi keuangan, deteksi anomali transaksi, hingga pengujian sistem secara bersamaan [6], [7]. Penelitian menunjukkan bahwa kerangka Agentic AI berbasis multi-agen mampu menekan waktu adaptasi sekaligus meningkatkan akurasi (F1-score) dibandingkan otomatisasi tradisional maupun AutoML konvensional [8]. Meski demikian, adopsinya di tingkat UMKM masih terhambat oleh biaya, keterbatasan keahlian teknis, infrastruktur, dan minimnya panduan implementasi yang terjangkau [7]. 
Di sisi lain, pemberian otonomi penuh tanpa pengawasan manusia berisiko memicu kegagalan koordinasi dan perambatan kesalahan antar-agen (inter-agent error cascades) [1], [2]. Tercatat hampir 78% organisasi melaporkan kendala keamanan dan privasi data saat menerapkan sistem agentic AI, disertai celah akuntabilitas ketika alasan di balik keputusan agen sulit dijelaskan [1], [9]. Oleh karena itu, proposal ini membatasi ruang lingkup pada pengembangan platform orkestrasi alur kerja bisnis dan rekayasa data UMKM yang memadukan siklus otonomi agen dengan penalaran transparan (explainable) dan gerbang persetujuan Human-in-the-Loop sebelum aksi eksternal dieksekusi secara permanen. 
1 

## B. Solusi yang Ditawarkan
## 1. Bentuk Produk
BISA (Business Intelligence & Smart Automation) adalah ekosistem perangkat lunak terpadu bagi UMKM yang terdiri atas Aplikasi Desktop dan Web Dashboard. Aplikasi desktop dirancang untuk membaca serta memproses berkas dan basis data lokal UMKM (seperti data kasir/POS, pembukuan, dan stok) secara langsung dan terpadu, sedangkan Web Dashboard berfungsi untuk autentikasi pengguna (login), pemantauan penggunaan (usage monitoring), dan pengawasan terpusat. Kedua antarmuka ini mengorkestrasi tim agen AI spesialis melalui siklus tertutup persepsi (Perceive), penalaran (Reason), tindakan (Act), dan pembelajaran (Learn), serta terhubung dengan basis data, sistem kasir/ERP, dan API eksternal bisnis [2], [6]. 
## 2. Fitur Utama
a. Dekomposisi Tugas Berbasis Tujuan (Goal-Driven Task Decomposition) 
Pengguna cukup memberikan instruksi bisnis tingkat tinggi dalam bahasa alami, dan agen perencana akan memecahnya menjadi sub-tugas terstruktur secara otonom [1], [6]. 
b. Eksekusi Terprogram & Pemilihan Alat (Autonomous Tool Calling) 
Melalui aplikasi desktop, agen secara mandiri membaca berkas maupun basis data lokal secara terpadu serta memanggil alat eksternal mulai dari kueri basis data dinamis, pengiriman notifikasi via API, hingga pembentukan skenario uji perangkat lunak otomatis (Behavior-Driven Development) [5], [6]. 
c. Alur Data Cerdas & Deteksi Anomali (Interpretable Data Pipeline) 
Agen memantau aliran data transaksi untuk mendeteksi indikasi penipuan (fraud) atau anomali menggunakan penalaran neuro-symbolic yang menghasilkan penjelasan dapat dibaca manusia [8]. 
2 

d. Manajemen Memori Terdistribusi & RAG (MemIndex & Knowledge Grounding) 
Menggunakan memori jangka pendek dan jangka panjang berbasis graf terindeks untuk menjaga konteks lintas agen secara efisien sekaligus mengikat jawaban pada data bisnis melalui Retrieval-Augmented Generation (RAG) guna menekan halusinasi [2], [10]. 
## e. Gerbang Persetujuan Human-in-the-Loop dan Log Audit
Sebelum aksi berisiko dieksekusi, agen berhenti dan menampilkan kartu persetujuan berisi jejak penalaran (reasoning trace) dan referensi data agar manusia dapat memvalidasi, merevisi, atau menolak keputusan [2], [9]. 
## 3. Keunggulan Dibanding Solusi Eksisting

Tabel 1 Perbandingan Karakteristik Chatbot Konvensional, AI Agent, dan BISA

<table><tr><td>Dimensi</td><td>Chatbot / GenAI Konvensional</td><td>AI Agent Tunggal</td><td>Platform BISA (Agentic AI)</td></tr><tr><td>Mekanisme Kerja</td><td>Reaktif (Prompt-to-Text) tanpa memori persisten.</td><td>Eksekusi tugas sempit menggunakan satu alat.</td><td>Orkestrasi multi-agen berbasis tujuan yang mengoordinasikan berbagai tahapan alur kerja (Goal-Oriented Orchestration) [2]</td></tr><tr><td>Akses Data &amp; Aksi</td><td>Terisolasi dari basis data dan API real-time.</td><td>Akses API terbatas pada tugas tertentu.</td><td>Terintegrasi dengan basis data, cloud, dan API pihak ketiga serta mendukung refleksi antar-agen [9]</td></tr><tr><td>Keamanan &amp; Kendali</td><td>Rawan halusinasi tanpa verifikasi fakta [4]</td><td>Pengawasan dan kontrol masih terbatas.</td><td>Dilengkapi policy layers, kontrol akses berbasis peran, audit trail, dan mekanisme Human-in-the-Loop [1], [2]</td></tr></table>
3 
## 4. Pembagian Peran Agen AI dan Kendali Manusia (Human-in-the-Loop)
## a. Peran Agen AI
Menjalankan persepsi aliran data (Perceive), dekomposisi subtugas dan penyusunan strategi (Reason & Plan), kueri basis data serta penyiapan draf panggilan API (Act tahap persiapan), verifikasi silang antar-agen (self-critique), dan penyesuaian strategi dari umpan balik (Learn) [1], [2]. 
## b. Peran Manusia (Human-in-the-Loop)
Menetapkan tujuan bisnis utama, mengonfigurasi batasan aturan pada policy layers, serta bertindak sebagai pengambil keputusan akhir di approval gate sebelum aksi kritis (seperti pengiriman tagihan massal, pemblokiran transaksi, atau perubahan data produksi) dijalankan secara permanen [2], [9]. 
## 5. Pemantauan Usage, Gerbang Persetujuan Human-in-the-Loop, dan Log Audit
Melalui Web Dashboard, pengguna dapat memantau kuota penggunaan agen (usage monitoring) secara real-time. Sebelum aksi berisiko dieksekusi, agen berhenti dan menampilkan kartu persetujuan berisi jejak penalaran (reasoning trace) dan referensi data agar manusia dapat memvalidasi, merevisi, atau menolak keputusan. 
4 
## 6. Rancangan Teknis
## 1. Arsitektur Sistem
![image](https://cdn-mineru.openxlab.org.cn/result/2026-12-31/7c5b0959-2dd0-4030-b070-c70a2c393859/b703cd91dd2e81dbfdfd6ab72b972f5f79a5f00030c80dc001d7bd4bac602667.jpg)


Gambar 1 Diagram Arsitektur Sistem

## a. Frontend (Users Web Dashboard & Desktop App)
Lapisan antarmuka pengguna berbasis kontrol akses peran (RBAC) yang terbagi menjadi dua klien terpadu: Web Dashboard untuk proses login, pengelolaan kebijakan, serta pemantauan penggunaan (usage monitoring), dan Aplikasi Desktop yang bertugas membaca serta menyinkronkan data lokal UMKM secara langsung. Keduanya terhubung ke backend melalui jalur REST API / WebSocket. 
## b. Backend & Governance (API Orchestrator)
Lapisan penghubung antara antarmuka pengguna dan inti agen AI yang bertugas memvalidasi hak akses, menegakkan aturan pada policy layers, serta mencatat jejak audit (audit & provenance). 
## c. Agentic AI Core (Orchestrated Multi Agent)
Inti kecerdasan sistem yang mengoordinasikan tiga komponen kolaboratif: Orchestrator & Planner Agent (pemecah dan pengatur alur tugas), Memory & RAG (penyimpan konteks aktif, histori bisnis, dan data terverifikasi untuk mencegah halusinasi), serta Specialist Agents (agen eksekutor untuk analitik data/anomali, operasional bisnis, dan pengujian yang melakukan verifikasi silang). 
5 

## d. External Ecosystem (Tools, Data, APIs)
Lapisan sumber daya yang mencakup berkas maupun basis data lokal (diakses secara terpadu melalui aplikasi desktop), basis data internal, API perpesanan/pembayaran, dan lingkungan pengujian staging yang dipanggil secara terprogram oleh Specialist Agents. 
## 2. Alur Kerja Pengguna dan Interaksi Agen (User & Agent Workflow)
Interaksi antara pengguna dan agen berjalan melalui tahapan berikut: 
a. Autentikasi & Pengaturan Kebijakan: Pengguna melakukan login melalui Web Dashboard maupun Aplikasi Desktop berbasis kontrol akses peran (RBAC), menghubungkan sumber data lokal pada aplikasi desktop, serta menetapkan batasan aturan bisnis dan memantau kuota penggunaan (usage). 
b. Input Tujuan: Pengguna mengirimkan instruksi tujuan berbahasa alami ke Backend & Governance melalui REST API / WebSocket. 
c. Validasi & Delegasi: Backend & Governance memvalidasi hak akses serta kepatuhan terhadap policy layers, lalu meneruskan tugas ke Agentic AI Core. 
d. Perencanaan & Pemanggilan Alat Persiapan: Orchestrator & Planner Agent menarik konteks dari Memory & RAG, memecah instruksi menjadi sub-tugas, dan menugaskannya ke Specialist Agents untuk melakukan verifikasi silang serta menyiapkan draf aksi pada External Ecosystem. 
e. Gerbang Persetujuan (Human-in-the-Loop): Sebelum aksi berisiko dijalankan secara permanen, Frontend (Users) menampilkan kartu persetujuan berisi jejak penalaran (reasoning trace) agar pengguna dapat memilih Setujui, Revisi, atau Tolak. 
6 

f. Eksekusi Final, Audit, & Pembelajaran: Setelah disetujui, Specialist Agents mengeksekusi panggilan terprogram ke External Ecosystem, Backend & Governance mencatat jejak audit, dan hasil eksekusi disimpan kembali ke Memory & RAG sebagai umpan balik pembelajaran siklus berikutnya. 
## 3. Spesifikasi Integrasi AI
## a. Kerangka Orkestrasi & Penalaran
Lapisan Agentic AI Core mengoordinasikan Orchestrator & Planner Agent, Memory & RAG, dan Specialist Agents untuk menjalankan siklus tertutup Perceive–Reason–Act–Learn. Inti penalaran LLM dipadukan dengan pendekatan neuro-symbolic pada alur data agar analisis bersifat transparan dan mudah dipahami (interpretable), serta didukung Retrieval-Augmented Generation (RAG) dan memori terdistribusi untuk menjaga konteks lintas agen dan menekan halusinasi. 
## b. Daftar Alat pada External Ecosystem
1) Database Query Tool: Melakukan kueri basis data secara dinamis dan terparameter untuk data transaksi, inventaris, serta faktur UMKM. 
2) Interpretable Anomaly Pipeline Tool: Memantau aliran data transaksi guna mendeteksi anomali atau indikasi penipuan (fraud) beserta alasan penalaran yang dapat dibaca manusia. 
3) Messaging / Notification API: Mengirimkan notifikasi atau pengingat tagihan ke pelanggan setelah divalidasi oleh manusia pada approval gate. 
4) Automated BDD Test Runner: Membentuk dan mengeksekusi skenario uji perangkat lunak otomatis (Behavior-Driven Development) berdasarkan instruksi bahasa alami. 
7 
## 4. Tech Stack dan Dependency Utama
a. Frontend 
b. Backend 
c. Agentic AI 
d. External Ecosystem 
## D. Rencana Pengerjaan
1. Pembagian Peran Teknis Tim Muhammad Agus Priyanto : UI/UX and Frontend Developer Muhammad Zhiya Ulhaq : Backend Developer Afridho Nur Zaki : Frontend Developer Desktop App Akhmad Fauzan : Fullstack & Ai Developer 
2. Jadwal dan Tahapan Pengembangan 

Tabel 2 Jadwal dan Tahapan Pengembangan

<table><tr><td rowspan="2">Tahap</td><td colspan="4">Minggu</td></tr><tr><td>1</td><td>2</td><td>3</td><td>4</td></tr><tr><td>Perancangan &amp; Fondasi</td><td>√</td><td></td><td></td><td></td></tr><tr><td>Pengembangan Agentic AI Core</td><td></td><td>√</td><td></td><td></td></tr><tr><td>Antarmuka &amp; Human-in-the-Loop</td><td></td><td></td><td>√</td><td></td></tr><tr><td>Pengujian &amp; Finalisasi</td><td></td><td></td><td></td><td>√</td></tr></table>
Tabel 2 di atas memetakan jadwal pengerjaan pengembangan perangkat lunak selama empat minggu secara berurutan: 
a. Minggu 1 (Perancangan & Fondasi): Difokuskan pada perancangan skema basis data, penyiapan lapisan Backend & Governance (autentikasi RBAC dan policy layers), serta konfigurasi awal konektor ke External Ecosystem. 
b. Minggu 2 (Pengembangan Agentic AI Core): Berfokus pada implementasi Orchestrator & Planner Agent, modul Memory & RAG, serta integrasi Specialist Agents dengan alat eksternal (tool calling). 
c. Minggu 3 (Antarmuka & Human-in-the-Loop): Pembangunan antarmuka Frontend (Users) untuk input tujuan, pemantauan progres, dan kartu persetujuan Human-in-the-Loop yang terhubung secara real-time melalui WebSocket. 
8 

d. Minggu 4 (Pengujian & Finalisasi): Pengujian alur kerja end-to-end (termasuk pengujian otomatis BDD), evaluasi kepatuhan gerbang persetujuan, perbaikan bug, serta penyusunan dokumentasi akhir. 
## E. Dampak dan Keberlanjutan
## 1. Tolok Ukur Keberhasilan Terukur
a. Efisiensi Operasional: Berkurangnya waktu penyelesaian tugas administratif dan teknis berulang pada UMKM dibandingkan pengerjaan manual. 
b. Ketepatan Eksekusi & Pemilihan Alat: Tingginya akurasi pemilihan alat (tool selection) oleh Specialist Agents serta ketepatan deteksi anomali transaksi yang disertai penjelasan (interpretable). 
c. Kepatuhan Kendali Manusia: 100% aksi eksternal berisiko tinggi (seperti pengiriman penagihan massal, pemblokiran transaksi, atau perubahan data produksi) tertahan di gerbang persetujuan Humanin-the-Loop dan tercatat pada audit trail sebelum dieksekusi permanen. 
## 2. Potensi Implementasi Nyata & Rencana Pengembangan Pasca-Kompetisi
BISA berpotensi langsung diadopsi oleh pelaku UMKM ritel, jasa, maupun tim IT berskala kecil karena terhubung langsung dengan basis data, sistem kasir/ERP, dan API eksternal yang sudah digunakan seharihari. Setelah kompetisi selesai, pengembangan sistem akan difokuskan pada: 
a. Perluasan Konektor Ekosistem: Menambahkan integrasi bawaan (plug-and-play) ke lebih banyak platform e-commerce, perangkat lunak akuntansi, dan payment gateway lokal. 
b. Adaptasi Pembelajaran Berkelanjutan: Memperkuat mekanisme umpan balik pada siklus Learn agar agen makin adaptif terhadap pola transaksi dan kebijakan unik setiap UMKM. 
9 
c. Optimasi Keamanan & Privasi Skala Produksi: Menerapkan kontrol enkripsi dan isolasi data yang lebih ketat guna menjaga kerahasiaan data bisnis lintas pelaku usaha. 
## F. Kesimpulan dan Saran
## 1. Kesimpulan
BISA (Business Intelligence & Smart Automation) menjawab keterbatasan chatbot konvensional yang bersifat reaktif dan rawan halusinasi dengan menghadirkan ekosistem terpadu Aplikasi Desktop dan Web Dashboard berbasis orkestrasi multi-agen dengan siklus Perceive–Reason–Act–Learn. Melalui kolaborasi Orchestrator & Planner Agent, Memory & RAG, serta Specialist Agents yang mampu membaca data lokal sekaligus terhubung ke ekosistem eksternal, platform ini mengotomatiskan proses bisnis dan teknis UMKM secara terprogram dan terpantau penggunaannya tanpa menghilangkan kendali penuh manusia pada Human-in-the-Loop Approval Gate. 
## 2. Saran
Untuk pengembangan lanjutan setelah sistem ini dibangun, disarankan beberapa penyempurnaan berikut: 
a. Menerapkan mekanisme caching rencana tugas dan pengelolaan memori selektif untuk menekan latensi serta biaya komputasi. 
b. Memperketat validasi silang antar-agen (self-critique) dan aturan policy layers untuk meminimalkan risiko halusinasi. 
c. Melakukan pengujian skenario ekstrem secara berkala sebelum implementasi penuh di lingkungan produksi UMKM. 
10 
DAFTAR PUSTAKA 


[1] A. Bandi, B. Kongari, R. Naguru, S. Pasnoor, and S. V. Vilipala, “The Rise of Agentic AI: A Review of Definitions, Frameworks, Architectures, Applications, Evaluation Metrics, and Challenges,” Future Internet, vol. 17, no. 9, pp. 1–50, Sep. 2025, doi: 10.3390/fi17090404. 




[2] R. Sapkota, K. I. Roumeliotis, and M. Karkee, “AI Agents vs. Agentic AI: A Conceptual Taxonomy, Applications and Challenges,” Information Fusion, vol. 126, no. Part B, Feb. 2026, doi: 10.1016/j.inffus.2025.103599. 




[3] L. Floridi, “AI as Agency Without Intelligence: On ChatGPT, Large Language Models, and Other Generative Models,” Philos. Technol., vol. 36, no. 1, pp. 1–7, Mar. 2023, doi: 10.1007/s13347-023-00621-y. 




[4] A. T. Kalai, O. Nachum, S. S. Vempala, and E. Zhang, “Why Language Models Hallucinate,” arXiv:2509.04664, Sep. 2025. doi: 10.48550/arXiv.2509.04664. 




[5] L. Wang et al., “A survey on large language model based autonomous agents,” Front. Comput. Sci., vol. 18, no. 6, pp. 1–26, Mar. 2024, doi: 10.1007/s11704-024-40231-1. 




[6] S. S. Gill et al., “Agentic AI: Vision and challenges,” PLOS Complex Systems, vol. 3, no. 8, Aug. 2026, doi: 10.1371/journal.pcsy.0000120. 




[7] P. A. Olujimi, P. A. Owolawi, R. C. Mogase, and E. Van Wyk, “Agentic AI Frameworks in SMMEs: A Systematic Literature Review of Ecosystemic Interconnected Agents,” AI, vol. 6, no. 6, pp. 1–29, Jun. 2025, doi: 10.3390/ai6060123. 




[8] S. Peddisetti, “Agentic AI Meets Data Engineering: Toward Self-Directed, Interpretable, and Balanced Pipelines,” International Journal of Computer Mathematics and Ideas, vol. 17, no. 2, pp. 17313–17325, Jun. 2025, doi: 10.70153/IJCMI/2025.17202. 




[9] T. Raheem and G. Hossain, “Agentic AI Systems: Opportunities, Challenges, and Trustworthiness,” in 2025 IEEE International Conference on Electro Information Technology (eIT), Valparaiso: IEEE, May 2025, pp. 618–624. doi: 10.1109/EIT64391.2025.11103638. 




[10] A. Saleh et al., “MemIndex: Agentic Event-Based Distributed Memory Management for Multi-Agent Systems,” ACM Transactions on Autonomous and Adaptive Systems, Nov. 2025, doi: 10.1145/3774946. 


i 
## LAMPIRAN
ii
