import { getLatestPrice, listCommodities } from "../repository/priceRepo";
import type { Tool } from "./types";

export const getCommodityPricesTool: Tool = {
    name : "get_commodity_prices",
    description :
    "Ambil harga terbaru dari satu komiditas di satu provins dari data harga historis.",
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