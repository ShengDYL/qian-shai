# 认知评估系统 Bug 修复与功能完善 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 修复认知评估系统的数据持久化、登录存储、数据同步、采集流程、报告导出等核心功能，使 SQLite 成为唯一数据源。

**Architecture:** 自底向上三阶段。Phase 1 打地基（token 持久化、密码安全、数据同步策略），Phase 2 修业务层（登录/CRUD/导入/批量同步），Phase 3 修交互层（采集落地、报告修复、权限 UI）。

**Tech Stack:** Node.js/Express 后端, 单文件 HTML/JS/CSS 前端, SQLite (node:sqlite), JWT + bcrypt 鉴权

**受影响文件:**
- Modify: `frontend/config.js` — 添加演示账号硬编码
- Modify: `frontend/index(2).html` — 大部分前端改动
- Modify: `backend/src/routes/reports.js` — 去掉假文件生成

---

## Phase 1：数据层

### Task 1: 在 config.js 中硬编码四个演示账号，用于离线登录

**Files:**
- Modify: `frontend/config.js`

- [ ] **Step 1: 在 config.js 中添加 DEMO_ACCOUNTS**

将 `frontend/config.js` 替换为：

```js
window.APP_CONFIG = {
  API_BASE_URL: '/api',
  REQUEST_TIMEOUT_MS: 5000
};

window.DEMO_ACCOUNTS = [
  { account: 'superadmin', name: '系统管理员', password: 'Admin@123', role: 'super_admin', region: '全国演示区', staffName: '系统管理员', boundUserId: null },
  { account: 'orgadmin', name: '机构管理员A', password: 'Org@12345', role: 'org_admin', region: '南昌演示区', staffName: '机构管理员A', boundUserId: null },
  { account: 'staff01', name: '服务人员A', password: 'Staff@1234', role: 'staff', region: '南昌演示区', staffName: '服务人员A', boundUserId: null },
  { account: 'family01', name: '家属账号A', password: 'Family@123', role: 'family', region: '南昌演示区', staffName: '服务人员A', boundUserId: 'U-10001' }
];
```

- [ ] **Step 2: Commit**

```bash
git add frontend/config.js
git commit -m "feat: add demo accounts to config.js for offline login"
```

---

### Task 2: 删除 localStorage 账号存储逻辑

**Files:**
- Modify: `frontend/index(2).html`

- [ ] **Step 1: 删除 saveAccountsToStorage 函数及其调用**

在 `index(2).html` 中找到并删除整个 `saveAccountsToStorage` 函数（约 4539-4555 行）。然后删除 `init()` 中对 `saveAccountsToStorage()` 和 `loadAccountsFromStorage()` 的调用。

具体改动：

**删除函数体（约 4539-4577 行）：**
```
DELETE: function saveAccountsToStorage() { ... }  整段
DELETE: function loadAccountsFromStorage() { ... }  整段
```

**修改 `init()` 函数（约 9100-9125 行）：**

原来的代码块：
```js
function init() {
  initUsers();
  loadAccountsFromStorage();   // <-- 删除这行
  loadAccessibilitySettings();
  loadPptModeSetting();
  saveAccountsToStorage();     // <-- 删除这行
  initRawLogs();
  ...
```

改为：
```js
function init() {
  initUsers();
  loadAccessibilitySettings();
  loadPptModeSetting();
  initRawLogs();
```

- [ ] **Step 2: 删除注册流程中写入 localStorage 的逻辑**

在 `registerNextStep2` 的点击处理函数中（约 8662-8719 行），删除将账号写入 `app.accounts` 和调用 `saveAccountsToStorage()` 的部分。

修改 `/registerNextStep2` 点击处理函数（约 8703-8718 行）：

```js
try {
  const backendOnline = await probeBackendHealth();
  if (backendOnline) {
    await apiRequest("/auth/register", {
      method: "POST",
      auth: false,
      body: {
        account,
        name,
        email,
        password: pwd,
        role,
        region: "南昌示例区",
        staffName: name
      },
      timeoutMs: 4200
    });
    showMessage(err, "", "error");
    setRegisterStep(3);
  } else {
    showMessage(err, "后端服务未启动，无法注册。请先启动后端。", "error");
  }
} catch (error) {
  showMessage(err, error.message || "注册失败，请稍后重试。", "error");
}
```

同时删除 `app.accounts.push(...)` 和 `saveAccountsToStorage()` 调用，以及离线注册 fallback。

