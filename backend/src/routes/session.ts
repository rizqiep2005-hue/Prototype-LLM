import { Router } from "express";
import { setBudget, getBudgetLimit} from "../session/store";

export const sessionRouter = Router();

sessionRouter.post("/session", (req, res)=> {
    const { conversationId, budget } = req.body ?? {};

    if( typeof conversationId !== "string" || !conversationId.trim() || typeof budget !== "number") {
        res.status(400).json({ error: "conversationId dan budget wajib diisi"})
        return;
    }

    try {
        setBudget(conversationId, Number(budget));
        res.json({ budget: getBudgetLimit(conversationId) });

    } catch(error){
        res.status(400).json({ error: (error as Error).message})
    }
})