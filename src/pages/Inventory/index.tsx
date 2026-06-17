import { useState, useMemo } from 'react';
import { useAppStore } from '@/store';
import {
  Package,
  Search,
  Filter,
  Clock,
  AlertTriangle,
  ArrowLeftRight,
  FileText,
  Droplets,
  AlertCircle,
  TrendingDown,
} from 'lucide-react';
import Pagination from '@/components/Common/Pagination';
import Modal from '@/components/Common/Modal';
import ActionButton from '@/components/Common/ActionButton';
import {
  cn,
  formatDateTime,
  getBloodTypeName,
  getComponentTypeName,
  getRhTypeName,
} from '@/utils';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts';
import type { InventoryBatch, BloodComponentType } from '@/types';

const BLOOD_COLORS: Record<string, string> = {
  A: '#C8102E',
  B: '#D97706',
  O: '#059669',
  AB: '#2563EB',
};

const compTypeColors: Record<string, string> = {
  RBC: 'bg-red-50 text-red-700 border-red-200',
  FFP: 'bg-blue-50 text-blue-700 border-blue-200',
  PLT: 'bg-amber-50 text-amber-700 border-amber-200',
  CRY: 'bg-purple-50 text-purple-700 border-purple-200',
};

type TabKey = 'overview' | 'rbc' | 'plasma' | 'platelet' | 'transfer';

