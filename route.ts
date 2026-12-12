import { MODELS } from "@/lib/store";

export const dynamic = "force-dynamic";

// Reports whether the server is configured. It never returns any secret value.
export function GET() {
  return Response.json({
    keyConfigured: Boolean(process.env.GEMINI_API_KEY),
    accessCodeRequired: Boolean(process.env.ACCESS_CODE),
    defaultModel: process.env.GEMINI_MODEL || MODELS[0].id,
  });
}
