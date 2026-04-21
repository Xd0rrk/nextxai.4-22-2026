# System Notes & Internal Logic

## Architecture Summary
NexTxAi operates on a dual-infrastructure model that separates structured data from heavy media storage:
* **Supabase** ("Brain" / Data Layer): Stores all structured data, user profiles, auth state, tracking information, and preset metadata. It uses Row Level Security (RLS) to ensure users can only access their data.
* **Cloudflare R2** ("Storage" / File Layer): Stores all generated AI results and serves them via CDN. Original user uploads are only kept temporarily during processing and immediately deleted.

## Workflow Explanation
1. **Validation**: The backend API first verifies the JWT token.
2. **Preset & Cost**: Looks up the selected preset. Uses the custom calculation formula (`Base Cost * Resolution Multiplier * Model Multiplier` or specific fixed values mapping models to exact cent prices like `1 Credit = $0.01`).
3. **Security Gates**: Enforces free-tier blocking of premium models, blocks 4K on premium models, and checks if user credits are sufficient.
4. **Credit Deduction**: Calls a Supabase RPC to atomically deduct credits.
5. **AI Execution**: Routes the payload (with the hidden prompt) to the optimal AI model via `model-router.ts`. 
6. **Storage & Refund**: On success, output goes to R2 and a DB record is updated. On failure, credits are explicitly refunded using another RPC.

## Resolution Logic
To maintain stable compute costs across ratios, all aspect ratios map strictly to standard megapixel equivalents:
- **Standard (1K)**: ~1.0 MP
- **High (2K)**: ~4.0 MP (Costs 2.5x more)
- **Ultra (4K)**: ~16.0 MP (Costs 5.0x more)

## AI Agent Behavior Notes (MCP & Guidelines)
- The backend leverages the **Model Context Protocol (MCP)** to allow AI agents to check database states, observe R2 storage, and interact with Stripe gateways securely without exposing credentials to the frontend.
- **Strict Adherence**: When modifying the generation logic or credit economy, an AI coding agent must strictly follow the mappings defined in `pricing.ts`, `resolutions.ts`, and `costCalculator.ts`. Do not reorder security gates in `/api/generate/route.ts`.
- **Secret Safety**: Keys like `GOOGLE_AI_API_KEY` are only ever sourced inside the specific model client file (e.g., `google-client.ts`).
- **Internal Masking**: Internal details like `hidden_prompt`, `model_used`, and `preferred_model` are never leaked back to the frontend API JSON response.
