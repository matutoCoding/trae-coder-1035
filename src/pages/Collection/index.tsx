import { useState, useMemo } from 'react';
import { useAppStore } from '@/store';
import {
  Syringe,
  Search,
  Plus,
  Filter,
  Calendar,
  Clock,
  Droplets,
  AlertCircle,
  CheckCircle2,
  UserPlus,
  Upload,
  Activity,
  MapPin,
} from 'lucide-react';
import Pagination from '@/components/Common/Pagination';
import Modal from '@/components/Common/Modal';
import ActionButton from '@/components/Common/ActionButton';
import {
  cn,
  formatDateTime,
  getBloodTypeName,
  getRhTypeName,
  generateCollectionNo,
  generateBloodBagNo,
  generateId,
} from '@/utils';
import type { BloodCollection, BloodType, RhType } from '@/types';

const statusMap = {
  collected: { label: '已采集', className: 'tag-info' },
  testing: { label: '检测中', className: 'tag-warning' },
  separating: { label: '分离中', className: 'tag-primary' },
  qualified: { label: '合格入库', className: 'tag-success' },
  unqualified: { label: '不合格', className: 'tag-danger' },
};

export default function Collection() {
  const { collections, donors, addCollection } = useAppStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [siteFilter, setSiteFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [viewModal, setViewModal] = useState(false);
  const [selected, setSelected] = useState<BloodCollection | null>(null);
  const pageSize = 10;

  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const [formData, setFormData] = useState({
    donorId: '',
    donorName: '',
    donorNo: '',
    volume: 400 as 200 | 300 | 400,
    collectionSite: '中心血站采血大厅',
    nurseName: '王护士',
    screeningBloodType: 'A' as BloodType,
    rhType: 'positive' as RhType,
    reaction: '',
  });

  const filtered = useMemo(() => {
    return collections.filter((c) => {
      const matchSearch =
        !search ||
        c.donorName.includes(search) ||
        c.donorNo.includes(search) ||
        c.bloodBagNo.includes(search) ||
        c.collectionNo.includes(search);
      const matchStatus = statusFilter === 'all' || c.status === statusFilter;
      const matchSite = siteFilter === 'all' || c.collectionSite === siteFilter;
      return matchSearch && matchStatus && matchSite;
    });
  }, [collections, search, statusFilter, siteFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const todayCount = collections.filter((c) =>
    c.collectionTime.startsWith(todayStr)
  ).length;
  const todayVolume = collections
    .filter((c) => c.collectionTime.startsWith(todayStr))
    .reduce((s, c) => s + c.volume, 0);
  const qualifiedCount = collections.filter((c) => c.status === 'qualified').length;
  const reactionCount = collections.filter((c) => c.reaction).length;

  const handleSubmit = () => {
    const d = donors.find((donor) => donor.id === formData.donorId);
    const newCol: BloodCollection = {
      id: generateId('col_'),
      collectionNo: generateCollectionNo(),
      donorId: formData.donorId || 'donor_new',
      donorName: formData.donorName || '新献血者',
      donorNo: formData.donorNo || generateCollectionNo(),
      donorGender: d?.gender || 'male',
      donorAge: d?.age || 30,
      collectionTime: formatDateTime(new Date()),
      volume: formData.volume,
      collectionSite: formData.collectionSite,
      nurseName: formData.nurseName,
      bloodBagNo: generateBloodBagNo(),
      screeningBloodType: formData.screeningBloodType,
      rhType: formData.rhType,
      reaction: formData.reaction || undefined,
      status: 'collected',
    };
    addCollection(newCol);
    setModalOpen(false);
  };

  const sites = Array.from(new Set(collections.map((c) => c.collectionSite)));

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Syringe className="w-6 h-6 text-primary-600" />
            采血登记
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            采血量登记、血型初筛、献血反应记录
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-secondary">
            <Upload className="w-4 h-4" />
            扫码录入
          </button>
          <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" />
            新增采血
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stat-card stat-card-primary card-hover">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">今日采血</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{todayCount} 人次</p>
            </div>
            <div className="p-3 rounded-lg bg-primary-50">
              <Syringe className="w-5 h-5 text-primary-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-primary-600 font-medium">{todayVolume.toLocaleString()} ml</p>
        </div>
        <div className="stat-card stat-card-success card-hover">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">合格通过</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{qualifiedCount}</p>
            </div>
            <div className="p-3 rounded-lg bg-success-50">
              <CheckCircle2 className="w-5 h-5 text-success-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-success-600 font-medium">
            合格率 {((qualifiedCount / collections.length) * 100).toFixed(1)}%
          </p>
        </div>
        <div className="stat-card stat-card-warning card-hover">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">待处理</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">
                {collections.filter((c) => c.status === 'collected' || c.status === 'testing').length}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-warning-50">
              <Clock className="w-5 h-5 text-warning-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">需尽快检测或分离</p>
        </div>
        <div className="stat-card stat-card-info card-hover">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">献血反应</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{reactionCount}</p>
            </div>
            <div className="p-3 rounded-lg bg-info-50">
              <AlertCircle className="w-5 h-5 text-info-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">占比 {((reactionCount / collections.length) * 100).toFixed(1)}%</p>
        </div>
      </div>

      <div className="card p-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              className="input pl-9"
              placeholder="搜索献血者/血袋号/采血编号"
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
              className="select w-auto min-w-[140px]"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">全部状态</option>
              {Object.entries(statusMap).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
            <select
              className="select w-auto min-w-[160px]"
              value={siteFilter}
              onChange={(e) => {
                setSiteFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">全部采血点</option>
              {sites.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>采血编号</th>
                <th>献血者信息</th>
                <th>采血量</th>
                <th>初筛血型</th>
                <th>采血点</th>
                <th>护士</th>
                <th>采集时间</th>
                <th>状态</th>
                <th className="text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-16 text-slate-400">
                    <Syringe className="w-12 h-12 mx-auto mb-3 opacity-40" />
                    <p>暂无采血记录</p>
                  </td>
                </tr>
              ) : (
                paginated.map((col) => {
                  const status = statusMap[col.status];
                  return (
                    <tr key={col.id}>
                      <td className="font-mono text-xs font-semibold text-primary-600">
                        {col.collectionNo}
                      </td>
                      <td>
                        <div>
                          <p className="font-medium text-slate-800">{col.donorName}</p>
                          <p className="text-xs text-slate-500">
                            {col.donorGender === 'male' ? '男' : '女'} · {col.donorAge}岁 ·{' '}
                            {col.donorNo}
                          </p>
                        </div>
                      </td>
                      <td>
                        <span className="inline-flex items-center gap-1.5">
                          <Droplets className="w-4 h-4 text-primary-500" />
                          <span className="font-bold text-slate-800">{col.volume}ml</span>
                        </span>
                      </td>
                      <td>
                        <span className="flex flex-wrap gap-1">
                          <span className="tag tag-primary">{getBloodTypeName(col.screeningBloodType || col.screeningBloodType || 'A')}</span>
                          <span className="tag tag-slate">{getRhTypeName(col.rhType || 'positive')}</span>
                        </span>
                      </td>
                      <td className="text-sm text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {col.collectionSite}
                        </span>
                      </td>
                      <td className="text-sm text-slate-600">{col.nurseName}</td>
                      <td className="text-xs text-slate-500 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {col.collectionTime.slice(5, 16)}
                        </span>
                      </td>
                      <td>
                        <div className="flex flex-col gap-1">
                          <span className={cn('tag w-fit', status.className)}>
                            {status.label}
                          </span>
                          {col.reaction && (
                            <span className="tag tag-danger w-fit flex items-center gap-1">
                              <AlertCircle className="w-3 h-3" />
                              {col.reaction.slice(0, 8)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="text-right">
                        <ActionButton
                          actions={[
                            {
                              key: 'view',
                              label: '查看详情',
                              icon: 'view',
                              onClick: () => {
                                setSelected(col);
                                setViewModal(true);
                              },
                            },
                            {
                              key: 'test',
                              label: '送检登记',
                              customIcon: <Activity className="w-4 h-4" />,
                              onClick: () => {},
                              disabled: col.status !== 'collected',
                            },
                            {
                              key: 'print',
                              label: '打印标签',
                              customIcon: <Upload className="w-4 h-4" />,
                              onClick: () => {},
                            },
                            {
                              key: 'delete',
                              label: '删除',
                              icon: 'delete',
                              danger: true,
                              onClick: () => {},
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  );
                })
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="新增采血登记"
        size="xl"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              取消
            </button>
            <button className="btn btn-primary" onClick={handleSubmit}>
              确认登记
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="flex items-center gap-3 p-4 rounded-lg bg-info-50 border border-info-100">
            <UserPlus className="w-5 h-5 text-info-600 shrink-0" />
            <div className="text-sm text-info-700">
              请选择已建档献血者，或填写信息后登记
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="form-group md:col-span-2">
              <label className="form-label">选择献血者</label>
              <select
                className="select"
                value={formData.donorId}
                onChange={(e) => {
                  const d = donors.find((x) => x.id === e.target.value);
                  setFormData({
                    ...formData,
                    donorId: e.target.value,
                    donorName: d?.name || '',
                    donorNo: d?.donorNo || '',
                    screeningBloodType: d?.bloodType || 'A',
                    rhType: d?.rhType || 'positive',
                  });
                }}
              >
                <option value="">-- 请选择献血者档案 --</option>
                {donors.slice(0, 50).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.donorNo}) - {getBloodTypeName(d.bloodType)}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">采血量</label>
              <div className="grid grid-cols-3 gap-2">
                {[200, 300, 400].map((v) => (
                  <label
                    key={v}
                    className={cn(
                      'flex flex-col items-center justify-center p-3 rounded-lg border-2 cursor-pointer transition-all',
                      formData.volume === v
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-slate-200 hover:border-slate-300'
                    )}
                  >
                    <input
                      type="radio"
                      checked={formData.volume === v}
                      onChange={() => setFormData({ ...formData, volume: v as any })}
                      className="sr-only"
                    />
                    <span className="text-xl font-bold text-slate-800">{v}</span>
                    <span className="text-xs text-slate-500">ml</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">采血点</label>
              <select
                className="select"
                value={formData.collectionSite}
                onChange={(e) => setFormData({ ...formData, collectionSite: e.target.value })}
              >
                {sites.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">采血护士</label>
              <select
                className="select"
                value={formData.nurseName}
                onChange={(e) => setFormData({ ...formData, nurseName: e.target.value })}
              >
                {['王护士', '李护士', '张护士', '刘护士', '陈护士', '赵护士'].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">初筛 ABO 血型</label>
              <div className="grid grid-cols-4 gap-2">
                {(['A', 'B', 'O', 'AB'] as const).map((bt) => (
                  <label
                    key={bt}
                    className={cn(
                      'flex items-center justify-center p-2.5 rounded-lg border-2 cursor-pointer transition-all text-sm font-semibold',
                      formData.screeningBloodType === bt
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    )}
                  >
                    <input
                      type="radio"
                      checked={formData.screeningBloodType === bt}
                      onChange={() => setFormData({ ...formData, screeningBloodType: bt })}
                      className="sr-only"
                    />
                    {bt}型
                  </label>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Rh 血型鉴定</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { v: 'positive', l: 'RhD 阳性 (+)' },
                  { v: 'negative', l: 'RhD 阴性 (-)' },
                ].map((r) => (
                  <label
                    key={r.v}
                    className={cn(
                      'flex items-center justify-center p-2.5 rounded-lg border-2 cursor-pointer transition-all text-sm font-medium',
                      formData.rhType === r.v
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    )}
                  >
                    <input
                      type="radio"
                      checked={formData.rhType === r.v}
                      onChange={() => setFormData({ ...formData, rhType: r.v as any })}
                      className="sr-only"
                    />
                    {r.l}
                  </label>
                ))}
              </div>
            </div>

            <div className="form-group md:col-span-2">
              <label className="form-label">献血反应（如有）</label>
              <input
                className="input"
                placeholder="如无反应请留空"
                value={formData.reaction}
                onChange={(e) => setFormData({ ...formData, reaction: e.target.value })}
              />
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={viewModal}
        onClose={() => setViewModal(false)}
        title="采血详情"
        size="xl"
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50">
              <div>
                <p className="text-xs text-slate-500">采血编号</p>
                <p className="mt-1 font-mono font-semibold text-primary-600">
                  {selected.collectionNo}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">血袋编号</p>
                <p className="mt-1 font-mono text-slate-700">{selected.bloodBagNo}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">采血量</p>
                <p className="mt-1 font-bold text-primary-600">{selected.volume} ml</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">状态</p>
                <p className="mt-1">
                  <span className={cn('tag', statusMap[selected.status].className)}>
                    {statusMap[selected.status].label}
                  </span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-slate-700">献血者信息</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">姓名</span>
                    <span className="text-slate-800 font-medium">{selected.donorName}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">献血编号</span>
                    <span className="font-mono text-slate-800">{selected.donorNo}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">性别/年龄</span>
                    <span className="text-slate-800">
                      {selected.donorGender === 'male' ? '男' : '女'} · {selected.donorAge}岁
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">初筛血型</span>
                    <span className="text-slate-800">
                      {getBloodTypeName(selected.screeningBloodType || 'A')}{' '}
                      {getRhTypeName(selected.rhType || 'positive')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-slate-700">采血信息</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">采集时间</span>
                    <span className="text-slate-800">{selected.collectionTime}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">采血点</span>
                    <span className="text-slate-800">{selected.collectionSite}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">采血护士</span>
                    <span className="text-slate-800">{selected.nurseName}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">献血反应</span>
                    <span className={cn(selected.reaction ? 'text-red-600 font-medium' : 'text-slate-800')}>
                      {selected.reaction || '无'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
