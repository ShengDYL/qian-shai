# 认知评估系统 Bug 修复与功能完善 设计文档

日期：2026-06-02
范围：前端 + 后端全面修复，分三个 Phase 推进

---

## 总体策略

自底向上：数据层 → 业务层 → 交互层。先打地基再修上层。

---

## Phase 1：数据层（地基）

### 1.1 Token 持久化

- **问题**：`app.authToken` 仅在内存中，页面刷新即丢失登录状态
- **方案**：
  - 使用 `sessionStorage` 存储 token、user 信息、过期时间
  - 页面加载时从 `sessionStorage` 恢复登录态
  - 关闭标签页自动清除（安全），不跨标签共享
  - 存储 key：`neurotrack_session`，值为 `{token, user, expiresAt}` 的 JSON

### 1.2 密码安全

- **问题**：`localStorage` 明文存储所有注册账号的密码（`saveAccountsToStorage`）
- **方案**：
  - 彻底删除 `saveAccountsToStorage()` 和 `loadAccountsFromStorage()` 的调用
  - 四个演示账号硬编码在 `frontend/config.js` 中（密码已公开在 README）
  - 离线模式仅允许四个硬编码演示账号登录
  - 用户自注册的账号只在后端在线时通过 API 创建，不落本地

### 1.3 数据同步策略

- **问题**：前端内存数据和后端数据库各自独立，操作先改前端再"碰运气"同步
- **方案**：后端在线 = 后端优先；后端离线 = 本地操作 + 明确提示

```
后端在线时：
  增/改/删 → 调 API → 成功 → 更新前端状态
  数据加载 → 从 API 拉取 → 替换 app.users

后端离线时：
  增/改/删 → 更新前端状态 → toast "离线模式，数据未同步"
  数据加载 → 使用 app.users 现有数据
```

### 1.4 用户数据初始化

- `initUsers()` 初始为空数组，不再自动造演示用户
- 演示用户来自后端数据库（`demo_data.sql`）或导入
- 注册成功后直接跳登录，不写 localStorage
- 删除 `loadAccountsFromStorage()` / `saveAccountsToStorage()` 的 init 调用

---

### 1.5 用户数据真实持久化

- **问题**：用户档案增/改/删在前端内存里做完就完了，关闭浏览器数据丢失
- **方案**：SQLite（`database/demo.db`）作为唯一真实数据源
  - 所有用户档案（`users` 表）的增/改/删必须通过后端 API 写入 SQLite
  - 前端 `app.users` 仅作为展示缓存，不是数据源
  - 页面加载时从后端 API 拉取用户列表填充 `app.users`
  - 后端 API 已完备（`GET/POST/PUT/DELETE /api/users`），只需前端正确调用
  - 数据库已有 `users` 表含完整字段（name/gender/age/phone/email/staff/region/status/risk_level/composite_score）

### 1.6 账号注册后端存储

- **问题**：注册后的账号存在 localStorage，没有真正写入数据库
- **方案**：注册流程必须走后端 API
  - `POST /api/auth/register` 已实现 bcrypt 哈希存储到 `accounts` 表
  - 前端注册时先调 API → 成功后刷新本地状态 → 跳转登录
  - 密码经 `bcryptjs.hash(password, 10)` 后存入 `password_hash` 字段
  - 不再把注册账号写入 localStorage
  - 数据库中 `accounts` 表已含完整字段（account/name/email/password_hash/role/region/staff_name/bound_user_id）

---

## Phase 2：业务层（上层建筑）

### 2.1 登录流程修正

- **问题**：前端不传 `role` 字段给后端
- **修正**：
  - 登录请求体增加 `role: loginRole.value`
  - 登录成功后将 session 写入 `sessionStorage`
  - 401 响应时自动跳转登录页

### 2.2 用户档案 CRUD 同步

- **问题**：`upsertUserFromForm()` 先改前端再调 API，失败不回滚
- **修正**：
  - 后端在线：先调 API → 成功 → 更新前端 → 重新从后端拉取列表
  - 后端离线：直接更新前端 → toast 提示离线
  - 新增用户 ID 冲突时：在线用 API 报错，离线本地查重

### 2.3 导入数据同步

- **问题**：`mergeImportedUsers()` 只写 `app.users` 数组
- **修正**：
  - 后端在线：逐条调 `POST /api/users`，失败跳过并记数
  - 导入完成后 toast 显示汇总：成功 N 条 / 失败 M 条
  - 后端离线：合并到本地数组 + toast 提示离线

### 2.4 批量操作同步

- **问题**：批量分配、批量改状态只改前端本地
- **修正**：
  - 后端在线：调用 `/users/batch/assign-staff` 和 `/users/batch/update-status`
  - 后端离线：本地遍历更新 + toast 提示

---

## Phase 3：交互与功能层（用户可见）

### 3.1 采集流程落地

- **问题**：`runCollectionFlow()` 是纯定时器模拟，不写库
- **修正**：
  - 采集完成后调用 `POST /api/observations/:userId` 写入数据库
  - 同时更新前端 `composite_score` 和 `lastObserve`
  - 保留模拟动画（演示需要），结果数据真正落地

### 3.2 报告导出修复

- **问题**：后端 `buildReportText()` 写纯文本文件冒充 PDF/DOCX
- **修正**：
  - PDF 导出使用已有 `html2canvas` + `jsPDF` 方案（真实 PDF）
  - Word 导出使用已有 HTML-to-docx 方案
  - 后端 `POST /api/reports/generate` 去掉假文件生成，仅做 DB 记录写入
  - 前端负责文件生成，后端负责记录归档

### 3.3 角色权限 UI

- **问题**：无权限按钮点完才弹 toast，体验差
- **修正**：
  - 无权限按钮直接 `disabled`（不依赖点击后拦截）
  - `family` 角色登录后自动跳转对应 `boundUserId` 个人中心
  - 机构端角色切换时重新加载数据范围

### 3.4 健壮性

- `apiRequest()` 增加 401 → 自动登出跳登录页
- `probeBackendHealth()` 结果缓存 30 秒
- `initUsers()` 降级为后端加载失败时的 fallback

---

## 不改动的范围

- 不引入前端框架（保持单 HTML 文件架构）
- 不更换数据库（保持 SQLite）
- 不新增依赖包
- 不做 UI 视觉重设计

---

## 测试验证要点

1. 登录 → 刷新页面 → 仍保持登录态
2. 关标签页重开 → 需重新登录
3. 断后端 → 四个演示账号可离线登录
4. 新增/编辑用户 → 数据写入后端 DB → 重启服务后数据仍在
5. 注册新账号 → 账号写入 accounts 表（bcrypt 哈希）→ 可用新账号登录
6. 导入 CSV/JSON → 数据逐条写入后端 users 表
7. 采集流程 → 观察记录写入 observations 表
8. 导出 PDF → 打开后是真实 PDF 内容
9. 无权限按钮 → 直接置灰不可点击
10. 关闭浏览器 → 重新打开 → 用户数据仍持久存在（来自 SQLite）