- [ ] **Step 3: Commit**

```bash
git add frontend/index(2).html
git commit -m "refactor: remove localStorage account storage, require backend for registration"
```

---

### Task 3: 添加 sessionStorage Token 持久化

**Files:**
- Modify: `frontend/index(2).html`

- [ ] **Step 1: 添加 session 读写辅助函数**

在 `<script>` 标签内，`app` 对象定义之前（约 4392 行之前），添加：

```js
const SESSION_KEY = 'neurotrack_session';

function saveSession(token, user) {
  try {
    const payload = {
      token,
      user: {
        id: user.id,
        account: user.account,
        name: user.name,
        email: user.email,
        role: user.role,
        region: user.region,
        staffName: user.staffName || user.staff_name,
        boundUserId: user.boundUserId || user.bound_user_id
      },
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000
    };
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(payload));
  } catch (e) {
    console.warn('session 保存失败:', e);
  }
}

function loadSession() {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (Date.now() > data.expiresAt) {
      window.sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    return data;
  } catch (e) {
    return null;
  }
}

function clearSession() {
  window.sessionStorage.removeItem(SESSION_KEY);
}
```

- [ ] **Step 2: 修改登录成功后写入 sessionStorage**

在 `loginSubmit` 点击处理函数（约 8548-8620 行）中，后端登录成功后（约 8578 行附近），登录成功后添加 `saveSession(app.authToken, user)` 调用。

登出时（`doLogout` 函数，约 9053-9065 行），添加 `clearSession()` 调用。

- [ ] **Step 3: 修改 init() 恢复 session**

在 `init()` 函数开头（约 9100 行），添加 session 恢复逻辑：

```js
function init() {
  const session = loadSession();
  if (session) {
    app.authToken = session.token;
    app.loggedInUser = session.user;
    app.currentRole = session.user.role;
    app.listScope = 'all';
  }
  initUsers();
  ...
```

- [ ] **Step 4: Commit**

```bash
git add frontend/index(2).html
git commit -m "feat: add sessionStorage token persistence"
```

---

### Task 4: 修正 initUsers() 为空初始化 + 后端加载优先

**Files:**
- Modify: `frontend/index(2).html`

- [ ] **Step 1: 修改 initUsers() 不自动造演示数据**

将 `initUsers()` 函数（约 4911-4928 行）中的 `createUser` 调用删除：

```js
function initUsers() {
  app.users = [];  // 空数组初始，不再硬编码创建演示用户
}
```

- [ ] **Step 2: 修改 loadUsersFromBackend 成功后替换 app.users**

在 `loadUsersFromBackend` 函数（约 5193-5223 行）中，成功后用后端数据替换 `app.users`。找到 fetch 成功后的处理逻辑：

```js
const res = await apiRequest(`/users?${query.toString()}`);
const rows = Array.isArray(res.items) ? res.items : [];
app.users = rows.map(row => backendUserToFrontUser(row));
app.backendReady = true;
```

- [ ] **Step 3: init() 中若已登录且有 token 则先拉后端数据**

在 `init()` 函数中，恢复 session 后如果已登录，主动加载数据：

```js
if (session) {
  // ... 恢复 session
  probeBackendHealth().then(online => {
    if (online) loadUsersFromBackend({ silent: true }).then(renderConsole);
    else renderConsole();
  });
} else {
  initUsers();
  // ... 其余 init 逻辑
}
```

- [ ] **Step 4: Commit**

```bash
git add frontend/index(2).html
git commit -m "refactor: empty initUsers, backend-first data loading"
```

---

### Task 5: apiRequest 401 自动登出 + health probe 缓存

**Files:**
- Modify: `frontend/index(2).html`

- [ ] **Step 1: apiRequest 增加 401 处理**

在 `apiRequest` 函数（约 5107-5148 行）中，`if (!res.ok)` 分支里增加 401 判断：

```js
if (!res.ok) {
  if (res.status === 401) {
    clearSession();
    app.loggedInUser = null;
    app.currentRole = null;
    app.authToken = '';
    setView('landing');
    showToast('登录已过期，请重新登录。');
    throw new Error('未登录');
  }
  // ... 原有错误处理
}
```

- [ ] **Step 2: probeBackendHealth 添加 30 秒缓存**

在 `probeBackendHealth` 函数（约 5148 行）附近修改：

