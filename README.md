# NexTxAi

## Project Purpose
NexTxAi is an AI-powered image generation platform built for professional and commercial use. It allows users to transform reference images into high-quality, stylized outputs using a curated library of AI presets. The platform simplifies accessing high-end AI image generation models by wrapping multiple AI models behind a clean, preset-driven interface. Users choose a visual style, upload a reference image, select a quality level, and the system handles the complex prompt engineering and model selection.

## How the Website Works
1. **Landing & Auth**: Users land on the homepage and authenticate via Supabase Auth (Email/Password or Google OAuth).
2. **Dashboard**: Authenticated users access the dashboard to view Presets, Gallery, Billing, and Settings.
3. **Generation Workspace**: Users select a preset and configure:
   - Reference image
   - Aspect ratio (e.g., 1:1, 16:9, 9:16)
   - Quality level (Standard 1K, HD 2K, Ultra 4K)
4. **Processing**: The backend calculates the exact credit cost, deducts it automatically, and routes the request to the optimal AI model (e.g., Gemini Flash, Nano Banana, Ideogram, Flux) based on the preset's hidden prompt.
5. **Result**: The output is stored in Cloudflare R2 and served instantly to the user's gallery via CDN.

## Setup Steps
1. Clone the repository and install dependencies using `npm install`.
2. Configure environment variables (see `DEPLOYMENT.md`).
3. Run the development server with `npm run dev`.

## Folder Structure
- `src/app/api/generate/route.ts`: Core API for image generation.
- `src/lib/constants/`: Pricing, resolutions, and AI model configurations.
- `src/lib/services/`: Business logic, cost calculation engine.
- `src/lib/ai-clients/`: Model routing and direct integrations (e.g., Google AI).
- `src/components/`: Reusable React components (UI, pricing, generation panel).
- `src/lib/stripe/`: Stripe configuration and webhook handling for credits.
