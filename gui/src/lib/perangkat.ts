import { useEffect, useState } from 'react';

const FALLBACK = 'Perangkat ini';
let cache: Promise<string> | null = null;

async function bacaNamaPerangkat(): Promise<string> {
  if (typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const nama = await invoke<string>('get_device_name');
      if (nama.trim()) return nama.trim();
    } catch {
      // pakai fallback bila command gagal
    }
  }
  return FALLBACK;
}

export function useNamaPerangkat(): string {
  const [nama, setNama] = useState(FALLBACK);

  useEffect(() => {
    let aktif = true;
    cache ??= bacaNamaPerangkat();
    void cache.then((hasil) => {
      if (aktif) setNama(hasil);
    });
    return () => {
      aktif = false;
    };
  }, []);

  return nama;
}