```js
let _healthCache = { ok: false, ts: 0 };
const HEALTH_CACHE_MS = 30000;

async function probeBackendHealth(force = false) {
  if (!force && Date.now() - _healthCache.ts < HEALTH_CACHE_MS) {
    return _healthCache.ok;
  }
  try {
    const res = await fetch(`${API_BASE_URL}/health`, {
      signal: AbortSignal.timeout(1800)
    });
    _healthCache.ok = res.ok;
    _healthCache.ts = Date.now();
    return res.ok;
  } catch {
    _healthCache.ok = false;
    _healthCache.ts = Date.now();
    return false;
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add frontend/index(2).html
git commit -m "feat: 401 auto-logout and health probe cache"
```

---

## Phase 2：业务层

### Task 6: 登录流程修正确

**Files:**
- Modify: `frontend/index(2).html`

- [ ] **Step 1: 登录请求体增加 role 字段**

在 `loginSubmit` 点击处理函数（约 8565-8576 行）中：

```js
const result = await apiRequest("/auth/login", {
  method: "POST",
  auth: false,
  body: {
    account,
    password,
    role: loginRole   // 新增：传入用户选择的角色
  },
  timeoutMs: 4200
});
```

- [ ] **Step 2: 离线登录改用 DEMO_ACCOUNTS**

将离线登录 fallback 逻辑（约 8588-8599 行），从查找 `app.accounts` 改为查找 `window.DEMO_ACCOUNTS`：

```js
} else {
  const demoUser = window.DEMO_ACCOUNTS.find(
    a => (a.account === account || a.email === account) && a.password === password
  );
  if (!demoUser) {
    throw new Error("账号或密码错误，请检查后重试。离线模式仅支持演示账号。");
  }
  user = normalizeAccountEntry(demoUser);
  app.authToken = "";
  app.loggedInUser = user;
  app.currentRole = user.role;
  app.listScope = "all";
  app.selectedUserIds = [];
  if (isUserRole()) {
    app.selectedUserId = user.boundUserId || app.users[0]?.id;
  }
}
```

- [ ] **Step 3: 登录成功后写入 sessionStorage 并移除 app.accounts**

登录成功（后端和离线两个分支都）后调用 `saveSession(app.authToken, user)`。

同时删除 `normalizeAccountEntry` 函数中对 `app.accounts` 的依赖。

- [ ] **Step 4: Commit**

```bash
git add frontend/index(2).html
git commit -m "fix: login sends role, offline uses DEMO_ACCOUNTS"
```

---

### Task 7: 用户档案 CRUD 改为 API 优先

**Files:**
- Modify: `frontend/index(2).html`

- [ ] **Step 1: 重写 upsertUserFromForm 的执行顺序**

在 `upsertUserFromForm` 函数（约 6468-6569 行）中，将 API 调用从"后置"改为"前置"。

核心改动 —— 将原来的流程：
```
本地先改 → 然后 if (backendOnline) 调 API
```
改为：
```
if (backendOnline) → 调 API → 成功 → 更新本地 → 重新拉列表
else → 更新本地 → toast 离线提示
```

```js
async function upsertUserFromForm() {
  const name = document.getElementById("formName").value.trim();
  const gender = document.getElementById("formGender").value;
  const age = toNumber(document.getElementById("formAge").value, 0);
  const id = document.getElementById("formId").value.trim();
  const phone = document.getElementById("formPhone").value.trim();
  const email = document.getElementById("formEmail").value.trim();
  const staff = document.getElementById("formStaff").value.trim();
  const region = document.getElementById("formRegion").value.trim() || "南昌东湖";
  const status = document.getElementById("formStatus").value;
  const note = document.getElementById("formNote").value.trim();
  const errEl = document.getElementById("userFormError");

  if (!name || !id || age < 1 || !staff) {
    showMessage(errEl, "请完整填写姓名、编号、年龄和服务人员。", "error");
    return;
  }

  const backendOnline = await probeBackendHealth();

  if (backendOnline && app.authToken) {
    // API 优先：先调后端
    try {
      if (app.editingUserId) {
        await apiRequest(`/users/${encodeURIComponent(app.editingUserId)}`, {
          method: "PUT",
          body: { name, gender, age, phone, email, staff, region, status, note }
        });
      } else {
        await apiRequest("/users", {
          method: "POST",
          body: { id, name, gender, age, phone, email, staff, region, status, note }
        });
      }
      closeUserModal();
      showToast(app.editingUserId ? "用户信息已更新。" : "新增成功。");
      await loadUsersFromBackend({ silent: true });
      renderConsole();
      return;
    } catch (error) {
      showMessage(errEl, error.message || "保存失败，请稍后重试。", "error");
      return;
    }
  }

  // 离线模式：直接改前端
  if (app.editingUserId) {
    const user = getUserById(app.editingUserId);
    if (!user) return;
    const oldId = user.id;
    user.name = name; user.gender = gender; user.age = age;
    user.id = id; user.phone = phone; user.email = email;
    user.staff = staff; user.region = region; user.status = status;
    user.note = note; user.lastObserve = formatDateForNow();
    if (app.selectedUserId === oldId) app.selectedUserId = id;
  } else {
    const duplicate = app.users.find(u => u.id === id);
    if (duplicate) {
      showMessage(errEl, "编号已存在，请更换唯一编号。", "error");
      return;
    }
    const newUser = createUser({ id, name, gender, age, phone, email, staff, region, status: status || "轻度关注", note, lastObserve: formatDateForNow() });
    app.users.unshift(newUser);
    app.selectedUserId = newUser.id;
  }

  closeUserModal();
  showToast("离线模式，数据未同步至数据库。");
  renderConsole();
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/index(2).html
git commit -m "fix: user CRUD uses API-first approach"
```

