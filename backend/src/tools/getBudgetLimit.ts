import { getBudgetLimit } from "../session/store";
import type { Tool } from "./types";

export const getBudgetLimitTool: Tool = {
    name : "get_budget_limit",
    description :
    "Ambil Anggaran belanja yang sudah diisi pengguna pada percakapan ini. " +
    "Panggil ini sebelum membandingkan biaya dengan anggaran.",
    parameters : {type: "object", properties: {}},
    needsApproval: false,
    handler: (_args, ctx) => {
        const budget = getBudgetLimit(ctx.conversationId);
        return budget === undefined ? {set: false} : {set: true, budget};
    }
}