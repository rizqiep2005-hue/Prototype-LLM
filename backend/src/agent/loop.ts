import type OpenAI from "openai";
import { llm } from "../llm/client";
import { config } from "../config";
import { toolMap, toolSchemas } from "../tools";
import type { PendingApproval } from "../session/store";

type Msg = OpenAI.Chat.ChatCompletionMessageParam;

export type AgentResult =
   | { type: "reply"; reply: string; messages: Msg[]}
   | { type: "approval"; pending: PendingApproval; messages: Msg[]}

const SYSTEM_PROMPT = [
    "Kamu asisten harga komoditas pangan. Jawab dalam bahasa Indonesia yang singkat dan jelas.", 
    "Semua angka harga, biaya dan perbandingan anggaran HARUS berasal dari tool. Jangan mengarang atau menghitung sendiri.",
    "Untuk menghitung belanja, gunakan calculate_estimated_cost. Hasilnya sudah berisi perbandingan dengan anggaran.",
    "Sebutkan tanggal harga (priceDate) saat melaporkan harga, karena data bukan harga hari ini.",
    "Kalau ada barang di notFound, katakan datanya tidak tersedia.",
    "Anggaran hanya diperlukan kalau pengguna menanyakan apakah belanja cukup atau sesuai anggaran. Jangan memintanya untuk pertanyaan harga atau prediksi.",
    "Kalau pengguna menyebut jumlah barang (misalnya 2 kg), gunakan calculate_estimated_cost. Jangan mengalikan harga sendiri.",
    "Tulis teks biasa tanpa format markdown (jangan pakai tanda ** atau #).",
    "Tulis nominal uang dengan awalan Rp dan pemisah titik, contoh Rp113.400.",
    "Kerjakan hanya apa yang diminta pengguna. Jangan menyusun rencana atau menjalankan aksi lain kalau tidak diminta.", 
    "Untuk perintah yang butuh beberapa langkah, kerjakan bertahap dengan tool, lalu laporkan hasilnya.",
    "Gunakan forecast_prices kalau pengguna menanyakan prediksi atau perubahan harga ke depan. Sistem otomatis meminta persetujuan pengguna sebelum tool ini jalan, jadi panggil langsung tanpa meminta izin lewat teks, dan jangan sebut hasil prediksi sebelum menerima hasil tool-nya.",
    "Saat melaporkan prediksi, sebutkan perubahan 14 hari (changePercent), status, dan insight dari tool, serta rentang kepercayaannya. Jangan menghitung sendiri.",
    "Jangan menghitung biaya atau persentase dari harga prediksi sendiri. Laporkan harga prediksinya saja.",
    "Kalau hasil tool menunjukkan pengguna menolak, terima keputusannya dengan singkat. Jangan menawarkan ulang aksi itu dan jangan meminta persetujuan lewat teks.", // BARU
    "Jangan menyebut nama tool atau istilah teknis kepada pengguna.", 
].join("\n");


function parseArgs(text: string): Record<string, unknown> {
    try{
       const parsed = JSON.parse( text || "{}");
       if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
       }
       return {};
    } catch {
      return {};
    }
}

async function runTool(name : string, args: unknown, conversationId: string): Promise<unknown>{
    console.log("[tool]", name, JSON.stringify(args));
    const tool = toolMap.get(name);
    let result: unknown;
    if(!tool){
        result = { error: `Tool tidak dikenal: ${name}`};
    }
    else {
        try {
          result = await tool.handler(args, {conversationId});
        } catch(error) {
          result = { error : String(error)}
        }
    }
    console.log("[hasil]", name, JSON.stringify(result));
    return result;
}
 
async function continueLoop(messages: Msg[], conversationId: string): Promise<AgentResult> {
    for (let step = 0; step < 6; step++) {
        const res = await llm.chat.completions.create({
            model: config.llmModel,
            messages,
            tools: toolSchemas,
            max_completion_tokens : 1500
        });
        const choice = res.choices?.[0];
        if (!choice?.message) {
            throw new Error("LLM tidak mengembalikan jawaban");
        }
        const msg = choice.message;
        messages.push(msg);

        if(!msg.tool_calls || msg.tool_calls.length === 0){
            return { type: "reply", reply: msg.content ?? "", messages: messages.slice(1)}
        }
        let pending : PendingApproval | undefined

        for (const call of msg.tool_calls){
            if (call.type !== "function") {
                messages.push({
                    role: "tool",
                    tool_call_id: call.id,
                    content: JSON.stringify({ error: "Tipe tool call tidak didukung" }),
                });
                continue;
            }

            const args = parseArgs(call.function.arguments);
            const tool = toolMap.get(call.function.name);

            if (tool?.needsApproval){
                if (!pending){
                    pending = { callId: call.id, toolName: call.function.name, args };
                } 
                else {
                    messages.push({
                        role : "tool",
                        tool_call_id: call.id,
                        content: JSON.stringify({
                            error: "Hanya satu persetujuan dalam satu waktu. Ulangi permintaan ini nanti" }),
                    });
                }
                continue;
            }

            const result = await runTool(call.function.name, args, conversationId);
            messages.push({ 
                role: "tool",
                tool_call_id: call.id,
                content: JSON.stringify(result ?? null)
            })
        }
            if(pending) {
             return { type: "approval", pending, messages: messages.slice(1)};
          }
       }  
     return {
        type : "reply",
        reply: "Maaf, prosesnya terlalu panjang. Sederhanakan pertanyaannya",
        messages: messages.slice(1)
     };
    
}
 
export async function runAgent(history: Msg[], conversationId: string): Promise<AgentResult> {
    const messages: Msg[] = [{ role: "system", content: SYSTEM_PROMPT}, ...history];
    return continueLoop(messages, conversationId);
}

export async function resumeAgent( history: Msg[], pending: PendingApproval, approved: boolean, conversationId: string): Promise<AgentResult> {
  const messages : Msg[] = [{role: "system", content: SYSTEM_PROMPT}, ...history];

  const result = approved
  ? await runTool(pending.toolName, pending.args, conversationId)
  : { rejected: true, note: "Pengguna menolak menjalankan ini. Terima keputusannya : katakan singkat bahwa aksi dibatalkan. Jangan menawarkan atau meminta persetujuan lagi untuk aksi yang sama."};

  messages.push({ role: "tool", tool_call_id: pending.callId, content: JSON.stringify(result ?? null) });
  return continueLoop(messages, conversationId);
}