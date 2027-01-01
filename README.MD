# Prototype LLM: Asisten Perencana Belanja

Asisten chat untuk merencanakan belanja komoditas berdasarkan harga historis (CSV) dan anggaran pengguna.
Backend: TypeScript, Node.js, Express. LLM dipanggil lewat API yang kompatibel dengan OpenAI.

## Status fitur

| Fitur | Status |
|---|---|
| Tool calling (harga, estimasi biaya, anggaran) | Selesai |
| Task decomposition (subtask LLM) | Selesai |
| Human in the loop (persetujuan user) | Selesai |
| Forecast dengan Prophet untuk prediksi harga| Selesai (butuh layanan forecast eksternal) | 

## Cara kerja singkat

Pesan pengguna -> route `/chat` -> agent loop -> LLM memilih tool -> tool membaca CSV / menghitung -> hasil kembali ke LLM -> jawaban.
Semua angka (harga, total, perbandingan anggaran) dihitung kode backend, bukan oleh LLM.

## Menjalankan

1. `npm install`
2. Salin `.env.example` menjadi `.env`, lalu isi `LLM_BASE_URL`, API key, nama model, dan `FORECAST_API_URL`.
3. `npm run dev`
4. Buka http://localhost:3000
5. Buka uvicorn main:app --reload --port 8000 di terminal lain
6. Dokumentasi API: http://localhost:3000/docs. dengan SWAGGER

## Endpoint

- `POST /session` : `{ conversationId, budget }`
- `POST /chat` : `{ conversationId, message }` -> `{ status, reply }` atau `{ status: "awaiting_approval", approval }`
- `POST /approve` : `{ conversationId, approved }` -> `{ status, reply }` atau `{ status: "awaiting_approval", approval }`

## Struktur

- `backend/src/repository` : pembacaan data CSV
- `backend/src/services` : perhitungan biaya dan anggaran
- `backend/src/tools` : tool yang boleh dipanggil LLM
- `backend/src/agent` : agent loop
- `backend/src/routes` : endpoint HTTP
- `data/` : dataset harga historis