# QuizNova v3 — release status (30 November 2026)

**Live website:** https://quiznova-priti-2026.web.app
**Firebase project:** quiznova-priti-2026 (Spark; no billing activated)

Verified on the connected Mac:
- npm dependency installation succeeded after matching Firebase 12 with rules-unit-testing 5.
- `npm test`: 16/16 passed.
- `npm run build`: TypeScript and Vite production build passed. Large-chunk size warnings remain (Three.js/Firebase); they are not build failures.
- Firestore emulator integration: 3/3 passed (host and member authorization, private answers, immutable answers and deadlines, publication and unpublication).
- Three-context browser emulator test passed: registration, quiz creation, PIN joins by registered and anonymous players, answers, refresh recovery, host reveal, leaderboard, result persistence, reports, XP and mobile layout.
- Firebase CLI deployed Authentication (anonymous, email/password), Firestore rules, indexes and static hosting successfully. Google provider was visible as enabled in the console.
- Production smoke: `/`, `/auth`, `/join` each returned HTTP 200, correct headings rendered, no mobile overflow, zero page errors at 390px. Full production multiplayer was not load-tested; the comprehensive game test was on local emulators.
- Firebase AI Logic UI is implemented with Gemini Developer API, PDF/TXT inputs and validation. Separate Gemini terms and production App Check registration must be completed by the project owner before live generation; a real Gemini request has not yet been verified.

The free edition uses host-trusted scoring, not a trusted cloud function. There is no guaranteed anti-cheat or unlimited free usage. See README for limitations and setup. This source-only download omits the generated lockfile and build output; the Desktop handover ZIP includes the lockfile. No account credentials, service-account JSON, Gemini secrets, or .env.local are packaged.
