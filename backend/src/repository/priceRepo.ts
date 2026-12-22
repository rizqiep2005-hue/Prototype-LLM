import fs from "node:fs";
import path from "node:path";
import { parse } from "csv-parse/sync";

export interface PriceRow {
    date: string;
    commodity: string;
    province: string;
    price : number;
}

function loadRows(): PriceRow[] {
    const csvPath = path.resolve(process.cwd(), "data", "harga_historis.csv");
    const raw = parse(fs.readFileSync(csvPath, "utf-8"), {
        columns: true,
        skip_empty_lines: true,
    }) as Record<string, string>[];


    return raw.map((r)=> ({

    date : r.date,
    commodity: r.commodity,
    province: r.province,
    price: Number(r.price),

   })).filter((r)=> r.price > 0);
}
 const rows = loadRows();

 

export function listCommodities(): string[] {
    const names = rows.map((r) => r.commodity);
    const unique = [...new Set(names)];
    return unique.sort();
}

export function listProvinces(): string[] {
     const names = rows.map((r) => r.province);
     const unique = [... new Set(names)];
     return unique.sort();
}

export function getLatestPrice(commodity : string, province: string): PriceRow| undefined {
     const target = commodity.toLowerCase().trim();
     const area = province.toLowerCase().trim();

     const matches = rows.filter(
        (r) =>
            r.commodity.toLowerCase().trim() === target &&
            r.province.toLowerCase().trim()  === area
     );

     if(matches.length === 0) return undefined;

     let latest = matches[0];
     for(const r of matches) {
        if(r.date > latest.date){
           latest = r;
        }
     }
     return latest;
}

export function getAveragePrice(
  commodity: string, province: string, from: string, to: string
): number | undefined {

     const target = commodity.toLowerCase().trim();
     const area = province.toLowerCase().trim();

     const matches = rows.filter(
        (r) =>
            r.commodity.toLowerCase().trim() === target &&
            r.province.toLowerCase().trim()  === area &&
            r.date >= from &&
            r.date <= to
     );

     if(matches.length === 0) return undefined;

     let total = 0;
     const sumTotal = matches.reduce((accumulator, matches) => { return accumulator + Number(matches.price)}, total);
     const Average = sumTotal/matches.length;

     return Average;
}