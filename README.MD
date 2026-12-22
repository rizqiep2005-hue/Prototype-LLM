# Prototype LLM: Asisten Perencana Belanja

Asisten chat untuk merencanakan belanja komoditas berdasarkan harga historis (CSV) dan anggaran pengguna.
Backend: TypeScript, Node.js, Express. LLM dipanggil lewat API yang kompatibel dengan OpenAI.

## Status fitur

| Fitur | Status |
|---|---|
| Tool calling (harga, estimasi biaya, anggaran) | Selesai |
| Task decomposition (planner) | Belum |
| Human in the loop (persetujuan rencana) | Belum |
| Interactive checklist | Belum |
| Forecast dengan Prophet untuk prediksi harga| Belum |

## Cara kerja singkat

Pesan pengguna -> route `/chat` -> agent loop -> LLM memilih tool -> tool membaca CSV / menghitung -> hasil kembali ke LLM -> jawaban.
Semua angka (harga, total, perbandingan anggaran) dihitung kode backend, bukan oleh LLM.

## Menjalankan

1. `npm install`
2. Salin `.env.example` menjadi `.env`, lalu isi API key dan nama model.
3. `npm run dev`
4. Buka http://localhost:3000

## Endpoint

- `POST /session` : `{ conversationId, budget }`
- `POST /chat` : `{ conversationId, message }` -> `{ reply }`

## Struktur

- `backend/src/repository` : pembacaan data CSV
- `backend/src/services` : perhitungan biaya dan anggaran
- `backend/src/tools` : tool yang boleh dipanggil LLM
- `backend/src/agent` : agent loop
- `backend/src/routes` : endpoint HTTP
- `data/` : dataset harga historis