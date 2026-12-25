# 溯流APP下载（GitHub Pages 静态版）

纯 HTML / CSS / JS 构建，**无需数据库、无需 PHP 服务器**，由 GitHub Pages 直接托管运行。

- 前台首页：`https://czcypc2025.github.io/`
- 管理入口：`https://czcypc2025.github.io/admin.html`（默认 龙叔 / baomso）

## 功能

- 顶部广告横幅：图片、标题、副标题、跳转链接、显示开关，均在 `data.js` 中配置
- APP 分类下载：分类 Tab、关键词搜索、应用卡片、详情弹窗、下载跳转与计数
- 数据管理：`admin.html` 可在浏览器内编辑分类 / APP / 横幅并导出新的 `data.js`

## 更新数据（两种方式）

1. **直接编辑 `data.js`**：修改 `window.SULIU_DATA` 中的 `site`、`banner`、`categories`、`apps`，提交到 `main` 分支，约 1 分钟后生效。
2. **使用管理页**：打开 `admin.html` 登录编辑 → 「同步到 Git」→ 复制或下载 `data.js` → 覆盖仓库根目录同名文件并提交。

## 自定义域名

在域名 DNS 添加一条记录：`CNAME  suliu  czcypc2025.github.io`，然后在本仓库根目录新建 `CNAME` 文件，内容为 `suliu.slios.cn`。GitHub Pages 会自动签发 HTTPS 证书。

## 说明

纯静态托管没有服务端鉴权，`admin.html` 的登录仅保护当前浏览器内的编辑状态；真正发布的数据以仓库中的 `data.js` 为准，由 GitHub 帐号权限控制写入。
