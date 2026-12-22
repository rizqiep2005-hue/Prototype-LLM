import type OpenAI from "openai";
import { llm } from "../llm/client";
import { config } from "../config";
import { toolMap, toolSchemas } from "../tools";

type Msg = OpenAI.Chat.ChatCompletionMessageParam;

const SYSTEM_PROMPT = [
    "Kamu asisten perencana belanja komoditas. Jawab dalam bahasa indonesia yang singkat dan jelas.",
    "Semua angka harga, biaya dan perbandingan anggaran HARUS berasal dari tool. Jangan mengarang atau menghitung sendiri.",
    "Untuk menghitung belanja, gunakan calculate_estimated_cost. Hasilnya sudah berisi perbandingan dengan anggaran.",
    "Sebutkan tanggal harga (priceDate) saat melaporkan harga, karena data bukan harga hari ini.",
    "Kalau ada barang di notFound, katakan datanya tidak tersedia. kalau anggaran belum diisi, minta pengguna mengisinya dulu.",
    "Tulis teks biasa tanpa format markdown (jangan pakai tanda ** atau #).",
    "Tulis nominal uang dengan awalan Rp dan pemisah titik, contoh Rp113.400.",
].join("\n");

export async function runAgent(history: Msg[], conversationId: string) {
    const messages: Msg[] = [{role: "system", content: SYSTEM_PROMPT}, ...history];

    for (let step = 0; step < 6; step++) {
        const res = await llm.chat.completions.create({
          model: config.llmModel,
          messages,
          tools: toolSchemas,
        });

        const msg = res.choices[0].message;
        messages.push(msg);

        if (!msg.tool_calls || msg.tool_calls.length === 0){
            return { reply: msg.content ?? "", messages: messages.slice(1)};
        }

        for (const call of msg.tool_calls){
            if (call.type !== "function") continue;

            console.log("[tool]", call.function.name, call.function.arguments);

            let result: unknown;
            try{
              const tool = toolMap.get(call.function.name);
              if (!tool) throw new Error(`Tool tidak dikenal: ${call.function.name}`);

              const args = JSON.parse(call.function.arguments || "{}");
              result = await tool.handler(args, { conversationId });
            } catch(error){
               result = { error: String(error) };
            }

            console.log("[hasil]", call.function.name, JSON.stringify(result));

            messages.push({
                role: "tool",
                tool_call_id: call.id,
                content: JSON.stringify(result),
            });
        }

    }
    return {
        reply: "Maaf, prosesnya terlalu panjang, Coba sederhanakan pertanyaanya.",
        messages: messages.slice(1),
    };
}