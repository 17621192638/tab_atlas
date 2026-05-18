const DEFAULT_FOLDERS = ["Daily Work", "Site Map", "New"];

const MOCK_TABS = [
  { id: 1, title: "Google", url: "https://google.com", active: true },
  { id: 2, title: "Bing", url: "https://bing.com" },
  { id: 3, title: "ChatGPT", url: "https://chatgpt.com" },
  { id: 4, title: "TikTok", url: "https://tiktok.com" },
  { id: 5, title: "YouTube", url: "https://youtube.com" },
  { id: 6, title: "Amazon", url: "https://amazon.com" },
  { id: 7, title: "Temu", url: "https://temu.com" },
  { id: 8, title: "X", url: "https://x.com" }
];

const state = {
  folders: [],
  saved: {},
  tabs: [],
  selectedFolder: "Daily Work",
  searchQuery: "",
  draggedTab: null,
  extensionMode: Boolean(globalThis.chrome?.tabs && globalThis.chrome?.storage)
};

const els = {
  openCount: document.querySelector("#openCount"),
  folderList: document.querySelector("#folderList"),
  folderForm: document.querySelector("#folderForm"),
  folderName: document.querySelector("#folderName"),
  refreshButton: document.querySelector("#refreshButton"),
  importButton: document.querySelector("#importButton"),
  exportButton: document.querySelector("#exportButton"),
  importFile: document.querySelector("#importFile"),
  clearFolderButton: document.querySelector("#clearFolderButton"),
  searchInput: document.querySelector("#searchInput"),
  tabList: document.querySelector("#tabList"),
  savedList: document.querySelector("#savedList"),
  emptyOpen: document.querySelector("#emptyOpen"),
  emptySaved: document.querySelector("#emptySaved"),
  modeLabel: document.querySelector("#modeLabel"),
  viewTitle: document.querySelector("#viewTitle"),
  primaryTitle: document.querySelector("#primaryTitle"),
  primaryMeta: document.querySelector("#primaryMeta"),
  savedTitle: document.querySelector("#savedTitle"),
  savedMeta: document.querySelector("#savedMeta"),
  savedPanel: document.querySelector(".saved-panel"),
  tabTemplate: document.querySelector("#tabTemplate")
};

init();

async function init() {
  await loadState();
  await refreshTabs();
  bindEvents();
  render();
}

function bindEvents() {
  els.refreshButton.addEventListener("click", refreshTabs);
  els.importButton.addEventListener("click", () => els.importFile.click());
  els.exportButton.addEventListener("click", exportConfig);
  els.importFile.addEventListener("change", importConfig);
  els.clearFolderButton.addEventListener("click", clearSelectedFolder);
  els.folderForm.addEventListener("submit", addFolder);
  els.searchInput.addEventListener("input", () => {
    state.searchQuery = els.searchInput.value.trim();
    render();
  });

  els.savedPanel.addEventListener("dragover", (event) => {
    event.preventDefault();
    els.savedPanel.classList.add("drop-over");
  });

  els.savedPanel.addEventListener("dragleave", () => {
    els.savedPanel.classList.remove("drop-over");
  });

  els.savedPanel.addEventListener("drop", (event) => {
    event.preventDefault();
    els.savedPanel.classList.remove("drop-over");
    saveDraggedTab(state.selectedFolder);
  });
}

async function loadState() {
  const stored = await storageGet(["folders", "saved"]);
  state.folders = Array.isArray(stored.folders) && stored.folders.length
    ? stored.folders
    : DEFAULT_FOLDERS;
  state.saved = stored.saved && typeof stored.saved === "object" ? stored.saved : {};
  state.folders.forEach((folder) => {
    state.saved[folder] ||= [];
  });
  state.selectedFolder = state.folders[0];
}

async function refreshTabs() {
  if (state.extensionMode) {
    const tabs = await chrome.tabs.query({});
    state.tabs = tabs
      .filter((tab) => tab.url && !tab.url.startsWith("chrome-extension://"))
      .map((tab) => ({
        id: tab.id,
        windowId: tab.windowId,
        title: tab.title || hostName(tab.url),
        url: tab.url,
        icon: tab.favIconUrl,
        active: tab.active
      }));
  } else {
    state.tabs = MOCK_TABS;
  }
  render();
}

function render() {
  els.openCount.textContent = String(state.tabs.length);
  els.modeLabel.textContent = state.extensionMode ? "Chrome tabs" : "Preview mode";
  els.viewTitle.textContent = "Opened tabs";
  els.primaryTitle.textContent = state.extensionMode ? "All windows" : "Preview tabs";
  els.savedTitle.textContent = state.selectedFolder;

  renderFolders();
  renderTabs();
  renderSaved();
}

