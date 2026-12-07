"use strict";

const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { config } = require("../config");
const { createRepositoryController } = require("../controllers/repository-controller");
const { asyncHandler } = require("../utils/async-handler");

function createRepositoryRouter(services, options = {}) {
  const router = express.Router();
  const controller = createRepositoryController(services);
  const aiAnalysisEnabled = options.aiAnalysisEnabled ?? config.aiAnalysisEnabled;
  const aiProviderLimit = options.aiProviderLimit ?? 20;
  const analysisRateLimit = rateLimit({
    windowMs: 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => res.status(429).json({
      success: false,
      error: { code: "RATE_LIMITED", message: "Too many analysis requests. Please try again later." }
    })
  });
  const aiProviderBudgetLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: aiProviderLimit,
    keyGenerator: () => "ai-provider-global",
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.body?.useAi !== true,
    handler: (_req, res) => res.status(429).json({
      success: false,
      error: { code: "AI_PROVIDER_BUDGET_REACHED", message: "The shared AI analysis limit has been reached. Please try again later." }
    })
  });
  const aiAnalysisGate = (req, res, next) => {
    if (req.body?.useAi === true && !aiAnalysisEnabled) {
      return res.status(403).json({
        success: false,
        error: { code: "AI_ANALYSIS_DISABLED", message: "AI-assisted analysis is disabled for this deployment. Rule-based analysis remains available." }
      });
    }
    return next();
  };

  router.post("/validate", asyncHandler(controller.validateRepository));
  router.get("/:owner/:repo/pulls", asyncHandler(controller.listPullRequests));
  router.get("/:owner/:repo/pulls/:pullNumber/files", asyncHandler(controller.getPullRequestFiles));
  router.get("/:owner/:repo/pulls/:pullNumber", asyncHandler(controller.getPullRequest));
  router.post("/:owner/:repo/pulls/:pullNumber/analyze", aiAnalysisGate, aiProviderBudgetLimit, analysisRateLimit, asyncHandler(controller.analyzePullRequest));
  router.get("/:owner/:repo/documentation", asyncHandler(controller.getDocumentation));

  return router;
}

module.exports = { createRepositoryRouter };
