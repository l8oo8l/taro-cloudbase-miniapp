# 部署手册

## 1. 创建 CloudBase 环境

微信开发者工具打开小程序项目：

1. 点击「云开发」
2. 创建开发环境和正式环境
3. 记录两个 `envId`

分别写入：

```env
# .env.development
TARO_APP_CLOUDBASE_ENV=dev-xxxx

# .env.production
TARO_APP_CLOUDBASE_ENV=prod-xxxx
```

## 2. 初始化数据库

```bash
cd miniapp
npm run migrate:cloudbase-db:dev
npm run migrate:cloudbase-db:prod
```

迁移脚本会自动创建集合：

- `users`
- `todos`
- `system_config`
- `schema_migrations`

模板迁移脚本默认只做集合级迁移。需要种子数据时，建议在脚本里明确写成独立命令，或在后台页面首次保存配置时写入，避免误覆盖正式环境数据。

## 3. 部署云函数

推荐使用腾讯云 API 密钥：

```env
TENCENT_SECRET_ID=AKIDxxxxxxxx
TENCENT_SECRET_KEY=xxxxxxxx
```

然后执行：

```bash
npm run deploy:fn:dev -- --backend sdk
npm run deploy:fn:prod -- --backend sdk
```

没有 API 密钥时，也可以使用：

```bash
npm run deploy:fn:dev -- --backend tcb
npm run deploy:fn:dev -- --backend wxcli
```

## 4. 构建小程序

开发环境：

```bash
npm run build:weapp:dev
```

正式环境：

```bash
npm run build:weapp:prod
```

用微信开发者工具预览、上传、提交审核。

## 5. 线上发布顺序

```bash
npm run migrate:cloudbase-db:prod
npm run deploy:fn:prod -- --backend sdk
npm run build:weapp:prod
```

先迁移，再部署后端，最后构建前端。这样前端新版本访问新接口时，数据库和云函数已经就绪。

## 6. 常见问题

### `cloudbase not initialized`

检查：

- `TARO_APP_USE_CLOUDBASE=true`
- `TARO_APP_CLOUDBASE_ENV` 不为空
- 微信开发者工具已经打开云开发能力

### `401 未登录`

检查：

- 前端是否调用了 `ensureLogin`
- 云函数是否能拿到 `OPENID`
- token secret 是否部署前后不一致

### SDK 部署提示无权限

给腾讯云子账号绑定：

- `QcloudTCBFullAccess`
- `QcloudSCFFullAccess`

如果是微信云开发环境，还要确认该环境已绑定腾讯云账号。
