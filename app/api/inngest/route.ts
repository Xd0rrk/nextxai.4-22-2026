import { serve } from "inngest/next";
import { inngest } from "@/lib/inngest/client";
import { processGeneration } from "@/lib/inngest/functions";

// ARCH-04: Inngest API handler.
// This route is called by Inngest to execute background functions.
export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    processGeneration,
  ],
});
