# 部署与发布

Cloud Puffer 只有本地和线上两套环境。线上运行在首尔服务器 `tx-server-119`，正式站点为 <https://puffer.jobo.ink>。公网 HTTPS 由 Caddy 在 `119.28.238.248` 直接终结，再转发给本机 Web 容器（`127.0.0.1:3030`）。`puffer.jobo.ink` 等使用灰云 A 记录，不走 Cloudflare 代理或 Tunnel。服务器只拉取 GitHub Actions 构建的镜像，不在服务器上构建源码。

## 开发与发布

1. 直接在 `main` 上修改、提交并推送，不需要功能分支或 PR；并行改动时先拉取再推送，禁止强推。
2. 推送触发同一个工作流：先执行类型检查、Lint、测试与构建（测试使用独立的 `jojobot_test` 数据库），全部通过后才构建容器镜像、推送到 GitHub Container Registry，并直接发布到生产。检查失败不部署。`.release` 保存当前镜像 digest 与 Git 提交。
3. 不设预发环境，不做数据库备份，不保留旧镜像或构建缓存。发布成功后清理旧镜像和悬空镜像，服务器只保留当前运行版本。

生产使用独立的 PostgreSQL 数据卷、认证和加密密钥，保留已迁移的数据库、认证密钥和微信连接。模型和 SMTP 凭据只保存在服务器的私密配置中，不进入仓库或 GitHub Actions。GitHub Actions 通过仓库密钥 `DEPLOY_SSH_KEY` 使用专用 `deploy` 账号登录，服务器主机公钥固定在 `deploy/known_hosts`。镜像拉取使用该次工作流的短期 `GITHUB_TOKEN`；服务器不保存 GitHub 长期令牌。默认不设发布审批或 `staging` 环境；如需审批，可在 GitHub Environments 的 `production` 中配置。

## 服务器布局

| 路径 | 内容 |
| --- | --- |
| `/opt/cloud-puffer/compose.yml`、`deploy.sh` | 从仓库上传的编排与发布脚本 |
| `/opt/cloud-puffer/production/.env` | 生产私密配置，Web 端口 3030 |
| `/opt/cloud-puffer/production/.release` | 当前镜像 digest 和 Git 提交 |

`.env` 只有 `deploy` 可读。以 `.env.example` 的应用变量为基础，另加 `POSTGRES_PASSWORD`、`COMPOSE_PROJECT_NAME`、`WEB_PORT`。`DATABASE_URL` 指向 Compose 网络内的 `postgres:5432/jojobot`。应用密钥至少满足配置校验要求。`ADMIN_EMAIL` 仅指定管理员账号邮箱，不创建用户。健康接口 `/api/health` 只验证 Web 与数据库，不验证模型、邮件或渠道。

发布脚本先拉取指定 digest，启动数据库，直接执行迁移，再更新 Web 和 Worker，并检查本机健康接口及 Worker 就绪日志。脚本不创建数据库备份，也不删除数据库卷。发布后应验证公网 HTTPS、登录、真实模型回复，以及生产渠道的实际收发。iLink 同一连接只能由一个 Worker 轮询。

服务器没有数据库备份。回退时从 `.release` 或 GitHub Actions 记录找到上一镜像 digest，确认数据库迁移向后兼容后，用对应镜像重新发布；迁移不兼容时没有备份可恢复，只能手工处理。发布前必须确认迁移兼容旧版本。

首尔生产站点已验证 HTTPS、Web/Worker/数据库健康状态、管理员邮件、登录、真实模型回复及迁移前的微信基础文字收发；当前服务器上的手机收发仍待实测。QQ 实机收发、微信长期可靠性、完整模型工具调用和持续负载仍待验收。当前尚无对象存储或用户文件上传能力。
