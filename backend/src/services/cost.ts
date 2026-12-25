import { getLatestPrice } from "../repository/priceRepo";

export interface BasketItem {
    commodity: string;
    quantity: number;
}

export interface CostLine {
    commodity: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
    priceDate: string;
}

export interface CostResult {
    lines : CostLine[];
    total : number;
    notFound : string[];
}

export function calculateEstimatedCost(items: BasketItem[], province: string): CostResult {
   if (typeof province !== "string" || !province.trim()) {
       throw new Error("Provinsi wajib diisi");
   }

   const lines : CostLine[] = [];
   const notFound: string [] = [];
   let total = 0;

   for (const item of items) {
    if (!item || typeof item.commodity !== "string" || !item.commodity.trim()) {
        throw new Error("Setiap item wajib memiliki nama komoditas");
    }

    const quantity = Number(item.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) {
        throw new Error(`Jumlah untuk ${item.commodity} harus angka lebih dari 0`);
    }

    const found = getLatestPrice(item.commodity, province)

    if (found === undefined) {
        notFound.push(item.commodity);
        continue;
    }


    const subEstimatedCost = found.price * quantity;
   
    lines.push({
        commodity: item.commodity,
        quantity,
        unitPrice: found.price,
        subtotal: subEstimatedCost,
        priceDate: found.date,
    });

   total += subEstimatedCost
 }
 return {lines, total, notFound};
}