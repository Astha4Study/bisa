import avatar01 from '@/assets/illustration/profile/01-pria-pemilik.jpeg';
import avatar02 from '@/assets/illustration/profile/02-wanita-hijab-biru.jpeg';
import avatar03 from '@/assets/illustration/profile/03-pria-topi-kacamata.jpeg';
import avatar04 from '@/assets/illustration/profile/04-wanita-kacamata.jpeg';
import avatar05 from '@/assets/illustration/profile/05-pria-peci.jpeg';
import avatar06 from '@/assets/illustration/profile/06-wanita-hijab-hijau.jpeg';
import avatar07 from '@/assets/illustration/profile/07-pria-barista.jpeg';
import avatar08 from '@/assets/illustration/profile/08-wanita-sanggul-kebaya.jpeg';
import avatar09 from '@/assets/illustration/profile/09-pria-senior-kacamata.jpeg';
import avatar10 from '@/assets/illustration/profile/10-wanita-hijab-amber.jpeg';

export type OpsiAvatarProfil = {
  label: string;
  value: string;
  src: string;
};

export const opsiAvatarProfil: OpsiAvatarProfil[] = [
  { label: 'Pria Pemilik', value: '01-pria-pemilik', src: avatar01 },
  { label: 'Wanita Hijab Biru', value: '02-wanita-hijab-biru', src: avatar02 },
  {
    label: 'Pria Topi Kacamata',
    value: '03-pria-topi-kacamata',
    src: avatar03,
  },
  { label: 'Wanita Kacamata', value: '04-wanita-kacamata', src: avatar04 },
  { label: 'Pria Peci', value: '05-pria-peci', src: avatar05 },
  {
    label: 'Wanita Hijab Hijau',
    value: '06-wanita-hijab-hijau',
    src: avatar06,
  },
  { label: 'Pria Barista', value: '07-pria-barista', src: avatar07 },
  {
    label: 'Wanita Sanggul Kebaya',
    value: '08-wanita-sanggul-kebaya',
    src: avatar08,
  },
  {
    label: 'Pria Senior Kacamata',
    value: '09-pria-senior-kacamata',
    src: avatar09,
  },
  {
    label: 'Wanita Hijab Amber',
    value: '10-wanita-hijab-amber',
    src: avatar10,
  },
];

export function srcAvatarProfil(value?: string): string {
  return (
    opsiAvatarProfil.find((item) => item.value === value)?.src ??
    opsiAvatarProfil[0].src
  );
}
