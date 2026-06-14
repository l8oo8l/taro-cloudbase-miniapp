# CloudBase

模板的唯一后端是 `functions/api` 云函数。小程序通过 `Taro.cloud.callFunction({ name: 'api' })` 调用，云函数按 `path + method` 做路由分发。

## 默认集合

- `users`：用户与角色
- `todos`：示例资源，可删除
- `system_config`：业务配置
- `schema_migrations`：迁移记录

## 常用命令

```bash
cd miniapp
npm run migrate:cloudbase-db:dev
npm run deploy:fn:dev -- --backend sdk
```

## API

- `POST /api/auth/login`
- `GET /api/me`
- `PUT /api/me`
- `POST /api/me/promote`
- `GET /api/todos`
- `POST /api/todos`
- `PUT /api/todos/:id`
- `DELETE /api/todos/:id`
