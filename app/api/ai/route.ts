import { NextRequest, NextResponse } from "next/server";
import { generateAI } from "@/src/services/aiService.js";
import { ServiceError } from "@/src/lib/errors.js";

type AiType = "summary" | "actions" | "title";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const type = (body as { type?: string }).type as AiType | undefined;
  const content = (body as { content?: string }).content ?? "";

  if (type !== "summary" && type !== "actions" && type !== "title") {
    return NextResponse.json({ error: "invalid_type" }, { status: 400 });
  }

  try {
    const result = await generateAI(type, content);
    return NextResponse.json({
      text: result.text,
      ...(type === "actions" && "actionItems" in result
        ? { actionItems: result.actionItems }
        : {}),
    });
  } catch (error) {
    if (error instanceof ServiceError) {
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "internal_error", message: "AI request failed" },
      { status: 500 },
    );
  }
}
