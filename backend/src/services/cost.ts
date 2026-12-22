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
   const lines : CostLine[] = [];
   const notFound: string [] = [];
   let total = 0;

   for (const item of items) {
    const found = getLatestPrice(item.commodity, province)

    if (found === undefined) {
        notFound.push(item.commodity);
        continue;
    }


    const subEstimatedCost = found.price * item.quantity;
   
    lines.push({
        commodity: item.commodity,
        quantity: item.quantity,
        unitPrice: found.price,
        subtotal: subEstimatedCost,
        priceDate: found.date,
    });

   total += subEstimatedCost
 }
 return {lines, total, notFound};
}