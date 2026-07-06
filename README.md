# 4S店礼品领取管理系统

基于 Next.js 16 + Supabase 的 4S 店礼品管理平台。

## 功能

- 礼品库存管理（新增、入库、预警）
- 销售顾问手机扫码申请礼品
- 市场经理审批 + 确认发放
- 自动库存扣减和流水追踪
- 报表中心 + Excel 导出
- 销售顾问账号管理

## 技术栈

- **前端**: Next.js 16, TypeScript, Tailwind CSS, shadcn/ui
- **后端**: Supabase (PostgreSQL, Auth, Storage, RLS)
- **部署**: Vercel + Supabase

## 快速开始

### 1. 创建 Supabase 项目

1. 打开 [Supabase Dashboard](https://supabase.com/dashboard) 创建新项目
2. 进入项目设置 → 获取 `Project URL` 和 `anon public key`

### 2. 运行数据库迁移

1. 进入 Supabase 项目的 **SQL Editor**
2. 粘贴 `supabase/migrations/00001_schema.sql` 的完整内容并执行
3. 迁移会自动创建所有表、RLS 策略和测试数据

### 3. 创建测试账号

在 Supabase **Authentication → Users** 页面：

**市场经理：**
- Email: `manager@test.com`
- Password: `test123456`
- 在 `raw_user_meta_data` 中添加：`{"role": "marketing_manager", "name": "市场经理"}`

**销售顾问：**
- Email: `sale@test.com`
- Password: `test123456`
- 在 `raw_user_meta_data` 中添加：`{"role": "sales_consultant", "name": "销售顾问"}`

> 创建完成后，需要在 `profiles` 表中手动插入对应的记录，或启用 Supabase 的触发器自动同步。

### 4. 配置环境变量

```bash
cp .env.example .env.local
```

编辑 `.env.local`，填入你的 Supabase URL 和 anon key。

### 5. 本地运行

```bash
npm install
npm run dev
```

打开 http://localhost:3000

### 6. 部署到 Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/your-username/gift-manager)

1. Fork 或推送代码到你的 GitHub 仓库
2. 在 Vercel 导入项目
3. 添加环境变量 `NEXT_PUBLIC_SUPABASE_URL` 和 `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. 部署

## 项目结构

```
src/
├── app/
│   ├── api/export/route.ts      # Excel 导出 API
│   ├── apply/page.tsx           # 销售顾问申请礼品
│   ├── approvals/page.tsx       # 审批中心
│   ├── auth/callback/route.ts   # Auth 回调
│   ├── consultants/             # 销售顾问管理
│   ├── dashboard/page.tsx       # 首页看板
│   ├── gifts/                   # 礼品库存管理
│   ├── issue/page.tsx           # 发放确认
│   ├── login/page.tsx           # 登录页
│   ├── my-requests/page.tsx     # 我的申请
│   ├── records/page.tsx         # 领取记录
│   ├── reports/page.tsx         # 报表中心
│   └── stock-movements/page.tsx # 库存流水
├── components/
│   ├── requests/                # 申请相关客户端组件
│   └── shared/                  # 导航、状态标签等通用组件
└── lib/
    ├── supabase/                # Supabase 客户端
    ├── actions.ts               # 服务端操作
    └── types.ts                 # 类型定义
supabase/migrations/
└── 00001_schema.sql             # 完整建表 SQL
```

## 角色与权限

| 功能 | 市场经理 | 销售顾问 |
|------|---------|---------|
| 礼品新增/入库 | ✓ | ✗ |
| 审批申请 | ✓ | ✗ |
| 确认发放 | ✓ | ✗ |
| 查看所有记录 | ✓ | ✗ |
| 申请礼品 | ✓ | ✓ |
| 查看我的申请 | ✓ | ✓ |
| 导出报表 | ✓ | ✗ |
| 管理账号 | ✓ | ✗ |

## 系统流程

```
市场经理录入礼品 → 礼品入库 → 生成库存
→ 销售顾问扫码申请 → 市场经理审批
→ 市场经理确认发放 → 系统扣减库存
→ 月底导出报表
```

## License

MIT
