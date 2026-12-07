"use strict";

(() => {
const API_BASE_URL = `${window.location.origin}/api`;
const byId = (id) => document.getElementById(id);

const repositoryForm = byId("liveRepositoryForm");
const repositoryInput = byId("liveRepositoryUrl");
const connectButton = byId("liveConnectButton");
const workflowStatus = byId("liveWorkflowStatus");
const prStatus = byId("livePrStatus");
const retryButton = byId("liveRetryButton");
const prRetryButton = byId("livePrRetryButton");
const pullRequestRows = byId("livePullRequestRows");
const pullRequestEmpty = byId("livePullRequestEmpty");
const pullRequestSkeleton = byId("livePullRequestSkeleton");
const prSearch = byId("livePrSearch");
const analyzeButton = byId("liveAnalyzeButton");
const analysisResult = byId("liveAnalysisResult");
const analysisProgress = byId("liveAnalysisProgress");
const resultTitle = byId("liveResultTitle");
const resultMessage = byId("liveResultMessage");
const viewResultsLink = byId("liveViewResults");
const repoPickerWrap = byId("repoPickerWrap");
const repoChip = byId("liveRepoChip");
const currentRepo = byId("liveCurrentRepo");
const headerGitHubStatus = byId("headerGitHubStatus");
const detailEmpty = byId("liveDetailEmpty");
const detailBody = byId("liveDetailBody");
const fileList = byId("liveFileList");
const documentList = byId("liveDocumentList");
const docsPageList = byId("liveDocsPageList");

let repository = null;
let pullRequests = [];
let selectedPullRequest = null;
let changedFiles = [];
let documents = [];
let requestSequence = 0;
let retryAction = null;
let prFilter = "all";
let prQuery = "";

function setWorkflowStatus(message, type = "", retry = null) {
  for (const element of [workflowStatus, prStatus]) {
    element.textContent = message;
    element.classList.toggle("error", type === "error");
    element.classList.toggle("success", type === "success");
  }
  retryAction = retry;
  const label = selectedPullRequest ? "Retry selected request" : "Retry repository request";
  for (const button of [retryButton, prRetryButton]) {
    button.hidden = typeof retry !== "function";
    button.textContent = label;
  }
}

function setHeaderStatus() {
  if (document.body.dataset.mode === "demo") return;
  headerGitHubStatus.textContent = repository ? "connected" : "not connected";
  currentRepo.textContent = repository ? repository.fullName : "No repository connected";
}

function renderList(list, items, emptyText, buildItem) {
  list.replaceChildren();
  list.classList.toggle("is-empty", items.length === 0);
  if (items.length === 0) {
    const item = document.createElement("li");
    item.textContent = emptyText;
    list.append(item);
    return;
  }
  for (const entry of items) list.append(buildItem(entry));
}

function buildFileItem(file) {
  const item = document.createElement("li");
  const name = document.createElement("span");
  name.className = "path";
  name.textContent = file.filename || file.path || "Unknown file";
  const delta = document.createElement("span");
  delta.className = "delta";
  const added = document.createElement("i");
  added.className = "a";
  added.textContent = `+${Number(file.additions) || 0}`;
  const removed = document.createElement("i");
  removed.className = "d";
  removed.textContent = ` \u2212${Number(file.deletions) || 0}`;
  delta.append(added, removed);
  item.append(name, delta);
  return item;
}

function buildDocumentItem(entry) {
  const item = document.createElement("li");
  const name = document.createElement("span");
  name.className = "path";
  name.textContent = entry.path;
  item.append(name);
  return item;
}

function showDetail(visible) {
  detailBody.hidden = !visible;
  detailEmpty.hidden = visible;
}

function setDocumentationViews(items, note, countText) {
  byId("liveDocsPageCount").textContent = countText;
  byId("liveDocsPageNote").textContent = note;
  renderList(docsPageList, items, "No supported README or documentation files were retrieved.", buildDocumentItem);
}

function resetPullRequestState(message = "Connect a public repository to load its open pull requests.") {
  pullRequests = [];
  selectedPullRequest = null;
  changedFiles = [];
  documents = [];
  pullRequestRows.replaceChildren();
  pullRequestSkeleton.hidden = true;
  pullRequestEmpty.textContent = message;
  pullRequestEmpty.hidden = false;
  byId("liveOpenPullRequestCount").textContent = "\u2014";
  byId("livePullRequestCount").textContent = "\u2014";
  byId("liveChangedFileCount").textContent = "\u2014";
  byId("liveChangedFileNote").textContent = "changed files in the selected pull request";
  byId("liveFindingCount").textContent = "\u2014";
  byId("liveFindingNote").textContent = "findings after analysis";
  byId("liveRepositoryName").textContent = repository?.fullName || "No repository selected";
  byId("liveSelectedFileCount").textContent = "\u2014";
  byId("liveDocumentCount").textContent = "\u2014";
  renderList(fileList, [], "Select a pull request to load its files.", buildFileItem);
  renderList(documentList, [], "Select a pull request to load related documentation.", buildDocumentItem);
  setDocumentationViews([], "Select a pull request to see which documents are used.", "\u2014");
  byId("livePullRequestLink").textContent = "";
  showDetail(false);
  analyzeButton.disabled = true;
  analysisResult.hidden = true;
  viewResultsLink.hidden = true;
}

async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: { Accept: "application/json", ...(options.headers || {}) }
    });
  } catch {
    throw new Error("The backend could not be reached. Check the connection, then retry.");
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload || payload.success !== true) {
    throw new Error(payload?.error?.message || `The backend returned an unexpected response (${response.status}).`);
  }
  return payload.data;
}

