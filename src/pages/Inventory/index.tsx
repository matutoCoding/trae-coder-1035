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
  CheckCircle2,
  XCircle,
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
  getTransferTypeName,
  generateTransferNo,
  generateId,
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
import type { InventoryBatch, BloodComponentType, TransferRecord, TransferType, BloodType, RhType } from '@/types';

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
  const { inventory, updateInventory, transfers, addTransfer, updateTransfer, transferOutComponents } = useAppStore();
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [search, setSearch] = useState('');
  const [bloodFilter, setBloodFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [transferModal, setTransferModal] = useState(false);
  const [detailModal, setDetailModal] = useState(false);
  const [transferDetailModal, setTransferDetailModal] = useState(false);
  const [selected, setSelected] = useState<InventoryBatch | null>(null);
  const [selectedTransfer, setSelectedTransfer] = useState<TransferRecord | null>(null);

  const [transferForm, setTransferForm] = useState({
    transferType: 'out' as TransferType,
    counterparty: '海淀区分站',
    componentType: 'RBC' as BloodComponentType,
    bloodType: 'A' as BloodType,
    rhType: 'positive' as RhType,
    units: 5,
    reason: '',
    applicant: '张库管',
  });

  const [transferSearch, setTransferSearch] = useState('');
  const [transferPage, setTransferPage] = useState(1);
  const transferPageSize = 8;

  const filteredTransfers = useMemo(() => {
    return transfers
      .filter((t) => !transferSearch || t.transferNo.includes(transferSearch) || t.counterparty.includes(transferSearch) || t.reason.includes(transferSearch))
      .sort((a, b) => new Date(b.applyTime).getTime() - new Date(a.applyTime).getTime());
  }, [transfers, transferSearch]);

  const paginatedTransfers = filteredTransfers.slice(
    (transferPage - 1) * transferPageSize,
    transferPage * transferPageSize
  );

  const resetTransferForm = () => {
    setTransferForm({
      transferType: 'out',
      counterparty: '海淀区分站',
      componentType: 'RBC',
      bloodType: 'A',
      rhType: 'positive',
      units: 5,
      reason: '',
      applicant: '张库管',
    });
  };

  const handleSubmitTransfer = () => {
    if (!transferForm.reason || !transferForm.units) {
      alert('请填写完整信息');
      return;
    }
    if (transferForm.transferType === 'out') {
      const available = inventory.filter(
        (i) => i.componentType === transferForm.componentType && i.bloodType === transferForm.bloodType && i.rhType === transferForm.rhType && i.status !== 'expired'
      ).length;
      if (available < transferForm.units) {
        alert(`库存不足！当前可用 ${available} U，需要 ${transferForm.units} U`);
        return;
      }
    }
    const volumePerUnit = transferForm.componentType === 'PLT' ? 200 : transferForm.componentType === 'CRY' ? 20 : 200;
    const newTransfer: TransferRecord = {
      id: generateId('trans_'),
      transferNo: generateTransferNo(),
      transferType: transferForm.transferType,
      transferTypeName: getTransferTypeName(transferForm.transferType),
      bloodType: transferForm.bloodType,
      rhType: transferForm.rhType,
      componentType: transferForm.componentType,
      componentTypeName: getComponentTypeName(transferForm.componentType),
      units: transferForm.units,
      volume: transferForm.units * volumePerUnit,
      counterparty: transferForm.counterparty,
      reason: transferForm.reason,
      applicant: transferForm.applicant,
      applyTime: formatDateTime(new Date()),
      status: 'pending',
    };
    addTransfer(newTransfer);
    resetTransferForm();
    setTransferModal(false);
    setTransferPage(1);
  };

  const handleApproveTransfer = (id: string) => {
    const transfer = transfers.find((t) => t.id === id);
    if (!transfer) return;
    if (transfer.transferType === 'out') {
      const toTransfer = inventory.filter(
        (i) => i.componentType === transfer.componentType && i.bloodType === transfer.bloodType && i.rhType === transfer.rhType && i.status !== 'expired'
      ).slice(0, transfer.units);
      if (toTransfer.length < transfer.units) {
        alert('库存不足，无法完成调拨');
        return;
      }
      transferOutComponents(toTransfer.map((i) => i.componentId));
    }
    updateTransfer(id, {
      status: 'completed',
      approver: '王主任',
      approvalTime: formatDateTime(new Date()),
      approvalComment: '同意调拨',
    });
    setTransferDetailModal(false);
  };

  const handleRejectTransfer = (id: string) => {
    updateTransfer(id, {
      status: 'rejected',
      approver: '王主任',
      approvalTime: formatDateTime(new Date()),
      approvalComment: '库存紧张，暂不支持调拨',
    });
    setTransferDetailModal(false);
  };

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
                { t: '待审批', c: transfers.filter((t) => t.status === 'pending').length, color: 'tag-warning' },
                { t: '调拨中', c: transfers.filter((t) => t.status === 'approved').length, color: 'tag-primary' },
                { t: '本月完成', c: transfers.filter((t) => t.status === 'completed').length, color: 'tag-success' },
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
            <div className="flex items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type="text" className="input pl-9" placeholder="搜索调拨单号/对方血站/原因" value={transferSearch} onChange={(e) => { setTransferSearch(e.target.value); setTransferPage(1); }} />
              </div>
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
                    <th>血型</th>
                    <th>数量</th>
                    <th>对方血站</th>
                    <th>申请人</th>
                    <th>申请时间</th>
                    <th>状态</th>
                    <th className="text-right">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedTransfers.map((t) => (
                    <tr key={t.id}>
                      <td className="font-mono text-xs font-semibold text-primary-600">{t.transferNo}</td>
                      <td className="text-sm text-slate-700">
                        <span className={cn('tag text-xs', t.transferType === 'in' ? 'tag-success' : 'tag-warning')}>
                          {t.transferTypeName}
                        </span>
                      </td>
                      <td className="text-sm">{t.componentTypeName}</td>
                      <td><div className="flex gap-1"><span className="tag tag-primary text-xs">{getBloodTypeName(t.bloodType)}</span><span className="tag tag-slate text-xs">{getRhTypeName(t.rhType)}</span></div></td>
                      <td className="font-semibold text-slate-800">{t.units}U / {t.volume}ml</td>
                      <td className="text-sm text-slate-600">{t.counterparty}</td>
                      <td className="text-sm text-slate-600">{t.applicant}</td>
                      <td className="text-xs text-slate-500">{t.applyTime.slice(5, 16)}</td>
                      <td>
                        <span className={cn(
                          'tag',
                          t.status === 'completed' ? 'tag-success' :
                          t.status === 'pending' ? 'tag-warning' :
                          t.status === 'approved' ? 'tag-primary' : 'tag-danger'
                        )}>
                          {t.status === 'completed' ? '已完成' : t.status === 'pending' ? '待审批' : t.status === 'approved' ? '调拨中' : '已拒绝'}
                        </span>
                      </td>
                      <td className="text-right">
                        <ActionButton actions={[
                          { key: 'view', label: '查看详情', icon: 'view', onClick: () => { setSelectedTransfer(t); setTransferDetailModal(true); } },
                          { key: 'approve', label: '审批通过', customIcon: <CheckCircle2 className="w-4 h-4" />, onClick: () => handleApproveTransfer(t.id), disabled: t.status !== 'pending' },
                          { key: 'reject', label: '拒绝申请', customIcon: <XCircle className="w-4 h-4" />, danger: true, onClick: () => handleRejectTransfer(t.id), disabled: t.status !== 'pending' },
                        ]} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination current={transferPage} total={filteredTransfers.length} pageSize={transferPageSize} onChange={setTransferPage} />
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
        onClose={() => { setTransferModal(false); resetTransferForm(); }}
        title="血液调拨申请"
        size="xl"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => { setTransferModal(false); resetTransferForm(); }}>
              取消
            </button>
            <button className="btn btn-primary" onClick={handleSubmitTransfer}>提交申请</button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">调拨方向 *</label>
              <select className="select" value={transferForm.transferType} onChange={(e) => setTransferForm({ ...transferForm, transferType: e.target.value as TransferType })}>
                <option value="in">调入（从其他血站调入）</option>
                <option value="out">调出（调往其他血站）</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">对方血站 *</label>
              <select className="select" value={transferForm.counterparty} onChange={(e) => setTransferForm({ ...transferForm, counterparty: e.target.value })}>
                {['海淀区分站', '朝阳区分站', '通州区分站', '丰台区分站', '北京市中心血站', '天津市血液中心', '上海市血液中心'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">成分类型 *</label>
              <select className="select" value={transferForm.componentType} onChange={(e) => setTransferForm({ ...transferForm, componentType: e.target.value as BloodComponentType })}>
                {(['RBC', 'FFP', 'PLT', 'CRY'] as const).map((t) => (
                  <option key={t} value={t}>{getComponentTypeName(t)}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">ABO血型 *</label>
              <select className="select" value={transferForm.bloodType} onChange={(e) => setTransferForm({ ...transferForm, bloodType: e.target.value as BloodType })}>
                {(['A', 'B', 'O', 'AB'] as const).map((b) => (
                  <option key={b} value={b}>{getBloodTypeName(b)}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Rh血型 *</label>
              <select className="select" value={transferForm.rhType} onChange={(e) => setTransferForm({ ...transferForm, rhType: e.target.value as RhType })}>
                <option value="positive">RhD 阳性(+)</option>
                <option value="negative">RhD 阴性(-)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">数量 (U) *</label>
              <input type="number" className="input" min={1} value={transferForm.units} onChange={(e) => setTransferForm({ ...transferForm, units: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">申请人</label>
              <input className="input" value={transferForm.applicant} onChange={(e) => setTransferForm({ ...transferForm, applicant: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">当前可用库存</label>
              <input className="input bg-slate-50" readOnly value={
                inventory.filter(
                  (i) => i.componentType === transferForm.componentType && i.bloodType === transferForm.bloodType && i.rhType === transferForm.rhType && i.status !== 'expired'
                ).length + ' U'
              } />
            </div>
            <div className="form-group md:col-span-2">
              <label className="form-label">调拨原因 *</label>
              <textarea
                className="input min-h-[80px] resize-none"
                placeholder="请说明调拨原因，如：应对用血高峰、灾情支援等"
                value={transferForm.reason}
                onChange={(e) => setTransferForm({ ...transferForm, reason: e.target.value })}
              />
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={transferDetailModal}
        onClose={() => setTransferDetailModal(false)}
        title="调拨详情"
        size="lg"
      >
        {selectedTransfer && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50">
              <div>
                <p className="text-xs text-slate-500">调拨单号</p>
                <p className="mt-1 font-mono font-semibold text-primary-600">{selectedTransfer.transferNo}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">调拨方向</p>
                <p className="mt-1 font-semibold">
                  <span className={cn('tag', selectedTransfer.transferType === 'in' ? 'tag-success' : 'tag-warning')}>
                    {selectedTransfer.transferTypeName}
                  </span>
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">状态</p>
                <p className="mt-1">
                  <span className={cn(
                    'tag',
                    selectedTransfer.status === 'completed' ? 'tag-success' :
                    selectedTransfer.status === 'pending' ? 'tag-warning' :
                    selectedTransfer.status === 'approved' ? 'tag-primary' : 'tag-danger'
                  )}>
                    {selectedTransfer.status === 'completed' ? '已完成' : selectedTransfer.status === 'pending' ? '待审批' : selectedTransfer.status === 'approved' ? '调拨中' : '已拒绝'}
                  </span>
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2 text-sm">
                <InfoRow label="成分类型" value={selectedTransfer.componentTypeName} />
                <InfoRow label="血型" value={`${getBloodTypeName(selectedTransfer.bloodType)} ${getRhTypeName(selectedTransfer.rhType)}`} />
                <InfoRow label="调拨数量" value={`${selectedTransfer.units} U / ${selectedTransfer.volume} ml`} />
                <InfoRow label="对方血站" value={selectedTransfer.counterparty} />
              </div>
              <div className="space-y-2 text-sm">
                <InfoRow label="申请人" value={selectedTransfer.applicant} />
                <InfoRow label="申请时间" value={selectedTransfer.applyTime} />
                {selectedTransfer.approver && <InfoRow label="审批人" value={selectedTransfer.approver} />}
                {selectedTransfer.approvalTime && <InfoRow label="审批时间" value={selectedTransfer.approvalTime} />}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50">
              <p className="text-xs font-semibold text-slate-600 mb-2">调拨原因</p>
              <p className="text-sm text-slate-700">{selectedTransfer.reason}</p>
            </div>
            {selectedTransfer.approvalComment && (
              <div className="p-4 rounded-xl bg-primary-50 border border-primary-200">
                <p className="text-xs font-semibold text-primary-700 mb-2">审批意见</p>
                <p className="text-sm text-primary-700">{selectedTransfer.approvalComment}</p>
              </div>
            )}
            {selectedTransfer.status === 'pending' && (
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button className="btn btn-secondary" onClick={() => handleRejectTransfer(selectedTransfer.id)}>拒绝</button>
                <button className="btn btn-primary" onClick={() => handleApproveTransfer(selectedTransfer.id)}>审批通过</button>
              </div>
            )}
          </div>
        )}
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
