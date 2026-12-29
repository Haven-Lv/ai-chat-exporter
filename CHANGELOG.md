# 更新日志 (Changelog)

本文件记录每个版本的实际改动，GitHub Actions 发布 Release 时会自动读取对应版本段落作为发行说明。

## [v1.1.0] - 2026-12-29

### 新增
- ai-chat-exporter.user.js 支持按勾选轮次生成、预览、复制和下载 PNG 长图，沿用角色名称和思考过程选项。
- 本地排版保留代码、表格和列表，超长内容自动分图。

## [v1.0.1] - 2026-12-25

### 修复
- **兼容 Google Gemini 的 `Trusted Types` 安全策略**：移除悬浮按钮与导出弹窗中全部 `.innerHTML` 写入，改为纯原生 DOM API 构建，修复此前脚本在 Gemini 页面加载后按钮未显示的问题。
- **改进 PDF 打印方式**：将 PDF 打印页的加载方式由 `document.write` 改为 Blob URL `iframe`，避免受严格 CSP / Trusted Types 策略拦截；同时将浮窗挂载到 `<html>` 根节点，防止 SPA 水合重置 `<body>` 导致按钮消失。

### 工程与测试
- 新增 `tests/trustedTypes.test.ts` 守卫测试，防止后续代码意外引入 `.innerHTML =` 或 `document.write`。
- 新增 `CHANGELOG.md` 与自动提取脚本，GitHub Actions 发布时自动按当前版本号复用对应更新日志。

## [v1.0.0] - 2026-12-25

### 新增
- 发布独立轻量级多平台 AI 对话导出油猴脚本（打包后约 53 KB），平时页面零常驻 DOM / 滚动监听，仅在点击悬浮“导出”按钮时执行采集。
- 首批内置支持 5 个平台：**WorkBuddy**（`www.workbuddy.cn`）、**Gemini**（`gemini.google.com`）、**DeepSeek**（`chat.deepseek.com`）、**ChatGPT**（`chatgpt.com`）、**豆包网页版**（`www.doubao.com`）。
- 支持虚拟滚动列表自动平滑采集与去重、导出前按轮次勾选、自定义说话人名称、以用户提问作为轮次标题。
- 支持 **Markdown**（代码块语言、表格、KaTeX/LaTeX 公式、图片）、**JSON**、**PDF** 三种导出格式及一键复制。
- 原生支持**可选导出思考与执行过程**（WorkBuddy 页面支持一键“自动展开折叠过程并重采”）。