function visiblePullRequests() {
  const query = prQuery.trim().toLowerCase();
  return pullRequests.filter((pullRequest) => {
    const text = `#${pullRequest.number} ${pullRequest.title} ${pullRequest.author || ""}`.toLowerCase();
    const state = pullRequest.draft ? "draft" : "open";
    return text.includes(query) && (prFilter === "all" || prFilter === state);
  });
}

function renderPullRequests() {
  pullRequestRows.replaceChildren();
  pullRequestSkeleton.hidden = true;
  byId("livePullRequestCount").textContent = String(pullRequests.length);
  byId("liveOpenPullRequestCount").textContent = String(pullRequests.length);
  if (pullRequests.length === 0) {
    pullRequestEmpty.textContent = "This public repository has no open pull requests.";
    pullRequestEmpty.hidden = false;
    return;
  }

  const visible = visiblePullRequests();
  pullRequestEmpty.hidden = visible.length !== 0;
  if (visible.length === 0) pullRequestEmpty.textContent = "No pull requests match your search or filter.";

  for (const pullRequest of visible) {
    const item = document.createElement("li");
    const row = document.createElement("button");
    row.type = "button";
    row.className = "pr-row";
    row.setAttribute("aria-current", String(selectedPullRequest?.number === pullRequest.number));
    const title = document.createElement("strong");
    title.textContent = `#${pullRequest.number} ${pullRequest.title}`;
    const state = document.createElement("span");
    state.className = `pr-state${pullRequest.draft ? " draft" : ""}`;
    state.textContent = pullRequest.draft ? "Draft" : "Ready";
    const author = document.createElement("small");
    author.textContent = `by ${pullRequest.author || "Unknown"}`;
    row.append(title, state, author);
    row.addEventListener("click", () => selectPullRequest(pullRequest));
    item.append(row);
    pullRequestRows.append(item);
  }
}

async function connectRepository() {
  const repositoryUrl = repositoryInput.value.trim();
  if (!repositoryUrl) {
    setWorkflowStatus("Enter a public GitHub repository URL before connecting.", "error");
    return;
  }

  const sequence = ++requestSequence;
  repository = null;
  setHeaderStatus();
  resetPullRequestState("Loading pull requests from GitHub…");
  pullRequestEmpty.hidden = true;
  pullRequestSkeleton.hidden = false;
  connectButton.disabled = true;
  connectButton.textContent = "Connecting…";
  setWorkflowStatus("Validating the repository and loading its real open pull requests.");

  try {
    const validation = await apiRequest("/repositories/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ repositoryUrl })
    });
    if (sequence !== requestSequence) return;
    repository = validation.repository;
    byId("liveRepositoryName").textContent = repository.fullName;
    currentRepo.textContent = repository.fullName;
    const path = `/repositories/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.name)}/pulls`;
    const response = await apiRequest(path);
    if (sequence !== requestSequence) return;
    pullRequests = Array.isArray(response.pullRequests) ? response.pullRequests : [];
    renderPullRequests();
    setHeaderStatus();
    setWorkflowStatus(
      pullRequests.length
        ? `Connected to ${repository.fullName}. Select one of ${pullRequests.length} open pull requests to inspect its actual changes.`
        : `${repository.fullName} is valid, but it has no open pull requests.`
    );
    if (pullRequests.length === 0) pullRequestEmpty.textContent = "This public repository has no open pull requests.";
    if (document.body.dataset.mode !== "demo") window.location.hash = "pull-requests";
  } catch (error) {
    if (sequence !== requestSequence) return;
    repository = null;
    setHeaderStatus();
    resetPullRequestState("No pull request data is available until the repository request succeeds.");
    setWorkflowStatus(`Repository request failed: ${error.message}`, "error", connectRepository);
  } finally {
    if (sequence === requestSequence) {
      connectButton.disabled = false;
      connectButton.textContent = "Connect repository";
    }
  }
}

