# 合成大数字 · Merge to 2⁶³

从一枚 **1** 开始，让相同的数字相撞，一路合成到 **2⁶³**。

这是一个纯前端、零依赖的物理合成小游戏。双击 `index.html` 就能玩，进度会自动保存在浏览器里。

![桌面端预览](preview/preview-desktop.png)

## 快速开始

- **Windows**：双击 `启动游戏.cmd`，或直接双击 `index.html`。
- **任意系统**：在项目目录运行 `node tools/serve.js`，打开 <http://127.0.0.1:8123/>。
- 推荐使用最新版 Chrome / Edge / Safari / Firefox。

游戏不需要联网，也不需要安装依赖。

## 发布到公网

这是一个**纯静态站点**，不需要后端、数据库或构建工具。发布时只需要上传 `dist/` 目录里的文件。

先生成发布目录：

```bash
node tools/build-dist.js
```

会得到：

```text
dist/
├─ index.html
├─ styles.css
├─ js/core.js
├─ js/game.js
├─ _headers          # Netlify / Cloudflare Pages 的安全响应头
├─ robots.txt
└─ .nojekyll
```

### 方案 A：Netlify Drop（最快）

1. 运行 `node tools/build-dist.js`。
2. 打开 <https://app.netlify.com/drop>。
3. 把整个 `dist/` 文件夹拖进去。
4. 获得 `https://你的站点名.netlify.app` 地址，可在站点设置里改名或绑定自定义域名。

如果使用 Git 连接 Netlify，仓库已附带 `netlify.toml`，Netlify 会自动运行构建并发布 `dist/`。

### 方案 B：GitHub Pages（详细步骤）

仓库已包含 `.github/workflows/pages.yml`。推送到 `main` 后，GitHub Actions 会自动测试、构建并发布到 `github.io`。

#### 1. 创建 GitHub 仓库

登录 GitHub，点右上角 **+ → New repository**，填写仓库名，例如 `merge-big-numbers`。

- 选择 **Public**（免费账号只有公开仓库可以使用 Pages）。
- **不要**勾选 Add a README file、Add .gitignore 或 Choose a license，保持空仓库，避免第一次 push 冲突。
- 创建后会看到一个仓库地址，例如：
  `https://github.com/你的用户名/merge-big-numbers.git`

#### 2. 配置 Git 并推送

本机已安装 Git；如果没有，先从 <https://git-scm.com/download/win> 安装。打开 PowerShell：

```powershell
cd C:\dsh\merge-big-numbers

# 第一次使用 Git 时需要配置；把名字和邮箱换成你的
git config --global user.name "你的名字"
git config --global user.email "你的GitHub邮箱"

git init
git add .
git commit -m "feat: publish merge big numbers"
git branch -M main
git remote add origin https://github.com/你的用户名/merge-big-numbers.git
git push -u origin main
```

`git push` 时会弹出浏览器要求登录 GitHub。使用 Git Credential Manager 登录即可；如果要求密码，请使用 GitHub Personal Access Token，而不是 GitHub 登录密码。

#### 3. 启用 GitHub Pages

进入仓库：

**Settings → Pages → Build and deployment**

把 **Source** 选为 **GitHub Actions**。

然后打开仓库的 **Actions** 标签，找到 **Publish to GitHub Pages**：

- 如果它正在运行，等待变成绿色。
- 如果第一次在启用 Pages 前已经运行失败，点 **Re-run all jobs**。
- 也可以在 Actions 页面点 **Run workflow** 手动触发。

工作流会依次执行测试、生成 `dist/`、上传并部署。成功后，Settings → Pages 会显示站点地址。

#### 4. 得到 github.io 地址

仓库名不是 `你的用户名.github.io` 时，地址是：

```text
https://你的用户名.github.io/仓库名/
```

例如用户名 `alice`、仓库名 `merge-big-numbers`：

```text
https://alice.github.io/merge-big-numbers/
```

如果希望地址是根域名 `https://你的用户名.github.io/`，需要把仓库命名为严格一致的：

```text
你的用户名.github.io
```

项目使用相对路径，所以部署在根路径或子路径都能加载 CSS、JS 和游戏。

#### 常见问题

- **404**：确认 Settings → Pages 的 Source 是 **GitHub Actions**，并等一次部署完成；地址需要带末尾 `/`。
- **Actions 里没有工作流**：确认 `.github/workflows/pages.yml` 已经提交并推送。可以运行 `git ls-files .github/workflows/pages.yml` 检查。
- **push 被拒绝**：说明远程仓库不是空的。新建一个空仓库重新执行 `git remote set-url origin ...` 后推送，或先执行 `git pull origin main --allow-unrelated-histories` 再推送。
- **Author identity unknown**：先执行上面的 `git config --global user.name` 和 `git config --global user.email`。
- **仓库是 Private**：免费账号的 GitHub Pages 不可用，改为 Public，或升级 GitHub 套餐。
- **不想用命令行**：安装 GitHub Desktop → 登录 → **File → Add Local Repository** 选择 `C:\dsh\merge-big-numbers` → **Publish repository**。发布后仍要在仓库网页 Settings → Pages 里把 Source 设为 GitHub Actions。

### 方案 C：Cloudflare Pages

方式一：连接 Git 仓库。

- Build command：`node tools/build-dist.js`
- Build output directory：`dist`

方式二：在 Cloudflare Pages 后台选择 **Direct Upload**，上传 `dist/` 文件夹。

### 方案 D：国内静态托管

面向国内访问时，可以上传 `dist/` 到：

