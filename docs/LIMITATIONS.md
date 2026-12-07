# Limitations

- **Public repositories only:** no per-user GitHub OAuth or private repository support.
- **Bounded retrieval:** at most 300 changed files, 12 documents, 64 KB per document, and 240 KB total documentation. GitHub may omit some diff patches.
- **Limited rules:** the rule engine handles a small set of configuration defaults/ranges and exported-symbol cases. It cannot establish that all documentation is correct.
- **Test sources are excluded:** test/spec files are not treated as runtime configuration, avoiding findings based on fixture values.
- **AI is optional and disabled by default:** `AI_ANALYSIS_ENABLED=true` explicitly permits public AI requests. A shared per-instance hourly cap supplements the per-IP limit but is not a cross-instance budget; configure provider-side spending limits. Matched code/documentation excerpts do not establish that an AI interpretation or recommendation is correct. Rule-based analysis remains available.
- **No upload:** the upload page is explicitly unavailable. Local files are not selected, uploaded, stored, or analyzed.
- **Ephemeral results:** analysis records are in memory for up to 30 minutes and disappear on restart; there is no durable history.
- **Basic rate limits:** analysis is capped at five requests per client IP per minute; when enabled, AI analysis is also capped at 20 requests per hour per server instance. Limits are in-memory, there is no user authentication, and there is no cross-instance quota.
- **No CI gate:** this version is a web workflow, not an automatic pull-request status check.
- **Separate scaffold:** `backend/app` is a health-only FastAPI scaffold and is not part of the production Express deployment.
