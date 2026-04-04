# NexTxAi: Final Dev Architecture & System Integration Plan

## 1. Core Philosophy
NexTxAi operates on a dual-infrastructure model that separates structured data from heavy media storage. This ensures high performance, cost-efficiency, and long-term scalability.

*   **Supabase**: The "Brain" (Data Layer). Stores all structured data, user profiles, metadata, logic state, and tracking information.
*   **Cloudflare R2**: The "Storage" (File Layer). Stores all generated AI results and compressed versioning. (Note: Original user uploads are transient and NOT stored).

## 2. Shared Responsibility Model

### Supabase Roles (Data Layer)
- **User Management**: Authentication and persistent profile data.
- **Generation Tracking**: Records each job, its status, metadata used, and processing metrics.
- **Limits & Logic**: Current usage counters and feature flags.
- **Metadata**: Pointers to R2 storage paths (never store actual binary files in Postgres).

### Cloudflare R2 Roles (File Layer)
- **AI Outputs**: Final generated images after worker processing.
- **CDN/Delivery**: Serves images via high-speed, cost-effective R2 buckets.

## 3. High-Level System FloW
`Next.js Frontend` → `Backend API (Node/Edge)` → `Supabase (Metadata & State)` → `R2 (Files)` → `AI Worker (Image Processing)`

## 4. The Generation Pipeline (Step-by-Step)

1.  **Trigger**: User selects a preset and uploads an image via the Frontend.
2.  **API Validation**: Backend verifies user status, validates credit balance for the selected preset/quality, and checks global R2 storage/request limits.
3.  **Transient Processing**: 
    - Original image is passed directly to the AI Worker in the request payload (stored only in-memory during processing).
4.  **Metadata Record**:
    - A record is created in the Supabase `generations` table with `status = 'pending'`.
    - Stores the initial prompt, preset, and model metadata (Never stores original image paths/URLs).
5.  **Job Hand-off**: Job is pushed to the AI Worker (providing Generation ID and the transient Image Data).
6.  **AI Execution**:
    - Worker receives the transient image data.
    - Worker runs image processing/AI model.
7.  **Final Storage**:
    - Output image is uploaded to R2 at `/dev/{user_id}/generated/{generation_id}.webp`.
8.  **Completion**:
    - Supabase record is updated with `status = 'completed'`, final R2 URL, metadata, and analytics (processing time).

## 5. R2 Global Controls (Dev Mode)
To protect resources during development, strict global limits are enforced at the Backend API level:

- **Total Storage Ceiling**: 10 GB
- **Total Requests Interval**: 999,999 per month
- **Max File Size**: 20 MB

**Error Codes**:
- `storage_limit_reached_global`: Block uploads if 10GB is exceeded.
- `request_limit_reached_global`: Block operations if R2 request limit is reached.

## 6. Access & Security Rules
- **No Direct R2 Access**: The Frontend must never talk to R2 directly. All storage operations go through the Backend.
- **Signed/Public URLs**: Frontend fetches images using either short-lived signed URLs or optimized public R2 delivery paths.
- **Source of Truth**: Supabase is the ONLY source of truth for application state. If it isn't in Supabase, it doesn't exist for the UI.

## 7. AI Worker Logic Constraints
Workers are strictly processing engines:
- **READ** metadata and source files.
- **PROCESS** AI models.
- **WRITE** output files and update job status.
- **NO** complex business logic or separate database state management.

## 8. Database Tracking Requirements
The `generations` table must include these fields for AI analytics and integration health:
- `model_name` (e.g., "Flux-1-Dev")
- `model_version` (e.g., "v1.2")
- `resolution` (e.g., "1024x1024")
- `quality_level` (e.g., "standard", "hd", "ultra")
- `credits_used` (The specific credit value deducted for this generation)
- `processing_time_ms` (Exact duration of AI worker activity)
- `r2_generated_path` (Internal path format: `/dev/...`)


## 9. NexTxAi Credit & Pricing System
NexTxAi uses an **unlocked credit system** for paid users. Instead of gating features (resolutions, models, or presets), the system applies dynamic credit consumption based on quality and complexity. 

### 9.1 Credit Consumption Formula
Every generation's cost is calculated dynamically using the following formula:
**Final Cost = [Base Preset Cost] × [Resolution Multiplier] × [Model Multiplier]**

#### A. Base Preset Costs (Initial Estimate)
| Preset Category | Description | Base Cost |
|----------------|-------------|-----------|
| **Standard** | Basic product images | 1 |
| **Enhanced** | Better lighting & details | 2 |
| **Advanced** | Complex scenes | 3 |
| **Premium** | High-end visuals/Ad style | 5 |

