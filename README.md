

# AMANDA AI — Starter Project

A responsive web/PWA starter for AMANDA, with a Node.js API backend, configurable OpenAI-compatible chat endpoint, conversation modes, browser speech input/output, language selection and prayer/learning/business prompts.

## Requirements

- Node.js 20+
- An API key and model name from an AI provider that supports the OpenAI Chat Completions API format.

## Run locally

1. Copy `.env.example` to `.env`.
2. Put your provider API key and model name in `.env`.
3. Run `npm install`.
4. Run `npm start`.
5. Open http://localhost:3000.

Never put the AI API key in `public/` or browser JavaScript. Keep `.env` private.

## Deploy to Render

1. Push this folder to a Git repository.
2. Create a new Render Web Service from the repository.
3. Render can use `render.yaml`, or set build command `npm install` and start command `npm start`.
4. Add `AI_API_KEY`, `AI_MODEL`, and optionally `AI_BASE_URL` in Render Environment.
5. Deploy and check `/api/health`.

## Android and iPhone

This is a mobile-friendly Progressive Web App. Users can install it from a supported mobile browser using its Add to Home Screen / Install option.

For store-distributed native packages, wrap the web app with Capacitor in a later phase:

- `npm install @capacitor/core @capacitor/cli`
- `npx cap init AMANDA com.example.amanda --web-dir=public`
- Add native platforms using Capacitor's current Android/iOS setup instructions.

A native build requires Android Studio for Android and macOS with Xcode for iOS.

## Included now

- Responsive dashboard and navigation
- AI chat endpoint with server-side API key
- Assistant, business, learning, prayer and creative modes
- Language preference prompt for English, Shona, Ndebele, French, Spanish, Portuguese, Swahili, Arabic, Chinese, Japanese and Hindi
- Browser speech recognition where supported
- Browser text-to-speech using voices installed on the device
- PWA manifest and basic app-shell service worker
- Basic security headers, request size limit and rate limiting

## Not included yet

- Real human-like avatar, facial animation or lip sync
- True real-time voice/video calls or WebRTC rooms
- Guaranteed native-quality Shona/Ndebele speech recognition or voices
- Web search integration
- User accounts, database-backed chat history and cross-device memory
- File upload/analysis, payments, admin dashboard and app-store publishing
- Licensed catalogue playback for commercial songs

These require additional APIs, infrastructure, testing, permissions and (for some features) paid services. Browser speech quality and available languages depend on the user's device/browser. The app does not promise 100% accuracy.

## Production checklist

Before public launch, add authentication, durable database storage, per-user quotas, abuse monitoring, CSRF/origin protections appropriate to your deployment, privacy policy, terms, backup strategy, observability, provider spend limits and security review.
