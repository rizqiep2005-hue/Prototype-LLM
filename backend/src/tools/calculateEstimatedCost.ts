import { calculateEstimatedCost } from "../services/cost";
import { checkBudget } from "../services/budget";
import { getBudgetLimit } from "../session/store";
import type { Tool } from "./types";

export const calculateEstimatedCostTool: Tool = {
     name : "calculate_estimated_cost",
     description:
     "Hitung total biaya daftar belanja berdasarkan harga terbaru di satu provinsi. " +
     "Gunakan setelah pengguna menyebut barang dan jumlahnya. " +
     "Mengembalikan rincian per barang, total, daftar barang yang datanya tidak ada, " +
     "dan perbandingan dengan anggaran jika anggaran sudah diisi. " +
     "Jangan menghitung total sendiri, selalu gunakan tool ini.",
     parameters : {
       type: "object",
       properties:{
         province: {type: "string", description:"Nama provinsi acuan harga"},
         items : {
            type : "array",
            description : "Daftar Belanja",
            items: {
              type : "object",
              properties: {
                  commodity: { type: "string"},
                  quantity: { type: "number", description: "Jumlah, dalam satuan harga di data"},
                  },
                  required: ["commodity", "quantity"],
            },
          },
       },
       required: ["province", "items"],
     },
     needsApproval: false,
     handler: (args, ctx) => {
        if (!args || typeof args !== "object") {
            return { error: "Argumen tidak valid" };
        }
        if (typeof args.province !== "string" || !args.province.trim()) {
            return { error: "province wajib berupa teks yang tidak kosong" };
        }
        if (!Array.isArray(args.items) || args.items.length === 0){
            return { error : "items harus berupa daftar belanja yang tidak kosong"};
        }

      let cost;
      try {
        cost = calculateEstimatedCost(args.items, args.province);
      } catch (error) {
        return { error: (error as Error).message };
      }
      const budget = getBudgetLimit(ctx.conversationId);

      if(budget === undefined){
        return {...cost, budgetCheck: null };
      }

      return { ...cost, budgetCheck: checkBudget(cost.total, budget)}
     }
}