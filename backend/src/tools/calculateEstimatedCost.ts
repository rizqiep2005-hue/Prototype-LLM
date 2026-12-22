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
        if (!Array.isArray(args.items) || args.items.length === 0){
            return { error : "items harus berupa daftar belanja yang tidak kosong"};
        }
      const cost = calculateEstimatedCost(args.items, args.province);
      const budget = getBudgetLimit(ctx.conversationId);

      if(budget === undefined){
        return {...cost, budgetCheck: null };
      }

      return { ...cost, budgetCheck: checkBudget(cost.total, budget)}
     }
}