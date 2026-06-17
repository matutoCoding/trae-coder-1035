## 1. 架构设计

```mermaid
graph TD
    subgraph "前端层"
        A["React 18 SPA应用"] --> B["路由管理 React Router"]
        A --> C["状态管理 React Context"]
        A --> D["UI组件库 自定义Tailwind组件"]
        A --> E["图表库 Recharts"]
    end

    subgraph "业务逻辑层"
        F["业务Hooks (useDonor useBlood useInventory etc.)"]
        G["工具函数 (日期格式化 校验器 计算函数)"]
        H["Mock数据服务 (模拟后端API)"]
    end

    subgraph "数据层"
        I["本地Mock数据 JSON"]
        J["LocalStorage 持久化"]
    end

    subgraph "基础服务"
        K["Vite构建工具"]
        L["TailwindCSS 样式系统"]
        M["ESLint + Prettier 代码规范"]
    end

    D --> F
    F --> H
    H --> I
    H --> J
    A --> K
    A --> L
```

## 2. 技术说明
- **前端框架**: React 18.2 + TypeScript
- **构建工具**: Vite 5.x
- **样式方案**: TailwindCSS 3.x + 自定义CSS变量主题系统
- **路由管理**: React Router 6.x
- **图表库**: Recharts 2.x（数据可视化）
- **图标库**: Lucide React（医疗主题线性图标）
- **状态管理**: React Context + useReducer（轻量级全局状态）
- **数据来源**: 内置丰富的Mock数据，模拟真实采供血业务场景
- **后端**: 无后端依赖，纯前端Mock实现

## 3. 路由定义
| 路由 | 页面 | 说明 |
|------|------|------|
| / | 首页/仪表盘 | 采供血业务概览、关键指标统计卡片 |
| /donors | 献血者档案 | 献血者列表、档案管理、征询体检 |
| /donors/:id | 献血者详情 | 个人档案详情、历史记录 |
| /collection | 采血登记 | 采血记录、采血量登记、血型初筛 |
| /testing | 血液检测 | 检测任务、五项检测录入、复检管理 |
| /separation | 成分分离 | 分离任务、成分制备登记、标签管理 |
| /inventory | 库存管理 | 库存总览、红细胞/血浆/血小板分库、调拨管理 |
| /inventory/rbc | 红细胞库 | 红细胞类制品库存明细 |
| /inventory/plasma | 血浆库 | 血浆类制品库存明细 |
| /inventory/platelet | 血小板库 | 血小板制品库存明细 |
| /transfusion | 临床发血 | 用血申请、交叉配血、发血确认 |
| /discard | 报废处理 | 报废申请审批、报废记录、采供血月报 |

## 4. API定义（Mock接口类型）

```typescript
// 献血者
interface Donor {
  id: string;
  donorNo: string; // 献血编号
  name: string;
  gender: 'male' | 'female';
  birthDate: string;
  idCard: string;
  phone: string;
  bloodType: 'A' | 'B' | 'O' | 'AB';
  rhType: 'positive' | 'negative';
  address: string;
  donorType: 'first' | 'repeat'; // 首次/再次
  lastDonationDate?: string;
  healthStatus: 'passed' | 'pending' | 'failed';
  createTime: string;
  // 体检数据
  physical?: {
    height: number;
    weight: number;
    bmi: number;
    systolicPressure: number;
    diastolicPressure: number;
    pulse: number;
    temperature: number;
    hemoglobin: number;
  };
  // 健康征询
  questionnaire?: { [key: string]: boolean };
}

// 采血记录
interface BloodCollection {
  id: string;
  collectionNo: string; // 采血编号
  donorId: string;
  donorName: string;
  donorNo: string;
  collectionTime: string;
  volume: 200 | 300 | 400; // ml
  collectionSite: string; // 采血点
  nurseName: string;
  bloodBagNo: string; // 血袋编号
  screeningBloodType?: BloodType;
  rhType?: RhType;
  reaction?: string; // 献血反应
  status: 'collected' | 'testing' | 'separating' | 'qualified' | 'unqualified';
}

// 血液检测记录
interface BloodTest {
  id: string;
  testBatchNo: string;
  collectionId: string;
  bloodBagNo: string;
  donorName: string;
  testTime: string;
  tester: string;
  alt: number; // 转氨酶 U/L
  hbsag: 'negative' | 'positive'; // 乙肝
  hcv: 'negative' | 'positive'; // 丙肝
  hiv: 'negative' | 'positive'; // 艾滋
  tp: 'negative' | 'positive'; // 梅毒
  isRecheck: boolean;
  recheckOf?: string;
  result: 'pending' | 'qualified' | 'unqualified' | 'recheck';
}

// 血液成分
interface BloodComponent {
  id: string;
  componentNo: string;
  sourceCollectionId: string;
  sourceBagNo: string;
  componentType: 'RBC' | 'FFP' | 'PLT' | 'CRY'; // 红细胞/新鲜冰冻血浆/血小板/冷沉淀
  volume: number;
  bloodType: BloodType;
  rhType: RhType;
  separationTime: string;
  operator: string;
  expireDate: string;
  storageLocation: string;
  status: 'in_stock' | 'reserved' | 'issued' | 'discarded' | 'transferred';
}

// 库存批次
interface InventoryBatch {
  id: string;
  componentId: string;
  componentNo: string;
  componentType: BloodComponentType;
  bloodType: BloodType;
  rhType: RhType;
  volume: number;
  stockTime: string;
  expireDate: string;
  daysLeft: number;
  location: string; // 库位
  status: 'normal' | 'warning' | 'expired';
}

// 用血申请
interface BloodRequest {
  id: string;
  requestNo: string;
  hospital: string;
  department: string;
  patientName: string;
  patientGender: string;
  patientAge: number;
  diagnosis: string;
  bloodType: BloodType;
  rhType: RhType;
  componentType: BloodComponentType;
  volume: number;
  units: number;
  urgency: 'normal' | 'urgent' | 'emergency';
  requestTime: string;
  requestDoctor: string;
  requestPhone: string;
  status: 'pending' | 'approved' | 'matching' | 'matched' | 'issued' | 'rejected';
  crossMatch?: {
    majorMatch: 'compatible' | 'incompatible' | 'pending';
    minorMatch: 'compatible' | 'incompatible' | 'pending';
    result: string;
    operator: string;
    matchTime: string;
  };
}

// 发血记录
interface BloodIssue {
  id: string;
  issueNo: string;
  requestId: string;
  requestNo: string;
  hospital: string;
  issueTime: string;
  operator: string;
  receiver: string;
  components: {
    componentId: string;
    componentNo: string;
    componentType: BloodComponentType;
    bloodType: BloodType;
    volume: number;
  }[];
}

// 报废记录
interface DiscardRecord {
  id: string;
  discardNo: string;
  componentId: string;
  componentNo: string;
  componentType: BloodComponentType;
  bloodType: BloodType;
  volume: number;
  discardType: 'expired' | 'quality' | 'abnormal' | 'other';
  reason: string;
  applicant: string;
  applyTime: string;
  approver?: string;
  approvalTime?: string;
  status: 'pending' | 'approved' | 'rejected';
}
```

