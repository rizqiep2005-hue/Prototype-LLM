import { getBudgetLimitTool } from "./getBudgetLimit";
import { getCommodityPricesTool } from "./getCommodityPrices";
import { calculateEstimatedCostTool } from "./calculateEstimatedCost";
import { forecastPricesTool } from "./forecastPrices";


export const tools = [getCommodityPricesTool, calculateEstimatedCostTool, getBudgetLimitTool, forecastPricesTool];

export const toolMap = new Map(tools.map((tool) => [tool.name, tool]));

export const toolSchemas = tools.map((tool) => ({
    type: "function" as const,
    function: { name: tool.name, description: tool.description, parameters: tool.parameters},
}));