import { useState, useMemo } from 'react';
import { useAppStore } from '@/store';
import {
  Users,
  Search,
  Plus,
  Filter,
  UserPlus,
  Activity,
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  Download,
} from 'lucide-react';
import Pagination from '@/components/Common/Pagination';
import Modal from '@/components/Common/Modal';
import ActionButton from '@/components/Common/ActionButton';
import {
  cn,
  getBloodTypeName,
  getRhTypeName,
  formatDate,
  generateDonorNo,
  generateId,
} from '@/utils';
import type { Donor } from '@/types';

const healthStatusMap = {
  passed: { label: '体检合格', className: 'tag-success', icon: CheckCircle2 },
  pending: { label: '待体检', className: 'tag-warning', icon: Clock },
  failed: { label: '体检不合格', className: 'tag-danger', icon: XCircle },
};

export default function Donors() {
  const { donors, addDonor } = useAppStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [bloodTypeFilter, setBloodTypeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [modalOpen, setModalOpen] = useState(false);
  const [viewModal, setViewModal] = useState(false);
  const [selectedDonor, setSelectedDonor] = useState<Donor | null>(null);
  const [formStep, setFormStep] = useState(1);

  const [formData, setFormData] = useState<Partial<Donor>>({
    gender: 'male',
    bloodType: 'A',
    rhType: 'positive',
    healthStatus: 'pending',
    donorType: 'first',
    physical: {
      height: 170,
      weight: 65,
      bmi: 22.5,
      systolicPressure: 120,
      diastolicPressure: 80,
      pulse: 75,
      temperature: 36.5,
      hemoglobin: 135,
    },
    questionnaire: {},
  });

  const filtered = useMemo(() => {
    return donors.filter((d) => {
      const matchSearch =
        !search ||
        d.name.includes(search) ||
        d.idCard.includes(search) ||
        d.donorNo.includes(search) ||
        d.phone.includes(search);
      const matchStatus = statusFilter === 'all' || d.healthStatus === statusFilter;
      const matchBlood = bloodTypeFilter === 'all' || d.bloodType === bloodTypeFilter;
      return matchSearch && matchStatus && matchBlood;
    });
  }, [donors, search, statusFilter, bloodTypeFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const passedCount = donors.filter((d) => d.healthStatus === 'passed').length;
  const pendingCount = donors.filter((d) => d.healthStatus === 'pending').length;
  const monthlyCount = donors.filter((d) => d.createTime.startsWith('2026-06')).length;

  const handleAddDonor = () => {
    const newDonor: Donor = {
      ...formData,
      id: generateId('donor_'),
      donorNo: generateDonorNo(),
      age: formData.birthDate ? 2026 - Number(formData.birthDate.slice(0, 4)) : 25,
      name: formData.name || '',
      gender: formData.gender || 'male',
      birthDate: formData.birthDate || '1995-01-01',
      idCard: formData.idCard || '',
      phone: formData.phone || '',
      bloodType: formData.bloodType || 'A',
      rhType: formData.rhType || 'positive',
      address: formData.address || '',
      donorType: formData.donorType || 'first',
      healthStatus: formData.healthStatus || 'pending',
      createTime: formatDate(new Date()),
      donationCount: 0,
      totalVolume: 0,
      physical: formData.physical,
      questionnaire: formData.questionnaire,
    } as Donor;

    if (newDonor.physical) {
      newDonor.physical.bmi = Number(
        (newDonor.physical.weight / ((newDonor.physical.height / 100) ** 2)).toFixed(1)
      );
    }

    addDonor(newDonor);
    setModalOpen(false);
    setFormStep(1);
  };

  const steps = [
    { step: 1, title: '基本信息' },
    { step: 2, title: '健康征询' },
    { step: 3, title: '体格检查' },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Users className="w-6 h-6 text-primary-600" />
            献血者档案
          </h1>
          <p className="mt-1 text-sm text-slate-500">管理献血者信息、健康征询和体检记录</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-secondary">
            <Download className="w-4 h-4" />
            导出
          </button>
          <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" />
            新增档案
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stat-card stat-card-primary card-hover">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">档案总数</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{donors.length}</p>
            </div>
            <div className="p-3 rounded-lg bg-primary-50">
              <Users className="w-5 h-5 text-primary-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            累计献血 {donors.reduce((s, d) => s + d.totalVolume, 0).toLocaleString()} ml
          </p>
        </div>
        <div className="stat-card stat-card-success card-hover">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">体检合格</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{passedCount}</p>
            </div>
            <div className="p-3 rounded-lg bg-success-50">
              <CheckCircle2 className="w-5 h-5 text-success-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-success-600 font-medium">
            合格率 {((passedCount / donors.length) * 100).toFixed(1)}%
          </p>
        </div>
        <div className="stat-card stat-card-warning card-hover">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">待体检</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{pendingCount}</p>
            </div>
            <div className="p-3 rounded-lg bg-warning-50">
              <Clock className="w-5 h-5 text-warning-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-warning-600 font-medium">需尽快处理</p>
        </div>
        <div className="stat-card stat-card-info card-hover">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">本月新增</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{monthlyCount}</p>
            </div>
            <div className="p-3 rounded-lg bg-info-50">
              <UserPlus className="w-5 h-5 text-info-600" />
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">较上月 +12.5%</p>
        </div>
      </div>

      <div className="card p-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              className="input pl-9"
              placeholder="搜索姓名/身份证/献血编号/手机号"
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
              <span>筛选:</span>
            </div>
            <select
              className="select w-auto min-w-[130px]"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">全部状态</option>
              <option value="passed">体检合格</option>
              <option value="pending">待体检</option>
              <option value="failed">体检不合格</option>
            </select>
            <select
              className="select w-auto min-w-[120px]"
              value={bloodTypeFilter}
              onChange={(e) => {
                setBloodTypeFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">全部血型</option>
              <option value="A">A型</option>
              <option value="B">B型</option>
              <option value="O">O型</option>
              <option value="AB">AB型</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>献血编号</th>
                <th>姓名</th>
                <th>性别/年龄</th>
                <th>血型</th>
                <th>联系方式</th>
                <th>献血次数</th>
                <th>体检状态</th>
                <th>登记时间</th>
                <th className="text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-16 text-slate-400">
                    <Users className="w-12 h-12 mx-auto mb-3 opacity-40" />
                    <p>暂无数据</p>
                  </td>
                </tr>
              ) : (
                paginated.map((donor) => {
                  const status = healthStatusMap[donor.healthStatus];
                  const StatusIcon = status.icon;
                  return (
                    <tr key={donor.id} className="animate-fade-in">
                      <td className="font-mono text-xs text-primary-600 font-semibold">
                        {donor.donorNo}
                      </td>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-sm font-medium">
                            {donor.name.slice(0, 1)}
                          </div>
                          <div>
                            <p className="font-medium text-slate-800">{donor.name}</p>
                            <p className="text-xs text-slate-500">
                              {donor.donorType === 'first' ? '首次献血' : '再次献血'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <p className="text-slate-700">
                          {donor.gender === 'male' ? '男' : '女'} / {donor.age}岁
                        </p>
                      </td>
                      <td>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="tag tag-primary font-semibold">
                            {getBloodTypeName(donor.bloodType)}
                          </span>
                          <span className="text-xs text-slate-500">
                            {getRhTypeName(donor.rhType)}
                          </span>
                        </span>
                      </td>
                      <td className="text-slate-600 font-mono text-xs">{donor.phone}</td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          <Activity className="w-4 h-4 text-primary-500" />
                          <span className="font-semibold text-slate-800">{donor.donationCount}</span>
                          <span className="text-xs text-slate-500">次</span>
                          <span className="text-xs text-slate-400">
                            / {donor.totalVolume}ml
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className={cn('tag', status.className)}>
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {status.label}
                        </span>
                      </td>
                      <td className="text-xs text-slate-500">{donor.createTime}</td>
                      <td className="text-right">
                        <ActionButton
                          actions={[
                            {
                              key: 'view',
                              label: '查看详情',
                              icon: 'view',
                              onClick: () => {
                                setSelectedDonor(donor);
                                setViewModal(true);
                              },
                            },
                            { key: 'physical', label: '体检录入', customIcon: <FileText className="w-4 h-4" />, onClick: () => {} },
                            { key: 'collect', label: '采血登记', customIcon: <Activity className="w-4 h-4" />, onClick: () => {} },
                            { key: 'delete', label: '删除', icon: 'delete', danger: true, onClick: () => {} },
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
        onClose={() => {
          setModalOpen(false);
          setFormStep(1);
        }}
        title={`新增献血者档案 - ${formStep === 1 ? '基本信息' : formStep === 2 ? '健康征询' : '体格检查'}`}
        size="2xl"
        footer={
          <>
            <button
              className="btn btn-secondary"
              onClick={() => setFormStep(Math.max(1, formStep - 1))}
              disabled={formStep === 1}
            >
              上一步
            </button>
            {formStep < 3 ? (
              <button className="btn btn-primary" onClick={() => setFormStep(formStep + 1)}>
                下一步
              </button>
            ) : (
              <button className="btn btn-primary" onClick={handleAddDonor}>
                完成登记
              </button>
            )}
          </>
        }
      >
        <div className="mb-6">
          <div className="flex items-center justify-center gap-2">
            {steps.map((s, idx) => (
              <div key={s.step} className="flex items-center gap-2">
                <div
                  className={cn(
                    'step-indicator',
                    formStep > s.step ? 'step-completed' :
                    formStep === s.step ? 'step-active' : 'step-pending'
                  )}
                >
                  {formStep > s.step ? '✓' : s.step}
                </div>
                <span
                  className={cn(
                    'text-sm font-medium',
                    formStep >= s.step ? 'text-slate-700' : 'text-slate-400'
                  )}
                >
                  {s.title}
                </span>
                {idx < steps.length - 1 && (
                  <div
                    className={cn(
                      'w-8 h-0.5 mx-2',
                      formStep > s.step ? 'bg-success-500' : 'bg-slate-200'
                    )}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {formStep === 1 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">姓名 *</label>
              <input
                className="input"
                placeholder="请输入姓名"
                value={formData.name || ''}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">性别</label>
              <div className="flex gap-3">
                {[
                  { v: 'male', l: '男' },
                  { v: 'female', l: '女' },
                ].map((g) => (
                  <label key={g.v} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="gender"
                      checked={formData.gender === g.v}
                      onChange={() => setFormData({ ...formData, gender: g.v as any })}
                      className="w-4 h-4 text-primary-600"
                    />
                    <span className="text-sm text-slate-700">{g.l}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">出生日期 *</label>
              <input
                type="date"
                className="input"
                value={formData.birthDate || ''}
                onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">身份证号 *</label>
              <input
                className="input font-mono text-xs"
                placeholder="18位身份证号码"
                value={formData.idCard || ''}
                onChange={(e) => setFormData({ ...formData, idCard: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">联系电话 *</label>
              <input
                className="input font-mono"
                placeholder="手机号码"
                value={formData.phone || ''}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">血型</label>
              <div className="flex gap-3">
                {(['A', 'B', 'O', 'AB'] as const).map((bt) => (
                  <label key={bt} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="bloodType"
                      checked={formData.bloodType === bt}
                      onChange={() => setFormData({ ...formData, bloodType: bt })}
                      className="w-4 h-4 text-primary-600"
                    />
                    <span className="text-sm text-slate-700">{bt}型</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="form-group md:col-span-2">
              <label className="form-label">户籍/居住地址</label>
              <input
                className="input"
                placeholder="详细地址"
                value={formData.address || ''}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">献血类型</label>
              <select
                className="select"
                value={formData.donorType}
                onChange={(e) => setFormData({ ...formData, donorType: e.target.value as any })}
              >
                <option value="first">首次献血</option>
                <option value="repeat">再次献血</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Rh血型</label>
              <select
                className="select"
                value={formData.rhType}
                onChange={(e) => setFormData({ ...formData, rhType: e.target.value as any })}
              >
                <option value="positive">RhD 阳性(+)</option>
                <option value="negative">RhD 阴性(-)</option>
              </select>
            </div>
          </div>
        )}

        {formStep === 2 && (
          <div className="space-y-4">
            <p className="text-sm text-slate-500 mb-4">
              请确认献血者健康情况，下列情况需暂缓或淘汰献血
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                { k: 'fever', l: '近一周有无发热、感冒症状' },
                { k: 'surgery', l: '近半年有无手术史' },
                { k: 'medication', l: '近期有无服药' },
                { k: 'vaccine', l: '近一个月有无接种疫苗' },
                { k: 'alcohol', l: '近24小时有无饮酒' },
                { k: 'travel', l: '近一年有无疫区旅行史' },
                { k: 'highRisk', l: '有无高危行为史' },
                { k: 'smoke', l: '有无吸烟习惯' },
              ].map((q) => (
                <div key={q.k} className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
                  <span className="text-sm text-slate-700">{q.l}</span>
                  <div className="flex gap-2">
                    <label className="flex items-center gap-1 cursor-pointer text-sm">
                      <input
                        type="radio"
                        name={q.k}
                        checked={!formData.questionnaire?.[q.k]}
                        onChange={() =>
                          setFormData({
                            ...formData,
                            questionnaire: { ...formData.questionnaire, [q.k]: false },
                          })
                        }
                        className="w-3.5 h-3.5 text-success-600"
                      />
                      <span className="text-success-600">否</span>
                    </label>
                    <label className="flex items-center gap-1 cursor-pointer text-sm">
                      <input
                        type="radio"
                        name={q.k}
                        checked={!!formData.questionnaire?.[q.k]}
                        onChange={() =>
                          setFormData({
                            ...formData,
                            questionnaire: { ...formData.questionnaire, [q.k]: true },
                          })
                        }
                        className="w-3.5 h-3.5 text-primary-600"
                      />
                      <span className="text-primary-600">是</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
            {formData.gender === 'female' && (
              <div className="p-4 rounded-lg border border-info-100 bg-info-50/50 space-y-3">
                <p className="text-sm font-medium text-info-700">女性专项征询</p>
                {[
                  { k: 'menstruation', l: '是否处于月经期' },
                  { k: 'pregnancy', l: '是否妊娠或近期分娩' },
                  { k: 'breastfeeding', l: '是否处于哺乳期' },
                ].map((q) => (
                  <div key={q.k} className="flex items-center justify-between">
                    <span className="text-sm text-slate-700">{q.l}</span>
                    <div className="flex gap-2">
                      <label className="flex items-center gap-1 cursor-pointer text-sm">
                        <input
                          type="radio"
                          name={q.k}
                          checked={!formData.questionnaire?.[q.k]}
                          onChange={() =>
                            setFormData({
                              ...formData,
                              questionnaire: { ...formData.questionnaire, [q.k]: false },
                            })
                          }
                          className="w-3.5 h-3.5 text-success-600"
                        />
                        <span className="text-success-600">否</span>
                      </label>
                      <label className="flex items-center gap-1 cursor-pointer text-sm">
                        <input
                          type="radio"
                          name={q.k}
                          checked={!!formData.questionnaire?.[q.k]}
                          onChange={() =>
                            setFormData({
                              ...formData,
                              questionnaire: { ...formData.questionnaire, [q.k]: true },
                            })
                          }
                          className="w-3.5 h-3.5 text-primary-600"
                        />
                        <span className="text-primary-600">是</span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {formStep === 3 && formData.physical && (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-gradient-to-r from-primary-50 to-info-50 mb-4">
              <p className="text-sm font-semibold text-slate-700 mb-1">体格检查数据录入</p>
              <p className="text-xs text-slate-500">请准确录入各项体检指标，系统将自动计算BMI</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { k: 'height', l: '身高', unit: 'cm', step: 0.1 },
                { k: 'weight', l: '体重', unit: 'kg', step: 0.1 },
                { k: 'bmi', l: 'BMI指数', unit: '', step: 0.1 },
                { k: 'temperature', l: '体温', unit: '℃', step: 0.1 },
                { k: 'systolicPressure', l: '收缩压', unit: 'mmHg', step: 1 },
                { k: 'diastolicPressure', l: '舒张压', unit: 'mmHg', step: 1 },
                { k: 'pulse', l: '脉搏', unit: '次/分', step: 1 },
                { k: 'hemoglobin', l: '血红蛋白', unit: 'g/L', step: 1 },
              ].map((f) => (
                <div className="form-group" key={f.k}>
                  <label className="form-label">{f.l}</label>
                  <div className="relative">
                    <input
                      type="number"
                      step={f.step}
                      className={cn(
                        'input pr-10',
                        f.k === 'bmi' && 'bg-slate-50 text-slate-600'
                      )}
                      value={(formData.physical as any)[f.k]}
                      readOnly={f.k === 'bmi'}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        const newPhy = { ...formData.physical!, [f.k]: val };
                        if (f.k === 'height' || f.k === 'weight') {
                          newPhy.bmi = Number(
                            (newPhy.weight / ((newPhy.height / 100) ** 2)).toFixed(1)
                          );
                        }
                        setFormData({ ...formData, physical: newPhy });
                      }}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                      {f.unit}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="form-group pt-4">
              <label className="form-label">体检结论</label>
              <div className="flex gap-4 p-4 rounded-lg bg-slate-50">
                {[
                  { v: 'passed', l: '合格，可献血', c: 'text-success-600' },
                  { v: 'pending', l: '待进一步检查', c: 'text-warning-600' },
                  { v: 'failed', l: '不合格，暂缓献血', c: 'text-red-600' },
                ].map((o) => (
                  <label key={o.v} className="flex items-center gap-2 cursor-pointer flex-1">
                    <input
                      type="radio"
                      name="healthStatus"
                      checked={formData.healthStatus === o.v}
                      onChange={() => setFormData({ ...formData, healthStatus: o.v as any })}
                      className="w-4 h-4 text-primary-600"
                    />
                    <span className={cn('text-sm font-medium', o.c)}>{o.l}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={viewModal}
        onClose={() => setViewModal(false)}
        title={`献血者详情 - ${selectedDonor?.name || ''}`}
        size="4xl"
      >
        {selectedDonor && (
          <div className="space-y-6">
            <div className="flex items-start gap-5 p-5 rounded-xl bg-gradient-to-r from-primary-50 via-white to-info-50 border border-slate-200">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-primary-500/30 shrink-0">
                {selectedDonor.name.slice(0, 1)}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-xl font-bold text-slate-800">{selectedDonor.name}</h3>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  <span className="tag tag-primary font-semibold">
                    {getBloodTypeName(selectedDonor.bloodType)} {getRhTypeName(selectedDonor.rhType)}
                  </span>
                  <span className="tag tag-info">{selectedDonor.donorNo}</span>
                  <span className="tag tag-slate">
                    {selectedDonor.gender === 'male' ? '男' : '女'} · {selectedDonor.age}岁
                  </span>
                  {healthStatusMap[selectedDonor.healthStatus] && (
                    <span className={cn('tag', healthStatusMap[selectedDonor.healthStatus].className)}>
                      {healthStatusMap[selectedDonor.healthStatus].label}
                    </span>
                  )}
                </div>
                <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-slate-500 text-xs">身份证号</p>
                    <p className="font-mono text-slate-700">{selectedDonor.idCard}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs">联系电话</p>
                    <p className="font-mono text-slate-700">{selectedDonor.phone}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs">献血次数</p>
                    <p className="font-semibold text-slate-700">{selectedDonor.donationCount} 次</p>
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs">累计献血</p>
                    <p className="font-semibold text-primary-600">{selectedDonor.totalVolume} ml</p>
                  </div>
                </div>
              </div>
            </div>

            {selectedDonor.physical && (
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-primary-500" />
                  最近体检数据
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { l: '身高', v: selectedDonor.physical.height, u: 'cm' },
                    { l: '体重', v: selectedDonor.physical.weight, u: 'kg' },
                    { l: 'BMI', v: selectedDonor.physical.bmi, u: '' },
                    { l: '体温', v: selectedDonor.physical.temperature, u: '℃' },
                    {
                      l: '血压',
                      v: `${selectedDonor.physical.systolicPressure}/${selectedDonor.physical.diastolicPressure}`,
                      u: 'mmHg',
                    },
                    { l: '脉搏', v: selectedDonor.physical.pulse, u: '次/分' },
                    { l: '血红蛋白', v: selectedDonor.physical.hemoglobin, u: 'g/L' },
                  ].map((item) => (
                    <div key={item.l} className="p-3 rounded-lg bg-slate-50">
                      <p className="text-xs text-slate-500">{item.l}</p>
                      <p className="mt-1 text-lg font-bold text-slate-800">
                        {item.v}
                        <span className="text-xs font-normal text-slate-500 ml-1">{item.u}</span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4 text-info-500" />
                历史献血记录
              </h4>
              <div className="rounded-lg border border-slate-200 overflow-hidden">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>日期</th>
                      <th>采血量</th>
                      <th>采血点</th>
                      <th>血液去向</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedDonor.donationCount === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center py-8 text-slate-400 text-sm">
                          暂无献血记录
                        </td>
                      </tr>
                    ) : (
                      <tr>
                        <td className="text-slate-600">{selectedDonor.lastDonationDate || '-'}</td>
                        <td className="font-semibold text-primary-600">
                          {selectedDonor.totalVolume}ml
                        </td>
                        <td className="text-slate-600">中心血站</td>
                        <td>
                          <span className="tag tag-success">合格入库</span>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
