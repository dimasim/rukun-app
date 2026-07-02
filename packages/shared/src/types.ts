export type Role = 'WARGA' | 'SEKRETARIS' | 'BENDAHARA' | 'KETUA_RT' | 'SEKSI'

export type StatusPengajuan = 'PENDING' | 'APPROVED' | 'REJECTED'

export type JenisPengajuan =
  | 'UPDATE_DATA'
  | 'BAYAR_IURAN'
  | 'DAFTAR_USAHA'
  | 'SURAT_PENGANTAR'
  | 'PENGADUAN'
  | 'VERIFIKASI_AKUN'

export interface ApiResponse<T> {
  data?: T
  error?: string
  message?: string
}
