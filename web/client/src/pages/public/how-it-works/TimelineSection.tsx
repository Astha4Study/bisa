import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  CircleCheck,
  Flag,
  NotebookPen,
  ShieldCheck,
  TrafficCone,
} from 'lucide-react';
import { useRef } from 'react';
import carImage from '@/assets/illustration/mobil-timeline-illustration.png';
import { grid } from '@/lib/grid';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const stages = [
  {
    label: 'Tahap 01 • Perceive',
    tone: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
    marker: 'bg-blue-600 text-white',
    icon: NotebookPen,
    title: 'Input Tujuan dalam Bahasa Sehari-hari',
    text: 'Pemilik usaha cukup mengetik instruksi alami seperti “Cek stok daging bakso untuk akhir pekan”. BISA langsung membaca konteks POS dan gudang.',
    note: 'Titik Masuk Perintah UMKM',
  },
  {
    label: 'Tahap 02 • Reason',
    tone: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    marker: 'bg-sky-500 text-white',
    icon: Brain,
    title: 'Analisis Data & Penyusunan Draf',
    text: 'Agen menghitung selisih stok, memfilter faktur jatuh tempo, dan menyiapkan draf pesan WhatsApp atau PO pemasok tanpa mengubah data asli.',
    note: 'Baca Database Lokal & Hitung',
  },
  {
    label: 'Tahap 03 • Approval Gate',
    tone: 'bg-amber-500/10 text-amber-800 dark:text-amber-300',
    marker: 'bg-amber-400 text-foreground',
    icon: ShieldCheck,
    title: 'Validasi Manusia Sebelum Aksi Nyata',
    text: 'Tidak ada pesan keluar atau perubahan stok otomatis tanpa klik Setujui dari Owner. Anda bebas merevisi nominal atau membatalkan draf kapan saja.',
    note: 'Gerbang Persetujuan Owner',
    gate: true,
  },
  {
    label: 'Tahap 04 • Act & Learn',
    tone: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    marker: 'bg-emerald-500 text-white',
    icon: CircleCheck,
    title: 'Eksekusi Terukur & Audit Log',
    text: 'Setelah disetujui, agen mengeksekusi tugas melalui konektor resmi dan menyimpan catatan waktu, aktor, serta hasil eksekusi secara permanen.',
    note: 'Eksekusi Resmi & Simpan Log',
  },
];

