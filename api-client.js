"use strict";

(() => {
  const baseUrl = `${window.location.origin}/api`;

  async function request(path, options = {}) {
    const { timeoutMs = 15000, ...fetchOptions } = options;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${baseUrl}${path}`, {
        ...fetchOptions,
        signal: controller.signal,
        headers: { Accept: "application/json", ...(fetchOptions.headers || {}) }
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload || payload.success !== true) {
        throw new Error(payload?.error?.message || `The backend returned an unexpected response (${response.status}).`);
      }
      return payload.data;
    } catch (error) {
      if (error.name === "AbortError") {
        throw new Error("The request timed out. Check the backend connection, then retry.");
      }
      if (error instanceof TypeError) {
        throw new Error("The backend could not be reached. Check the connection, then retry.");
      }
      throw error;
    } finally {
      window.clearTimeout(timeout);
    }
  }

  window.TraceLensAPI = { request };
})();
