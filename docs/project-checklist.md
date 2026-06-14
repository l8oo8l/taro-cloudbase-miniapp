# 新项目启动检查清单

## 项目信息

- 修改小程序名称、导航标题、tab 文案
- 修改 `package.json` 的 `name` 和 `description`
- 修改 `project.config.json` 的 `appid` 和 `projectname`
- 修改 `config/index.ts` 的 `projectName`

## 设计

- 确认品牌主色、副色和语义色
- 修改 `miniapp/src/styles/tokens.scss`
- 修改 `miniapp/src/app.config.ts` 的导航栏和 tabBar 颜色
- 复核首页、登录页、我的页的文案与业务语境
- 新增页面前先阅读 `docs/design-system.md`

## 环境

- 创建 CloudBase 开发环境
- 创建 CloudBase 正式环境
- 填写 `.env.development`
- 填写 `.env.production`
- 配置腾讯云 API 密钥或确认可用的 tcb/wxcli 部署方式

## 数据

- 明确首批集合
- 在迁移脚本里创建集合
- 准备基础配置数据
- 禁止正式环境 reset

## 权限

- 确认角色枚举
- 确认哪些页面需要登录
- 确认哪些接口需要 admin 权限
- 生产环境设置强随机 `TOKEN_SECRET`

## 发布

- 开发环境跑通登录、接口、页面跳转
- 正式环境执行迁移
- 正式环境部署云函数
- 构建正式小程序包
- 真机预览关键路径