function clearCurrentAnalysis() {
  analysisResult.hidden = true;
  analysisProgress.hidden = true;
  viewResultsLink.hidden = true;
  byId("liveFindingCount").textContent = "\u2014";
  byId("liveFindingNote").textContent = "findings after analysis";
}

async function selectPullRequest(pullRequest) {
  if (!repository) return;
  const sequence = ++requestSequence;
  selectedPullRequest = pullRequest;
  changedFiles = [];
  documents = [];
  clearCurrentAnalysis();
  renderPullRequests();
  analyzeButton.disabled = true;
  byId("liveChangedFileCount").textContent = "…";
  byId("liveChangedFileNote").textContent = "retrieving pull request files";
  byId("liveSelectedFileCount").textContent = "…";
  byId("liveDocumentCount").textContent = "…";
  renderList(fileList, [], "Retrieving changed files…", buildFileItem);
  renderList(documentList, [], "Retrieving relevant repository documentation…", buildDocumentItem);
  setDocumentationViews([], "Retrieving relevant repository documentation…", "…");
  byId("liveSelectionStatus").textContent = `Retrieving changes and documentation for #${pullRequest.number}…`;
  const link = byId("livePullRequestLink");
  link.href = pullRequest.htmlUrl;
  link.textContent = `#${pullRequest.number} ${pullRequest.title}`;
  showDetail(true);
  if (window.matchMedia("(max-width: 1100px)").matches) byId("liveSelectionPanel").scrollIntoView({ block: "start" });

  const prefix = `/repositories/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.name)}`;
  try {
    const [fileResponse, documentationResponse] = await Promise.all([
      apiRequest(`${prefix}/pulls/${pullRequest.number}/files`),
      apiRequest(`${prefix}/documentation?pullNumber=${pullRequest.number}`)
    ]);
    if (sequence !== requestSequence) return;
    changedFiles = Array.isArray(fileResponse.files) ? fileResponse.files : [];
    documents = Array.isArray(documentationResponse.documents) ? documentationResponse.documents : [];
    byId("liveChangedFileCount").textContent = String(changedFiles.length);
    byId("liveChangedFileNote").textContent = "changed files returned by GitHub";
    byId("liveSelectedFileCount").textContent = String(changedFiles.length);
    byId("liveDocumentCount").textContent = String(documents.length);
    renderList(fileList, changedFiles, "GitHub returned no changed files for this pull request.", buildFileItem);
    renderList(documentList, documents, "No supported README or documentation files were retrieved.", buildDocumentItem);
    setDocumentationViews(documents, `Documents ranked against pull request #${pullRequest.number}.`, String(documents.length));
    byId("liveSelectionStatus").textContent = `Retrieved changes and documentation for #${pullRequest.number}.`;
    analyzeButton.disabled = false;
    setWorkflowStatus(`Ready to analyze ${repository.fullName}#${pullRequest.number}. The results will be based on these retrieved changes and documents.`);
  } catch (error) {
    if (sequence !== requestSequence) return;
    byId("liveChangedFileCount").textContent = "?";
    byId("liveSelectedFileCount").textContent = "?";
    byId("liveDocumentCount").textContent = "?";
    renderList(fileList, [], "Changed files could not be retrieved.", buildFileItem);
    renderList(documentList, [], "Documentation retrieval did not complete.", buildDocumentItem);
    setDocumentationViews([], "Documentation retrieval did not complete.", "?");
    byId("liveSelectionStatus").textContent = "Could not retrieve pull request data.";
    setWorkflowStatus(`Pull request request failed: ${error.message} Select the pull request again to retry.`, "error", () => selectPullRequest(pullRequest));
  }
}

function showAnalysisProgress() {
  analysisResult.hidden = false;
  analysisProgress.hidden = false;
  viewResultsLink.hidden = true;
  resultTitle.textContent = "Analyzing pull request";
  byId("liveResultSummary").textContent = `${repository.fullName}#${selectedPullRequest.number}`;
  resultMessage.textContent = "Comparing the changed code with the retrieved documentation.";
}

