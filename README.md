# 溯流APP下载（GitHub Pages 静态版）

纯 HTML / CSS / JS 构建，**无需数据库、无需 PHP 服务器**，由 GitHub Pages 直接托管运行。

- 前台首页：`https://st.slios.cn/`（原 `https://czcypc2025.github.io/` 会 301 跳转到自定义域名）
- 管理入口：`https://st.slios.cn/admin.html`（默认 龙叔 / baomso）

## 功能

- 前台：顶部广告横幅、分类 Tab、关键词搜索、APP 卡片与详情弹窗、下载跳转与计数、主题色自适应
- 后台（`/admin.html`）：系统设置（站点信息、主题色、横幅上传与实时预览、数据维护）、APP 详情管理（图标与安装包上传）、分类管理、Git 自动同步、本地管理员口令
- 图片上传：已配置 Git 令牌时上传到仓库 `assets/uploads/` 并返回相对路径；未配置令牌时自动压缩为 data URL 嵌入 `data.js`

## 更新数据（自动同步，推荐）

打开 `admin.html` 登录 → 「同步到 Git」→ 填写 GitHub Personal Access Token（细粒度 PAT 只需本仓库 Contents 读写权限；经典 PAT 勾选 `public_repo`）并勾选「保存修改时自动同步到 Git」→ 点「保存同步设置」。

配置完成后，在管理页任意位置点击添加 / 编辑 / 删除 / 上架 / 保存横幅，都会自动把最新的 `data.js` 提交到仓库 `main` 分支，约 1 分钟后公网生效。令牌仅保存在当前浏览器 `localStorage`，不会写入公开仓库，可随时在 GitHub 吊销。

也可不配置令牌，改用手动方式：

1. **直接编辑 `data.js`**：修改 `window.SULIU_DATA` 中的 `site`、`banner`、`categories`、`apps`，提交到 `main` 分支，约 1 分钟后生效。
2. **管理页导出**：编辑 → 「同步到 Git」→ 复制或下载 `data.js` → 覆盖仓库根目录同名文件并提交。

## 自定义域名

已配置自定义域名 `st.slios.cn`：

1. 域名 DNS 添加精确记录：`CNAME  st  czcypc2025.github.io`（精确记录优先于已有的 `*.slios.cn` 泛解析，无需删除泛解析）。
2. 本仓库根目录 `CNAME` 文件已写入 `st.slios.cn`，Pages 设置中 Custom domain 已设为 `st.slios.cn`。
3. DNS 生效后 GitHub Pages 自动签发 Let's Encrypt HTTPS 证书（通常 1–10 分钟）。

## 说明

纯静态托管没有服务端鉴权，`admin.html` 的登录仅保护当前浏览器内的编辑状态；真正发布的数据以仓库中的 `data.js` 为准，由 GitHub 帐号权限控制写入。