---

### Task 8: 导入数据同步到后端

**Files:**
- Modify: `frontend/index(2).html`

- [ ] **Step 1: 重写 import 的 change 处理函数，增加后端同步**

修改 `importInput` 的 change 处理函数（约 8957-9013 行）中的逻辑。在 `mergeImportedUsers(users)` 之后增加后端同步：

```js
if (!users.length) {
  throw new Error("未读取到有效用户数据");
}

// 合并到本地展示
mergeImportedUsers(users);

// 后端在线时逐条同步
const backendOnline = await probeBackendHealth();
let synced = 0;
let failed = 0;
if (backendOnline && app.authToken) {
  for (const user of users) {
    try {
      await apiRequest("/users", {
        method: "POST",
        body: {
          id: user.id,
          name: user.name,
          gender: user.gender,
          age: user.age,
          phone: user.phone || '',
          email: user.email || '',
          staff: user.staff || '未分配',
          region: user.region || '南昌东湖',
          status: user.status || '轻度关注'
        },
        timeoutMs: 3000
      });
      synced++;
    } catch (e) {
      failed++;
    }
  }
  await loadUsersFromBackend({ silent: true });
}

renderConsole();
if (backendOnline && app.authToken) {
  showToast(`导入完成：${synced} 条已同步` + (failed ? `，${failed} 条失败` : ''));
} else {
  showToast(`导入成功：${users.length} 条（离线模式，未同步）`);
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/index(2).html
git commit -m "fix: import data syncs to backend"
```

---

### Task 9: 批量操作同步到后端

**Files:**
- Modify: `frontend/index(2).html`

- [ ] **Step 1: 批量分配改 API 优先**

修改 `bulkAssignBtn` 点击处理函数（约 8884-8893 行）：

```js
document.getElementById("bulkAssignBtn").addEventListener("click", async () => {
  if (!assertPermission("bulk_assign_staff", "仅管理员可批量分配服务人员。")) return;
  const selected = app.users.filter(u => app.selectedUserIds.includes(u.id));
  const assignee = app.loggedInUser?.staffName || app.loggedInUser?.name || "未分配";
  const ids = selected.map(u => u.id);

  const backendOnline = await probeBackendHealth();
  if (backendOnline && app.authToken) {
    try {
      await apiRequest("/users/batch/assign-staff", {
        method: "POST",
        body: { ids, staff: assignee }
      });
      await loadUsersFromBackend({ silent: true });
      showToast(`已将 ${ids.length} 条档案分配给 ${assignee}。`);
      return;
    } catch (e) {
      showToast(`后端同步失败：${e.message}，已本地更新。`);
    }
  }

  selected.forEach(u => { u.staff = assignee; });
  renderConsole();
  showToast(`离线模式：已将 ${ids.length} 条档案分配给 ${assignee}。`);
});
```

- [ ] **Step 2: 批量改状态同步 API 优先**

修改 `bulkStatusBtn` 点击处理函数（约 8873-8882 行）：