## 5. 数据模型

### 6.1 ER图
```mermaid
erDiagram
    DONOR ||--o{ BLOOD_COLLECTION : donates
    DONOR {
        string id PK
        string donorNo
        string name
        string gender
        date birthDate
        string idCard
        string phone
        string bloodType
        string rhType
    }
    BLOOD_COLLECTION ||--o{ BLOOD_TEST : tested
    BLOOD_COLLECTION {
        string id PK
        string collectionNo
        string donorId FK
        date collectionTime
        int volume
        string bloodBagNo
        string status
    }
    BLOOD_COLLECTION ||--o{ BLOOD_COMPONENT : separates
    BLOOD_TEST {
        string id PK
        string testBatchNo
        string collectionId FK
        float alt
        string hbsag
        string hcv
        string hiv
        string tp
        string result
    }
    BLOOD_COMPONENT ||--o{ INVENTORY_BATCH : stores
    BLOOD_COMPONENT {
        string id PK
        string componentNo
        string collectionId FK
        string componentType
        date expireDate
        string status
    }
    INVENTORY_BATCH ||--o| BLOOD_ISSUE : issues
    INVENTORY_BATCH ||--o| DISCARD_RECORD : discards
    INVENTORY_BATCH {
        string id PK
        string componentId FK
        date expireDate
        int daysLeft
        string status
    }
    BLOOD_REQUEST ||--o{ BLOOD_ISSUE : fulfilled
    BLOOD_REQUEST {
        string id PK
        string requestNo
        string hospital
        string componentType
        int units
        string status
    }
    BLOOD_ISSUE {
        string id PK
        string issueNo
        string requestId FK
        date issueTime
    }
    DISCARD_RECORD {
        string id PK
        string discardNo
        string componentId FK
        string discardType
        string status
    }
```

## 6. 目录结构
```
src/
├── assets/              # 静态资源
├── components/          # 通用组件
│   ├── Layout/          # 布局组件（侧边栏、顶栏）
│   ├── Common/          # 通用UI（按钮、表格、卡片、表单、模态框）
│   └── Charts/          # 图表组件封装
├── pages/               # 页面组件
│   ├── Dashboard/       # 首页仪表盘
│   ├── Donors/          # 献血者档案
│   ├── Collection/      # 采血登记
│   ├── Testing/         # 血液检测
│   ├── Separation/      # 成分分离
│   ├── Inventory/       # 库存管理
│   ├── Transfusion/     # 临床发血
│   └── Discard/         # 报废处理
├── data/                # Mock数据
│   ├── donors.ts
│   ├── collections.ts
│   ├── tests.ts
│   ├── components.ts
│   ├── inventory.ts
│   ├── requests.ts
│   └── discards.ts
├── hooks/               # 自定义Hooks
├── types/               # TypeScript类型定义
├── utils/               # 工具函数
├── context/             # React Context
├── router/              # 路由配置
├── App.tsx
├── main.tsx
└── index.css
```
