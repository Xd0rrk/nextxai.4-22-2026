import { Inngest } from "inngest";

// ARCH-04: Central Inngest client for background jobs.
// This handles retries, delays, and event-driven workflows.
export const inngest = new Inngest({ id: "nextxai" });
