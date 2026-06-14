# Taro CloudBase Starter

这是从当前线上项目沉淀出来的快速开发模板，保留「Taro 小程序 + 微信云开发 + 单云函数 API + zustand 用户态 + 环境化部署」这套核心架构，剥离了订水、商品、水票、配送等具体业务。

适合新项目直接复制后开干：

- 一个小程序承载用户端、运营端等多个视角
- 前端统一通过 `src/services/request.ts` 调用 API
- 后端只有一个云函数 `api`，按 `event.path + event.method` 分发
- CloudBase 数据库用脚本创建集合，用迁移脚本做日常升级
- `.env.development` / `.env.production` 拆分开发与正式环境

## 目录

```text
taro-cloudbase-miniapp/
├── miniapp/                    # Taro 4 + React + TypeScript 小程序
│   ├── src/services/           # request/api/cloudbase 访问层
│   ├── src/store/              # zustand 用户态与角色视角
│   ├── src/pages/              # home/login/mine/admin/rider 示例页
│   └── scripts/                # 云函数同步、部署、数据库迁移
├── cloudbase/
│   └── functions/api/          # 单云函数后端
└── docs/                       # 架构、开发、部署、检查清单
```

## 快速开始

```bash
cd miniapp
cp .env.example .env
npm install
npm run dev:weapp
```

用微信开发者工具导入 `miniapp/`，填好 AppID，并在 `.env` 或 `.env.development` 里配置：

```env
TARO_APP_USE_CLOUDBASE=true
TARO_APP_CLOUDBASE_ENV=你的-cloudbase-env-id
```

初始化数据库并部署云函数：

```bash
npm run migrate:cloudbase-db:dev
npm run deploy:fn:dev -- --backend sdk
```

## 文档

- [核心架构](docs/architecture.md)
- [设计规范](docs/design-system.md)
- [开发约定](docs/development.md)
- [部署手册](docs/deployment.md)
- [新项目启动检查清单](docs/project-checklist.md)

## 从线上项目复制模板

推荐把整个目录复制到新仓库，再改这些地方：

1. `miniapp/package.json` 的 `name`、`description`
2. `miniapp/project.config.json` 的 `appid`、`projectname`
3. `miniapp/config/index.ts` 的 `projectName`
4. `miniapp/src/app.config.ts` 的页面标题、tabBar 文案
5. `cloudbase/functions/api/index.js` 的集合与业务路由

模板默认带了一个 `todos` 示例资源，用来演示登录、鉴权、CRUD 和迁移。新项目确认链路跑通后可以删掉。