export default function Inventory() {
  const { inventory, updateInventory } = useAppStore();
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [search, setSearch] = useState('');
  const [bloodFilter, setBloodFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [transferModal, setTransferModal] = useState(false);
  const [detailModal, setDetailModal] = useState(false);
  const [selected, setSelected] = useState<InventoryBatch | null>(null);

  const tabFilters: Record<string, BloodComponentType | null> = {
    rbc: 'RBC',
    plasma: 'FFP',
    platelet: 'PLT',
  };

  const currentFilter = tabFilters[activeTab];

  const filtered = useMemo(() => {
    return inventory.filter((i) => {
      if (currentFilter && i.componentType !== currentFilter) return false;
      const matchSearch =
        !search ||
        i.donorName.includes(search) ||
        i.componentNo.includes(search) ||
        i.location.includes(search);
      const matchBlood = bloodFilter === 'all' || i.bloodType === bloodFilter;
      const matchStatus = statusFilter === 'all' || i.status === statusFilter;
      return matchSearch && matchBlood && matchStatus;
    });
  }, [inventory, search, bloodFilter, statusFilter, currentFilter]);

  const sorted = [...filtered].sort((a, b) => a.daysLeft - b.daysLeft);
  const paginated = sorted.slice((page - 1) * pageSize, page * pageSize);

  const totalValue = inventory.reduce((s, i) => s + i.volume, 0);
  const warningCount = inventory.filter((i) => i.status === 'warning').length;
  const expiredCount = inventory.filter((i) => i.status === 'expired').length;
  const typesDist = (['RBC', 'FFP', 'PLT', 'CRY'] as const).map((t) => ({
    name: getComponentTypeName(t),
    value: inventory.filter((i) => i.componentType === t).length,
  }));
  const bloodDist = (['A', 'B', 'O', 'AB'] as const).map((b) => ({
    name: getBloodTypeName(b),
    value: inventory.filter((i) => i.bloodType === b).length,
    fill: BLOOD_COLORS[b],
  }));

  const tabs = [
    { k: 'overview', l: '库存总览', icon: Package },
    { k: 'rbc', l: '红细胞库', icon: Droplets },
    { k: 'plasma', l: '血浆库', icon: Droplets },
    { k: 'platelet', l: '血小板库', icon: Droplets },
    { k: 'transfer', l: '调拨管理', icon: ArrowLeftRight },
  ] as const;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Package className="w-6 h-6 text-primary-600" />
            库存管理
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            血液入库、分库管理、效期预警、调拨管理
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="btn btn-secondary"
            onClick={() => {
              updateInventory();
            }}
          >
            <Clock className="w-4 h-4" />
            刷新库存
          </button>
          <button className="btn btn-primary" onClick={() => setTransferModal(true)}>
            <ArrowLeftRight className="w-4 h-4" />
            血液调拨
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stat-card stat-card-info card-hover">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">在库总量</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{inventory.length}</p>
            </div>
            <div className="p-3 rounded-lg bg-info-50">
              <Package className="w-5 h-5 text-info-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">折合 {totalValue.toLocaleString()} ml</p>
        </div>
        <div className="stat-card stat-card-warning card-hover">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">临期预警</p>
              <p className="mt-1 text-2xl font-bold text-warning-600">{warningCount}</p>
            </div>
            <div className="p-3 rounded-lg bg-warning-50">
              <AlertTriangle className="w-5 h-5 text-warning-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-warning-600 font-medium">请尽快使用</p>
        </div>
        <div className="stat-card" style={{ boxShadow: 'inset 4px 0 0 #991B1B' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">已过期</p>
              <p className="mt-1 text-2xl font-bold text-red-700">{expiredCount}</p>
            </div>
            <div className="p-3 rounded-lg bg-red-50">
              <AlertCircle className="w-5 h-5 text-red-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-red-600 font-medium">需立即报废处理</p>
        </div>
        <div className="stat-card stat-card-success card-hover">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">正常库存</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">
                {inventory.filter((i) => i.status === 'normal').length}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-success-50">
              <TrendingDown className="w-5 h-5 text-success-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-success-600 font-medium">状态良好</p>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center border-b border-slate-200 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.k}
                onClick={() => setActiveTab(tab.k as TabKey)}
                className={cn(
                  'flex items-center gap-2 px-5 py-4 text-sm font-medium whitespace-nowrap transition-colors relative',
                  activeTab === tab.k
                    ? 'text-primary-600'
                    : 'text-slate-600 hover:text-slate-800 hover:bg-slate-50'
                )}
              >
                <Icon className="w-4 h-4" />
                {tab.l}
                {tab.k === 'overview' && (
                  <span className="tag tag-info text-[10px]">{inventory.length}</span>
                )}
                {tab.k !== 'overview' && tab.k !== 'transfer' && tabFilters[tab.k] && (
                  <span className="tag tag-info text-[10px]">
                    {inventory.filter((i) => i.componentType === tabFilters[tab.k]).length}
                  </span>
                )}
                {activeTab === tab.k && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600" />
                )}
              </button>
            );
          })}
        </div>

        {activeTab === 'overview' ? (
          <div className="p-5 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-4">各成分库存分布</h4>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={typesDist} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        border: 'none',
                        borderRadius: 8,
                        color: '#f1f5f9',
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="value" name="数量" radius={[6, 6, 0, 0]} barSize={40}>
                      {typesDist.map((_, idx) => (
                        <Cell key={idx} fill={['#C8102E', '#2563EB', '#D97706', '#9333EA'][idx]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-4">血型库存分布</h4>
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={bloodDist}
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      innerRadius={55}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {bloodDist.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-warning-600" />
                效期预警明细（按剩余天数排序）
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {sorted.slice(0, 8).map((item) => (
                  <div
                    key={item.id}
                    className={cn(
                      'p-4 rounded-xl border-2 transition-all cursor-pointer hover:shadow-card-hover',
                      item.status === 'expired'
                        ? 'bg-red-50 border-red-200'
                        : 'bg-warning-50 border-warning-200'
                    )}
                    onClick={() => {
                      setSelected(item);
                      setDetailModal(true);
                    }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium border',
                          compTypeColors[item.componentType]
                        )}
                      >
                        {item.componentTypeName}
                      </span>
                      <span className="tag tag-slate text-xs">{getBloodTypeName(item.bloodType)}</span>
                    </div>
                    <p className="font-mono text-xs text-slate-600 mb-1 truncate">
                      {item.componentNo}
                    </p>
                    <p className="text-xs text-slate-500">库位: {item.location}</p>
                    <div className="mt-3 pt-3 border-t border-slate-200/60 flex items-center justify-between">
                      <span
                        className={cn(
                          'text-lg font-bold',
                          item.daysLeft <= 0
                            ? 'text-red-600'
                            : item.daysLeft <= 7
                            ? 'text-warning-600'
                            : 'text-slate-700'
                        )}
                      >
                        {item.daysLeft <= 0 ? '已过期' : `${item.daysLeft}天`}
                      </span>
                      <span className="text-xs text-slate-500">{item.volume}ml</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : activeTab === 'transfer' ? (
          <div className="p-5 space-y-5">
            <div className="p-4 rounded-xl bg-info-50 border border-info-200">
              <h4 className="text-sm font-semibold text-info-800">调剂调拨管理</h4>
              <p className="text-xs text-info-700 mt-1">
                管理血站间血液调剂调拨申请、审批和出入库流程
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { t: '待审批', c: 5, color: 'tag-warning' },
                { t: '调拨中', c: 3, color: 'tag-primary' },
                { t: '本月完成', c: 12, color: 'tag-success' },
              ].map((item) => (
                <div
                  key={item.t}
                  className="p-5 rounded-xl border-2 border-slate-200 bg-white"
                >
                  <span className={cn('tag mb-2', item.color)}>{item.t}</span>
                  <p className="text-3xl font-bold text-slate-800 mt-2">{item.c}</p>
                  <p className="text-xs text-slate-500 mt-1">调 拨 单</p>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-200">
                <p className="text-sm font-semibold text-slate-700">近期调拨记录</p>
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>调拨单号</th>
                    <th>方向</th>
                    <th>成分</th>
                    <th>数量</th>
                    <th>申请人</th>
                    <th>状态</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['DB2026060012', '调入 · 市中心血站', '红细胞悬液', '5U', '李库管', '审批中'],
                    ['DB2026060011', '调出 · 海淀区分站', '新鲜冰冻血浆', '2000ml', '王库管', '已完成'],
                    ['DB2026060010', '调入 · 朝阳区分站', '单采血小板', '3治疗量', '张库管', '配送中'],
                    ['DB2026060009', '调出 · 通州区分站', '红细胞悬液', '10U', '刘库管', '已完成'],
                  ].map((row, idx) => (
                    <tr key={idx}>
                      <td className="font-mono text-xs font-semibold text-primary-600">{row[0]}</td>
                      <td className="text-sm text-slate-700">{row[1]}</td>
                      <td className="text-sm">{row[2]}</td>
                      <td className="font-semibold text-slate-800">{row[3]}</td>
                      <td className="text-sm text-slate-600">{row[4]}</td>
                      <td>
                        <span className={cn(
                          'tag',
                          row[5] === '已完成' ? 'tag-success' :
                          row[5] === '审批中' ? 'tag-warning' : 'tag-primary'
                        )}>{row[5]}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div>
            <div className="p-4 border-b border-slate-100 bg-slate-50/50">
              <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    className="input pl-9"
                    placeholder="搜索成分编号/献血者/库位"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Filter className="w-4 h-4" />
                  </div>
                  <select
                    className="select w-auto min-w-[120px]"
                    value={bloodFilter}
                    onChange={(e) => {
                      setBloodFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="all">全部血型</option>
                    {(['A', 'B', 'O', 'AB'] as const).map((b) => (
                      <option key={b} value={b}>
                        {getBloodTypeName(b)}
                      </option>
                    ))}
                  </select>
                  <select
                    className="select w-auto min-w-[130px]"
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="all">全部状态</option>
                    <option value="normal">正常</option>
                    <option value="warning">临期</option>
                    <option value="expired">过期</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>成分编号</th>
                    <th>类型</th>
                    <th>规格</th>
                    <th>血型</th>
                    <th>献血者</th>
                    <th>库位</th>
                    <th>入库日期</th>
                    <th>有效期</th>
                    <th>剩余天数</th>
                    <th>状态</th>
                    <th className="text-right">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="text-center py-16 text-slate-400">
                        <Package className="w-12 h-12 mx-auto mb-3 opacity-40" />
                        <p>暂无数据</p>
                      </td>
                    </tr>
                  ) : (
                    paginated.map((i) => (
                      <tr
                        key={i.id}
                        className={cn(
                          i.status === 'warning' && 'warning-row',
                          i.status === 'expired' && 'expired-row'
                        )}
                      >
                        <td className="font-mono text-xs font-semibold text-primary-600">
                          {i.componentNo}
                        </td>
                        <td>
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-xs font-medium',
                              compTypeColors[i.componentType]
                            )}
                          >
                            {i.componentTypeName}
                          </span>
                        </td>
                        <td className="font-semibold text-slate-800">{i.volume} ml</td>
                        <td>
                          <div className="flex gap-1 flex-wrap">
                            <span className="tag tag-primary">
                              {getBloodTypeName(i.bloodType)}
                            </span>
                            <span className="tag tag-slate">{getRhTypeName(i.rhType)}</span>
                          </div>
                        </td>
                        <td className="font-medium text-slate-700">{i.donorName}</td>
                        <td className="font-mono text-xs text-slate-600">{i.location}</td>
                        <td className="text-xs text-slate-500">{i.stockTime}</td>
                        <td className="text-xs text-slate-500">{i.expireDate}</td>
                        <td>
                          <span
                            className={cn(
                              'text-sm font-bold',
                              i.daysLeft <= 0
                                ? 'text-red-600'
                                : i.daysLeft <= 7
                                ? 'text-warning-600'
                                : 'text-slate-700'
                            )}
                          >
                            {i.daysLeft <= 0 ? '已过期' : `${i.daysLeft}天`}
                          </span>
                        </td>
                        <td>
                          <span
                            className={cn(
                              'tag',
                              i.status === 'normal' && 'tag-success',
                              i.status === 'warning' && 'tag-warning',
                              i.status === 'expired' && 'tag-danger'
                            )}
                          >
                            {i.status === 'normal' ? '正常' : i.status === 'warning' ? '临期' : '过期'}
                          </span>
                        </td>
                        <td className="text-right">
                          <ActionButton
                            actions={[
                              {
                                key: 'view',
                                label: '查看',
                                icon: 'view',
                                onClick: () => {
                                  setSelected(i);
                                  setDetailModal(true);
                                },
                              },
                              {
                                key: 'issue',
                                label: '发血出库',
                                customIcon: <ArrowLeftRight className="w-4 h-4" />,
                                onClick: () => {},
                                disabled: i.status === 'expired',
                              },
                              {
                                key: 'discard',
                                label: '申请报废',
                                icon: 'delete',
                                danger: true,
                                onClick: () => {},
                              },
                            ]}
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="p-4 border-t border-slate-100">
              <Pagination
                current={page}
                total={filtered.length}
                pageSize={pageSize}
                onChange={setPage}
              />
            </div>
          </div>
        )}
      </div>

      <Modal
        open={detailModal}
        onClose={() => setDetailModal(false)}
        title="库存详情"
        size="lg"
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50">
              <div>
                <p className="text-xs text-slate-500">成分编号</p>
                <p className="mt-1 font-mono font-semibold text-primary-600">
                  {selected.componentNo}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">库位</p>
                <p className="mt-1 font-mono font-semibold text-slate-800">
                  {selected.location}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">剩余天数</p>
                <p
                  className={cn(
                    'mt-1 text-xl font-bold',
                    selected.daysLeft <= 0
                      ? 'text-red-600'
                      : selected.daysLeft <= 7
                      ? 'text-warning-600'
                      : 'text-success-600'
                  )}
                >
                  {selected.daysLeft <= 0 ? '已过期' : `${selected.daysLeft}天`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2 text-sm">
                <InfoRow label="成分类型" value={selected.componentTypeName} />
                <InfoRow label="规格" value={`${selected.volume} ml`} />
                <InfoRow
                  label="血型"
                  value={`${getBloodTypeName(selected.bloodType)} ${getRhTypeName(selected.rhType)}`}
                />
                <InfoRow label="献血者" value={selected.donorName} />
              </div>
              <div className="space-y-2 text-sm">
                <InfoRow label="入库日期" value={selected.stockTime} />
                <InfoRow label="有效期至" value={selected.expireDate} />
                <InfoRow
                  label="状态"
                  value={
                    selected.status === 'normal'
                      ? '正常'
                      : selected.status === 'warning'
                      ? '临期'
                      : '已过期'
                  }
                />
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={transferModal}
        onClose={() => setTransferModal(false)}
        title="血液调拨申请"
        size="xl"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setTransferModal(false)}>
              取消
            </button>
            <button className="btn btn-primary">提交申请</button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">调拨方向</label>
              <select className="select">
                <option>调入（从其他血站调入）</option>
                <option>调出（调往其他血站）</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">对方血站</label>
              <select className="select">
                <option>海淀区分站</option>
                <option>朝阳区分站</option>
                <option>通州区分站</option>
                <option>丰台区分站</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">成分类型</label>
              <select className="select">
                {(['RBC', 'FFP', 'PLT', 'CRY'] as const).map((t) => (
                  <option key={t}>{getComponentTypeName(t)}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">血型</label>
              <select className="select">
                {(['A', 'B', 'O', 'AB'] as const).map((b) => (
                  <option key={b}>{getBloodTypeName(b)}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">数量</label>
              <input type="number" className="input" defaultValue={5} />
            </div>
            <div className="form-group">
              <label className="form-label">紧急程度</label>
              <select className="select">
                <option>普通</option>
                <option>加急</option>
                <option>紧急</option>
              </select>
            </div>
            <div className="form-group md:col-span-2">
              <label className="form-label">调拨原因</label>
              <textarea
                className="input min-h-[80px] resize-none"
                placeholder="请说明调拨原因"
              />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-1.5 border-b border-slate-100">
      <span className="text-slate-500">{label}</span>
      <span className="text-slate-800 font-medium">{value}</span>
    </div>
  );
}
