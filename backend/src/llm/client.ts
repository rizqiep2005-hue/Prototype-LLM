import OpenAI from "openai";
import { config } from "../config";

export const llm = new OpenAI({
    baseURL: config.llmBaseUrl,
    apiKey: config.llmApiKey
});