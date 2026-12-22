import { Router } from "express";
import type OpenAI from "openai";
import { runAgent } from "../agent/loop";


type Msg = OpenAI.Chat.ChatCompletionMessageParam;

const histories = new Map<string, Msg[]>();


export const chatRouter = Router();

chatRouter.post("/chat", async (req, res) => {
    const { conversationId, message } = req.body;



    if(!conversationId || !message){
        res.status(400).json({ error: "All fields are important!!"})
        return;
    }

    const history: Msg[] = [
        ...(histories.get(conversationId) ?? []),
        { role: "user", content: message},
    ]
    
    try {
     const { reply, messages } = await runAgent(history, conversationId);
     histories.set(conversationId, messages);
     res.json({ reply });

    } catch(error) {
      res.status(500).json({ error : "Can't Talk With LLM"})
    }

    
});