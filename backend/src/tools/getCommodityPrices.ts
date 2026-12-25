import { getLatestPrice, listCommodities } from "../repository/priceRepo";
import type { Tool } from "./types";

export const getCommodityPricesTool: Tool = {
    name : "get_commodity_prices",
    description :
    "Ambil harga terbaru dari satu komoditas di satu provinsi dari data harga historis.",
    parameters: {
      type: "object",
      properties : {
        commodity: {type: "string", description: "Nama komoditas, contoh : Cabai Rawit"},
        province: {type: "string", description: "Nama provinsi, contoh : Aceh"}
     },
     required : ["commodity", "province"],

  },
  needsApproval: false,
  handler: (args) => {
    if (!args || typeof args !== "object") {
        return { error: "Argumen tidak valid" };
    }
    if (typeof args.commodity !== "string" || !args.commodity.trim()) {
        return { error: "commodity wajib berupa teks yang tidak kosong" };
    }
    if (typeof args.province !== "string" || !args.province.trim()) {
        return { error: "province wajib berupa teks yang tidak kosong" };
    }

    const found = getLatestPrice(args.commodity, args.province);
    if(found === undefined)
        return  {found: false, availableCommodities: listCommodities()
    } 
     
    return {
        found: true, 
        commodity : found.commodity, 
        province : found.province,
        price: found.price, 
        date: found.date
    }
  }
}