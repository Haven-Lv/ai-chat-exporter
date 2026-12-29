# AI Chat Exporter（多平台 AI 对话导出油猴脚本）

一个极简、零后台卡顿的油猴脚本，专注做好一件事：**将常见 AI 网页端对话干净导出为 Markdown、JSON、PDF 或 PNG 长图**。

## 核心特点

- **零常驻开销**：页面加载后只在右下角挂载一个可上下拖拽的悬浮按钮（Shadow DOM 样式隔离），平时不监听 DOM 变化、不监听滚动，只在点击“导出”时才运行。
- **首批支持 5 个平台**：
  - **WorkBuddy**（`www.workbuddy.cn`）
  - **Gemini**（`gemini.google.com` / `business.gemini.google`）
  - **DeepSeek**（`chat.deepseek.com`）
  - **ChatGPT**（`chatgpt.com` / `chat.openai.com`）
  - **豆包网页版**（`www.doubao.com`）
- **导出能力**：
  - 支持虚拟滚动列表自动平滑采集并去重，导出后自动恢复原滚动位置
  - 导出前支持按轮次自由勾选（全选 / 取消全选 / 单选）
  - 支持 **Markdown**（保留代码块语言、GFM 表格、KaTeX/LaTeX 数学公式、图片）、**JSON**、**PDF**（打印排版）
  - **PNG 长图**：选中轮次后点击「预览长图」，再下载或复制图片。白底双倍分辨率，超长对话分图保存。仅在本地排版，隐藏会话网址。无法读取的插图显示占位文字，数学公式以 TeX 文本显示。
  - 支持一键复制 Markdown / JSON 到剪贴板
  - 原生支持**可选导出思考与执行过程**（WorkBuddy 还支持一键“自动展开折叠过程并重采”）

## 一键安装（油猴脚本）

1. 在 Chrome / Edge / Firefox 安装 [Tampermonkey（篡改猴）](https://www.tampermonkey.net/) 或 Violentmonkey。
2. 点击下面直链即可自动弹出安装界面（后续仓库更新时油猴可自动检测更新）：
   - 👉 **[点击安装 ai-chat-exporter.user.js](https://github.com/Haven-Lv/ai-chat-exporter/releases/latest/download/ai-chat-exporter.user.js)**

## 如何新增其他网站

在 `src/sites/` 下新建一个几十行的站点配置文件，并在 `src/sites/index.ts` 注册、在 `scripts/build.mjs` 添加一条 `@match`，推送到 `main` 分支后 GitHub Actions 会自动测试、打包并更新 Release 中的 `.user.js` 文件。

## 开发与构建

```bash
npm install
npm run typecheck
npm test
npm run build
```

构建产物位于 `dist/ai-chat-exporter.user.js`。
