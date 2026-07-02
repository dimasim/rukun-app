import { z } from 'zod'

export const AnggotaSchema = z.object({
  nik: z.string().length(16, 'NIK harus 16 digit'),
  nama: z.string().min(2, 'Nama minimal 2 karakter'),
  statusKeluarga: z.enum(['Kepala Keluarga', 'Istri', 'Anak', 'Orang Tua', 'Lainnya']),
  tanggalLahir: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format: YYYY-MM-DD'),
})

export const KKSchema = z.object({
  noKK: z.string().length(16, 'No. KK harus 16 digit'),
  alamat: z.string().min(5, 'Alamat minimal 5 karakter'),
  anggota: z.array(AnggotaSchema).min(1, 'Minimal 1 anggota keluarga'),
})

export type AnggotaInput = z.infer<typeof AnggotaSchema>
export type KKInput = z.infer<typeof KKSchema>
