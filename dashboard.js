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
  commandQuery: "",
  viewMode: "list",
  groupMode: "window",
  duplicatePanelOpen: false,
  draggedTab: null,
  extensionMode: Boolean(globalThis.chrome?.tabs && globalThis.chrome?.storage)
};

const els = {
  openCount: document.querySelector("#openCount"),
  folderList: document.querySelector("#folderList"),
  folderForm: document.querySelector("#folderForm"),
  folderName: document.querySelector("#folderName"),
  groupMode: document.querySelector("#groupMode"),
  listViewButton: document.querySelector("#listViewButton"),
  mapViewButton: document.querySelector("#mapViewButton"),
  refreshButton: document.querySelector("#refreshButton"),
  importButton: document.querySelector("#importButton"),
  exportButton: document.querySelector("#exportButton"),
  importFile: document.querySelector("#importFile"),
  searchInput: document.querySelector("#searchInput"),
  commandButton: document.querySelector("#commandButton"),
  insightStrip: document.querySelector("#insightStrip"),
  duplicatePanel: document.querySelector("#duplicatePanel"),
  duplicateList: document.querySelector("#duplicateList"),
  closeDuplicatePanel: document.querySelector("#closeDuplicatePanel"),
  listView: document.querySelector("#listView"),
  mapView: document.querySelector("#mapView"),
  mapGrid: document.querySelector("#mapGrid"),
  mapMeta: document.querySelector("#mapMeta"),
  mapTooltip: document.querySelector("#mapTooltip"),
  commandPalette: document.querySelector("#commandPalette"),
  commandInput: document.querySelector("#commandInput"),
  commandResults: document.querySelector("#commandResults"),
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
  els.groupMode.addEventListener("change", () => {
    state.groupMode = els.groupMode.value;
    render();
  });
  els.listViewButton.addEventListener("click", () => setViewMode("list"));
  els.mapViewButton.addEventListener("click", () => setViewMode("map"));
  els.refreshButton.addEventListener("click", refreshTabs);
  els.importButton.addEventListener("click", () => els.importFile.click());
  els.exportButton.addEventListener("click", exportConfig);
  els.importFile.addEventListener("change", importConfig);
  els.commandButton.addEventListener("click", openCommandPalette);
  els.closeDuplicatePanel.addEventListener("click", () => {
    state.duplicatePanelOpen = false;
    render();
  });
  els.folderForm.addEventListener("submit", addFolder);
  els.searchInput.addEventListener("input", () => {
    state.searchQuery = els.searchInput.value.trim();
    render();
  });
  els.commandInput.addEventListener("input", () => {
    state.commandQuery = els.commandInput.value.trim();
    renderCommandPalette();
  });
  els.commandInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      const [first] = buildCommandItems();
      if (first) runCommand(first);
    }
    if (event.key === "Escape") closeCommandPalette();
  });
  els.commandPalette.addEventListener("click", (event) => {
    if (event.target === els.commandPalette) closeCommandPalette();
  });
  document.addEventListener("keydown", (event) => {
    const commandKey = event.metaKey || event.ctrlKey;
    if (commandKey && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openCommandPalette();
    }
    if (event.key === "Escape" && !els.commandPalette.classList.contains("hidden")) {
      closeCommandPalette();
    }
  });

  els.savedPanel.addEventListener("dragover", (event) => {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
    els.savedPanel.classList.add("drop-over");
  });

  els.savedPanel.addEventListener("dragleave", (event) => {
    event.preventDefault();
    event.stopPropagation();
    els.savedPanel.classList.remove("drop-over");
  });

  els.savedPanel.addEventListener("drop", (event) => {
    event.preventDefault();
    event.stopPropagation();
    els.savedPanel.classList.remove("drop-over");
    // 尝试从 dataTransfer 恢复 tab 数据
    if (!state.draggedTab && event.dataTransfer.types.includes("application/json")) {
      try {
        state.draggedTab = JSON.parse(event.dataTransfer.getData("application/json"));
      } catch (e) {
        // 忽略解析错误
      }
    }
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
  els.groupMode.value = state.groupMode;
  els.listView.classList.toggle("hidden", state.viewMode !== "list");
  els.mapView.classList.toggle("hidden", state.viewMode !== "map");
  els.listViewButton.classList.toggle("active", state.viewMode === "list");
  els.mapViewButton.classList.toggle("active", state.viewMode === "map");

  renderFolders();
  renderInsights();
  renderDuplicatePanel();
  renderTabs();
  renderSaved();
  renderMap();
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
    button.dataset.folder = folder;
    button.classList.toggle("active", folder === state.selectedFolder);
    button.append(createFolderSummary(folder));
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
      event.stopPropagation();
      event.dataTransfer.dropEffect = "move";
      row.classList.add("drag-over");
    });
    row.addEventListener("dragleave", (event) => {
      event.preventDefault();
      event.stopPropagation();
      row.classList.remove("drag-over");
    });
    row.addEventListener("drop", (event) => {
      event.preventDefault();
      event.stopPropagation();
      row.classList.remove("drag-over");
      state.selectedFolder = folder;
      // 尝试从 dataTransfer 恢复 tab 数据
      if (!state.draggedTab && event.dataTransfer.types.includes("application/json")) {
        try {
          state.draggedTab = JSON.parse(event.dataTransfer.getData("application/json"));
        } catch (e) {
          // 忽略解析错误
        }
      }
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
  const groups = groupOpenTabs(visibleTabs);
  groups.forEach((group) => {
    if (groups.length > 1 || state.groupMode !== "recent") {
      const heading = document.createElement("div");
      heading.className = "group-heading";
      heading.innerHTML = `<span>${escapeHtml(group.label)}</span><small>${group.items.length}</small>`;
      els.tabList.append(heading);
    }
    group.items.forEach((tab) => {
      const node = createTabCard(tab, { saved: false });
      els.tabList.append(node);
    });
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
  node.dataset.domain = hostName(tab.url);
  node.querySelector("img").src = tab.icon || faviconUrl(tab.url);
  
  const titleEl = node.querySelector("strong");
  titleEl.textContent = tab.title || hostName(tab.url);
  node.querySelector("span").textContent = cleanUrl(tab.url);
  
  // 移除预览框元素
  const preview = node.querySelector(".tab-preview");
  if (preview) {
    preview.remove();
  }

  node.setAttribute("draggable", "true");
  node.addEventListener("dragstart", (event) => {
    event.stopPropagation();
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", tab.url);
    // 存储 tab 数据到 dataTransfer，方便后续使用
    event.dataTransfer.setData("application/json", JSON.stringify({
      id: tab.id,
      title: tab.title,
      url: tab.url,
      icon: tab.icon
    }));
    state.draggedTab = tab;
    node.classList.add("dragging");
    // 不调用 render()，避免打断拖拽
  });
  node.addEventListener("dragend", (event) => {
    event.stopPropagation();
    state.draggedTab = null;
    node.classList.remove("dragging");
    // 拖拽结束后再重新渲染
    render();
  });
  node.addEventListener("dblclick", () => focusTab(tab));

  const remove = node.querySelector(".remove-tab");
  if (options.saved) {
    remove.addEventListener("click", () => removeSavedTab(tab.url));
  } else {
    remove.title = state.extensionMode ? "关闭标签" : "预览中不可关闭";
    remove.addEventListener("click", () => closeOpenTab(tab));
  }

  // 重命名功能
  const renameButton = node.querySelector(".rename-tab");
  if (options.saved) {
    renameButton.addEventListener("click", () => startRename(titleEl, tab));
    
    titleEl.addEventListener("keydown", async (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        await finishRename(titleEl, tab);
      } else if (event.key === "Escape") {
        cancelRename(titleEl, tab);
      }
    });
    
    titleEl.addEventListener("blur", async () => {
      if (titleEl.isContentEditable) {
        await finishRename(titleEl, tab);
      }
    });
  } else {
    renameButton.remove(); // 对于打开的标签，移除重命名按钮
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

function startRename(titleEl, tab) {
  titleEl.contentEditable = "true";
  titleEl.dataset.originalTitle = titleEl.textContent;
  titleEl.focus();
  
  // 选中整个文本
  const range = document.createRange();
  range.selectNodeContents(titleEl);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

async function finishRename(titleEl, tab) {
  const newTitle = titleEl.textContent.trim();
  if (newTitle && newTitle !== titleEl.dataset.originalTitle) {
    const folderTabs = state.saved[state.selectedFolder];
    const targetTab = folderTabs?.find(t => t.id === tab.id || t.url === tab.url);
    if (targetTab) {
      targetTab.title = newTitle;
      await persist();
    }
  }
  titleEl.contentEditable = "false";
  delete titleEl.dataset.originalTitle;
  render();
}

function cancelRename(titleEl, tab) {
  titleEl.textContent = titleEl.dataset.originalTitle || tab.title || hostName(tab.url);
  titleEl.contentEditable = "false";
  delete titleEl.dataset.originalTitle;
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

function setViewMode(mode) {
  state.viewMode = mode;
  render();
}

function createFolderSummary(folder) {
  const items = state.saved[folder] || [];
  const summary = document.createElement("span");
  summary.className = "folder-summary";

  const name = document.createElement("span");
  name.className = "folder-name";
  name.textContent = folder;

  const meta = document.createElement("span");
  meta.className = "folder-meta";
  meta.textContent = `${items.length}`;

  const icons = document.createElement("span");
  icons.className = "folder-icons";
  topDomains(items).slice(0, 3).forEach((domain) => {
    const dot = document.createElement("span");
    dot.style.background = domainColor(domain);
    dot.title = domain;
    icons.append(dot);
  });

  summary.append(name, icons, meta);
  return summary;
}

function renderInsights() {
  els.insightStrip.replaceChildren();
}

function renderDuplicatePanel() {
  const groups = findDuplicateGroups(state.tabs);
  els.duplicatePanel.classList.toggle("hidden", !state.duplicatePanelOpen || !groups.length);
  els.duplicateList.replaceChildren();
  groups.slice(0, 12).forEach((group) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "duplicate-item";
    item.innerHTML = `<strong>${escapeHtml(group.label)}</strong><span>${group.items.length} tabs</span>`;
    item.addEventListener("click", () => {
      state.searchQuery = group.label;
      els.searchInput.value = group.label;
      state.duplicatePanelOpen = false;
      render();
    });
    els.duplicateList.append(item);
  });
}

function renderMap() {
  els.mapGrid.replaceChildren();
  els.mapMeta.textContent = `${state.folders.length} folders · ${totalSavedCount()} saved`;
  state.folders.forEach((folder, index) => {
    const items = filterItems(state.saved[folder] || []);
    const lane = document.createElement("section");
    lane.className = "map-lane";
    lane.style.setProperty("--lane-color", domainColor(folder + index));
    lane.addEventListener("dragover", (event) => {
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = "move";
      lane.classList.add("drop-over");
    });
    lane.addEventListener("dragleave", (event) => {
      event.preventDefault();
      event.stopPropagation();
      lane.classList.remove("drop-over");
    });
    lane.addEventListener("drop", (event) => {
      event.preventDefault();
      event.stopPropagation();
      lane.classList.remove("drop-over");
      state.selectedFolder = folder;
      // 尝试从 dataTransfer 恢复 tab 数据
      if (!state.draggedTab && event.dataTransfer.types.includes("application/json")) {
        try {
          state.draggedTab = JSON.parse(event.dataTransfer.getData("application/json"));
        } catch (e) {
          // 忽略解析错误
        }
      }
      saveDraggedTab(folder);
    });

    const head = document.createElement("div");
    head.className = "map-lane-head";
    head.innerHTML = `<strong>${escapeHtml(folder)}</strong><span>${items.length}</span>`;

    const cloud = document.createElement("div");
    cloud.className = "map-cloud";
    items.slice(0, 18).forEach((item) => {
      const point = document.createElement("button");
      point.type = "button";
      point.className = "map-point";
      point.title = `${item.title}\n${item.url}`;
      point.style.background = domainColor(hostName(item.url));
      point.textContent = (item.title || hostName(item.url)).slice(0, 1).toUpperCase();
      point.addEventListener("click", () => focusTab(item));
      
      // 添加鼠标悬停事件显示 tooltip
      point.addEventListener("mouseenter", (event) => {
        showMapTooltip(item, event.target);
      });
      point.addEventListener("mouseleave", hideMapTooltip);
      point.addEventListener("mousemove", (event) => {
        updateTooltipPosition(event);
      });
      
      cloud.append(point);
    });

    lane.append(head, cloud);
    els.mapGrid.append(lane);
  });
}

function showMapTooltip(item, target) {
  els.mapTooltip.innerHTML = `
    <strong>${escapeHtml(item.title || hostName(item.url))}</strong>
    <span>${escapeHtml(cleanUrl(item.url))}</span>
  `;
  els.mapTooltip.classList.remove("hidden");
}

function hideMapTooltip() {
  els.mapTooltip.classList.add("hidden");
}

function updateTooltipPosition(event) {
  const x = event.clientX + 12;
  const y = event.clientY + 12;
  els.mapTooltip.style.left = `${x}px`;
  els.mapTooltip.style.top = `${y}px`;
}

function groupOpenTabs(items) {
  const tabs = [...items];
  if (state.groupMode === "title") {
    return [{ label: "Title", items: tabs.sort((a, b) => (a.title || "").localeCompare(b.title || "")) }];
  }
  if (state.groupMode === "recent") {
    return [{ label: "Recent", items: tabs }];
  }

  const groups = new Map();
  tabs.forEach((tab) => {
    const label = state.groupMode === "domain"
      ? hostName(tab.url)
      : `Window ${tab.windowId || 1}`;
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(tab);
  });
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, groupItems]) => ({ label, items: groupItems }));
}

function findDuplicateGroups(items) {
  const groups = new Map();
  items.forEach((item) => {
    const key = duplicateKey(item.url);
    if (!key) return;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  });
  return [...groups.entries()]
    .filter(([, groupItems]) => groupItems.length > 1)
    .map(([key, groupItems]) => ({
      key,
      label: cleanUrl(groupItems[0].url),
      items: groupItems
    }))
    .sort((a, b) => b.items.length - a.items.length);
}

function duplicateSiblings(tab) {
  const key = duplicateKey(tab.url);
  if (!key) return [];
  return state.tabs.filter((item) => item !== tab && duplicateKey(item.url) === key);
}

function duplicateKey(url) {
  try {
    const parsed = new URL(url);
    return `${parsed.hostname.replace(/^www\./, "")}${parsed.pathname.replace(/\/$/, "")}`;
  } catch {
    return "";
  }
}



function foldersForUrl(url) {
  return state.folders.filter((folder) => (state.saved[folder] || []).some((item) => item.url === url));
}

function topDomains(items) {
  const counts = new Map();
  items.forEach((item) => {
    const domain = hostName(item.url);
    counts.set(domain, (counts.get(domain) || 0) + 1);
  });
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([domain]) => domain);
}

function totalSavedCount() {
  return state.folders.reduce((sum, folder) => sum + (state.saved[folder] || []).length, 0);
}

function openCommandPalette() {
  els.commandPalette.classList.remove("hidden");
  state.commandQuery = "";
  els.commandInput.value = "";
  renderCommandPalette();
  requestAnimationFrame(() => els.commandInput.focus());
}

function closeCommandPalette() {
  els.commandPalette.classList.add("hidden");
}

function renderCommandPalette() {
  els.commandResults.replaceChildren();
  const items = buildCommandItems();
  items.slice(0, 12).forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "command-item";
    button.innerHTML = `<strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.meta)}</span>`;
    button.addEventListener("click", () => runCommand(item));
    els.commandResults.append(button);
  });
}

