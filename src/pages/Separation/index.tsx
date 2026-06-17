import { useState, useMemo } from 'react';
import { useAppStore } from '@/store';
import {
  FlaskConical,
  Search,
  Filter,
  CheckCircle2,
  Package,
  FileText,
  Printer,
  Droplets,
  ArrowRight,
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
  generateComponentNo,
  generateId,
  addDays,
} from '@/utils';
import type { BloodComponent, BloodCollection, BloodComponentType } from '@/types';

const compTypeColors: Record<string, string> = {
  RBC: 'bg-red-100 text-red-700 border-red-200',
  FFP: 'bg-blue-100 text-blue-700 border-blue-200',
  PLT: 'bg-amber-100 text-amber-700 border-amber-200',
  CRY: 'bg-purple-100 text-purple-700 border-purple-200',
};

const statusMap: Record<string, { label: string; className: string }> = {
  in_stock: { label: '在库', className: 'tag-success' },
  reserved: { label: '已预约', className: 'tag-warning' },
  issued: { label: '已发出', className: 'tag-info' },
  discarded: { label: '已报废', className: 'tag-danger' },
  transferred: { label: '已调拨', className: 'tag-slate' },
};

export default function Separation() {
  const { components, collections, addComponents, updateCollection, updateInventory } = useAppStore();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [viewModal, setViewModal] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [labelModal, setLabelModal] = useState(false);

  const [separationModal, setSeparationModal] = useState(false);
  const [selectedCollection, setSelectedCollection] = useState<BloodCollection | null>(null);
  const [separationForm, setSeparationForm] = useState({
    rbc: true,
    ffp: true,
    plt: false,
    cry: false,
    rbcVolume: 200,
    ffpVolume: 200,
    pltVolume: 50,
    cryVolume: 10,
    operator: '李技师',
  });

  const filtered = useMemo(() => {
    return components.filter((c) => {
      const matchSearch =
        !search ||
        c.donorName.includes(search) ||
        c.componentNo.includes(search) ||
        c.sourceBagNo.includes(search);
      const matchType = typeFilter === 'all' || c.componentType === typeFilter;
      return matchSearch && matchType;
    });
  }, [components, search, typeFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const totalRBC = components.filter((c) => c.componentType === 'RBC').length;
  const totalFFP = components.filter((c) => c.componentType === 'FFP').length;
  const totalPLT = components.filter((c) => c.componentType === 'PLT').length;
  const totalCRY = components.filter((c) => c.componentType === 'CRY').length;

  const selected = selectedId ? components.find((c) => c.id === selectedId) : null;
  const relatedComponents = selected
    ? components.filter((c) => c.sourceCollectionId === selected.sourceCollectionId)
    : [];

  const qualifiedCols = collections.filter(
    (c) => c.status === 'qualified' || c.status === 'separating'
  );

  const resetSeparationForm = () => {
    setSeparationForm({
      rbc: true,
      ffp: true,
      plt: false,
      cry: false,
      rbcVolume: 200,
      ffpVolume: 200,
      pltVolume: 50,
      cryVolume: 10,
      operator: '李技师',
    });
  };

  const handleStartSeparation = (col: BloodCollection) => {
    setSelectedCollection(col);
    resetSeparationForm();
    setSeparationModal(true);
  };

  const handleConfirmSeparation = () => {
    if (!selectedCollection) return;

    const newComponents: BloodComponent[] = [];
    const now = new Date().toISOString();
    const bloodType = selectedCollection.screeningBloodType || 'A';
    const rhType = selectedCollection.rhType || 'positive';

    const compConfig: { type: BloodComponentType; enabled: boolean; volume: number; days: number }[] = [
      { type: 'RBC', enabled: separationForm.rbc, volume: separationForm.rbcVolume, days: 35 },
      { type: 'FFP', enabled: separationForm.ffp, volume: separationForm.ffpVolume, days: 365 },
      { type: 'PLT', enabled: separationForm.plt, volume: separationForm.pltVolume, days: 5 },
      { type: 'CRY', enabled: separationForm.cry, volume: separationForm.cryVolume, days: 365 },
    ];

    compConfig.forEach((cfg) => {
      if (cfg.enabled) {
        const component: BloodComponent = {
          id: generateId(),
          componentNo: generateComponentNo(cfg.type),
          componentType: cfg.type,
          componentTypeName: getComponentTypeName(cfg.type),
          volume: cfg.volume,
          bloodType,
          rhType,
          donorName: selectedCollection.donorName,
          sourceCollectionId: selectedCollection.id,
          sourceBagNo: selectedCollection.bloodBagNo,
          separationTime: now,
          expireDate: addDays(new Date(), cfg.days),
          operator: separationForm.operator,
          storageLocation: `冷藏库-${cfg.type === 'FFP' || cfg.type === 'CRY' ? '冰冻区' : '常规区'}`,
          status: 'in_stock',
        };
        newComponents.push(component);
      }
    });

    if (newComponents.length > 0) {
      addComponents(newComponents);
      updateCollection(selectedCollection.id, { status: 'separated' });
      updateInventory();
    }

    setSeparationModal(false);
    setSelectedCollection(null);
    resetSeparationForm();
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <FlaskConical className="w-6 h-6 text-primary-600" />
            成分分离
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            全血分离制备、成分登记、标签管理
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-secondary" onClick={() => setLabelModal(true)}>
            <Printer className="w-4 h-4" />
            批量打印标签
          </button>
          <button className="btn btn-primary">
            <Package className="w-4 h-4" />
            新建分离任务
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stat-card stat-card-primary card-hover">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">红细胞悬液</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{totalRBC}</p>
            </div>
            <div className="p-3 rounded-lg bg-red-100">
              <Droplets className="w-5 h-5 text-red-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">单位 (U)</p>
        </div>
        <div className="stat-card stat-card-info card-hover">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">新鲜冰冻血浆</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{totalFFP}</p>
            </div>
            <div className="p-3 rounded-lg bg-blue-100">
              <Droplets className="w-5 h-5 text-blue-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">单位 (ml)</p>
        </div>
        <div className="stat-card stat-card-warning card-hover">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">单采血小板</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{totalPLT}</p>
            </div>
            <div className="p-3 rounded-lg bg-amber-100">
              <Droplets className="w-5 h-5 text-amber-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">治疗量</p>
        </div>
        <div className="stat-card" style={{ boxShadow: 'inset 4px 0 0 #9333EA' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">冷沉淀</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{totalCRY}</p>
            </div>
            <div className="p-3 rounded-lg bg-purple-100">
              <Droplets className="w-5 h-5 text-purple-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">单位 (U)</p>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50">
          <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-success-600" />
            待分离血液（检测合格）
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            共 {qualifiedCols.length} 袋合格全血待分离制备
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-5 max-h-80 overflow-y-auto">
          {qualifiedCols.slice(0, 12).map((col, idx) => {
            const comps = components.filter((c) => c.sourceCollectionId === col.id);
            const done = comps.length > 0;
            return (
              <div
                key={col.id}
                className={cn(
                  'p-4 rounded-xl border-2 transition-all',
                  done
                    ? 'bg-success-50/50 border-success-200'
                    : 'bg-white border-slate-200 hover:border-primary-300 hover:shadow-card-hover cursor-pointer'
                )}
                onClick={() => !done && handleStartSeparation(col)}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-mono text-xs font-semibold text-primary-600">
                      {col.bloodBagNo.slice(0, 12)}
                    </p>
                    <p className="text-sm font-medium text-slate-800 mt-0.5">
                      {col.donorName}
                    </p>
                  </div>
                  <span className="tag tag-primary">{col.volume}ml</span>
                </div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="tag tag-slate">
                    {getBloodTypeName(col.screeningBloodType || 'A')}
                  </span>
                  <span className="tag tag-slate">{getRhTypeName(col.rhType || 'positive')}</span>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <span className="text-xs text-slate-500">
                    {done ? `已分离 ${comps.length} 种成分` : '未开始分离'}
                  </span>
                  {done ? (
                    <span className="tag tag-success text-xs">完成</span>
                  ) : (
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card p-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              className="input pl-9"
              placeholder="搜索成分编号/血袋号/献血者"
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
              className="select w-auto min-w-[160px]"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">全部成分类型</option>
              <option value="RBC">红细胞悬液</option>
              <option value="FFP">新鲜冰冻血浆</option>
              <option value="PLT">单采血小板</option>
              <option value="CRY">冷沉淀</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>成分编号</th>
                <th>成分类型</th>
                <th>规格</th>
                <th>血型</th>
                <th>献血者</th>
                <th>源血袋号</th>
                <th>制备时间</th>
                <th>制备人</th>
                <th>有效期</th>
                <th>状态</th>
                <th className="text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={11} className="text-center py-16 text-slate-400">
                    <FlaskConical className="w-12 h-12 mx-auto mb-3 opacity-40" />
                    <p>暂无成分记录</p>
                  </td>
                </tr>
              ) : (
                paginated.map((c) => {
                  const status = statusMap[c.status];
                  return (
                    <tr key={c.id}>
                      <td className="font-mono text-xs font-semibold text-primary-600">
                        {c.componentNo}
                      </td>
                      <td>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-sm font-medium',
                            compTypeColors[c.componentType]
                          )}
                        >
                          <Droplets className="w-3.5 h-3.5" />
                          {c.componentTypeName}
                        </span>
                      </td>
                      <td className="font-semibold text-slate-800">{c.volume} ml</td>
                      <td>
                        <div className="flex gap-1 flex-wrap">
                          <span className="tag tag-primary">
                            {getBloodTypeName(c.bloodType)}
                          </span>
                          <span className="tag tag-slate">{getRhTypeName(c.rhType)}</span>
                        </div>
                      </td>
                      <td className="font-medium text-slate-700">{c.donorName}</td>
                      <td className="font-mono text-xs text-slate-500">{c.sourceBagNo.slice(0, 12)}</td>
                      <td className="text-xs text-slate-500 whitespace-nowrap">
                        {c.separationTime.slice(5, 16)}
                      </td>
                      <td className="text-slate-600">{c.operator}</td>
                      <td className="text-xs text-slate-500">{c.expireDate}</td>
                      <td>
                        <span className={cn('tag', status.className)}>{status.label}</span>
                      </td>
                      <td className="text-right">
                        <ActionButton
                          actions={[
                            {
                              key: 'view',
                              label: '查看',
                              icon: 'view',
                              onClick: () => {
                                setSelectedId(c.id);
                                setViewModal(true);
                              },
                            },
                            {
                              key: 'label',
                              label: '打印标签',
                              customIcon: <Printer className="w-4 h-4" />,
                              onClick: () => setLabelModal(true),
                            },
                            {
                              key: 'report',
                              label: '制备记录',
                              customIcon: <FileText className="w-4 h-4" />,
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
        open={viewModal}
        onClose={() => setViewModal(false)}
        title="成分血详情"
        size="2xl"
      >
        {selected && (
          <div className="space-y-6">
            <div className="flex items-start gap-5 p-5 rounded-xl bg-gradient-to-r from-primary-50 via-white to-info-50 border border-slate-200">
              <div
                className={cn(
                  'w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 shadow-lg',
                  selected.componentType === 'RBC' && 'bg-gradient-to-br from-red-500 to-red-700',
                  selected.componentType === 'FFP' && 'bg-gradient-to-br from-blue-500 to-blue-700',
                  selected.componentType === 'PLT' && 'bg-gradient-to-br from-amber-500 to-amber-700',
                  selected.componentType === 'CRY' && 'bg-gradient-to-br from-purple-500 to-purple-700'
                )}
              >
                <Droplets className="w-8 h-8 text-white" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="text-xl font-bold text-slate-800">
                    {selected.componentTypeName}
                  </h3>
                  <span className="tag tag-primary text-sm">{selected.volume} ml</span>
                  <span className="tag tag-slate">{getBloodTypeName(selected.bloodType)}</span>
                  <span
                    className={cn('tag', statusMap[selected.status].className)}
                  >
                    {statusMap[selected.status].label}
                  </span>
                </div>
                <p className="mt-2 font-mono text-primary-600 font-semibold text-lg">
                  {selected.componentNo}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-3">基本信息</h4>
                <div className="space-y-2 text-sm">
                  <InfoRow label="源血袋编号" value={selected.sourceBagNo} mono />
                  <InfoRow label="献血者" value={selected.donorName} />
                  <InfoRow
                    label="血型"
                    value={`${getBloodTypeName(selected.bloodType)} ${getRhTypeName(selected.rhType)}`}
                  />
                  <InfoRow label="制备时间" value={formatDateTime(selected.separationTime)} />
                  <InfoRow label="制备人" value={selected.operator} />
                  <InfoRow label="有效期至" value={selected.expireDate} />
                  <InfoRow label="存储位置" value={selected.storageLocation} />
                </div>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-3">
                  同批次分离成分（共 {relatedComponents.length} 种）
                </h4>
                <div className="space-y-2">
                  {relatedComponents.map((rc) => (
                    <div
                      key={rc.id}
                      className={cn(
                        'flex items-center justify-between p-3 rounded-lg border transition-colors',
                        rc.id === selected.id
                          ? 'bg-primary-50 border-primary-200'
                          : 'bg-white border-slate-200'
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
                            rc.componentType === 'RBC' && 'bg-red-100 text-red-600',
                            rc.componentType === 'FFP' && 'bg-blue-100 text-blue-600',
                            rc.componentType === 'PLT' && 'bg-amber-100 text-amber-600',
                            rc.componentType === 'CRY' && 'bg-purple-100 text-purple-600'
                          )}
                        >
                          <Droplets className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-800">
                            {rc.componentTypeName}
                          </p>
                          <p className="text-xs text-slate-500 font-mono">{rc.componentNo}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-slate-700">{rc.volume} ml</p>
                        <span className={cn('tag text-xs', statusMap[rc.status].className)}>
                          {statusMap[rc.status].label}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={separationModal}
        onClose={() => {
          setSeparationModal(false);
          setSelectedCollection(null);
          resetSeparationForm();
        }}
        title="成分制备登记"
        size="2xl"
        footer={
          <div className="flex justify-end gap-3">
            <button
              className="btn btn-secondary"
              onClick={() => {
                setSeparationModal(false);
                setSelectedCollection(null);
                resetSeparationForm();
              }}
            >
              取消
            </button>
            <button className="btn btn-primary" onClick={handleConfirmSeparation}>
              确认制备
            </button>
          </div>
        }
      >
        {selectedCollection && (
          <div className="space-y-6">
            <div className="p-4 rounded-xl bg-primary-50 border border-primary-200">
              <p className="text-sm font-medium text-primary-700 mb-2">源血液信息</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-slate-500">血袋编号</p>
                  <p className="text-sm font-mono font-semibold text-primary-700">
                    {selectedCollection.bloodBagNo.slice(0, 12)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">献血者</p>
                  <p className="text-sm font-semibold text-slate-800">
                    {selectedCollection.donorName}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">血型</p>
                  <p className="text-sm font-semibold text-slate-800">
                    {getBloodTypeName(selectedCollection.screeningBloodType || 'A')}{' '}
                    {getRhTypeName(selectedCollection.rhType || 'positive')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">采血量</p>
                  <p className="text-sm font-semibold text-slate-800">
                    {selectedCollection.volume} ml
                  </p>
                </div>
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-700 mb-3">选择制备成分</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  {
                    key: 'rbc',
                    name: '红细胞悬液',
                    volumeKey: 'rbcVolume',
                    color: 'red',
                    days: 35,
                  },
                  {
                    key: 'ffp',
                    name: '新鲜冰冻血浆',
                    volumeKey: 'ffpVolume',
                    color: 'blue',
                    days: 365,
                  },
                  {
                    key: 'plt',
                    name: '单采血小板',
                    volumeKey: 'pltVolume',
                    color: 'amber',
                    days: 5,
                  },
                  {
                    key: 'cry',
                    name: '冷沉淀',
                    volumeKey: 'cryVolume',
                    color: 'purple',
                    days: 365,
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className={cn(
                      'flex flex-col p-4 rounded-xl border-2 cursor-pointer transition-all',
                      separationForm[item.key as keyof typeof separationForm]
                        ? 'border-primary-400 bg-primary-50/50'
                        : 'border-slate-200 hover:border-primary-200 bg-white'
                    )}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          className="w-4 h-4 text-primary-600 rounded"
                          checked={
                            separationForm[item.key as keyof typeof separationForm] as boolean
                          }
                          onChange={(e) =>
                            setSeparationForm((prev) => ({
                              ...prev,
                              [item.key]: e.target.checked,
                            }))
                          }
                        />
                        <span className="font-semibold text-slate-800">{item.name}</span>
                      </div>
                      <span className="text-xs text-slate-500">有效期 {item.days} 天</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-500">容量:</span>
                      <input
                        type="number"
                        className={cn(
                          'input w-24 h-8 text-sm',
                          !separationForm[item.key as keyof typeof separationForm] &&
                            'bg-slate-50 opacity-60'
                        )}
                        value={
                          separationForm[
                            item.volumeKey as keyof typeof separationForm
                          ] as number
                        }
                        onChange={(e) =>
                          setSeparationForm((prev) => ({
                            ...prev,
                            [item.volumeKey]: Number(e.target.value),
                          }))
                        }
                        disabled={
                          !separationForm[item.key as keyof typeof separationForm]
                        }
                      />
                      <span className="text-xs text-slate-500">ml</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-700 mb-3">制备人</p>
              <select
                className="input"
                value={separationForm.operator}
                onChange={(e) =>
                  setSeparationForm((prev) => ({ ...prev, operator: e.target.value }))
                }
              >
                <option value="李技师">李技师</option>
                <option value="王技师">王技师</option>
                <option value="张技师">张技师</option>
                <option value="刘技师">刘技师</option>
              </select>
            </div>

            {separationForm.rbc || separationForm.ffp || separationForm.plt || separationForm.cry ? (
              <div className="p-4 rounded-xl bg-success-50 border border-success-200">
                <p className="text-sm font-medium text-success-700 mb-2">制备预览</p>
                <div className="flex flex-wrap gap-2">
                  {separationForm.rbc && (
                    <span className="tag bg-red-100 text-red-700 border-red-200">
                      红细胞 {separationForm.rbcVolume}ml
                    </span>
                  )}
                  {separationForm.ffp && (
                    <span className="tag bg-blue-100 text-blue-700 border-blue-200">
                      血浆 {separationForm.ffpVolume}ml
                    </span>
                  )}
                  {separationForm.plt && (
                    <span className="tag bg-amber-100 text-amber-700 border-amber-200">
                      血小板 {separationForm.pltVolume}ml
                    </span>
                  )}
                  {separationForm.cry && (
                    <span className="tag bg-purple-100 text-purple-700 border-purple-200">
                      冷沉淀 {separationForm.cryVolume}ml
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-warning-50 border border-warning-200">
                <p className="text-sm text-warning-700">请至少选择一种成分进行制备</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={labelModal}
        onClose={() => setLabelModal(false)}
        title="成分血标签打印"
        size="lg"
      >
        <div className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {(['RBC', 'FFP', 'PLT', 'CRY'] as const).map((type) => {
              const count = components.filter((c) => c.componentType === type).length;
              return (
                <label
                  key={type}
                  className="flex flex-col items-center p-4 rounded-xl border-2 border-slate-200 hover:border-primary-300 cursor-pointer transition-all"
                >
                  <input type="checkbox" defaultChecked className="sr-only" />
                  <div
                    className={cn(
                      'w-12 h-12 rounded-xl flex items-center justify-center mb-2',
                      type === 'RBC' && 'bg-red-100 text-red-600',
                      type === 'FFP' && 'bg-blue-100 text-blue-600',
                      type === 'PLT' && 'bg-amber-100 text-amber-600',
                      type === 'CRY' && 'bg-purple-100 text-purple-600'
                    )}
                  >
                    <Droplets className="w-6 h-6" />
                  </div>
                  <span className="text-sm font-medium text-slate-800">
                    {getComponentTypeName(type)}
                  </span>
                  <span className="text-xs text-slate-500 mt-0.5">{count} 份</span>
                </label>
              );
            })}
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-sm font-medium text-slate-700 mb-3">标签预览</p>
            <div className="grid grid-cols-2 gap-4">
              {components.slice(0, 4).map((c) => (
                <div
                  key={c.id}
                  className="p-4 bg-white border border-slate-200 rounded-lg text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between border-b border-dashed border-slate-300 pb-2">
                    <span className="font-bold text-slate-800">
                      {c.componentTypeName}
                    </span>
                    <span className="tag tag-primary">{getBloodTypeName(c.bloodType)}</span>
                  </div>
                  <p className="font-mono font-bold text-primary-700 text-sm">{c.componentNo}</p>
                  <p className="text-slate-500">{c.volume} ml · {getRhTypeName(c.rhType)}</p>
                  <p className="text-slate-500">有效期: {c.expireDate}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function InfoRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex justify-between py-1.5 border-b border-slate-100">
      <span className="text-slate-500 shrink-0">{label}</span>
      <span className={cn('text-slate-800 font-medium text-right', mono && 'font-mono')}>
        {value}
      </span>
    </div>
  );
}
