"use strict";

const express = require("express");
const { config } = require("../config");
const { createAnalysisRouter } = require("./analysis");
const { createRepositoryRouter } = require("./repositories");

function createApiRouter(services, options = {}) {
  const router = express.Router();
  const aiAnalysisEnabled = options.aiAnalysisEnabled ?? config.aiAnalysisEnabled;
  router.get("/health", (req, res) => {
    res.json({
      success: true,
      data: {
        status: "ok",
        github: { authenticationConfigured: Boolean(config.githubToken) },
        ai: {
          provider: services.aiService.providerName,
          configured: services.aiService.configured,
          analysisEnabled: aiAnalysisEnabled,
          connectivity: "not_checked",
          missingSettings: services.aiService.missingSettings || [],
          configurationError: services.aiService.configurationError || ""
        }
      }
    });
  });
  router.use("/repositories", createRepositoryRouter(services, {
    aiAnalysisEnabled,
    aiProviderLimit: options.aiProviderLimit
  }));
  router.use("/analysis", createAnalysisRouter(services.analysisService));
  return router;
}

module.exports = { createApiRouter };
