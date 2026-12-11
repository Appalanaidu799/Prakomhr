import { GoogleGenAI } from "@google/genai";
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireTroubleshootingAdmin, troubleshootingInput } from "./troubleshooting";
import type { TroubleshootingResult } from "./troubleshooting";
import { authenticationBrief, troubleshootingInstructions } from "./troubleshooting.server";

export const suggestAccessTroubleshooting = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: { issue: string }) => troubleshootingInput.parse(input))
  .handler(async ({ data, context }): Promise<TroubleshootingResult> => {
    const { data: allowed, error: accessError } = await context.supabase.rpc("is_authorized_admin");
    requireTroubleshootingAdmin(allowed, accessError !== null);

    const apiKey = process.env["GEMINI_API_KEY"];
    if (apiKey === undefined || apiKey === "") {
      return {
        advice: "",
        error: "GEMINI_API_KEY is not configured on the server yet.",
        reference: "",
      };
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } },
      });
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        config: {
          systemInstruction: `${troubleshootingInstructions}\n\n${authenticationBrief()}`,
        },
        contents: data.issue,
      });
      const advice = response.text?.trim() ?? "";
      if (advice.length === 0) {
        return {
          advice: "",
          error: "Gemini returned an empty response. No automatic retry was made.",
          reference: response.responseId ?? "",
        };
      }
      return {
        advice,
        error: "",
        reference: response.responseId ?? "",
      };
    } catch {
      return {
        advice: "",
        error:
          "AI advice could not be completed. Your issue has been kept; no automatic retry was made.",
        reference: "",
      };
    }
  });