function buildCommandItems() {
  const query = state.commandQuery.toLowerCase();
  const commands = [
    { type: "action", title: "Show Folder Map", meta: "Switch view", run: () => setViewMode("map") },
    { type: "action", title: "Show List View", meta: "Switch view", run: () => setViewMode("list") },
    { type: "action", title: "Show Similar Tabs", meta: `${findDuplicateGroups(state.tabs).length} groups`, run: () => { state.duplicatePanelOpen = true; render(); } }
  ];
  const folders = state.folders.map((folder) => ({
    type: "folder",
    title: folder,
    meta: `${(state.saved[folder] || []).length} saved pages`,
    run: () => { state.selectedFolder = folder; render(); }
  }));
  const pages = [
    ...state.tabs.map((tab) => ({ type: "page", title: tab.title || hostName(tab.url), meta: cleanUrl(tab.url), run: () => focusTab(tab) })),
    ...state.folders.flatMap((folder) => (state.saved[folder] || []).map((tab) => ({
      type: "saved",
      title: tab.title || hostName(tab.url),
      meta: `${folder} · ${cleanUrl(tab.url)}`,
      run: () => focusTab(tab)
    })))
  ];
  return [...commands, ...folders, ...pages].filter((item) => {
    if (!query) return true;
    return `${item.title} ${item.meta} ${item.type}`.toLowerCase().includes(query);
  });
}

function runCommand(item) {
  closeCommandPalette();
  item.run();
}

function domainColor(value) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) % 360;
  }
  return `hsl(${hash} 72% 56%)`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
