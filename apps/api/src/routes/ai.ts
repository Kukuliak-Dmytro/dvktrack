import { Hono } from "hono";
import { convertToModelMessages, generateText, isStepCount, streamText } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { requireAuth } from "../middleware/auth";
import { getActiveModelInfo, getLLMModel } from "../lib/ai/adapter";
import { aiLogger } from "../lib/ai/logger";
import { buildSystemPrompt } from "../lib/ai/system-prompt";
import { getAgentTools } from "../lib/ai/tools";
import type { AppEnv } from "../types";

const TRANSCRIBE_INSTRUCTION = `You are an expert multilingual speech-to-text transcriber for a food, nutrition, and meal logging application.
Transcribe the user's spoken audio into text accurately.
The user is speaking in Ukrainian or English. They are describing what they ate, meal names, ingredients, portion sizes, or nutritional weights.

Strict rules:
1. Return ONLY the transcribed text verbatim.
2. Do NOT add any preamble, conversational replies, polite remarks, quotation marks, or explanations.
3. If the audio contains only silence, background noise, or no recognizable speech, return an empty string.`;

function canonicalArgsKey(args: unknown): string {
  if (!args || typeof args !== "object") return "";
  const sortObj = (obj: unknown): unknown => {
    if (obj === null || typeof obj !== "object") return obj;
    if (Array.isArray(obj)) return obj.map(sortObj);
    const sortedKeys = Object.keys(obj as Record<string, unknown>).sort();
    const result: Record<string, unknown> = {};
    for (const key of sortedKeys) {
      result[key] = sortObj((obj as Record<string, unknown>)[key]);
    }
    return result;
  };
  return JSON.stringify(sortObj(args));
}

const ZERO_ARG_TOOLS = new Set([
  "get_weight_loss_progress",
  "get_nutrition_goals",
  "get_available_dishes",
]);