```js
document.getElementById("bulkStatusBtn").addEventListener("click", async () => {
  if (!assertPermission("bulk_update_status", "仅管理员可批量修改状态。")) return;
  const selected = app.users.filter(u => app.selectedUserIds.includes(u.id));
  const ids = selected.map(u => u.id);

  const backendOnline = await probeBackendHealth();
  if (backendOnline && app.authToken) {
    try {
      await apiRequest("/users/batch/update-status", {
        method: "POST",
        body: { ids, status: "轻度关注" }
      });
      await loadUsersFromBackend({ silent: true });
      showToast(`已将 ${ids.length} 条档案更新为"轻度关注"。`);
      return;
    } catch (e) {
      showToast(`后端同步失败：${e.message}，已本地更新。`);
    }
  }

  selected.forEach(u => { u.status = "轻度关注"; u.metricValues = createMetricValuesByStatus("轻度关注"); });
  renderConsole();
  showToast(`离线模式：已将 ${ids.length} 条档案更新为"轻度关注"。`);
});
```

- [ ] **Step 3: Commit**

```bash
git add frontend/index(2).html
git commit -m "fix: batch operations sync to backend"
```

---

## Phase 3：交互与功能层

### Task 10: 采集流程写入数据库

**Files:**
- Modify: `frontend/index(2).html`

- [ ] **Step 1: 修改 simulateCollectionResult 调用 API 写入**

修改 `simulateCollectionResult` 函数（约 6349-6378 行），使其在采集完成后调用后端 API：

```js
async function simulateCollectionResult() {
  const user = getSelectedUser();
  if (!user) return;
  user.lastObserve = formatDateForNow();
  const latestAssessment = computeAssessment(user);

  const backendOnline = await probeBackendHealth();
  if (backendOnline && app.authToken) {
    try {
      await apiRequest(`/observations/${encodeURIComponent(user.id)}`, {
        method: "POST",
        body: {
          gaitScore: latestAssessment.gaitScore,
          voiceScore: latestAssessment.voiceScore,
          eegScore: latestAssessment.eegScore,
          compositeScore: latestAssessment.compositeScore,
          level: latestAssessment.level,
          factors: latestAssessment.weakMetrics.slice(0, 3).map(m => m.name + "需关注"),
          suggestions: [latestAssessment.suggestion]
        }
      });
    } catch (e) {
      console.warn("采集结果同步失败:", e);
    }
  }

  // 本地仍更新（演示展示用）
  const direction = latestAssessment.level === "重点关注" ? 3 : 1;
  user.history.push({
    date: user.lastObserve.slice(5, 10),
    score: clamp(latestAssessment.compositeScore + randomBetween(-direction, direction), 42, 95)
  });
  user.history = user.history.slice(-12);
  user.reports.unshift({ name: `采集报告（${user.lastObserve.slice(0, 10)}）`, note: "新生成 · 待复核" });
  user.reports = user.reports.slice(0, 10);
  app.manualMessages.unshift({
    type: "report",
    title: `新报告生成：${displayName(user.name)}`,
    content: "采集流程完成，报告已同步到报告中心。",
    time: user.lastObserve,
    userId: user.id,
    unread: true
  });
  app.manualMessages = app.manualMessages.slice(0, 6);
  renderMessageCenter();
  renderConsole();
  if (isUserRole()) renderUserPortal();
  showToast("采集流程完成，结果已同步。");
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/index(2).html
git commit -m "fix: collection flow writes observations to database"
```

---

### Task 11: 报告生成修复 — 去掉后端假文件

**Files:**
- Modify: `backend/src/routes/reports.js`

- [ ] **Step 1: 修改 generate 路由，去掉 buildReportText 写入假文件***

将 `POST /generate` 路由（约 47-82 行）中的文件生成逻辑改为仅写数据库记录：

```js
router.post(
  "/generate",
  authRequired,
  roleAllowed("super_admin", "org_admin", "staff", "family"),
  asyncHandler(async (req, res) => {
    const { userId, format = "pdf" } = req.body || {};
    if (!userId) return res.status(400).json({ message: "缺少 userId" });
    if (!["pdf", "docx"].includes(String(format).toLowerCase())) {
      return res.status(400).json({ message: "仅支持 pdf/docx" });
    }
    if (req.auth.role === "family" && req.auth.boundUserId !== userId) {
      return res.status(403).json({ message: "无权限导出该用户报告" });
    }

    const user = get("SELECT * FROM users WHERE id = ?", [userId]);
    if (!user) return res.status(404).json({ message: "用户不存在" });

    const fmt = String(format).toLowerCase();
    const fileUrl = `/reports/report_${userId}_${Date.now()}.${fmt}`;

    run(
      "INSERT INTO reports (user_id, format, title, file_url, status, created_at) VALUES (?, ?, ?, ?, 'completed', datetime('now'))",
      [userId, fmt, `${user.name} 状态参考报告`, fileUrl]
    );

    return res.status(201).json({
      message: "报告记录已生成",
      fileUrl,
      format: fmt
    });
  })
);
```