async function analyzeSelectedPullRequest() {
  if (!repository || !selectedPullRequest) return;
  const sequence = ++requestSequence;
  clearCurrentAnalysis();
  showAnalysisProgress();
  analyzeButton.disabled = true;
  analyzeButton.lastChild.textContent = "Analyzing…";
  setWorkflowStatus(`Comparing changed code and retrieved documentation for ${repository.fullName}#${selectedPullRequest.number}.`);

  try {
    const prefix = `/repositories/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.name)}`;
    const started = await apiRequest(`${prefix}/pulls/${selectedPullRequest.number}/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ useAi: false })
    });
    if (!started.analysisId) throw new Error("The backend did not return an analysis ID.");
    const result = await apiRequest(`/analysis/${encodeURIComponent(started.analysisId)}`);
    if (sequence !== requestSequence) return;
    if (!Array.isArray(result.findings)) throw new Error("The completed analysis did not include a findings list.");

    const findingCount = result.findings.length;
    byId("liveFindingCount").textContent = String(findingCount);
    byId("liveFindingNote").textContent = "evidence-backed findings";
    byId("liveResultSummary").textContent = `${result.repository}, pull request #${selectedPullRequest.number}, ${new Date(result.createdAt).toLocaleString()}`;
    const findingText = findingCount === 0
      ? "Analysis completed successfully. No evidence-backed documentation mismatches were found."
      : `Analysis completed successfully with ${findingCount} evidence-validated finding${findingCount === 1 ? "" : "s"}.`;
    const aiText = result.ai?.used
      ? ` ${result.ai.provider || "AI provider"} responded successfully and its evidence passed backend validation.`
      : " Rule-based analysis was used.";
    const warningText = Array.isArray(result.warnings) && result.warnings.length
      ? ` ${result.warnings.join(" ")}`
      : "";
    resultTitle.textContent = "Analysis complete";
    analysisProgress.hidden = true;
    resultMessage.textContent = `${findingText}${aiText}${warningText}`;
    analysisResult.hidden = false;
    const params = new URLSearchParams({
      owner: repository.owner,
      repo: repository.name,
      pull: String(selectedPullRequest.number),
      analysisId: started.analysisId
    });
    viewResultsLink.href = `analysis-results.html?${params.toString()}`;
    viewResultsLink.hidden = false;
    byId("lastScanTime").textContent = new Date(result.createdAt).toLocaleString();
    setWorkflowStatus(`Live analysis completed for ${result.repository}#${selectedPullRequest.number}.`);
  } catch (error) {
    if (sequence !== requestSequence) return;
    clearCurrentAnalysis();
    setWorkflowStatus(`Analysis failed: ${error.message} Select Analyze again to retry.`, "error", analyzeSelectedPullRequest);
  } finally {
    if (sequence === requestSequence) {
      analyzeButton.disabled = false;
      analyzeButton.lastChild.textContent = "Analyze pull request";
    }
  }
}

function setBackendStatus(text, online) {
  const status = byId("liveBackendStatus");
  status.firstElementChild.textContent = text;
  status.classList.toggle("online", online);
  status.classList.toggle("offline", !online);
}

async function checkBackendHealth() {
  const aiStatus = byId("liveAiStatus");
  try {
    const health = await apiRequest("/health");
    setBackendStatus("Backend online", true);
    const ai = health.ai || {};
    aiStatus.textContent = ai.configured
      ? `${ai.provider || "AI provider"} is configured. Connectivity has not been tested.`
      : "AI is not configured. Rule-based analysis is available.";
  } catch (error) {
    setBackendStatus("Backend unavailable", false);
    aiStatus.textContent = "AI status is unavailable.";
    setWorkflowStatus(`${error.message} Check the backend health endpoint and retry.`, "error", checkBackendHealth);
  }
}

repositoryForm.addEventListener("submit", (event) => {
  event.preventDefault();
  connectRepository();
});
repositoryInput.addEventListener("input", () => {
  requestSequence += 1;
  connectButton.disabled = false;
  connectButton.textContent = "Connect repository";
  repository = null;
  setHeaderStatus();
  resetPullRequestState("Connect the updated repository URL to load its pull requests.");
  setWorkflowStatus("Connect the updated repository URL before continuing.");
});
for (const button of [retryButton, prRetryButton]) {
  button.addEventListener("click", () => {
    if (retryAction) retryAction();
  });
}
analyzeButton.addEventListener("click", analyzeSelectedPullRequest);
prSearch.addEventListener("input", () => {
  prQuery = prSearch.value;
  renderPullRequests();
});
document.querySelectorAll("[data-live-filter]").forEach((chip) => {
  chip.addEventListener("click", () => {
    prFilter = chip.dataset.liveFilter;
    document.querySelectorAll("[data-live-filter]").forEach((other) => {
      other.setAttribute("aria-pressed", String(other === chip));
    });
    renderPullRequests();
  });
});

// View changes come from shell.js. Demo mode swaps the repository chip for the sample picker.
document.addEventListener("tracelens:view", (event) => {
  const demo = event.detail.view === "demo";
  repoPickerWrap.hidden = !demo;
  repoChip.hidden = demo;
  if (demo) headerGitHubStatus.textContent = "demo";
  else setHeaderStatus();
});
byId("showDemoMode").addEventListener("click", () => { window.location.hash = "demo"; });
byId("showDemoModeFooter").addEventListener("click", () => { window.location.hash = "demo"; });
byId("showLiveMode").addEventListener("click", () => { window.location.hash = "overview"; });

resetPullRequestState();
setHeaderStatus();
checkBackendHealth();
})();