- 阿里云 OSS：开启静态网站托管，把默认首页设为 `index.html`。
- 腾讯云 COS：开启静态网站，设置索引文档。
- 任何支持静态文件的 CDN / 对象存储 / 虚拟主机。

如果绑定自己的域名并使用国内节点，通常需要完成 ICP 备案。先使用平台提供的测试域名验证游戏，再配置域名和 HTTPS。

### 自有服务器（Nginx）

把 `dist/` 上传到服务器，例如 `/var/www/merge-big-numbers/dist`：

```nginx
server {
    listen 443 ssl http2;
    server_name game.example.com;
    root /var/www/merge-big-numbers/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### 发布前注意

- **进度不会跟着域名迁移**：存档在浏览器 `localStorage` 里，`file://`、`localhost`、正式域名各自独立。
- **每日刷新是客户端逻辑**：使用访问者设备的本地时间，纯前端游戏无法防止用户修改系统时间或存档；如果要防止刷体力或做排行榜，需要接入后端账号系统。
- 建议使用 HTTPS 域名，不要直接把 `127.0.0.1:8123` 当成公开地址；它只能在本机访问。
- 发布前可运行 `node tests/core.test.js` 确认规则测试通过。
- 不要上传整个开发目录到公网也可以，但只上传 `dist/` 更干净，也不会暴露测试、调试脚本和源码说明。

## 玩法

### 点击式数字发射器

点击反应炉场地，投下当前发射等级的数字。每次发射消耗 **1 体力**。

- 相同数字相撞会合成为双倍：`1 + 1 → 2`、`2 + 2 → 4`……
- 最高数字刷新时，发射器会升级。
- 发射等级公式：`发射等级 = 最高纪录等级 − 3`，最低从 `1` 开始。
- 例：最高合出 `2¹⁰` 时，发射器会自动升级为发射 `2⁷ = 128`。

### 弹出型数字发射器

每次合成会给弹出型发射器充能，连锁合成充能更快。

- 充能满 100 后，点击「弹出数字」。
- 它会免费弹出一枚数字，等级为 `当前发射等级 + 2`。
- 不消耗体力，弹出数字与槽位中的数字一样参与合成。

### 巨大体力球

- 每天本地时间 **0:00** 刷新一枚巨大体力球。
- 点击球体可以领取 **1024 体力**。
- 每天只有一枚；当天未领取的体力球不会留到第二天。
- 首次进入游戏会获得 64 点试玩体力，方便先熟悉手感。

### 过载保护

数字堆得过高时，反应炉会自动熔解一批低阶数字，清出空间。游戏不会因为堆满而中断，你可以一直玩下去。

### 终点

- 数字从 **1** 开始，最大为 **2⁶³**。
- 目标数字：`2⁶³ = 9,223,372,036,854,775,808`。
- 两枚 `2⁶³` 不会继续合成，极限数字会保持闪耀。
- 第一次抵达 `2⁶³` 会触发「极限达成」纪念界面。

## 操作

| 操作 | 桌面端 | 触屏 |
| --- | --- | --- |
| 瞄准 | 移动鼠标 / `←` `→` | 直接点击目标位置 |
| 发射 | 点击场地 / `空格` | 点击场地 |
| 弹出数字 | 点击按钮 / `P` | 点击「弹出数字」 |
| 领取体力 | 点击巨大体力球 | 点击底部或面板中的体力球 |
| 玩法说明 | 右上角 `?` | 右上角 `?` |

## 特性

- 带碰撞、堆叠、连锁合成的实时 2D 物理反应炉。
- 64 种数字形态（`2⁰` 到 `2⁶³`），大数使用 `BigInt` 精确计算。
- 两个发射器、连锁计分、充能、自动过载保护。
- 每日 0 点体力球与本地倒计时。
- 本地自动存档：刷新页面或第二天回来可以继续。
- 合成音效、领取音效、音量开关。
- 响应式布局，支持桌面、平板和手机。
- 无外部依赖、无网络请求、可直接离线打开。

## 存档

游戏保存在浏览器 `localStorage` 的 `merge-big-numbers.save.v1` 中。

需要清空进度时：打开右上角 `?` → 点击「重置存档」两次确认。重置会删除所有数字、体力、最高纪录和音效设置。

## 开发

项目结构：

```text
merge-big-numbers/
├─ index.html              页面结构
├─ styles.css              视觉与响应式布局
├─ js/
│  ├─ core.js              数值、日期与规则计算（可独立测试）
│  └─ game.js              Canvas 渲染、物理、交互与存档
├─ tests/core.test.js      规则单元测试
├─ tools/
│  ├─ serve.js             本地静态服务器
│  └─ build-dist.js        生成 dist/ 发布目录
├─ .github/workflows/      GitHub Pages 自动发布
├─ netlify.toml            Netlify 构建配置
├─ preview/                预览截图
├─ dist/                   构建后生成，可上传到任意静态托管
├─ 启动游戏.cmd            Windows 快速启动
└─ README.md
```

运行测试：

```bash
node tests/core.test.js
```

生成发布文件：

```bash
node tools/build-dist.js
```

本地服务器：

```bash
node tools/serve.js
```

`?debug=1` 会暴露一组开发用调试接口，例如 `window.__mergeGame.state`、`addBall()`、`setCharge()`。正常游玩不需要带这个参数。

## 设计备注

- 数字本身不按实际半径线性增长，而是按指数对数缩放，保证高等级数字仍然能放进反应炉。
- 物理采用固定时间步长与多轮位置修正，避免高速下落穿透和堆叠抖动。
- 每日刷新使用浏览器本地时间，跨月、跨年和闰日都按本地日历处理。