export default function TimelineSection() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia(ref);
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const q = gsap.utils.selector(ref);

        // angka hilang setelah dilewati mobil, muncul lagi saat scroll naik
        const car = q('[data-agent]')[0] as HTMLElement;
        const numbers = q('[data-pass]') as HTMLElement[];
        const passed = numbers.map(() => false);
        const hidePassed = () => {
          const carRect = car.getBoundingClientRect();
          const carY = carRect.top + carRect.height / 2;
          numbers.forEach((el, i) => {
            const rect = el.parentElement!.getBoundingClientRect();
            const isPassed = carY >= rect.top + rect.height / 2;
            if (isPassed === passed[i]) return;
            passed[i] = isPassed;
            gsap.to(el, {
              scale: isPassed ? 0 : 1,
              autoAlpha: isPassed ? 0 : 1,
              duration: 0.3,
              ease: isPassed ? 'back.in(2)' : 'back.out(2)',
              overwrite: true,
            });
          });
        };

        // jalan terisi dan agen bergerak mengikuti scroll
        gsap
          .timeline({
            defaults: { ease: 'none' },
            onUpdate: hidePassed,
            scrollTrigger: {
              trigger: q('[data-track]')[0],
              start: 'top 60%',
              end: 'bottom 60%',
              scrub: 0.6,
            },
          })
          .fromTo(q('[data-fill]'), { scaleY: 0 }, { scaleY: 1 }, 0)
          .fromTo(
            q('[data-agent]'),
            { top: '0%', yPercent: 0 },
            { top: '100%', yPercent: -100 },
            0,
          );

        q('[data-stage]').forEach((stage, i) => {
          const dir = i % 2 === 0 ? -1 : 1;
          gsap
            .timeline({
              scrollTrigger: { trigger: stage, start: 'top 75%', once: true },
            })
            .from(stage.querySelector('[data-marker]'), {
              scale: 0,
              rotation: -90,
              duration: 0.5,
              ease: 'back.out(2.5)',
            })
            .from(
              stage.querySelector('[data-card]'),
              { x: 56 * dir, autoAlpha: 0, duration: 0.7, ease: 'power3.out' },
              '-=0.2',
            )
            .from(
              stage.querySelector('[data-note]'),
              { x: -32 * dir, autoAlpha: 0, duration: 0.5, ease: 'power3.out' },
              '-=0.35',
            )
            .from(
              stage.querySelector('[data-icon]'),
              { scale: 0.4, rotation: -30, duration: 0.5, ease: 'back.out(3)' },
              '<',
            );
        });

        gsap.fromTo(
          q('[data-pulse]'),
          { scale: 1, autoAlpha: 0.8 },
          {
            scale: 1.8,
            autoAlpha: 0,
            duration: 1.4,
            repeat: -1,
            ease: 'power1.out',
          },
        );

        gsap.from(q('[data-finish]'), {
          scale: 0.6,
          autoAlpha: 0,
          duration: 0.6,
          ease: 'back.out(2)',
          scrollTrigger: {
            trigger: q('[data-finish]')[0],
            start: 'top 90%',
            once: true,
          },
        });
      });
    },
    { scope: ref },
  );

  return (
    <section
      ref={ref}
      style={grid}
      className="scroll-mt-16 overflow-hidden bg-background pb-16 lg:pb-20"
    >
      <div className="mx-auto max-w-6xl px-5 lg:px-6">
        <div className="relative py-4">
          <div className="relative z-10 mb-6 flex items-center pl-1 md:justify-center md:pl-0">
            <div className="inline-flex items-center gap-2 rounded-sm border-2 border-slate-900 bg-slate-900 px-3.5 py-1.5 font-label text-xs tracking-wider text-white shadow-[3px_3px_0_#0f172a]">
              <Flag
                className="size-4 shrink-0 text-amber-400"
                aria-hidden="true"
              />
              <span>Jalur Eksekusi Agen • Mulai</span>
            </div>
          </div>

          <div
            data-track
            aria-hidden="true"
            className="pointer-events-none absolute bottom-12 left-0 top-12 flex w-10 justify-center overflow-hidden rounded-sm border-x-2 border-border bg-slate-800 md:left-1/2 md:w-14 md:-translate-x-1/2"
          >
            <div
              data-fill
              className="absolute inset-0 origin-top bg-linear-to-b from-blue-500/60 via-sky-400/50 to-emerald-400/60"
            />
            <div className="relative h-full w-1 border-l-2 border-dashed border-white/70" />
            <img
              data-agent
              src={carImage}
              alt=""
              className="absolute top-0 w-9 drop-shadow-lg [image-rendering:pixelated] motion-reduce:hidden md:w-12"
            />
          </div>

          <div className="relative z-10 flex flex-col gap-8 md:gap-10">
            {stages.map((stage, i) => {
              const Icon = stage.icon;
              const isLeft = i % 2 === 0;
              const NoteIcon = stage.gate
                ? TrafficCone
                : isLeft
                  ? ArrowLeft
                  : ArrowRight;

              return (
                <div
                  key={stage.label}
                  data-stage
                  className={`relative flex flex-col items-stretch md:items-center ${isLeft ? 'md:flex-row' : 'md:flex-row-reverse'}`}
                >
                  <div
                    className={`pl-16 md:w-1/2 ${isLeft ? 'md:pl-0 md:pr-14' : 'md:pl-14'}`}
                  >
                    <div
                      data-card
                      className={`flex flex-col gap-3.5 rounded-lg bg-card p-6 shadow-sm ${stage.gate ? 'border-2 border-blue-600' : 'border border-border'}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2.5 py-1 font-label text-xs ${stage.tone}`}
                        >
                          {stage.label}
                        </span>
                        <span data-icon className="flex">
                          <Icon
                            className="size-5 shrink-0 text-blue-600"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                      <h2 className="font-title text-lg font-bold leading-snug text-foreground">
                        {stage.title}
                      </h2>
                      <p className="text-pretty font-sans text-sm leading-relaxed text-muted-foreground">
                        {stage.text}
                      </p>
                    </div>
                  </div>

                  <div className="absolute left-5 top-6 z-20 -translate-x-1/2 md:left-1/2 md:top-1/2 md:-translate-y-1/2">
                    <div data-pass>
                      <div data-marker className="relative">
                        {stage.gate && (
                          <span
                            data-pulse
                            className="invisible absolute inset-0 rounded-sm border-2 border-amber-400"
                          />
                        )}
                        <span
                          className={`relative flex size-10 items-center justify-center rounded-sm border-2 border-white font-label text-sm tabular-nums shadow-sm ring-2 ring-slate-900 ${stage.marker}`}
                        >
                          0{i + 1}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div
                    className={`hidden md:flex md:w-1/2 ${isLeft ? 'md:pl-14' : 'justify-end md:pr-14'}`}
                  >
                    <div
                      data-note
                      className={`inline-flex items-center gap-2 rounded-sm border px-3 py-1.5 font-label text-xs ${stage.gate ? 'border-slate-900 bg-amber-500/10 text-amber-800 dark:text-amber-300' : 'border-border bg-muted text-muted-foreground'}`}
                    >
                      {(isLeft || stage.gate) && (
                        <NoteIcon
                          className="size-4 shrink-0 text-blue-600"
                          aria-hidden="true"
                        />
                      )}
                      <span>{stage.note}</span>
                      {!isLeft && !stage.gate && (
                        <NoteIcon
                          className="size-4 shrink-0 text-blue-600"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="relative z-10 mt-6 flex items-center pl-1 md:justify-center md:pl-0">
            <div
              data-finish
              className="inline-flex items-center gap-2 rounded-sm border-2 border-slate-900 bg-emerald-500/10 px-3.5 py-1.5 font-label text-xs tracking-wider text-emerald-700 dark:text-emerald-300 shadow-[3px_3px_0_#0f172a]"
            >
              <CircleCheck
                className="size-4 shrink-0 text-emerald-700 dark:text-emerald-300"
                aria-hidden="true"
              />
              <span>Tugas Selesai • Tercatat di Audit Log</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
