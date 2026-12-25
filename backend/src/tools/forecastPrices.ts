import { config } from "../config";
import { listCommodities } from "../repository/priceRepo";
import type { Tool } from "./types";

export const forecastPricesTool: Tool = {
  name: "forecast_prices",
  description:
  "Memprediksi harga satu komoditas di satu provinsi untuk 14 hari ke depan. " +
  "Panggil HANYA jika pengguna menanyakan prediksi atau perubahan harga ke depan. " +
  "Sistem otomatis meminta persetujuan pengguna, jadi jangan bertanya sendiri.",
  needsApproval: true,
  parameters: {
    type: "object",
    properties: {
      commodity: { type: "string", description: "Nama Komoditas, contoh: Cabai Rawit" },
      province: { type: "string", description: "Nama Provinsi, contoh: Aceh" },
    },
    required: ["commodity", "province"],
  },
  async handler(args) {
    if (!args || typeof args !== "object") {
      return { found: false, error: "Argumen tidak valid" };
    }
    if (typeof args.commodity !== "string" || !args.commodity.trim()) {
      return { found: false, error: "commodity wajib berupa teks yang tidak kosong" };
    }
    if (typeof args.province !== "string" || !args.province.trim()) {
      return { found: false, error: "province wajib berupa teks yang tidak kosong" };
    }
    if (!config.forecastApiUrl.trim()) {
      return { found: false, error: "Layanan prediksi belum dikonfigurasi (FORECAST_API_URL)" };
    }

    let res : Response;
    try{
      const url = new URL("/api/v1/predict", config.forecastApiUrl);
      url.searchParams.set("commodity", args.commodity);
      url.searchParams.set("province", args.province);
      res = await fetch(url, {signal: AbortSignal.timeout(15000) });
    } catch {
      return { found: false, error: "layanan prediksi tidak dapat dihubungi"};
    }

    if(!res.ok){
      return {
        found: false,
        error: `Prediksi tidak tersedia untuk kombinasi ini (kode ${res.status})`,
        availableCommodities: listCommodities(),
      }
    }

    let data: any;
    try {
      data = await res.json();
    } catch {
      return { found: false, error: "Format respons layanan prediksi tidak valid" };
    }

    if (!data || !Array.isArray(data.forecast)) {
      return { found: false, error: "Format respons layanan prediksi tidak dikenali" };
    }

    return {
      found : true,
      commodity: data.commodity,
      province: data.province,
      lastPrice: data.price,
      lastDate: data.date,
      forecast : data.forecast.map((predict: any) =>({
      date: predict?.date,
      price: predict?.predicted_price,
      low: predict?.confidence_low,
      high: predict?.confidence_high
    })),
      changePercent: data.change_14d_percent,
      status: data.status,
      insight: data.insight,
      source: "prophet"
    }
  },
};