function renderFolders() {
  els.folderList.replaceChildren();
  state.folders.forEach((folder) => {
    const row = document.createElement("div");
    row.className = "folder-row";
    row.classList.toggle("active", folder === state.selectedFolder);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "folder-button";
    button.textContent = folder;
    button.dataset.folder = folder;
    button.classList.toggle("active", folder === state.selectedFolder);
    button.addEventListener("click", () => {
      state.selectedFolder = folder;
      render();
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "folder-delete";
    deleteButton.title = "删除目录";
    deleteButton.textContent = "×";
    deleteButton.addEventListener("click", (event) => {
      event.stopPropagation();
      deleteFolder(folder);
    });

    row.addEventListener("dragover", (event) => {
      event.preventDefault();
      row.classList.add("drag-over");
    });
    row.addEventListener("dragleave", () => row.classList.remove("drag-over"));
    row.addEventListener("drop", (event) => {
      event.preventDefault();
      row.classList.remove("drag-over");
      state.selectedFolder = folder;
      saveDraggedTab(folder);
    });
    row.append(button, deleteButton);
    els.folderList.append(row);
  });
}

function renderTabs() {
  els.tabList.replaceChildren();
  const visibleTabs = filterItems(state.tabs);
  els.primaryMeta.textContent = state.searchQuery
    ? `${visibleTabs.length} of ${state.tabs.length} open`
    : `${state.tabs.length} open`;
  visibleTabs.forEach((tab) => {
    const node = createTabCard(tab, { saved: false });
    els.tabList.append(node);
  });
  els.emptyOpen.textContent = state.searchQuery ? "No open tabs match this search." : "No open tabs found.";
  els.emptyOpen.classList.toggle("hidden", visibleTabs.length > 0);
}

function renderSaved() {
  els.savedList.replaceChildren();
  const savedTabs = state.saved[state.selectedFolder] || [];
  const visibleSaved = filterItems(savedTabs);
  els.savedMeta.textContent = state.searchQuery
    ? `${visibleSaved.length} of ${savedTabs.length} saved`
    : `${savedTabs.length} saved`;
  visibleSaved.forEach((tab) => {
    const node = createTabCard(tab, { saved: true });
    els.savedList.append(node);
  });
  els.emptySaved.textContent = state.searchQuery
    ? "No saved pages match this search."
    : "Drop pages here to save them.";
  els.emptySaved.classList.toggle("hidden", visibleSaved.length > 0);
}

function createTabCard(tab, options) {
  const node = els.tabTemplate.content.firstElementChild.cloneNode(true);
  node.dataset.tabId = String(tab.id);
  node.dataset.url = tab.url;
  node.querySelector("img").src = tab.icon || faviconUrl(tab.url);
  node.querySelector("strong").textContent = tab.title || hostName(tab.url);
  node.querySelector("span").textContent = cleanUrl(tab.url);

  node.addEventListener("dragstart", () => {
    state.draggedTab = tab;
    node.classList.add("dragging");
  });
  node.addEventListener("dragend", () => {
    state.draggedTab = null;
    node.classList.remove("dragging");
  });
  node.addEventListener("dblclick", () => focusTab(tab));

  const remove = node.querySelector(".remove-tab");
  if (options.saved) {
    remove.addEventListener("click", () => removeSavedTab(tab.url));
  } else {
    remove.title = state.extensionMode ? "关闭标签" : "预览中不可关闭";
    remove.addEventListener("click", () => closeOpenTab(tab));
  }
  return node;
}

async function addFolder(event) {
  event.preventDefault();
  await createFolder(els.folderName.value);
  els.folderName.value = "";
}

async function createFolder(rawName) {
  const name = rawName.trim();
  if (!name || state.folders.includes(name)) return;
  state.folders.push(name);
  state.saved[name] = [];
  state.selectedFolder = name;
  await persist();
  render();
}

async function saveDraggedTab(folder) {
  if (!state.draggedTab) return;
  state.saved[folder] ||= [];
  const exists = state.saved[folder].some((tab) => tab.url === state.draggedTab.url);
  if (!exists) {
    state.saved[folder].push({
      title: state.draggedTab.title,
      url: state.draggedTab.url,
      icon: state.draggedTab.icon,
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`
    });
    await persist();
  }
  render();
}

async function clearSelectedFolder() {
  state.saved[state.selectedFolder] = [];
  await persist();
  render();
}

async function deleteFolder(folder) {
  if (state.folders.length <= 1) {
    window.alert("Keep at least one folder.");
    return;
  }

  const count = (state.saved[folder] || []).length;
  const message = count
    ? `Delete "${folder}" and its ${count} saved pages?`
    : `Delete "${folder}"?`;
  if (!window.confirm(message)) return;

  const index = state.folders.indexOf(folder);
  state.folders = state.folders.filter((item) => item !== folder);
  delete state.saved[folder];
  if (state.selectedFolder === folder) {
    state.selectedFolder = state.folders[Math.max(0, index - 1)] || state.folders[0];
  }
  await persist();
  render();
}

function exportConfig() {
  const payload = {
    app: "Tab Atlas",
    version: 1,
    exportedAt: new Date().toISOString(),
    folders: state.folders,
    saved: state.saved
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `tab-atlas-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

async function importConfig(event) {
  const [file] = event.target.files;
  event.target.value = "";
  if (!file) return;

  try {
    const data = JSON.parse(await file.text());
    const imported = normalizeImportedConfig(data);
    state.folders = imported.folders;
    state.saved = imported.saved;
    state.selectedFolder = imported.folders[0];
    await persist();
    render();
  } catch {
    window.alert("This Tab Atlas config file could not be imported.");
  }
}

async function removeSavedTab(url) {
  state.saved[state.selectedFolder] = (state.saved[state.selectedFolder] || [])
    .filter((tab) => tab.url !== url);
  await persist();
  render();
}

async function closeOpenTab(tab) {
  if (!state.extensionMode || typeof tab.id !== "number") return;
  await chrome.tabs.remove(tab.id);
  await refreshTabs();
}

async function focusTab(tab) {
  if (state.extensionMode && typeof tab.id === "number") {
    await chrome.tabs.update(tab.id, { active: true });
    if (typeof tab.windowId === "number") {
      await chrome.windows.update(tab.windowId, { focused: true });
    }
    return;
  }
  window.open(tab.url, "_blank", "noopener");
}

async function persist() {
  await storageSet({ folders: state.folders, saved: state.saved });
}

async function storageGet(keys) {
  if (state.extensionMode) {
    const synced = await chrome.storage.sync.get(keys);
    if (synced.folders || synced.saved) return synced;
    return chrome.storage.local.get(keys);
  }
  const result = {};
  keys.forEach((key) => {
    const value = localStorage.getItem(`tab-atlas:${key}`);
    result[key] = value ? JSON.parse(value) : undefined;
  });
  return result;
}

async function storageSet(values) {
  if (state.extensionMode) {
    await chrome.storage.local.set(values);
    try {
      await chrome.storage.sync.set(values);
    } catch {
      window.alert("Saved locally. Chrome sync storage is full, so export the JSON file to move this setup.");
    }
    return;
  }
  Object.entries(values).forEach(([key, value]) => {
    localStorage.setItem(`tab-atlas:${key}`, JSON.stringify(value));
  });
}

function faviconUrl(url) {
  if (state.extensionMode) {
    const params = new URLSearchParams({ pageUrl: url, size: "64" });
    return `chrome-extension://${chrome.runtime.id}/_favicon/?${params.toString()}`;
  }
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(url)}&sz=64`;
}

function cleanUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, "") + parsed.pathname.replace(/\/$/, "");
  } catch {
    return url;
  }
}

function hostName(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Untitled";
  }
}

function isUsableName(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function normalizeImportedConfig(data) {
  if (isUTabExport(data)) return normalizeUTabConfig(data);
  return normalizeTabAtlasConfig(data);
}

function normalizeTabAtlasConfig(data) {
  const folders = Array.isArray(data.folders) ? uniqueNames(data.folders.filter(isUsableName)) : [];
  const saved = data.saved && typeof data.saved === "object" ? data.saved : {};
  if (!folders.length) throw new Error("Missing folders");

  const nextSaved = {};
  folders.forEach((folder) => {
    nextSaved[folder] = normalizeSavedItems(saved[folder]);
  });
  return { folders, saved: nextSaved };
}

function normalizeUTabConfig(data) {
  const groups = [...data.groups]
    .filter((group) => group && isUsableName(group.name))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const folders = [];
  const saved = {};

  groups.forEach((group) => {
    const folder = uniqueName(group.name.trim(), folders);
    folders.push(folder);
    saved[folder] = normalizeSavedItems(data.tabs?.[group.name] || data.tabs?.[group.id]);
  });

  const favorites = normalizeSavedItems(data.favorites);
  if (favorites.length) {
    const folder = uniqueName("Favorites", folders);
    folders.push(folder);
    saved[folder] = favorites;
  }

  if (!folders.length) throw new Error("Missing uTab groups");
  return { folders, saved };
}

function normalizeSavedItems(items) {
  if (!Array.isArray(items)) return [];
  return items
    .filter((item) => item && typeof item.url === "string")
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((item) => ({
      id: item.id || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      title: typeof item.title === "string"
        ? item.title
        : typeof item.name === "string"
          ? item.name
          : hostName(item.url),
      url: item.url,
      icon: normalizeIcon(item.icon)
    }));
}

function normalizeIcon(icon) {
  if (typeof icon !== "string") return undefined;
  if (!icon || icon.startsWith("data:") || icon.length > 500) return undefined;
  return icon;
}

function isUTabExport(data) {
  return Array.isArray(data?.groups) && data.tabs && typeof data.tabs === "object";
}

function uniqueNames(names) {
  return names.reduce((result, name) => {
    result.push(uniqueName(name.trim(), result));
    return result;
  }, []);
}

function uniqueName(name, existing) {
  if (!existing.includes(name)) return name;
  let index = 2;
  while (existing.includes(`${name} ${index}`)) index += 1;
  return `${name} ${index}`;
}

function filterItems(items) {
  const query = state.searchQuery.toLowerCase();
  if (!query) return items;
  return items.filter((item) => {
    const title = item.title || "";
    const url = item.url || "";
    return `${title} ${url} ${cleanUrl(url)}`.toLowerCase().includes(query);
  });
}