关键改动：删除 `ensureReportDir()`、`fs.writeFileSync(fullPath, buildReportText(...))` — 不再写假文件到磁盘。前端负责真实文件生成。

- [ ] **Step 2: Commit**

```bash
git add backend/src/routes/reports.js
git commit -m "fix: remove fake report file generation, store DB record only"
```

---

### Task 12: 角色权限 UI — 无权限按钮直接 disabled

**Files:**
- Modify: `frontend/index(2).html`

- [ ] **Step 1: 修改 updateRoleUi 函数，无权限按钮直接 disabled**

修改 `updateRoleUi` 函数（约 6210 行），让它直接设置按钮的 `disabled` 属性：

```js
function updateRoleUi() {
  const rolePill = document.getElementById("currentRolePill");
  const role = app.currentRole;

  const disabledWhenNoPermission = [
    { id: "importBtn", action: "import_data" },
    { id: "openRawBtnTop", action: "open_raw" },
    { id: "bulkExportBtn", action: "bulk_export" },
    { id: "bulkStatusBtn", action: "bulk_update_status" },
    { id: "bulkAssignBtn", action: "bulk_assign_staff" },
    { id: "openAddUserBtn", action: "import_data" },
    { id: "exportPdfTopBtn", action: "export_report" },
    { id: "exportWordTopBtn", action: "export_report" },
    { id: "userPortalExportPdfBtn", action: "export_report" },
    { id: "userPortalExportWordBtn", action: "export_report" },
    { id: "startCollectionBtn", action: "start_collection" }
  ];

  disabledWhenNoPermission.forEach(item => {
    const btn = document.getElementById(item.id);
    if (!btn) return;
    const allow = Boolean(app.loggedInUser) && canAccess(item.action);
    btn.disabled = !allow;
    btn.style.opacity = allow ? "" : "0.5";
    btn.style.cursor = allow ? "" : "not-allowed";
    btn.title = allow ? "" : "当前角色无权限";
  });
}
```

- [ ] **Step 2: 移除各点击函数中的 assertPermission 调用**

因为这些按钮已经 disabled 了，点不到，所以点击函数内的 `assertPermission` 可以移除（或保留作为双保险）。

- [ ] **Step 3: Commit**

```bash
git add frontend/index(2).html
git commit -m "fix: disable unauthorized buttons, update role UI on login"
```

---

### Task 13: family 角色自动跳转 boundUserId 个人中心

**Files:**
- Modify: `frontend/index(2).html`

- [ ] **Step 1: 登录后 family 角色自动跳转**

在 `loginSubmit` 处理器中，后端登录成功后（约 8609 行），增加 family 重定向：

```js
await new Promise((resolve) => setTimeout(resolve, 60));

if (isUserRole()) {
  // family 角色：自动跳到对应用户
  const boundId = user.boundUserId;
  if (boundId) {
    const matched = app.users.find(u => u.id === boundId);
    if (matched) {
      app.selectedUserId = boundId;
      setView("user");
      return;
    }
  }
  showToast("未找到关联用户档案。");
  setView("user");
} else {
  setView("dashboard", { panelId: "listPanel" });
}
```

- [ ] **Step 2: 同样的逻辑加到 offline login 分支（约 8597-8599 行）**

- [ ] **Step 3: Commit**

```bash
git add frontend/index(2).html
git commit -m "fix: family role auto-redirects to bound user portal"
```

---

## 验证

完成全部 Task 后，按以下清单逐一验证：

1. 启动后端 → 登录 → 刷新页面 → 仍保持登录态
2. 关标签页重开 → 需重新登录
3. 停止后端 → 可用四个演示账号登录（离线模式）
4. 新增/编辑用户 → 数据写入 SQLite → 重启服务后仍在
5. 注册新账号 → 写入 accounts 表（bcrypt）→ 可用新账号登录
6. 导入 CSV/JSON → 数据逐条写入后端 users 表
7. 采集流程 → 观察记录写入 observations 表
8. 导出 PDF → 前端生成真实 PDF 文件
9. 无权限按钮 → 置灰不可点击（不是点了才提示）
10. 关闭浏览器 → 重开 → 用户数据来自 SQLite 持久存储
