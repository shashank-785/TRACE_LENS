"use strict";

(() => {
  const API_BASE_URL = `${window.location.origin}/api`;

  async function request(path, options = {}) {
    const timeoutMs = Number(options.timeoutMs) || 15000;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        signal: controller.signal,
        headers: { Accept: "application/json", ...(options.headers || {}) }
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

  window.TraceLensAPI = { baseUrl: API_BASE_URL, request };
})();
