import { useState, useMemo } from 'react';
import { useAppStore } from '@/store';
import {
  TestTubeDiagonal,
  Search,
  Plus,
  Filter,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  FileText,
  Beaker,
} from 'lucide-react';
import Pagination from '@/components/Common/Pagination';
import Modal from '@/components/Common/Modal';
import ActionButton from '@/components/Common/ActionButton';
import { cn, formatDateTime, generateId } from '@/utils';
import type { BloodTest, TestResult } from '@/types';

const resultMap = {
  pending: { label: '待检测', className: 'tag-slate', icon: Clock },
  qualified: { label: '合格', className: 'tag-success', icon: CheckCircle2 },
  unqualified: { label: '不合格', className: 'tag-danger', icon: XCircle },
  recheck: { label: '待复检', className: 'tag-warning', icon: RefreshCw },
};

export default function Testing() {
  const { tests, addTest, updateTest } = useAppStore();
  const [search, setSearch] = useState('');
  const [resultFilter, setResultFilter] = useState('all');
  const [recheckFilter, setRecheckFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [editModal, setEditModal] = useState(false);
  const [selected, setSelected] = useState<BloodTest | null>(null);
  const [viewReport, setViewReport] = useState(false);

  const [formData, setFormData] = useState<Partial<BloodTest>>({
    alt: 20,
    hbsag: 'negative',
    hcv: 'negative',
    hiv: 'negative',
    tp: 'negative',
    tester: '陈检验师',
  });

  const filtered = useMemo(() => {
    return tests.filter((t) => {
      const matchSearch =
        !search ||
        t.donorName.includes(search) ||
        t.bloodBagNo.includes(search) ||
        t.testBatchNo.includes(search);
      const matchResult = resultFilter === 'all' || t.result === resultFilter;
      const matchRecheck =
        recheckFilter === 'all' ||
        (recheckFilter === 'yes' ? t.isRecheck : !t.isRecheck);
      return matchSearch && matchResult && matchRecheck;
    });
  }, [tests, search, resultFilter, recheckFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const pendingCount = tests.filter((t) => t.result === 'pending' || t.result === 'recheck').length;
  const qualifiedCount = tests.filter((t) => t.result === 'qualified').length;
  const unqualifiedCount = tests.filter((t) => t.result === 'unqualified').length;
  const recheckCount = tests.filter((t) => t.isRecheck).length;
  const passRate = tests.length > 0 ? ((qualifiedCount / tests.length) * 100).toFixed(1) : '0';

  const isItemUnqualified = (t: BloodTest) =>
    t.alt > 40 ||
    t.hbsag === 'positive' ||
    t.hcv === 'positive' ||
    t.hiv === 'positive' ||
    t.tp === 'positive';

  const calcResult = (t: Partial<BloodTest>): TestResult => {
    if (t.alt === undefined) return 'pending';
    if (t.isRecheck) {
      return isItemUnqualified(t as BloodTest) ? 'unqualified' : 'qualified';
    }
    if (isItemUnqualified(t as BloodTest) && Math.random() > 0.5) return 'recheck';
    return isItemUnqualified(t as BloodTest) ? 'unqualified' : 'qualified';
  };

  const handleSave = () => {
    if (!selected) return;
    const result = calcResult(formData);
    updateTest(selected.id, { ...formData, result } as BloodTest);
    setEditModal(false);
  };

  const testItems = [
    {
      key: 'alt',
      name: 'ALT 转氨酶',
      unit: 'U/L',
      range: '≤40',
      hint: '<40为正常',
      isValue: true,
    },
    { key: 'hbsag', name: 'HBsAg 乙肝表面抗原', range: '阴性', isValue: false },
    { key: 'hcv', name: 'HCV 丙肝抗体', range: '阴性', isValue: false },
    { key: 'hiv', name: 'HIV 艾滋病抗体', range: '阴性', isValue: false },
    { key: 'tp', name: 'TP 梅毒螺旋体抗体', range: '阴性', isValue: false },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <TestTubeDiagonal className="w-6 h-6 text-primary-600" />
            血液检测
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            五项检测录入、复检管理、检测报告
          </p>
        </div>
        <button className="btn btn-primary">
          <FileText className="w-4 h-4" />
          导出检测报告
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="stat-card stat-card-info card-hover">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">总检测数</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{tests.length}</p>
            </div>
            <div className="p-3 rounded-lg bg-info-50">
              <Beaker className="w-5 h-5 text-info-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">本批次全部标本</p>
        </div>
        <div className="stat-card stat-card-warning card-hover">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">待处理</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{pendingCount}</p>
            </div>
            <div className="p-3 rounded-lg bg-warning-50">
              <Clock className="w-5 h-5 text-warning-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-warning-600 font-medium">需尽快检测</p>
        </div>
        <div className="stat-card stat-card-success card-hover">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">合格</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{qualifiedCount}</p>
            </div>
            <div className="p-3 rounded-lg bg-success-50">
              <CheckCircle2 className="w-5 h-5 text-success-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-success-600 font-medium">合格率 {passRate}%</p>
        </div>
        <div className="stat-card stat-card-primary card-hover">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">待复检</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{recheckCount}</p>
            </div>
            <div className="p-3 rounded-lg bg-primary-50">
              <RefreshCw className="w-5 h-5 text-primary-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">初筛异常待复核</p>
        </div>
        <div className="stat-card" style={{ boxShadow: 'inset 4px 0 0 #7F1D1D' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">不合格</p>
              <p className="mt-1 text-2xl font-bold text-red-700">{unqualifiedCount}</p>
            </div>
            <div className="p-3 rounded-lg bg-red-50">
              <XCircle className="w-5 h-5 text-red-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">已报废处理</p>
        </div>
      </div>

      <div className="card p-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              className="input pl-9"
              placeholder="搜索献血者/血袋号/批次号"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <select
              className="select w-auto min-w-[140px]"
              value={resultFilter}
              onChange={(e) => {
                setResultFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">全部结果</option>
              {Object.entries(resultMap).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
            <select
              className="select w-auto min-w-[140px]"
              value={recheckFilter}
              onChange={(e) => {
                setRecheckFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">全部类型</option>
              <option value="no">初检</option>
              <option value="yes">复检</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>批次号</th>
                <th>献血者</th>
                <th>血袋号</th>
                <th>ALT (U/L)</th>
                <th>乙肝</th>
                <th>丙肝</th>
                <th>艾滋</th>
                <th>梅毒</th>
                <th>检测时间</th>
                <th>结果</th>
                <th className="text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={11} className="text-center py-16 text-slate-400">
                    <TestTubeDiagonal className="w-12 h-12 mx-auto mb-3 opacity-40" />
                    <p>暂无检测记录</p>
                  </td>
                </tr>
              ) : (
                paginated.map((t) => {
                  const r = resultMap[t.result];
                  const RIcon = r.icon;
                  return (
                    <tr
                      key={t.id}
                      className={cn(
                        t.result === 'unqualified' && 'bg-red-50/50 hover:bg-red-50'
                      )}
                    >
                      <td>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-primary-600">
                            {t.testBatchNo.slice(-8)}
                          </span>
                          {t.isRecheck && <span className="tag tag-primary">复检</span>}
                        </div>
                      </td>
                      <td className="font-medium text-slate-800">{t.donorName}</td>
                      <td className="font-mono text-xs text-slate-500">{t.bloodBagNo}</td>
                      <td>
                        <span
                          className={cn(
                            'font-mono font-semibold',
                            t.alt > 40 ? 'text-red-600' : 'text-success-600'
                          )}
                        >
                          {t.alt}
                        </span>
                      </td>
                      <TestResultCell value={t.hbsag} />
                      <TestResultCell value={t.hcv} />
                      <TestResultCell value={t.hiv} />
                      <TestResultCell value={t.tp} />
                      <td className="text-xs text-slate-500 whitespace-nowrap">
                        {t.testTime.slice(5, 16)}
                      </td>
                      <td>
                        <span className={cn('tag', r.className)}>
                          <RIcon className="w-3 h-3 mr-1" />
                          {r.label}
                        </span>
                      </td>
                      <td className="text-right">
                        <ActionButton
                          actions={[
                            {
                              key: 'edit',
                              label: '录入结果',
                              icon: 'edit',
                              onClick: () => {
                                setSelected(t);
                                setFormData({
                                  alt: t.alt,
                                  hbsag: t.hbsag,
                                  hcv: t.hcv,
                                  hiv: t.hiv,
                                  tp: t.tp,
                                  tester: t.tester,
                                  isRecheck: t.isRecheck,
                                });
                                setEditModal(true);
                              },
                            },
                            {
                              key: 'report',
                              label: '检测报告',
                              customIcon: <FileText className="w-4 h-4" />,
                              onClick: () => {
                                setSelected(t);
                                setViewReport(true);
                              },
                            },
                            {
                              key: 'recheck',
                              label: '发起复检',
                              customIcon: <RefreshCw className="w-4 h-4" />,
                              onClick: () => {},
                              disabled: t.result !== 'recheck' && t.isRecheck,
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
        open={editModal}
        onClose={() => setEditModal(false)}
        title={selected?.isRecheck ? '复检结果录入' : '检测结果录入'}
        size="xl"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setEditModal(false)}>
              取消
            </button>
            <button className="btn btn-primary" onClick={handleSave}>
              保存结果
            </button>
          </>
        }
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-4 p-4 rounded-lg bg-slate-50">
              <div>
                <p className="text-xs text-slate-500">献血者</p>
                <p className="mt-1 font-semibold text-slate-800">{selected.donorName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">血袋编号</p>
                <p className="mt-1 font-mono text-sm">{selected.bloodBagNo}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">批次号</p>
                <p className="mt-1 font-mono text-sm">{selected.testBatchNo}</p>
              </div>
            </div>

            <div className="space-y-4">
              {testItems.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-col md:flex-row md:items-center gap-3 p-4 rounded-xl border border-slate-200 bg-white"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-800">
                        {item.name}
                      </span>
                      <span className="text-xs text-slate-400">参考范围：{item.range}</span>
                    </div>
                    {item.hint && (
                      <p className="text-xs text-slate-500 mt-0.5">{item.hint}</p>
                    )}
                  </div>
                  <div className="w-full md:w-auto">
                    {item.isValue ? (
                      <div className="relative">
                        <input
                          type="number"
                          className={cn(
                            'input w-full md:w-32 text-center font-mono font-semibold',
                            (formData.alt as number) > 40 &&
                              'border-red-400 bg-red-50 text-red-700 focus:ring-red-400 focus:border-red-400'
                          )}
                          value={(formData as any)[item.key]}
                          onChange={(e) =>
                            setFormData({ ...formData, [item.key]: Number(e.target.value) })
                          }
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 pointer-events-none">
                          {item.unit}
                        </span>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        {[
                          { v: 'negative', l: '阴性', ok: true },
                          { v: 'positive', l: '阳性', ok: false },
                        ].map((opt) => (
                          <label
                            key={opt.v}
                            className={cn(
                              'flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 cursor-pointer transition-all text-sm font-medium',
                              (formData as any)[item.key] === opt.v
                                ? opt.ok
                                  ? 'border-success-500 bg-success-50 text-success-700'
                                  : 'border-red-500 bg-red-50 text-red-700'
                                : 'border-slate-200 hover:border-slate-300 text-slate-700'
                            )}
                          >
                            <input
                              type="radio"
                              checked={(formData as any)[item.key] === opt.v}
                              onChange={() =>
                                setFormData({ ...formData, [item.key]: opt.v })
                              }
                              className="sr-only"
                            />
                            {opt.l}
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="form-group">
              <label className="form-label">检验技师</label>
              <select
                className="select max-w-xs"
                value={formData.tester}
                onChange={(e) => setFormData({ ...formData, tester: e.target.value })}
              >
                {['陈检验师', '李检验师', '王检验师', '赵检验师', '刘检验师'].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </div>

            <div
              className={cn(
                'p-4 rounded-xl border flex items-center gap-3',
                calcResult(formData) === 'qualified'
                  ? 'bg-success-50 border-success-200'
                  : calcResult(formData) === 'unqualified'
                  ? 'bg-red-50 border-red-200'
                  : 'bg-warning-50 border-warning-200'
              )}
            >
              {calcResult(formData) === 'qualified' ? (
                <CheckCircle2 className="w-6 h-6 text-success-600 shrink-0" />
              ) : calcResult(formData) === 'unqualified' ? (
                <XCircle className="w-6 h-6 text-red-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-6 h-6 text-warning-600 shrink-0" />
              )}
              <div>
                <p className="text-sm font-semibold text-slate-800">判定结果预览</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  {calcResult(formData) === 'qualified'
                    ? '检测结果全部合格，可进入成分分离环节'
                    : calcResult(formData) === 'unqualified'
                    ? '存在不合格项，按规定报废处理'
                    : '初筛存在异常，建议进行复检确认'}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={viewReport}
        onClose={() => setViewReport(false)}
        title="血液检测报告"
        size="lg"
      >
        {selected && (
          <div className="space-y-5">
            <div className="border-b border-slate-200 pb-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-800">血液筛查检测报告</h3>
                <span
                  className={cn(
                    'tag px-3 py-1 text-sm font-semibold',
                    selected.result === 'qualified'
                      ? 'tag-success'
                      : selected.result === 'unqualified'
                      ? 'tag-danger'
                      : 'tag-warning'
                  )}
                >
                  {resultMap[selected.result].label}
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500">报告编号</p>
                  <p className="font-mono font-semibold">{selected.testBatchNo}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">献血者</p>
                  <p className="font-semibold">{selected.donorName}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">检测时间</p>
                  <p>{formatDateTime(selected.testTime)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">检验技师</p>
                  <p>{selected.tester}</p>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-slate-700 mb-3">检测项目结果</h4>
              <div className="space-y-3">
                {[
                  { k: 'alt', n: 'ALT 血清谷丙转氨酶', v: `${selected.alt} U/L`, r: '≤40 U/L', ok: selected.alt <= 40 },
                  { k: 'hbsag', n: 'HBsAg 乙型肝炎病毒表面抗原', v: selected.hbsag === 'negative' ? '阴性（-）' : '阳性（+）', r: '阴性', ok: selected.hbsag === 'negative' },
                  { k: 'hcv', n: 'HCV 丙型肝炎病毒抗体', v: selected.hcv === 'negative' ? '阴性（-）' : '阳性（+）', r: '阴性', ok: selected.hcv === 'negative' },
                  { k: 'hiv', n: 'HIV 人类免疫缺陷病毒抗体', v: selected.hiv === 'negative' ? '阴性（-）' : '阳性（+）', r: '阴性', ok: selected.hiv === 'negative' },
                  { k: 'tp', n: 'TP 梅毒螺旋体特异性抗体', v: selected.tp === 'negative' ? '阴性（-）' : '阳性（+）', r: '阴性', ok: selected.tp === 'negative' },
                ].map((item) => (
                  <div
                    key={item.k}
                    className={cn(
                      'flex items-center justify-between p-4 rounded-lg border',
                      item.ok
                        ? 'bg-success-50/50 border-success-100'
                        : 'bg-red-50/50 border-red-100'
                    )}
                  >
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-800">{item.n}</p>
                      <p className="text-xs text-slate-500 mt-0.5">参考范围：{item.r}</p>
                    </div>
                    <div className="text-right">
                      <p
                        className={cn(
                          'text-base font-bold',
                          item.ok ? 'text-success-600' : 'text-red-600'
                        )}
                      >
                        {item.v}
                      </p>
                      <span
                        className={cn(
                          'tag mt-1',
                          item.ok ? 'tag-success' : 'tag-danger'
                        )}
                      >
                        {item.ok ? '正常' : '异常'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500 mb-1">综合判定结论</p>
              <p
                className={cn(
                  'text-base font-bold',
                  selected.result === 'qualified'
                    ? 'text-success-700'
                    : selected.result === 'unqualified'
                    ? 'text-red-700'
                    : 'text-warning-700'
                )}
              >
                {selected.result === 'qualified'
                  ? '本标本经检测五项指标均合格，符合临床用血标准'
                  : selected.result === 'unqualified'
                  ? '本标本存在不合格项，按照《血站技术操作规程》予以报废处理'
                  : '本标本初筛异常，需进一步复检确认'}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function TestResultCell({ value }: { value: 'negative' | 'positive' }) {
  const ok = value === 'negative';
  return (
    <td>
      <span
        className={cn(
          'tag font-semibold',
          ok ? 'tag-success' : 'tag-danger'
        )}
      >
        {ok ? '阴' : '阳'}
      </span>
    </td>
  );
}
