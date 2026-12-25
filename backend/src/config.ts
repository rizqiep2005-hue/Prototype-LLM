import "dotenv/config";

export const config = {
    forecastApiUrl: process.env.FORECAST_API_URL?.trim() ?? "",
    port : Number(process.env.PORT ?? 3000),
    llmBaseUrl: process.env.LLM_BASE_URL!,
    llmApiKey: process.env.LLM_API_KEY!,
    llmModel: process.env.LLM_MODEL!,
};
