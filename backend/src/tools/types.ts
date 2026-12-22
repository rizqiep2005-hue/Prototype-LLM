export interface ToolContext{
    conversationId: string;
}

export interface Tool {
    name : string;
    description: string;
    parameters: Record<string, unknown>;
    needsApproval: boolean;
    handler: (args: any, ctx: ToolContext) => unknown;
}
