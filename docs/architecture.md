# 核心架构

## 总体形态

```mermaid
flowchart LR
  A["Taro 小程序"] --> B["services/request.ts"]
  B --> C["Taro.cloud.callFunction(api)"]
  C --> D["cloudbase/functions/api/index.js"]
  D --> E["CloudBase Database"]
```

这套模板刻意保持后端很薄：没有自建服务器、没有 MySQL/Redis、没有独立 admin-web。小项目和早期验证阶段，单个云函数足够快，部署链路也最短。

## 前端分层

- `src/services/request.ts`：唯一请求入口，负责 CloudBase 初始化、token 注入、响应解包、401 处理、错误 toast。
- `src/services/api.ts`：按业务语义封装接口，页面不直接拼 URL。
- `src/store/user.ts`：维护登录用户、当前视角、登录刷新、退出。
- `src/types/api.ts`：前后端共享的响应类型定义。
- `src/pages/*`：页面只做交互和展示，复杂数据处理尽量下沉到 service/store/utils。

## 后端分层

`cloudbase/functions/api/index.js` 保留四个核心概念：

- `ok/error`：统一响应结构 `{ code, message, data }`
- `route`：按 `method + path` 分发，避免到处写 `if`
- `requireUser/requireRole`：登录与角色鉴权
- `collections`：集中定义集合名，减少魔法字符串

新增业务时，推荐流程：

1. 在 `collections` 增加集合名
2. 在迁移脚本里创建集合和必要默认数据
3. 在云函数里增加 handler
4. 在 `src/services/api.ts` 增加前端函数
5. 页面通过 service 调用，不直接访问 request

## 角色视角

模板内置 `customer / rider / admin` 三种角色视角，但它们只是示例命名。新项目可以改成：

- `user / staff / admin`
- `member / operator / manager`
- `student / teacher / admin`

原则是：后端 `users.role` 表示真实权限，前端 `activeRole` 只表示当前查看视角。视角切换不改变数据库权限。

## 环境策略

- `.env`：本机私密配置，不提交真实值
- `.env.development`：开发环境公开覆盖项
- `.env.production`：正式环境公开覆盖项

构建期变量只通过 `config/index.ts` 的 `defineConstants` 注入前端。云函数运行时变量由部署脚本同步，避免把密钥打包进小程序。

## 为什么保留单云函数

优点：

- 微信小程序调用简单，只有一个函数名 `api`
- 权限、token、响应格式集中
- 本地和线上部署脚本短
- 适合快速迭代，前期不用拆服务

何时考虑拆分：

- 单函数超过数千行且多人频繁冲突
- 某些接口需要不同超时/内存配置
- 后台任务、支付回调、开放接口有明显独立生命周期

拆分前可以先在 `api/index.js` 内部按模块拆文件，例如 `handlers/user.js`、`handlers/admin.js`，对外仍保持一个 `api` 云函数。
