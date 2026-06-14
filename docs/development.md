# 开发约定

## 新增页面

1. 新建 `src/pages/xxx/index.tsx`
2. 新建 `src/pages/xxx/index.config.ts`
3. 新建 `src/pages/xxx/index.scss`
4. 在 `src/app.config.ts` 的 `pages` 或 `subPackages` 注册

页面里只保留 UI 状态和事件，接口调用放在 `src/services/api.ts`。

## 新增接口

前端：

```ts
export const fetchTodos = () =>
  request<Todo[]>({ url: '/api/todos', method: 'GET' })
```

后端：

```js
route('GET', '/api/todos', async (ctx) => {
  const user = await requireUser(ctx)
  const rows = await db.collection(collections.todos).where({ userId: user._id }).get()
  return ok(rows.data.map(withId))
})
```

## 响应格式

所有后端接口统一返回：

```json
{ "code": 0, "message": "ok", "data": {} }
```

错误返回：

```json
{ "code": 401, "message": "未登录", "data": null }
```

前端 `request` 会自动解包 `data`。页面不需要判断 `code`。

## 鉴权

- 登录后端根据 `cloud.getWXContext().OPENID` 找到或创建用户
- token 是 `openid + timestamp + sign` 的轻量签名串
- 生产项目如涉及高风险业务，可替换成更强的 session 机制
- 管理类接口必须调用 `requireRole(ctx, 'admin')`

## 数据库迁移

日常不要在控制台手工补表，统一加到：

```text
miniapp/scripts/migrate-cloudbase-db.js
```

迁移 ID 使用：

```text
YYYYMMDD_001_create_xxx
```

迁移必须幂等，重复执行不能破坏数据。模板脚本默认演示集合创建；如果要做字段回填或种子数据，优先封装成明确命名的独立迁移，并在正式环境执行前先备份。

## 命名建议

- 集合名：小写下划线，如 `todos`、`system_config`
- API 路径：按角色或资源组织，如 `/api/todos`、`/api/admin/users`
- 前端类型：PascalCase，如 `Todo`、`UserInfo`
- store hook：`useXxxStore`

## 提交前检查

```bash
npm run typecheck
npm run build:weapp:dev
```

模板没有默认接入测试框架。业务稳定后建议补充核心 utils、状态机、金额计算等纯函数测试。
