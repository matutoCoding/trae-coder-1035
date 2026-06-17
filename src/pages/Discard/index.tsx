import { useState, useMemo } from 'react';
import { useAppStore } from '@/store';
import { Trash2, Search, Plus, Filter, Clock, AlertTriangle, FileText, CheckCircle2, XCircle, Download, Calendar, BarChart3, PieChart as PieChartIcon, LineChart as LineChartIcon, TrendingUp, TrendingDown } from 'lucide-react';
import Pagination from '@/components/Common/Pagination';
import Modal from '@/components/Common/Modal';
import ActionButton from '@/components/Common/ActionButton';
import { cn, formatDateTime, getBloodTypeName, getComponentTypeName, getDiscardTypeName, getRhTypeName, generateDiscardNo, generateId } from '@/utils';
import type { DiscardRecord, BloodComponent } from '@/types';
import { ResponsiveContainer, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';

const typeColors: Record<string, string> = {
  expired: 'bg-slate-100 text-slate-700',
  quality: 'bg-primary-100 text-primary-700',
  abnormal: 'bg-warning-100 text-warning-700',
  other: 'bg-info-100 text-info-700',
};

const statusMap: Record<string, { label: string; className: string }> = {
  pending: { label: '待审批', className: 'tag-warning' },
  approved: { label: '已通过', className: 'tag-success' },
  rejected: { label: '已拒绝', className: 'tag-danger' },
};

const DISCARD_COLORS = ['#64748B', '#C8102E', '#D97706', '#2563EB'];

type TabKey = 'list' | 'approval' | 'records' | 'report';

export default function Discard() {
  const { discards, monthlyStats, addDiscard, updateDiscard, inventory, components, discardComponents, updateInventory } = useAppStore();
  const [activeTab, setActiveTab] = useState<TabKey>('list');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [applyModal, setApplyModal] = useState(false);
  const [detailModal, setDetailModal] = useState(false);
  const [selected, setSelected] = useState<DiscardRecord | null>(null);

  const [discardForm, setDiscardForm] = useState<{
    componentId: string;
    discardType: 'expired' | 'quality' | 'abnormal' | 'other';
    reason: string;
    applicant: string;
  }>({
    componentId: '',
    discardType: 'expired',
    reason: '',
    applicant: '库管员王',
  });

  const availableComponents = components.filter((c) => c.status === 'in_stock');

  const selectedComponent = discardForm.componentId
    ? components.find((c) => c.id === discardForm.componentId)
    : null;

  const tabs = [
    { k: 'list', l: '报废申请列表' },
    { k: 'approval', l: '待审批' },
    { k: 'records', l: '报废记录' },
    { k: 'report', l: '采供血月报' },
  ] as const;

  const filtered = useMemo(() => {
    return discards.filter((d) => {
      const inApproval = activeTab === 'approval' ? d.status === 'pending' : activeTab === 'records' ? d.status !== 'pending' : true;
      const matchSearch = !search || d.componentTypeName.includes(search) || d.componentNo.includes(search) || d.discardNo.includes(search) || d.reason.includes(search);
      const matchType = typeFilter === 'all' || d.discardType === typeFilter;
      const matchStatus = statusFilter === 'all' || d.status === statusFilter;
      return inApproval && matchSearch && matchType && matchStatus;
    });
  }, [discards, activeTab, search, typeFilter, statusFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const pendingApproval = discards.filter((d) => d.status === 'pending').length;
  const monthApproved = discards.filter((d) => d.status === 'approved').length;
  const approvedVolume = discards.filter((d) => d.status === 'approved').reduce((s, d) => s + d.volume, 0);
  const expiredCount = discards.filter((d) => d.discardType === 'expired').length;

  const typeDist = (['expired', 'quality', 'abnormal', 'other'] as const).map((t) => ({
    name: getDiscardTypeName(t),
    value: discards.filter((d) => d.discardType === t && d.status === 'approved').length,
  }));

  const resetDiscardForm = () => {
    setDiscardForm({
      componentId: '',
      discardType: 'expired',
      reason: '',
      applicant: '库管员王',
    });
  };

  const handleSubmitDiscard = () => {
    if (!discardForm.componentId) {
      alert('请选择要报废的血液成分');
      return;
    }
    if (!discardForm.reason.trim()) {
      alert('请填写报废原因');
      return;
    }

    const comp = selectedComponent;
    if (!comp) return;

    const now = new Date().toISOString();
    const discardRecord: DiscardRecord = {
      id: generateId('disc_'),
      discardNo: generateDiscardNo(),
      componentId: comp.id,
      componentNo: comp.componentNo,
      componentType: comp.componentType,
      componentTypeName: comp.componentTypeName,
      bloodType: comp.bloodType,
      rhType: comp.rhType,
      volume: comp.volume,
      discardType: discardForm.discardType,
      discardTypeName: getDiscardTypeName(discardForm.discardType),
      reason: discardForm.reason,
      applicant: discardForm.applicant,
      applyTime: now,
      status: 'pending',
    };

    addDiscard(discardRecord);
    setApplyModal(false);
    resetDiscardForm();
    setPage(1);
  };

  const handleApproveDiscard = (record: DiscardRecord) => {
    updateDiscard(record.id, {
      status: 'approved',
      approver: '刘主任',
      approvalTime: formatDateTime(new Date()),
      approvalComment: '同意报废',
    });
    discardComponents([record.componentId]);
    updateInventory();
  };

  const handleRejectDiscard = (record: DiscardRecord) => {
    updateDiscard(record.id, {
      status: 'rejected',
      approver: '刘主任',
      approvalTime: formatDateTime(new Date()),
      approvalComment: '请补充材料',
    });
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Trash2 className="w-6 h-6 text-primary-600" />
            报废处理
          </h1>
          <p className="mt-1 text-sm text-slate-500">报废申请审批、报废记录、采供血月报统计</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-secondary" onClick={() => {}}>
            <Download className="w-4 h-4" />导出月报
          </button>
          <button className="btn btn-primary" onClick={() => setApplyModal(true)}>
            <Plus className="w-4 h-4" />新增报废申请
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Clock} color="stat-card-warning" label="待审批" value={pendingApproval} sub="需尽快处理" />
        <StatCard icon={CheckCircle2} color="stat-card-success" label="本月已报废" value={monthApproved} sub={`${approvedVolume.toLocaleString()} ml`} />
        <StatCard icon={AlertTriangle} color="stat-card-primary" label="过期报废" value={expiredCount} sub="占比最高" />
        <StatCard icon={BarChart3} color="stat-card-info" label="月报统计" value="6月" sub="点击查看详情" onClick={() => setActiveTab('report')} />
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center border-b border-slate-200 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.k}
              onClick={() => setActiveTab(t.k as TabKey)}
              className={cn('px-5 py-4 text-sm font-medium whitespace-nowrap transition-colors relative',
                activeTab === t.k ? 'text-primary-600' : 'text-slate-600 hover:text-slate-800 hover:bg-slate-50')}
            >
              {t.l}
              {t.k === 'approval' && pendingApproval > 0 && (
                <span className="ml-2 px-1.5 py-0.5 rounded-full bg-red-100 text-red-600 text-[10px] font-bold">{pendingApproval}</span>
              )}
              {activeTab === t.k && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600" />}
            </button>
          ))}
        </div>

        {activeTab === 'report' ? (
          <div className="p-6 space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <h3 className="text-base font-semibold text-slate-800 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary-600" />2026年上半年 采供血业务统计月报
              </h3>
              <div className="flex items-center gap-2">
                <select className="select w-auto min-w-[120px]">
                  {['2026年6月', '2026年5月', '2026年4月', '2026年第一季度', '2026年上半年'].map((p) => (<option key={p}>{p}</option>))}
                </select>
                <button className="btn btn-secondary btn-sm"><Download className="w-3.5 h-3.5" />导出Excel</button>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { l: '累计采血人次', v: '2,804', d: '+8.2%', ok: true },
                { l: '累计采血量', v: '1,101,800 ml', d: '+7.5%', ok: true },
                { l: '累计供血', v: '2,661 次', d: '+10.1%', ok: true },
                { l: '报废率', v: '3.07%', d: '-0.8%', ok: true },
              ].map((s, i) => (
                <div key={i} className="p-5 rounded-xl bg-gradient-to-br from-slate-50 to-white border border-slate-200">
                  <p className="text-xs text-slate-500">{s.l}</p>
                  <p className="mt-2 text-2xl font-bold text-slate-800">{s.v}</p>
                  <p className={cn('mt-2 text-xs font-medium flex items-center gap-1', s.ok ? 'text-success-600' : 'text-red-600')}>
                    {s.ok ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}{s.d}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 card p-5 border border-slate-200">
                <h4 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
                  <LineChartIcon className="w-4 h-4 text-primary-600" />采供血趋势对比
                </h4>
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={monthlyStats} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: 8, color: '#f1f5f9', fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Line type="monotone" dataKey="collectionCount" name="采血人次" stroke="#C8102E" strokeWidth={2.5} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="issueCount" name="供血次数" stroke="#059669" strokeWidth={2.5} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="discardCount" name="报废份数" stroke="#D97706" strokeWidth={2.5} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="card p-5 border border-slate-200">
                <h4 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-primary-600" />报废原因分布
                </h4>
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={typeDist} cx="50%" cy="50%" outerRadius={80} innerRadius={40} paddingAngle={2} dataKey="value" label={({ percent }) => `${(percent * 100).toFixed(0)}%`}>
                      {typeDist.map((_, idx) => (<Cell key={idx} fill={DISCARD_COLORS[idx]} />))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-2 space-y-1.5">
                  {typeDist.map((t, idx) => (
                    <div key={t.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: DISCARD_COLORS[idx] }} />
                        <span className="text-slate-600">{t.name}</span>
                      </div>
                      <span className="font-semibold text-slate-800">{t.value} 份</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="card p-5 border border-slate-200">
              <h4 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary-600" />月度血量统计（ml）
              </h4>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={monthlyStats} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: 8, color: '#f1f5f9', fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="collectionVolume" name="采血量" fill="#C8102E" radius={[6, 6, 0, 0]} barSize={28} />
                  <Bar dataKey="issueVolume" name="供血量" fill="#059669" radius={[6, 6, 0, 0]} barSize={28} />
                  <Bar dataKey="discardVolume" name="报废量" fill="#D97706" radius={[6, 6, 0, 0]} barSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-700">数据汇总表</p>
                <span className="text-xs text-slate-500">2026年1月 - 6月</span>
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>月份</th>
                    <th>采血人次</th>
                    <th>采血量(ml)</th>
                    <th>供血次数</th>
                    <th>供血量(ml)</th>
                    <th>报废份数</th>
                    <th>报废量(ml)</th>
                    <th>报废率</th>
                    <th>在库库存</th>
                  </tr>
                </thead>
                <tbody>
                  {monthlyStats.map((m) => (
                    <tr key={m.month}>
                      <td className="font-semibold text-slate-800">{m.month}</td>
                      <td>{m.collectionCount}</td>
                      <td className="font-mono">{m.collectionVolume.toLocaleString()}</td>
                      <td>{m.issueCount}</td>
                      <td className="font-mono text-success-700">{m.issueVolume.toLocaleString()}</td>
                      <td className={m.discardCount > 18 ? 'text-red-600 font-semibold' : ''}>{m.discardCount}</td>
                      <td className="font-mono text-warning-600">{m.discardVolume.toLocaleString()}</td>
                      <td><span className={cn('tag', (m.discardVolume / m.collectionVolume) > 0.04 ? 'tag-danger' : 'tag-success')}>
                        {((m.discardVolume / m.collectionVolume) * 100).toFixed(1)}%
                      </span></td>
                      <td className="font-semibold text-info-700">{m.inventoryCount}U</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-semibold">
                    <td className="text-primary-700">合计/平均</td>
                    <td>{monthlyStats.reduce((s, m) => s + m.collectionCount, 0)}</td>
                    <td className="font-mono text-primary-700">{monthlyStats.reduce((s, m) => s + m.collectionVolume, 0).toLocaleString()}</td>
                    <td>{monthlyStats.reduce((s, m) => s + m.issueCount, 0)}</td>
                    <td className="font-mono text-success-700">{monthlyStats.reduce((s, m) => s + m.issueVolume, 0).toLocaleString()}</td>
                    <td>{monthlyStats.reduce((s, m) => s + m.discardCount, 0)}</td>
                    <td className="font-mono text-warning-600">{monthlyStats.reduce((s, m) => s + m.discardVolume, 0).toLocaleString()}</td>
                    <td><span className="tag tag-primary">3.1%</span></td>
                    <td className="text-info-700">-</td>
                  </tr>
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
                  <input type="text" className="input pl-9" placeholder="搜索成分编号/报废单号/献血者"
                    value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-2 text-sm text-slate-600"><Filter className="w-4 h-4" /></div>
                  <select className="select w-auto min-w-[140px]" value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}>
                    <option value="all">全部类型</option>
                    {(['expired', 'quality', 'abnormal', 'other'] as const).map((t) => (<option key={t} value={t}>{getDiscardTypeName(t)}</option>))}
                  </select>
                  {activeTab !== 'approval' && (
                    <select className="select w-auto min-w-[140px]" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                      <option value="all">全部状态</option>
                      {Object.entries(statusMap).map(([k, v]) => (<option key={k} value={k}>{v.label}</option>))}
                    </select>
                  )}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>报废单号</th>
                    <th>成分信息</th>
                    <th>报废类型</th>
                    <th>报废原因</th>
                    <th>申请人</th>
                    <th>申请时间</th>
                    <th>状态</th>
                    <th className="text-right">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.length === 0 ? (
                    <tr><td colSpan={8} className="text-center py-16 text-slate-400"><Trash2 className="w-12 h-12 mx-auto mb-3 opacity-40" /><p>暂无记录</p></td></tr>
                  ) : (
                    paginated.map((d) => {
                      const status = statusMap[d.status];
                      return (
                        <tr key={d.id}>
                          <td className="font-mono text-xs font-semibold text-primary-600">{d.discardNo}</td>
                          <td>
                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap mb-1">
                                <span className={cn('inline-flex items-center px-2 py-0.5 rounded-md border text-xs font-medium', typeColors[d.discardType])}>
                                  {d.componentTypeName}
                                </span>
                                <span className="tag tag-primary text-xs">{getBloodTypeName(d.bloodType)}</span>
                              </div>
                              <p className="font-mono text-xs text-slate-500">{d.componentNo} · {d.volume}ml</p>
                            </div>
                          </td>
                          <td><span className={cn('tag',
                            d.discardType === 'expired' && 'tag-slate',
                            d.discardType === 'quality' && 'tag-primary',
                            d.discardType === 'abnormal' && 'tag-warning',
                            d.discardType === 'other' && 'tag-info',
                          )}>{d.discardTypeName}</span></td>
                          <td className="text-sm text-slate-600 max-w-[200px] truncate">{d.reason}</td>
                          <td className="text-sm text-slate-700">{d.applicant}</td>
                          <td className="text-xs text-slate-500 whitespace-nowrap">{d.applyTime.slice(5, 16)}</td>
                          <td>
                            <div className="flex flex-col gap-1">
                              <span className={cn('tag w-fit', status.className)}>{status.label}</span>
                              {d.approver && <span className="text-[10px] text-slate-400">{d.approver} · {d.approvalTime?.slice(5, 11)}</span>}
                            </div>
                          </td>
                          <td className="text-right">
                            <ActionButton actions={[
                              { key: 'view', label: '查看详情', icon: 'view', onClick: () => { setSelected(d); setDetailModal(true); } },
                              ...(activeTab === 'approval' || d.status === 'pending' ? [
                                { key: 'approve', label: '审批通过', customIcon: <CheckCircle2 className="w-4 h-4" />, onClick: () => handleApproveDiscard(d) },
                                { key: 'reject', label: '拒绝', customIcon: <XCircle className="w-4 h-4" />, danger: true, onClick: () => handleRejectDiscard(d) },
                              ] : []),
                              ...(d.status === 'approved' ? [{ key: 'print', label: '打印单', customIcon: <FileText className="w-4 h-4" />, onClick: () => {} }] : []),
                            ]} />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="p-4 border-t border-slate-100">
              <Pagination current={page} total={filtered.length} pageSize={pageSize} onChange={setPage} />
            </div>
          </div>
        )}
      </div>

      <Modal open={applyModal} onClose={() => { setApplyModal(false); resetDiscardForm(); }} title="新增报废申请" size="xl" footer={<>
        <button className="btn btn-secondary" onClick={() => { setApplyModal(false); resetDiscardForm(); }}>取消</button>
        <button className="btn btn-primary" onClick={handleSubmitDiscard}>提交申请</button>
      </>}>
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="选择血液成分 *">
              <select
                className="select"
                value={discardForm.componentId}
                onChange={(e) =>
                  setDiscardForm((prev) => ({ ...prev, componentId: e.target.value }))
                }
              >
                <option value="">请选择要报废的血液成分</option>
                {availableComponents.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.componentNo} - {c.componentTypeName} {getBloodTypeName(c.bloodType)} ({c.volume}ml)
                  </option>
                ))}
              </select>
            </Field>
            <Field label="报废类型 *">
              <select
                className="select"
                value={discardForm.discardType}
                onChange={(e) =>
                  setDiscardForm((prev) => ({
                    ...prev,
                    discardType: e.target.value as 'expired' | 'quality' | 'abnormal' | 'other',
                  }))
                }
              >
                {(['expired', 'quality', 'abnormal', 'other'] as const).map((t) => (
                  <option key={t} value={t}>
                    {getDiscardTypeName(t)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="报废原因 *">
              <textarea
                className="input min-h-[80px] resize-none"
                placeholder="请详细描述报废原因"
                value={discardForm.reason}
                onChange={(e) =>
                  setDiscardForm((prev) => ({ ...prev, reason: e.target.value }))
                }
              />
            </Field>
            <Field label="附件（如有）">
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center text-sm text-slate-500 hover:border-primary-400 hover:bg-primary-50/30 cursor-pointer transition-colors">
                <Plus className="w-6 h-6 mx-auto mb-2 text-slate-400" />
                <p>点击或拖拽文件到此处上传</p>
                <p className="text-xs mt-1">支持 jpg/png/pdf 格式，单个文件不超过 10MB</p>
              </div>
            </Field>
            <Field label="申请人">
              <input
                className="input max-w-xs"
                value={discardForm.applicant}
                onChange={(e) =>
                  setDiscardForm((prev) => ({ ...prev, applicant: e.target.value }))
                }
              />
            </Field>
          </div>

          {selectedComponent && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-sm font-medium text-slate-700 mb-2">已选成分信息</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <div>
                  <p className="text-xs text-slate-500">成分编号</p>
                  <p className="font-mono font-semibold text-primary-600">{selectedComponent.componentNo}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">成分类型</p>
                  <p className="font-semibold text-slate-800">{selectedComponent.componentTypeName}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">血型</p>
                  <p className="font-semibold text-slate-800">{getBloodTypeName(selectedComponent.bloodType)} {getRhTypeName(selectedComponent.rhType)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">容量</p>
                  <p className="font-semibold text-slate-800">{selectedComponent.volume} ml</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </Modal>

      <Modal open={detailModal} onClose={() => setDetailModal(false)} title="报废申请详情" size="lg">
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50">
              <InfoCell label="报废单号" value={selected.discardNo} mono />
              <InfoCell label="类型" value={selected.discardTypeName} />
              <InfoCell label="当前状态" valueComp={<span className={cn('tag', statusMap[selected.status].className)}>{statusMap[selected.status].label}</span>} />
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-3">成分信息</h4>
                <div className="space-y-2 text-sm p-4 rounded-xl bg-white border border-slate-200">
                  <KVRow label="成分编号" value={selected.componentNo} mono />
                  <KVRow label="类型" value={selected.componentTypeName} />
                  <KVRow label="血型" value={`${getBloodTypeName(selected.bloodType)} ${getRhTypeName(selected.rhType)}`} />
                  <KVRow label="规格" value={`${selected.volume} ml`} />
                </div>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-3">申请信息</h4>
                <div className="space-y-2 text-sm p-4 rounded-xl bg-white border border-slate-200">
                  <KVRow label="申请人" value={selected.applicant} />
                  <KVRow label="申请时间" value={formatDateTime(selected.applyTime)} />
                  <KVRow label="报废类型" value={selected.discardTypeName} />
                  <KVRow label="报废原因" value={selected.reason} />
                </div>
              </div>
            </div>
            {selected.status !== 'pending' && (
              <div className={cn('p-4 rounded-xl border-2',
                selected.status === 'approved' ? 'bg-success-50 border-success-200' : 'bg-red-50 border-red-200')}>
                <div className="space-y-2 text-sm">
                  <KVRow label="审批人" value={selected.approver || '-'} />
                  <KVRow label="审批时间" value={selected.approvalTime ? formatDateTime(selected.approvalTime) : '-'} />
                  <KVRow label="审批意见" value={selected.approvalComment || '-'} />
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

function StatCard({ icon: Icon, color, label, value, sub, onClick }: any) {
  return (
    <div className={cn('stat-card card-hover cursor-pointer', color)} onClick={onClick}>
      <div className="flex items-center justify-between">
        <div><p className="text-sm text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold text-slate-800">{value}</p></div>
        <div className="p-3 rounded-lg bg-primary-50"><Icon className="w-5 h-5 text-primary-600" /></div>
      </div>
      <p className="mt-3 text-xs text-slate-500">{sub}</p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (<div className="form-group"><label className="form-label">{label}</label>{children}</div>);
}

function KVRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between py-1.5 border-b border-slate-100 last:border-0 gap-4">
      <span className="text-slate-500 shrink-0">{label}</span>
      <span className={cn('text-slate-800 font-medium text-right', mono && 'font-mono')}>{value}</span>
    </div>
  );
}

function InfoCell({ label, value, valueComp, mono }: { label: string; value?: string; valueComp?: React.ReactNode; mono?: boolean }) {
  return (<div><p className="text-xs text-slate-500">{label}</p><div className="mt-1">{valueComp || <span className={cn('font-semibold text-slate-800', mono && 'font-mono')}>{value}</span>}</div></div>);
}