export const aiRoute = new Hono<AppEnv>()
  .get("/model", (context) => {
    return context.json(getActiveModelInfo(context.env));
  })
  .get("/logs", requireAuth, (context) => {
    return context.json({
      logs: [],
      source: "cloudflare-workers-logs",
      note: "Structured JSON logs are emitted to Cloudflare Workers Logs (use `wrangler tail` or Cloudflare Dashboard).",
    });
  })
  .get("/sessions", requireAuth, async (context) => {
    const sessions = await context.var.db.chatSession.findMany({
      where: { userId: context.var.userId },
      orderBy: { updatedAt: "desc" },
      take: 20,
      include: {
        _count: { select: { messages: true } },
      },
    });
    return context.json({ sessions });
  })
  .post("/sessions", requireAuth, async (context) => {
    const body = (await context.req.json().catch(() => ({}))) as { title?: string };
    const title = body.title?.trim() || "Новий діалог";
    const session = await context.var.db.chatSession.create({
      data: { userId: context.var.userId, title },
    });
    return context.json({ session }, 201);
  })
  .get("/sessions/:id", requireAuth, async (context) => {
    const sessionId = context.req.param("id");
    const session = await context.var.db.chatSession.findFirst({
      where: { id: sessionId, userId: context.var.userId },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
      },
    });

    if (!session) {
      return context.json({ error: "Session not found" }, 404);
    }

    const hydratedSession = {
      ...session,
      messages: session.messages.map((msg) => ({
        ...msg,
        toolCalls: msg.toolCalls ? JSON.parse(msg.toolCalls) : null,
      })),
    };

    return context.json({ session: hydratedSession });
  })
  .delete("/sessions/:id", requireAuth, async (context) => {
    const sessionId = context.req.param("id");
    const existing = await context.var.db.chatSession.findFirst({
      where: { id: sessionId, userId: context.var.userId },
    });

    if (!existing) {
      return context.json({ error: "Session not found" }, 404);
    }

    await context.var.db.chatSession.delete({ where: { id: sessionId } });
    return context.json({ success: true });
  })
  .post("/transcribe", requireAuth, async (context) => {
    const startTime = Date.now();
    try {
      const formData = await context.req.formData();
      const file = formData.get("audio");

      if (!(file instanceof File) || file.size === 0) {
        return context.json({ error: "Audio file is required" }, 400);
      }

      const apiKey = context.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        return context.json({ error: "GEMINI_API_KEY is not configured" }, 500);
      }

      const audioBytes = new Uint8Array(await file.arrayBuffer());
      const mimeType = (file.type || "audio/webm").split(";")[0].trim() || "audio/webm";
      const modelName = context.env.GEMINI_TRANSCRIBE_MODEL || context.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
      const google = createGoogleGenerativeAI({ apiKey });

      const { text } = await generateText({
        model: google(modelName),
        system: TRANSCRIBE_INSTRUCTION,
        abortSignal: AbortSignal.timeout(25_000),
        messages: [
          {
            role: "user",
            content: [
              { type: "file", data: audioBytes, mediaType: mimeType },
              { type: "text", text: "Transcribe this audio." },
            ],
          },
        ],
      });

      const cleanText = text
        .trim()
        .replace(/^["'«»]+|["'«»]+$/g, "")
        .replace(/^Транскрипція:\s*/i, "")
        .trim();

      aiLogger.logOutput({
        userId: context.var.userId,
        text: `[transcribe ${file.size}B ${mimeType}] ${cleanText}`,
        toolCallsCount: 0,
        durationMs: Date.now() - startTime,
      });

      return context.json({ text: cleanText });
    } catch (error) {
      aiLogger.logError({
        userId: context.var.userId,
        error,
        context: "POST /api/ai/transcribe",
      });
      const message = error instanceof Error ? error.message : "Transcription failed";
      return context.json({ error: message }, 500);
    }
  })
  .post("/chat", requireAuth, async (context) => {
    const userId = context.var.userId;
    const db = context.var.db;
    const startTime = Date.now();

    const body = (await context.req.json()) as {
      messages?: Array<{ role: string; content?: string; parts?: Array<{ type?: string; text?: string }> }>;
      sessionId?: string;
      currentDate?: string;
      imageDataUrl?: string;
      imageUrl?: string;
      imageUrls?: string[];
      imageDataUrls?: string[];
    };

    const { messages, sessionId, currentDate, imageDataUrl, imageUrl, imageUrls, imageDataUrls } = body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return context.json({ error: "Messages array is required" }, 400);
    }

    const allImageUrls: string[] = Array.isArray(imageUrls)
      ? imageUrls.filter((u): u is string => typeof u === "string" && u.trim().length > 0)
      : typeof imageUrl === "string" && imageUrl.trim().length > 0
      ? [imageUrl.trim()]
      : [];

    const allImageDataUrls: string[] = Array.isArray(imageDataUrls)
      ? imageDataUrls.filter((d): d is string => typeof d === "string" && d.startsWith("data:image/"))
      : typeof imageDataUrl === "string" && imageDataUrl.startsWith("data:image/")
      ? [imageDataUrl]
      : [];

    const extractText = (
      msg: { content?: string; parts?: Array<{ type?: string; text?: string }> } | undefined
    ): string => {
      if (!msg) return "";
      if (typeof msg.content === "string") return msg.content;
      if (Array.isArray(msg.parts)) {
        return msg.parts
          .filter((p) => p.type === "text" && typeof p.text === "string")
          .map((p) => p.text)
          .join("\n");
      }
      return "";
    };

    let activeSession = sessionId
      ? await db.chatSession.findFirst({ where: { id: sessionId, userId } })
      : null;

    if (!activeSession) {
      const firstUserMsg = messages.find((m) => m.role === "user");
      const userText = extractText(firstUserMsg);
      const title = userText ? userText.slice(0, 40) : "Новий діалог";
      activeSession = await db.chatSession.create({
        data: { userId, title },
      });
    }

    const currentSessionId = activeSession.id;
    const latestUserMessage = [...messages].reverse().find((m) => m.role === "user");
    const latestUserText = extractText(latestUserMessage);

    const storedImageUrl =
      allImageUrls.length > 1
        ? JSON.stringify(allImageUrls)
        : allImageUrls[0] || null;

    if (latestUserText || allImageUrls.length > 0) {
      await db.chatMessage.create({
        data: {
          sessionId: currentSessionId,
          role: "user",
          content: latestUserText || "",
          imageUrl: storedImageUrl,
        },
      });
    }

    aiLogger.logInput({
      sessionId: currentSessionId,
      userId,
      userMessage: latestUserText || (allImageUrls.length > 0 ? `[${allImageUrls.length} зображень]` : ""),
      totalMessages: messages.length,
    });

    const rawTools = getAgentTools(db, userId, {
      defaultImageUrl: allImageUrls[0] || null,
    });
    const systemPrompt = buildSystemPrompt({
      currentDate,
      hasAttachedImage: allImageUrls.length > 0 || allImageDataUrls.length > 0,
    });
    const model = getLLMModel(context.env);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rawModelMessages = await convertToModelMessages(messages as any);

    // Sanitize historical messages for Gemini's strict turn ordering:
    // strip dangling tool-call / tool-result turns from prior or failed turns.
    const modelMessages = rawModelMessages
      .map((msg) => {
        if (msg.role === "tool") return null;
        if (msg.role === "assistant" && Array.isArray(msg.content)) {
          const textParts = msg.content.filter(
            (part) => part.type === "text" && typeof part.text === "string" && part.text.trim().length > 0
          );
          if (textParts.length === 0) return null;
          return { ...msg, content: textParts };
        }
        return msg;
      })
      .filter((m): m is NonNullable<typeof m> => m !== null);

    if (allImageDataUrls.length > 0) {
      const lastUserIndex = modelMessages.findLastIndex((m) => m.role === "user");
      if (lastUserIndex !== -1 && modelMessages[lastUserIndex].role === "user") {
        const userMsg = modelMessages[lastUserIndex];
        const existingContent = (
          Array.isArray(userMsg.content)
            ? userMsg.content
            : [{ type: "text" as const, text: String(userMsg.content || "") }]
        ).filter((part) => !(part.type === "text" && !part.text.trim()));

        const imageParts = allImageDataUrls.map((dataUri) => ({
          type: "image" as const,
          image: new URL(dataUri),
        }));

        (userMsg as { content: unknown }).content = [...existingContent, ...imageParts];
      }
    }

    const executedToolKeys = new Set<string>();
    const executionCache = new Map<string, unknown>();
    let hadConsecutiveDuplicate = false;

    const tools: typeof rawTools = {} as typeof rawTools;
    for (const [toolName, toolDef] of Object.entries(rawTools)) {
      const anyToolDef = toolDef as unknown as {
        execute?: (args: unknown, options: unknown) => PromiseLike<unknown>;
      };
      if (!anyToolDef.execute) {
        (tools as Record<string, unknown>)[toolName] = toolDef;
        continue;
      }
      const originalExecute = anyToolDef.execute.bind(anyToolDef);
      (tools as Record<string, unknown>)[toolName] = {
        ...anyToolDef,
        execute: async (args: unknown, options: unknown) => {
          const toolCallKey = `${toolName}:${canonicalArgsKey(args)}`;
          if (executedToolKeys.has(toolCallKey)) {
            hadConsecutiveDuplicate = true;
            return executionCache.get(toolCallKey) ?? { isDuplicateConsecutive: true };
          }
          executedToolKeys.add(toolCallKey);
          const execRes = await originalExecute(args, options);
          executionCache.set(toolCallKey, execRes);
          return execRes;
        },
      };
    }

    const result = streamText({
      model,
      system: systemPrompt,
      messages: modelMessages,
      tools,
      temperature: 0.1,
      stopWhen: isStepCount(15),
      prepareStep: ({ stepNumber, steps }) => {
        if (steps.length > 0) {
          const allExecutedTools = steps.flatMap(
            (s) => s.toolCalls?.map((tc) => tc.toolName) ?? []
          );
          const executedZeroArgTools = allExecutedTools.filter((name) =>
            ZERO_ARG_TOOLS.has(name)
          );

          if (hadConsecutiveDuplicate || stepNumber >= 14) {
            return { activeTools: [] };
          }

          if (executedZeroArgTools.length > 0) {
            const availableTools = (Object.keys(tools) as (keyof typeof tools)[]).filter(
              (name) => !executedZeroArgTools.includes(name)
            );
            return { toolChoice: "auto", activeTools: availableTools };
          }
        }
        return {};
      },
      onError: ({ error }) => {
        aiLogger.logError({
          sessionId: currentSessionId,
          userId,
          error,
          context: "streamText.onError",
        });
      },
      onStepFinish: (step) => {
        if (step.toolCalls?.length) {
          for (const tc of step.toolCalls) {
            const anyTc = tc as Record<string, unknown>;
            aiLogger.logToolCall({
              sessionId: currentSessionId,
              userId,
              toolName: tc.toolName,
              toolCallId: tc.toolCallId,
              args: anyTc.input ?? anyTc.args,
            });
          }
        }
        if (step.toolResults?.length) {
          for (const tr of step.toolResults) {
            const anyTr = tr as Record<string, unknown>;
            aiLogger.logToolResult({
              sessionId: currentSessionId,
              userId,
              toolName: tr.toolName,
              toolCallId: tr.toolCallId,
              result: anyTr.output ?? anyTr.result,
            });
          }
        }
      },
      onFinish: (event) => {
        const durationMs = Date.now() - startTime;
        let responseContent = event.text || "";
        if (
          responseContent.trim().startsWith('{"name":') &&
          responseContent.includes('"arguments":')
        ) {
          responseContent = "";
        }

        aiLogger.logOutput({
          sessionId: currentSessionId,
          userId,
          text: responseContent,
          toolCallsCount: event.toolCalls?.length || 0,
          durationMs,
          finishReason: event.finishReason,
          usage: event.usage,
        });

        // Use executionCtx.waitUntil so D1 writes finish cleanly even after stream ends
        const persistTask = (async () => {
          try {
            await db.chatMessage.create({
              data: {
                sessionId: currentSessionId,
                role: "assistant",
                content: responseContent,
                toolCalls:
                  event.toolCalls && event.toolCalls.length > 0
                    ? JSON.stringify(event.toolCalls)
                    : null,
              },
            });
            await db.chatSession.update({
              where: { id: currentSessionId },
              data: { updatedAt: new Date() },
            });
          } catch (err) {
            aiLogger.logError({
              sessionId: currentSessionId,
              userId,
              error: err,
              context: "persist_assistant_message",
            });
          }
        })();

        context.executionCtx.waitUntil(persistTask);
      },
    });

    return result.toUIMessageStreamResponse({
      headers: {
        "x-session-id": currentSessionId,
      },
    });
  });
