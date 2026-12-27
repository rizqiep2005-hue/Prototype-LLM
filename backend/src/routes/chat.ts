import { Router } from "express";
import type OpenAI from "openai";
import { runAgent, resumeAgent, type AgentResult } from "../agent/loop";
import { getSession, setPending, type PendingApproval } from "../session/store";
import { chatLimiter } from "../middleware/limits";

type Msg = OpenAI.Chat.ChatCompletionMessageParam;

const histories = new Map<string, Msg[]>();
const queues = new Map<string, Promise<unknown>>();


export const chatRouter = Router();

function enqueue<T>(conversationId: string, task: () => Promise<T>): Promise<T> {
    const previous = queues.get(conversationId) ?? Promise.resolve();
    const run = previous.then(task, task);
    const tail = run.then(() => undefined, () => undefined);
    queues.set(conversationId, tail);
    void tail.finally(() => {
        if (queues.get(conversationId) === tail) {
            queues.delete(conversationId);
        }
    });
    return run;
}

function describeApproval(pending : PendingApproval): string {
    if (pending.toolName === "forecast_prices") {
       const args = pending.args ?? {};
       const commodity = typeof args.commodity === "string" && args.commodity.trim()
         ? args.commodity
         : "komoditas tersebut";
       const province = typeof args.province === "string" && args.province.trim()
         ? args.province
         : "provinsi tersebut";
       return `Mau saya perkirakan harga ${commodity} di ${province} untuk 14 hari ke depan?`;
    }
    return `Aksi ini membutuhkan persetujuan anda. Lanjutkan?`
}

function toResponse(result : AgentResult, conversationId: string) {
    histories.set(conversationId, result.messages);

    if (result.type === "approval") {
        setPending(conversationId, result.pending);
    return {
      status: "awaiting_approval",
      approval: {
        action: result.pending.toolName,
        args: result.pending.args,
        message: describeApproval(result.pending),
      },
    };
 }

 setPending(conversationId, undefined);
 return { status: "reply", reply: result.reply };
}

chatRouter.post("/chat", chatLimiter, async (req, res) => {
    const { conversationId, message } = req.body ?? {};
    if (typeof conversationId !== "string" || !conversationId.trim() || typeof message !== "string" || !message.trim()){
        return res.status(400).json({error: "conversationId dan message wajib diisi"});
    }
    if (message.length > 500){
      return res.status(400).json({ error: "pesan terlalu panjang (maksimal 500 karakter)"})
    }

    await enqueue(conversationId, async () => {
      try {
        const history: Msg[] = [...(histories.get(conversationId) ?? [])];

        const pending = getSession(conversationId).pending;
        if (pending) {
            history.push({
                role: "tool",
                tool_call_id: pending.callId,
                content: JSON.stringify({
                    rejected: true,
                    note: "Pengguna tidak menjawab dan mengirim pesan baru"
                }),
            });
        }

        history.push({role: "user", content: message});

        const result = await runAgent(history, conversationId);
        return res.json(toResponse(result, conversationId));
      } catch(error) {
        console.error(error);
        return res.status(500).json({ error : "terjadi kesalahan di server "})
      }
    });
});

chatRouter.post("/approve", chatLimiter, async (req, res) => {
  const { conversationId, approved } = req.body ?? {};
  if (typeof conversationId !== "string" || !conversationId.trim() || typeof approved !== "boolean") {
    return res.status(400).json({ error: "conversationId dan approved (true/false) wajib diisi" });
  }

  await enqueue(conversationId, async () => {
    const pending = getSession(conversationId).pending;
    if (!pending) {
      return res.status(400).json({ error: "Tidak ada persetujuan yang menunggu." });
    }

    setPending(conversationId, undefined);

    try {
      const history = histories.get(conversationId) ?? [];
      const result = await resumeAgent(history, pending, approved, conversationId);
      return res.json(toResponse(result, conversationId));
    } 
    catch (error) {
      console.error(error);
      setPending(conversationId, pending);
      return res.status(500).json({ error: "Terjadi kesalahan di server." });
    }
  });
});