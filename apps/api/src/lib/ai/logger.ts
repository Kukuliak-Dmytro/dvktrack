interface BaseLogParams {
  sessionId?: string | null;
  userId?: string | null;
}

interface InputLogParams extends BaseLogParams {
  userMessage: string;
  totalMessages: number;
}

interface ToolCallLogParams extends BaseLogParams {
  toolName: string;
  toolCallId?: string;
  args: unknown;
}

interface ToolResultLogParams extends BaseLogParams {
  toolName: string;
  toolCallId?: string;
  result: unknown;
}

interface OutputLogParams extends BaseLogParams {
  text: string;
  toolCallsCount: number;
  durationMs: number;
  finishReason?: string;
  usage?: unknown;
}

interface ErrorLogParams extends BaseLogParams {
  error: unknown;
  context?: string;
}

function emit(level: "INPUT" | "TOOL_CALL" | "TOOL_RESULT" | "OUTPUT" | "ERROR", data: Record<string, unknown>) {
  const payload = JSON.stringify({
    timestamp: new Date().toISOString(),
    component: "ai-agent",
    level,
    ...data,
  });
  if (level === "ERROR") {
    console.error(payload);
  } else {
    console.log(payload);
  }
}

export const aiLogger = {
  logInput(params: InputLogParams) {
    emit("INPUT", {
      sessionId: params.sessionId,
      userId: params.userId,
      userMessage: params.userMessage,
      totalMessages: params.totalMessages,
    });
  },
  logToolCall(params: ToolCallLogParams) {
    emit("TOOL_CALL", {
      sessionId: params.sessionId,
      userId: params.userId,
      toolName: params.toolName,
      toolCallId: params.toolCallId,
      args: params.args,
    });
  },
  logToolResult(params: ToolResultLogParams) {
    emit("TOOL_RESULT", {
      sessionId: params.sessionId,
      userId: params.userId,
      toolName: params.toolName,
      toolCallId: params.toolCallId,
      result: params.result,
    });
  },
  logOutput(params: OutputLogParams) {
    emit("OUTPUT", {
      sessionId: params.sessionId,
      userId: params.userId,
      textPreview: params.text.slice(0, 200),
      toolCallsCount: params.toolCallsCount,
      durationMs: params.durationMs,
      finishReason: params.finishReason,
      usage: params.usage,
    });
  },
  logError(params: ErrorLogParams) {
    const err = params.error;
    const formatted =
      err instanceof Error
        ? (() => {
            const apiErr = err as Error & {
              statusCode?: number;
              url?: string;
              responseBody?: string;
              data?: unknown;
            };
            return {
              name: apiErr.name,
              message: apiErr.message,
              statusCode: apiErr.statusCode,
              url: apiErr.url,
              responseBody: apiErr.responseBody,
              data: apiErr.data,
            };
          })()
        : err;
    emit("ERROR", {
      sessionId: params.sessionId,
      userId: params.userId,
      context: params.context,
      error: formatted,
    });
  },
};