#### B. Resolution Multipliers (Paid Users)
| Resolution Level | Name | Dimensions | Multiplier |
|------------------|------|------------|------------|
| **Standard** | 1K | 1024 × 1024 | 1.0x |
| **Medium** | High | 2048 x 2048 | 1.5x |
| **High** | Ultra | 4K+ | 2.5x – 3.0x |

#### C. Model Multipliers
| Model Type | Examples | Cost Multiplier |
|------------|----------|-----------------|
| **Basic** | Fast/Efficient models | 1.0x |
| **Standard** | Balanced models | 1.1x – 1.3x |
| **Advanced** | High-fidelity models | 1.5x – 2.0x |
| **Premium** | SOTA / Ad-quality | 2.5x+ |

### 9.2 Subscription Tiers

#### Free Tier
- **Constraints**: Limited daily usage, Standard resolution only, Watermarked, Slow processing queue.

#### Paid Monthly Plans (Starter, Pro, Ultimate)
**Core Principle**: No feature gating. Full access to ALL presets, resolutions, and models. Limits are dictated only by available credits.

| Plan | Monthly Price | Credits | Key Features |
|------|---------------|---------|--------------|
| **Starter** | $2.99 | 80 | No watermark, Unlocked Access, Dynamic Scaling. |
| **Pro** | $9.99 | 300 | No watermark, Unlocked Access, Priority Queue. |
| **Ultimate** | $14.99 | 700 | No watermark, Unlocked Access, Ultra-Priority Queue. |

### 9.3 Credit Lifecycle
- **Expiry**: Credits reset monthly upon billing cycle renewal. **No rollover**.
- **Add-ons**: 100 ($4.99), 250 ($9.99), 500 ($18.99).

## 10. Backend Logic & Cost Control

### 10.1 Model Routing
The system dynamically selects the AI model based on the Preset name and user-selected Quality Level.
- **Simple Presets**: Routed to cost-efficient models.
- **Complex/Ad Presets**: Routed to high-end advanced models.

### 10.2 Usage Throttling
- **Soft Throttle**: If a user consumes credits at an abnormally high rate, the system automatically reduces their processing priority without blocking usage.
- **Hard Enforcement**: High-cost models are strictly locked if a user's credit balance is insufficient or if Tier constraints apply.

## 11. UX Guidelines & Messaging

### 11.1 Dynamic UI Feedback
The UI must communicate value through dynamic feedback.
- **Live Cost Update**: Show exactly how many credits the current selection (Preset + Resolution) will consume before generation.
- **Resolution Selector**: Provide a clear toggle between Standard, High, and Ultra (exclusive to paid users).

### 11.2 Simplicity over Complexity
- **Show**: Preset Name, Resolution Selector, Credit Cost.
- **Hide**: Model Names, internal cost multipliers.

### 11.3 Premium Messaging
Display a subtle prompt when selecting High/Ultra or Advanced presets:
> "This will use more credits due to higher quality."

## 12. Profit Strategy & Optimization

### 12.1 Target Margins
Target a **40–50% margin** on all paid tiers. This is achieved via usage caps on premium models, no credit rollover, and tiered quality pricing.

### 12.2 Future Roadmap
1.  **Provider Negotiation**: Target 30-70% cost reduction through bulk API contracts.
2.  **Dynamic Routing**: Optimize model switching based on real-time cost-performance metrics.
3.  **Result Caching**: Implement fingerprinting to reuse similar generation results where applicable.

## 13. AI Agent Infrastructure (MCP)
NexTxAi implements the Model Context Protocol (MCP) to provide an automated, agentic environment for backend operations.

- **Unified Tool Interface**: AI agents use MCP plugins to directly check database state, observe R2 cloud storage, and interact with the Stripe payment gateway.
- **Security**: The MCP server is authenticated using explicit, highly-scoped API keys (e.g., `SUPABASE_ACCESS_TOKEN`).
- **Operations**: Enables continuous integration checks and automated database management without exposing raw credentials to the frontend.

## 14. Resilience & Retries
The backend is designed for high availability using a state machine for AI workers.

- **Idempotency**: The worker immediately exits if a job status is already `completed`.
- **Automatic Retries**: Jobs encountering transient errors increment their retry count (maximum 2 retries). Upon encountering an error, the job reverts to `pending` status to attempt an automatic recovery. If retries are exhausted, a final `failed` status is recorded along with the error log.
- **Client Polling**: The frontend utilizes a non-blocking UI that polls the API for generation completion, resilient to temporary network disruptions.

---
> [!IMPORTANT]
> This document is the definitive guide for all future development. Any changes to the architecture must be documented here first.
