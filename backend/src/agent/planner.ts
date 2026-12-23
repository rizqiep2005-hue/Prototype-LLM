import { z } from "zod"
import { llm } from "../llm/client";
import { config } from "../config";

const PlanSchema = z.object({
    needsPlan: z.boolean(),
    steps: z.array(z.string()),
});

export type Plan = z.infer<typeof PlanSchema>;

const PLANNER_PROMPT = [
    "Kamu perencana untuk asisten belanja komoditas.",
    "Tentukan apakah permintaan pengguna butuh beberapa langkah (misalnya beberapa barang, perbandingan anggaran atau mencari alternatif).",
    "Berikan langkah strategis kepada pengguna dengan mengkombinasikan:",
    "- get_commodity_prices: harga terbaru satu komoditas di satu provinsi.",
    "- calculate_estimated_cost: total biaya daftar belanja, sudah dibandingkan dengan anggaran",
    "Tulis tiap langkah dengan bahasa awam yang mudah dipahami pengguna",
    'Balas HANYA dengan JSON: {"needsPlan": boolean, "steps": string[]}.',
    "Maksimal 10 langkah, tiap langkah satu nomor dan satu kalimat dengan kalimat yang rinci dalam bahasa Indonesia tanpa menyebutkan functionnya, contoh : 'menggunakan get_budget_limit'.",
    "Kalau permintaannya sederhana atau hanya sapaan, isi needsPlan false dan steps []."
].join("\n");

export async function createPlan(userMessage: string): Promise<Plan> {
   const res = await llm.chat.completions.create({
    model: config.llmModel,
    messages: [
        { role:"system", content: PLANNER_PROMPT },
        { role: "user", content: userMessage },
    ], 
    response_format: { type: "json_object"},
   });

   const text = res.choices[0].message.content ?? "";
   
   try{
    const data = JSON.parse(text);
    const checked = PlanSchema.safeParse(data);

    if(checked.success){
        return checked.data;
    }
   } catch {

   }
   return { needsPlan: false, steps: [] };
}