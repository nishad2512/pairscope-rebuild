---
name: pairscope-api
description: Connect PairScope frontend screens to gateway endpoints and maintain Axios authentication and session behavior.
---

Read AGENTS.md and verify endpoint contracts in the user-service routes, controllers, and validators.
Put API calls and interceptors in frontend/src/lib/api.ts. Send requests through the same-origin gateway /api prefix.
Keep access tokens in memory and let the server manage refresh cookies. Share a refresh request between concurrent 401 responses and retry each request once.
Keep login, signup, and refresh outside the retry interceptor. Check admin authorization on the backend and surface server errors in the UI.
