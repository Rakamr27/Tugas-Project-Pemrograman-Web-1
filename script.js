const root = document.documentElement;
const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Animasi muncul-saat-scroll aktif kalau pengguna tidak mematikan animasi
if (!prefersReduced) root.classList.add('js');

document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('.site-header');
    const progress = document.querySelector('.progress');
    const heroBg = document.querySelector('.hero-bg');
    const menuBtn = document.querySelector('.menu-btn');

    /* ---------- Halaman geser ke samping ---------- */
    const pagesEl = document.getElementById('pages');
    const pageEls = [...pagesEl.children];
    const pagerLinks = [...document.querySelectorAll('.pager a')];
    let pageIdx = -1;

    const goPage = (i, smooth = true) => {
        i = Math.max(0, Math.min(pageEls.length - 1, i));
        pagesEl.scrollTo({ left: i * pagesEl.clientWidth, behavior: prefersReduced || !smooth ? 'auto' : 'smooth' });
    };

    // header, garis progres, titik halaman, dan parallax mengikuti posisi geser
    let ticking = false;
    const onScroll = () => {
        const max = pagesEl.scrollWidth - pagesEl.clientWidth;
        progress.style.setProperty('--p', max > 0 ? (pagesEl.scrollLeft / max).toFixed(4) : 0);

        const idx = Math.round(pagesEl.scrollLeft / pagesEl.clientWidth);
        if (idx !== pageIdx) {
            pageIdx = idx;
            header.classList.toggle('scrolled', idx > 0);
            pagerLinks.forEach((a, k) => (k === idx ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
        }

        if (!prefersReduced && pagesEl.scrollLeft < innerWidth * 1.2) {
            heroBg.style.translate = `${(pagesEl.scrollLeft * 0.1).toFixed(1)}px 0`;
        }
        ticking = false;
    };
    pagesEl.addEventListener(
        'scroll',
        () => {
            if (!ticking) {
                requestAnimationFrame(onScroll);
                ticking = true;
            }
        },
        { passive: true },
    );
    addEventListener('resize', () => goPage(Math.max(pageIdx, 0), false));

    // semua tautan #halaman (menu, titik, tombol) berpindah halaman
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
        const target = pageEls.findIndex((p) => '#' + p.id === a.getAttribute('href'));
        if (target < 0 || a.hasAttribute('data-slide')) return;
        a.addEventListener('click', (e) => {
            e.preventDefault();
            setMenu(false);
            goPage(target);
        });
    });

    // roda mouse (gerak vertikal) -> pindah halaman, kecuali isi halaman masih bisa digulir
    let wheelLock = false;
    pagesEl.addEventListener(
        'wheel',
        (e) => {
            if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
            const page = pageEls[Math.max(pageIdx, 0)];
            const canUp = page.scrollTop > 0;
            const canDown = page.scrollTop + page.clientHeight < page.scrollHeight - 1;
            if ((e.deltaY > 0 && canDown) || (e.deltaY < 0 && canUp)) return;
            e.preventDefault();
            if (wheelLock || Math.abs(e.deltaY) < 8) return;
            wheelLock = true;
            goPage(pageIdx + (e.deltaY > 0 ? 1 : -1));
            setTimeout(() => (wheelLock = false), 750);
        },
        { passive: false },
    );

    // panah kiri/kanan di keyboard (kecuali saat mengisi form atau carousel difokus)
    addEventListener('keydown', (e) => {
        if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
        if (!document.getElementById('baca').hidden) return;
        if (e.target.closest && e.target.closest('input, textarea')) return;
        if (e.key === 'ArrowRight') goPage(pageIdx + 1);
        if (e.key === 'ArrowLeft') goPage(pageIdx - 1);
    });

    onScroll();

    /* ---------- Menu mobile ---------- */
    const setMenu = (open) => {
        header.classList.toggle('open', open);
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
    };
    menuBtn.addEventListener('click', () => setMenu(!header.classList.contains('open')));
    document.querySelectorAll('.main-nav a').forEach((a) => a.addEventListener('click', () => setMenu(false)));

    /* ---------- Muncul saat di-scroll ---------- */
    document.querySelectorAll('[data-stagger]').forEach((group) => {
        [...group.children].forEach((child, i) => {
            child.setAttribute('data-reveal', '');
            child.style.setProperty('--i', i);
        });
    });

    if (!prefersReduced) {
        const io = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('in');
                    io.unobserve(entry.target);
                });
            },
            { threshold: 0.15, rootMargin: '0px 0px -6% 0px' },
        );
        document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
    }

    /* ---------- Carousel jenis gitar ---------- */
    const track = document.querySelector('.carousel-track');
    const slides = [...track.children];
    const roll = document.querySelector('.count-roll');
    let current = 0;

    const setActive = (i) => {
        current = i;
        slides.forEach((s, k) => s.classList.toggle('is-active', k === i));
        roll.style.setProperty('--n', i);
    };

    const goTo = (i, smooth = true) => {
        i = (i + slides.length) % slides.length;
        track.scrollTo({ left: slides[i].offsetLeft, behavior: prefersReduced || !smooth ? 'auto' : 'smooth' });
        setActive(i);
    };

    // slide yang paling terlihat menjadi aktif (berlaku juga saat digeser jari)
    const slideObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) setActive(slides.indexOf(entry.target));
            });
        },
        { root: track, threshold: 0.6 },
    );
    slides.forEach((s) => slideObserver.observe(s));

    document.querySelectorAll('.arrow').forEach((btn) => {
        btn.addEventListener('click', () => goTo(current + Number(btn.dataset.dir)));
    });

    track.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            goTo(current + 1);
        }
        if (e.key === 'ArrowLeft') {
            e.preventDefault();
            goTo(current - 1);
        }
    });

    // tautan "Akustik / Listrik / Bass" langsung membuka slide yang sesuai
    document.querySelectorAll('[data-slide]').forEach((link) => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            setMenu(false);
            goTo(Number(link.dataset.slide));
            goPage(1);
        });
    });

    setActive(0);
    const fromHash = slides.findIndex((s) => '#' + s.id === location.hash);
    if (fromHash > -1) {
        goTo(fromHash, false);
        goPage(1, false);
    } else {
        const hashPage = pageEls.findIndex((p) => '#' + p.id === location.hash);
        if (hashPage > 0) goPage(hashPage, false);
    }

    // log sederhana saat link sumber diklik (link tetap terbuka normal)
    document.querySelectorAll('.text-link').forEach((link) => {
        link.addEventListener('click', function () {
            console.log('Mengarahkan ke referensi: ' + this.href);
        });
    });

    /* ---------- Gelombang senar di hero ---------- */
    const canvas = document.querySelector('.waves');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        let w = 0,
            h = 0,
            t = 0,
            raf = null;

        const draw = () => {
            ctx.clearRect(0, 0, w, h);
            const base = h * 0.7;
            const small = w < 700 ? 0.6 : 1;
            for (let i = 0; i < 6; i++) {
                const amp = (10 + i * 5) * small;
                const k = 1.2 + i * 0.35;
                const speed = 0.6 + i * 0.12;
                ctx.beginPath();
                for (let x = 0; x <= w; x += 6) {
                    // ujung gelombang terkunci seperti senar yang dijepit
                    const env = Math.sin((Math.PI * x) / w);
                    const y =
                        base + (i - 2.5) * 12 * small + Math.sin((x / w) * Math.PI * 2 * k + t * speed + i) * amp * env;
                    if (x === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.strokeStyle = `rgba(199, 154, 75, ${0.55 - i * 0.065})`;
                ctx.lineWidth = 1;
                ctx.stroke();
            }
        };

        const resize = () => {
            const dpr = Math.min(devicePixelRatio || 1, 2);
            w = canvas.clientWidth;
            h = canvas.clientHeight;
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            draw();
        };

        const loop = (ts) => {
            t = ts / 1000;
            draw();
            raf = requestAnimationFrame(loop);
        };

        addEventListener('resize', resize);
        resize();

        if (!prefersReduced) {
            // animasi hanya jalan saat hero terlihat
            new IntersectionObserver(([entry]) => {
                if (entry.isIntersecting && !raf) raf = requestAnimationFrame(loop);
                else if (!entry.isIntersecting && raf) {
                    cancelAnimationFrame(raf);
                    raf = null;
                }
            }).observe(canvas);
        }
    }

    /* ---------- Tombol tanya melayang ---------- */
    const fab = document.querySelector('.fab');
    if (fab) {
        if (!prefersReduced) {
            setTimeout(() => fab.classList.add('show-bubble'), 4500);
            setTimeout(() => fab.classList.remove('show-bubble'), 10500);
        }
        // sembunyi saat form kontak sudah terlihat
        new IntersectionObserver(
            ([entry]) => {
                fab.classList.toggle('hidden', entry.isIntersecting);
            },
            { threshold: 0.25 },
        ).observe(document.getElementById('kontak'));
    }

    /* ---------- Form kontak ---------- */
    const form = document.getElementById('contactForm');
    const status = document.getElementById('formStatus');
    const submitBtn = form.querySelector('button');
    const submitText = submitBtn.querySelector('.btn-text');

    form.addEventListener('submit', function (e) {
        e.preventDefault();

        const nama = document.getElementById('nama').value.trim();
        const pesan = document.getElementById('pesan').value.trim();

        status.className = '';
        void status.offsetWidth; // restart animasi status

        if (nama === '' || pesan === '') {
            status.className = 'error';
            status.textContent = 'Nama dan pesan wajib diisi.';
            return;
        }

        status.className = 'ok';
        status.textContent = 'Pesan dari ' + nama + ' berhasil dikirim.';
        form.reset();

        // tombol berubah jadi centang sebentar
        submitBtn.classList.remove('sent');
        void submitBtn.offsetWidth;
        submitBtn.classList.add('sent');
        submitText.textContent = 'Terkirim';
        setTimeout(() => {
            submitBtn.classList.remove('sent');
            submitText.textContent = 'Kirim pesan';
        }, 2600);
    });

    /* ============================================================
       HALAMAN PENJELASAN (satu file dengan halaman utama)
       Dibuka lewat tautan #penjelasan-akustik / -listrik / -bass.
       Mau ubah teks penjelasan? Edit objek DATA di bawah ini.
       ============================================================ */
    const DATA = {
        akustik: {
            nama: 'Gitar akustik',
            jenis: 'Akustik tradisional',
            judul: 'Mengenal gitar akustik',
            foto: 'image/akustik.jpg',
            alt: 'Gitar akustik dimainkan di depan mikrofon studio',
            sekilas: 'Gitar akustik menghasilkan suara tanpa listrik. Getaran senar diteruskan ke papan atas dan diperkuat oleh rongga di dalam badannya, sehingga suaranya hangat, alami, dan bisa terdengar di ruangan kecil tanpa amplifier.',
            harga: 'Rp 1.500.000 – Rp 15.000.000',
            level: 'Ramah untuk pemula',
            sejarah: [
                ['Zaman kuno', 'Alat musik petik berleher sudah ada di banyak peradaban. Oud dan lute sering disebut sebagai leluhur gitar.'],
                ['Abad ke-15 sampai 16', 'Di Spanyol muncul vihuela dan gitar awal yang berukuran lebih kecil dengan senar berpasangan.'],
                ['Abad ke-19', 'Pembuat gitar Antonio de Torres merancang badan yang lebih besar dengan susunan penguat di dalamnya. Bentuk ini menjadi dasar gitar klasik modern.'],
                ['Awal abad ke-20', 'Gitar bersenar baja populer di Amerika, dipelopori pabrik seperti Martin, dan menjadi andalan musik folk dan country.']
            ],
            bagian: [
                ['Kepala dan tuner', 'Tempat pasak penala untuk mengencangkan atau mengendurkan senar sampai nadanya pas.'],
                ['Leher dan fret', 'Jari menekan senar di antara fret untuk menghasilkan nada yang berbeda.'],
                ['Badan dan lubang suara', 'Rongga kayu yang memperkuat getaran senar menjadi suara yang bulat.'],
                ['Bridge dan saddle', 'Meneruskan getaran senar ke papan atas badan gitar.']
            ],
            cocok: ['Iringan vokal', 'Pop akustik', 'Folk', 'Country', 'Fingerstyle', 'Latihan santai'],
            tips: [
                'Senar nilon lebih lembut di jari, cocok untuk yang baru mulai.',
                'Pilih gitar dengan jarak senar ke leher (action) yang rendah supaya tidak cepat pegal.',
                'Pilih ukuran badan yang nyaman di pelukan, terutama untuk tubuh yang lebih kecil.'
            ]
        },
        listrik: {
            nama: 'Gitar listrik',
            jenis: 'Instrumen elektrik',
            judul: 'Mengenal gitar listrik',
            foto: 'image/listrik.jpg',
            alt: 'Gitar listrik dimainkan di atas panggung berkabut',
            sekilas: 'Pada gitar listrik, getaran senar ditangkap oleh pickup dan diubah menjadi sinyal listrik, lalu diperkeras amplifier. Badannya padat, jadi warna suara lebih banyak dibentuk oleh pickup, amplifier, dan efek.',
            harga: 'Rp 2.500.000 – Rp 35.000.000',
            level: 'Menengah ke profesional',
            sejarah: [
                ['Tahun 1930-an', 'Band besar yang semakin ramai membuat gitar akustik sulit terdengar. Gitar dengan pickup mulai dibuat untuk menjawab kebutuhan volume.'],
                ['Tahun 1950-an', 'Model seperti Fender Telecaster, Gibson Les Paul, dan Fender Stratocaster hadir dan menetapkan bentuk gitar listrik yang kita kenal sekarang.'],
                ['Tahun 1960-an dan seterusnya', 'Rock, blues, dan metal memperluas peran gitar listrik. Pedal efek seperti distorsi, delay, dan reverb menjadi bagian dari suaranya.']
            ],
            bagian: [
                ['Pickup', 'Magnet dan kumparan kawat yang menangkap getaran senar. Single-coil terdengar jernih, humbucker terdengar lebih tebal.'],
                ['Kontrol suara', 'Tombol volume, tone, dan saklar pemilih pickup untuk mengubah karakter suara.'],
                ['Badan padat', 'Kayu tanpa rongga besar sehingga senar bisa bergetar lama dan tidak mudah berdengung.'],
                ['Jack output', 'Colokan kabel yang menyalurkan sinyal ke amplifier atau perangkat rekaman.']
            ],
            cocok: ['Rock', 'Blues', 'Jazz', 'Metal', 'Pop', 'Solo gitar'],
            tips: [
                'Siapkan amplifier dan kabel, karena tanpa itu suaranya sangat kecil.',
                'Senar yang lebih tipis membuat bermain lebih ringan, tapi butuh kontrol jari yang baik.',
                'Amplifier latihan berukuran kecil dengan colokan headphone cukup untuk belajar di rumah.'
            ]
        },
        bass: {
            nama: 'Gitar bass',
            jenis: 'Fondasi ritme',
            judul: 'Mengenal bass modern',
            foto: 'image/bass.jpg',
            alt: 'Gitar bass dimainkan',
            sekilas: 'Gitar bass memainkan nada-nada rendah yang menjembatani drum dan instrumen melodi. Perannya jarang mencolok, tetapi tanpa bass, sebuah lagu terasa kosong dan kehilangan pijakan.',
            harga: 'Rp 2.000.000 – Rp 25.000.000',
            level: 'Pemula hingga profesional',
            sejarah: [
                ['Sebelum bass listrik', 'Di band, nada rendah dimainkan oleh kontrabas yang besar, berat, dan sulit terdengar saat band semakin keras.'],
                ['Tahun 1930-an', 'Beberapa pembuat alat musik mulai mencoba bass berpickup yang bisa dipegang seperti gitar.'],
                ['Tahun 1951', 'Leo Fender memperkenalkan Precision Bass yang berfret, mudah dibawa, dan nadanya lebih mudah diatur.'],
                ['Tahun 1960', 'Jazz Bass hadir dengan leher lebih ramping dan suara yang lebih terang.']
            ],
            bagian: [
                ['Senar tebal', 'Umumnya empat senar bernada E, A, D, G. Ada juga bass lima dan enam senar untuk nada yang lebih rendah atau lebih tinggi.'],
                ['Leher panjang', 'Lebih panjang dari gitar sehingga senar tebalnya bisa bergetar dengan nada rendah.'],
                ['Pickup lebar', 'Menangkap getaran senar tebal dan menghasilkan nada yang dalam.'],
                ['Amplifier bass', 'Speaker yang dibuat khusus untuk nada rendah supaya suara tetap padat dan tidak pecah.']
            ],
            cocok: ['Rock', 'Pop', 'Funk', 'Jazz', 'Reggae', 'Band apa saja'],
            tips: [
                'Mulai dari bass empat senar karena pola dasarnya lebih mudah dipelajari.',
                'Latih ketepatan ritme dan timing lebih dulu sebelum mengejar teknik rumit.',
                'Gunakan amplifier bass, jangan amplifier gitar kecil, agar speaker tidak cepat rusak.'
            ]
        }
    };

    const URUTAN = ['akustik', 'listrik', 'bass'];
    const baca = document.getElementById('baca');
    const isi = document.getElementById('isi');
    const kembali = document.getElementById('kembali');
    const brandBaca = document.getElementById('baca-brand');
    const judulAwal = document.title;
    let kunciAktif = 'akustik';

    const tampilBaca = (kunci) => {
        kunciAktif = kunci;
        const g = DATA[kunci];
        const i = URUTAN.indexOf(kunci);
        const kiri = URUTAN[(i + URUTAN.length - 1) % URUTAN.length];
        const kanan = URUTAN[(i + 1) % URUTAN.length];

        const tab = URUTAN.map(
            (k) => `<a href="#penjelasan-${k}"${k === kunci ? ' aria-current="page"' : ''}>${DATA[k].nama.replace('Gitar ', '')}</a>`,
        ).join('');
        const waktu = g.sejarah.map(([t, s]) => `<li><strong>${t}</strong><p>${s}</p></li>`).join('');
        const bagian = g.bagian.map(([t, s]) => `<div><h3>${t}</h3><p>${s}</p></div>`).join('');
        const cocok = g.cocok.map((c) => `<li>${c}</li>`).join('');
        const tips = g.tips.map((t) => `<li>${t}</li>`).join('');

        isi.innerHTML = `
            <nav class="baca-tab" aria-label="Pilih gitar">${tab}</nav>
            <article>
                <div class="baca-hero">
                    <div>
                        <p class="pill">${g.jenis}</p>
                        <h1>${g.judul}</h1>
                        <p class="lede">${g.sekilas}</p>
                        <dl class="baca-fakta">
                            <div><dt>Kisaran harga</dt><dd>${g.harga}</dd></div>
                            <div><dt>Tingkat kesulitan</dt><dd>${g.level}</dd></div>
                        </dl>
                    </div>
                    <div class="baca-foto"><img src="${g.foto}" alt="${g.alt}"></div>
                </div>
                <section class="baca-bagian"><h2>Sejarah singkat</h2><ol class="waktu">${waktu}</ol></section>
                <section class="baca-bagian"><h2>Bagian utama</h2><div class="kisi">${bagian}</div></section>
                <section class="baca-bagian"><h2>Cocok untuk</h2><ul class="cocok">${cocok}</ul></section>
                <section class="baca-bagian"><h2>Tips untuk pemula</h2><ul class="tips">${tips}</ul></section>
                <nav class="baca-lain" aria-label="Gitar lainnya">
                    <a href="#penjelasan-${kiri}"><small>Sebelumnya</small><strong>${DATA[kiri].nama}</strong></a>
                    <a href="#penjelasan-${kanan}"><small>Berikutnya</small><strong>${DATA[kanan].nama}</strong></a>
                </nav>
            </article>`;

        document.title = g.judul + ' · Eksplorasi Gitar';
        baca.hidden = false;
        baca.scrollTop = 0;
        baca.focus({ preventScroll: true });
    };

    const tutupBaca = () => {
        baca.hidden = true;
        document.title = judulAwal;
    };

    // buka / tutup mengikuti alamat (#penjelasan-...), termasuk tombol Back browser
    const cekHash = () => {
        const m = location.hash.match(/^#penjelasan-(akustik|listrik|bass)$/);
        if (m) tampilBaca(m[1]);
        else if (!baca.hidden) tutupBaca();
    };
    addEventListener('hashchange', cekHash);

    // tombol Kembali: tutup penjelasan, lalu tampilkan gitar yang tadi dibaca
    const keluar = (halaman) => {
        const idx = URUTAN.indexOf(kunciAktif);
        tutupBaca();
        history.replaceState(null, '', location.pathname + location.search);
        if (halaman === 'gitar') {
            goTo(idx, false);
            goPage(1, false);
        }
    };
    kembali.addEventListener('click', (e) => {
        e.preventDefault();
        keluar('gitar');
    });
    brandBaca.addEventListener('click', () => keluar('beranda'));
    addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !baca.hidden) keluar('gitar');
    });

    cekHash();

});
