import { useState, useMemo } from 'react';
import { useAppStore } from '@/store';
import { HeartHandshake, Search, Plus, Filter, Clock, AlertTriangle, FileText, CheckCircle2, XCircle, UserRound, Building2, Send, Activity } from 'lucide-react';
import Pagination from '@/components/Common/Pagination';
import Modal from '@/components/Common/Modal';
import ActionButton from '@/components/Common/ActionButton';
import { cn, formatDateTime, getBloodTypeName, getComponentTypeName, getRhTypeName, getUrgencyName, generateRequestNo, generateIssueNo, generateId } from '@/utils';
import type { BloodRequest, BloodType, RhType, BloodComponentType, Urgency, BloodIssueItem } from '@/types';

const statusMap: Record<string, { label: string; className: string }> = {
  pending: { label: '待审核', className: 'tag-warning' },
  approved: { label: '已审核', className: 'tag-info' },
  matching: { label: '配血中', className: 'tag-primary' },
  matched: { label: '配血完成', className: 'tag-success' },
  issued: { label: '已发血', className: 'tag-success' },
  rejected: { label: '已拒绝', className: 'tag-danger' },
};

const urgencyColors: Record<string, string> = {
  normal: 'tag-info',
  urgent: 'tag-warning',
  emergency: 'tag-danger',
};

export default function Transfusion() {
  const { requests, issues, inventory, components, addIssue, updateRequest, addRequest, issueComponents } = useAppStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [urgencyFilter, setUrgencyFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;
  const [applyModal, setApplyModal] = useState(false);
  const [matchModal, setMatchModal] = useState(false);
  const [issueModal, setIssueModal] = useState(false);
  const [detailModal, setDetailModal] = useState(false);
  const [selected, setSelected] = useState<BloodRequest | null>(null);

  const [applyForm, setApplyForm] = useState({
    hospital: '北京协和医院',
    department: '急诊科',
    patientName: '',
    patientGender: 'male' as 'male' | 'female',
    patientAge: 45,
    diagnosis: '',
    urgency: 'normal' as Urgency,
    bloodType: 'A' as BloodType,
    rhType: 'positive' as RhType,
    componentType: 'RBC' as BloodComponentType,
    units: 2,
    requestDoctor: '张医生',
    requestPhone: '13800138000',
  });

  const [issueForm, setIssueForm] = useState({
    operator: '金发血员',
    receiver: '',
  });

  const [selectedInventory, setSelectedInventory] = useState<string[]>([]);

  const resetApplyForm = () => {
    setApplyForm({
      hospital: '北京协和医院',
      department: '急诊科',
      patientName: '',
      patientGender: 'male',
      patientAge: 45,
      diagnosis: '',
      urgency: 'normal',
      bloodType: 'A',
      rhType: 'positive',
      componentType: 'RBC',
      units: 2,
      requestDoctor: '张医生',
      requestPhone: '13800138000',
    });
    setSelectedInventory([]);
  };

  const handleSubmitRequest = () => {
    if (!applyForm.patientName || !applyForm.diagnosis) {
      alert('请填写患者姓名和临床诊断');
      return;
    }
    const volumePerUnit = applyForm.componentType === 'PLT' ? 200 : applyForm.componentType === 'CRY' ? 20 : 200;
    const newRequest: BloodRequest = {
      id: generateId('req_'),
      requestNo: generateRequestNo(),
      hospital: applyForm.hospital,
      department: applyForm.department,
      patientName: applyForm.patientName,
      patientGender: applyForm.patientGender,
      patientAge: applyForm.patientAge,
      diagnosis: applyForm.diagnosis,
      bloodType: applyForm.bloodType,
      rhType: applyForm.rhType,
      componentType: applyForm.componentType,
      componentTypeName: getComponentTypeName(applyForm.componentType),
      volume: applyForm.units * volumePerUnit,
      units: applyForm.units,
      urgency: applyForm.urgency,
      requestTime: formatDateTime(new Date()),
      requestDoctor: applyForm.requestDoctor,
      requestPhone: applyForm.requestPhone,
      status: 'pending',
    };
    addRequest(newRequest);
    resetApplyForm();
    setApplyModal(false);
    setPage(1);
  };

  const filtered = useMemo(() => {
    return requests.filter((r) => {
      const matchSearch = !search || r.patientName.includes(search) || r.hospital.includes(search) || r.requestNo.includes(search);
      const matchStatus = statusFilter === 'all' || r.status === statusFilter;
      const matchUrgency = urgencyFilter === 'all' || r.urgency === urgencyFilter;
      return matchSearch && matchStatus && matchUrgency;
    });
  }, [requests, search, statusFilter, urgencyFilter]);

  const sorted = [...filtered].sort((a, b) => new Date(b.requestTime).getTime() - new Date(a.requestTime).getTime());
  const paginated = sorted.slice((page - 1) * pageSize, page * pageSize);
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayCount = requests.filter((r) => r.requestTime.startsWith(todayStr)).length;
  const pendingCount = requests.filter((r) => r.status === 'pending' || r.status === 'approved' || r.status === 'matching').length;
  const todayIssue = issues.filter((i) => i.issueTime.startsWith(todayStr)).length;
  const emergencyCount = requests.filter((r) => r.urgency === 'emergency' && r.status !== 'issued').length;

  const handleSaveMatch = () => {
    if (selected) {
      updateRequest(selected.id, {
        status: 'matched',
        crossMatch: {
          majorMatch: 'compatible',
          minorMatch: 'compatible',
          result: '主次侧配血相合',
          operator: '刘技师',
          matchTime: formatDateTime(new Date()),
        },
      });
    }
    setMatchModal(false);
  };

  const handleConfirmIssue = () => {
    if (!selected || !issueForm.receiver) {
      alert('请填写收血人');
      return;
    }
    const availableInventory = inventory.filter(
      (i) => i.componentType === selected.componentType && i.bloodType === selected.bloodType && i.rhType === selected.rhType && i.status !== 'expired'
    );
    const toIssue = availableInventory.slice(0, selected.units);
    if (toIssue.length < selected.units) {
      alert(`库存不足！当前可用 ${toIssue.length} U，需要 ${selected.units} U`);
      return;
    }
    const issueItems: BloodIssueItem[] = toIssue.map((inv) => {
      const comp = components.find((c) => c.id === inv.componentId);
      return {
        componentId: inv.componentId,
        componentNo: inv.componentNo,
        componentType: inv.componentType,
        componentTypeName: inv.componentTypeName,
        bloodType: inv.bloodType,
        volume: inv.volume,
      };
    });
    const newIssue = {
      id: generateId('issue_'),
      issueNo: generateIssueNo(),
      requestId: selected.id,
      requestNo: selected.requestNo,
      hospital: selected.hospital,
      patientName: selected.patientName,
      issueTime: formatDateTime(new Date()),
      operator: issueForm.operator,
      receiver: issueForm.receiver,
      components: issueItems,
      totalVolume: issueItems.reduce((sum, it) => sum + it.volume, 0),
      totalUnits: issueItems.length,
    };
    addIssue(newIssue);
    updateRequest(selected.id, { status: 'issued' });
    issueComponents(toIssue.map((i) => i.componentId));
    setIssueModal(false);
    setSelected(null);
    setIssueForm({ operator: '金发血员', receiver: '' });
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <HeartHandshake className="w-6 h-6 text-primary-600" />
            临床发血
          </h1>
          <p className="mt-1 text-sm text-slate-500">用血申请、交叉配血、发血确认</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-secondary"><FileText className="w-4 h-4" />发血记录</button>
          <button className="btn btn-primary" onClick={() => setApplyModal(true)}><Plus className="w-4 h-4" />新增申请</button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={FileText} color="stat-card-info" label="今日申请" value={todayCount} sub="单" />
        <StatCard icon={Clock} color="stat-card-warning" label="待处理" value={pendingCount} sub="待审核/配血中" valueClass="text-warning-600" />
        <StatCard icon={Send} color="stat-card-success" label="今日发血" value={todayIssue} sub="单" />
        <div className="stat-card card-hover" style={{ boxShadow: 'inset 4px 0 0 #991B1B' }}>
          <div className="flex items-center justify-between">
            <div><p className="text-sm text-slate-500">紧急用血</p><p className="mt-1 text-2xl font-bold text-red-700">{emergencyCount}</p></div>
            <div className="p-3 rounded-lg bg-red-50"><AlertTriangle className="w-5 h-5 text-red-600" /></div>
          </div>
          <p className="mt-3 text-xs text-red-600 font-medium">优先处理</p>
        </div>
      </div>

      <div className="card p-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" className="input pl-9" placeholder="搜索医院/患者/申请单号" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2 text-sm text-slate-600"><Filter className="w-4 h-4" /></div>
            <select className="select w-auto min-w-[140px]" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="all">全部状态</option>
              {Object.entries(statusMap).map(([k, v]) => (<option key={k} value={k}>{v.label}</option>))}
            </select>
            <select className="select w-auto min-w-[140px]" value={urgencyFilter} onChange={(e) => { setUrgencyFilter(e.target.value); setPage(1); }}>
              <option value="all">全部紧急度</option>
              {(['normal', 'urgent', 'emergency'] as const).map((u) => (<option key={u} value={u}>{getUrgencyName(u)}</option>))}
            </select>
          </div>
          </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {paginated.length === 0 ? (
          <div className="lg:col-span-2 card p-12 text-center text-slate-400">
            <HeartHandshake className="w-12 h-12 mx-auto mb-3 opacity-40" /><p>暂无申请记录</p>
          </div>
        ) : (
          paginated.map((r) => {
            const status = statusMap[r.status];
            const canMatch = r.status === 'approved' || r.status === 'pending';
            const canIssue = r.status === 'matched';
            return (
              <div key={r.id} className={cn('card p-5 card-hover transition-all', r.urgency === 'emergency' && 'border-2 border-red-300 ring-1 ring-red-100')}>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-mono text-xs font-semibold text-primary-600">{r.requestNo}</span>
                      <span className={cn('tag text-xs', urgencyColors[r.urgency])}>
                        {r.urgency === 'emergency' && <AlertTriangle className="w-3 h-3 mr-1 inline" />}
                        {getUrgencyName(r.urgency)}
                      </span>
                      <span className={cn('tag text-xs', status.className)}>{status.label}</span>
                    </div>
                    <p className="text-xs text-slate-500 flex items-center gap-1"><Clock className="w-3 h-3" />{formatDateTime(r.requestTime)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      className={cn('px-3 py-1.5 rounded-md text-xs font-medium transition-all',
                        canIssue ? 'bg-success-600 text-white hover:bg-success-700' : canMatch ? 'bg-primary-600 text-white hover:bg-primary-700' : 'bg-slate-100 text-slate-600')}
                      disabled={!canMatch && !canIssue}
                      onClick={() => { setSelected(r); if (canIssue) setIssueModal(true); else if (canMatch) setMatchModal(true); }}
                    >
                      {canIssue ? '确认发血' : canMatch ? '交叉配血' : '已处理'}
                    </button>
                    <ActionButton actions={[
                      { key: 'detail', label: '查看详情', icon: 'view', onClick: () => { setSelected(r); setDetailModal(true); } },
                      { key: 'approve', label: '审核通过', customIcon: <CheckCircle2 className="w-4 h-4" />, onClick: () => updateRequest(r.id, { status: 'approved' }), disabled: r.status !== 'pending' },
                      { key: 'reject', label: '拒绝申请', customIcon: <XCircle className="w-4 h-4" />, danger: true, onClick: () => updateRequest(r.id, { status: 'rejected' }), disabled: r.status !== 'pending' },
                    ]} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                      <div className="min-w-0"><p className="text-sm font-medium text-slate-800 truncate">{r.hospital}</p><p className="text-xs text-slate-500">{r.department}</p></div>
                    </div>
                    <div className="flex items-center gap-2">
                      <UserRound className="w-4 h-4 text-slate-400 shrink-0" />
                      <div><p className="text-sm font-medium text-slate-800">{r.patientName}<span className="text-xs text-slate-500 ml-2 font-normal">{r.patientGender === 'male' ? '男' : '女'} · {r.patientAge}岁</span></p><p className="text-xs text-slate-500">诊断：{r.diagnosis}</p></div>
                    </div>
                  </div>
                  <div className="space-y-3 p-4 rounded-xl bg-gradient-to-br from-primary-50/50 to-info-50/50 border border-primary-100/50">
                    <KVRow label="成分类型" value={r.componentTypeName} />
                    <div className="flex items-center justify-between"><span className="text-xs text-slate-500">血型</span><div className="flex gap-1"><span className="tag tag-primary text-xs">{getBloodTypeName(r.bloodType)}</span><span className="tag tag-slate text-xs">{getRhTypeName(r.rhType)}</span></div></div>
                    <div className="flex items-center justify-between"><span className="text-xs text-slate-500">用量</span><span className="text-lg font-bold text-primary-600">{r.units}<span className="text-sm font-normal text-slate-500 ml-1">U / {r.volume}ml</span></span></div>
                    <KVRow label="申请医生" value={r.requestDoctor} />
                  </div>
                </div>
                {r.crossMatch && (
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <p className="text-xs font-semibold text-slate-600 mb-2 flex items-center gap-1"><Activity className="w-3.5 h-3.5 text-primary-600" />交叉配血结果</p>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <MatchCell label="主侧配血" value={r.crossMatch.majorMatch === 'compatible' ? '相合' : '不相合'} ok={r.crossMatch.majorMatch === 'compatible'} />
                      <MatchCell label="次侧配血" value={r.crossMatch.minorMatch === 'compatible' ? '相合' : '不相合'} ok={r.crossMatch.minorMatch === 'compatible'} />
                      <div className="p-2 rounded-lg bg-slate-50"><p className="text-slate-500">配血者</p><p className="font-semibold mt-0.5 text-slate-700">{r.crossMatch.operator}</p></div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="card p-4 border-t border-slate-100">
        <Pagination current={page} total={filtered.length} pageSize={pageSize} onChange={setPage} />
      </div>

      <Modal open={applyModal} onClose={() => { setApplyModal(false); resetApplyForm(); }} title="新增用血申请" size="2xl" footer={<><button className="btn btn-secondary" onClick={() => { setApplyModal(false); resetApplyForm(); }}>取消</button><button className="btn btn-primary" onClick={handleSubmitRequest}>提交申请</button></>}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="申请医院 *"><select className="select" value={applyForm.hospital} onChange={(e) => setApplyForm({ ...applyForm, hospital: e.target.value })}>
            {['北京协和医院', '北京大学第一医院', '北京大学人民医院', '北京朝阳医院', '北京天坛医院'].map((h) => (<option key={h}>{h}</option>))}
          </select></Field>
          <Field label="申请科室 *"><select className="select" value={applyForm.department} onChange={(e) => setApplyForm({ ...applyForm, department: e.target.value })}>
            {['急诊科', 'ICU', '外科', '内科', '妇产科', '血液科', '肿瘤科'].map((d) => (<option key={d}>{d}</option>))}
          </select></Field>
          <Field label="患者姓名 *"><input className="input" placeholder="请输入患者姓名" value={applyForm.patientName} onChange={(e) => setApplyForm({ ...applyForm, patientName: e.target.value })} /></Field>
          <Field label="性别 / 年龄 *">
            <div className="flex gap-2">
              <select className="select flex-1" value={applyForm.patientGender} onChange={(e) => setApplyForm({ ...applyForm, patientGender: e.target.value as 'male' | 'female' })}>
                <option value="male">男</option><option value="female">女</option>
              </select>
              <input type="number" className="input flex-1" placeholder="年龄" value={applyForm.patientAge} onChange={(e) => setApplyForm({ ...applyForm, patientAge: Number(e.target.value) })} />
            </div>
          </Field>
          <Field label="临床诊断 *"><input className="input" placeholder="如：急性失血、消化道出血等" value={applyForm.diagnosis} onChange={(e) => setApplyForm({ ...applyForm, diagnosis: e.target.value })} /></Field>
          <Field label="紧急程度 *">
            <select className="select" value={applyForm.urgency} onChange={(e) => setApplyForm({ ...applyForm, urgency: e.target.value as Urgency })}>
              <option value="normal">普通</option>
              <option value="urgent">加急</option>
              <option value="emergency">紧急（抢救用）</option>
            </select>
          </Field>
          <Field label="ABO血型 *">
            <select className="select" value={applyForm.bloodType} onChange={(e) => setApplyForm({ ...applyForm, bloodType: e.target.value as BloodType })}>
              {(['A','B','O','AB'] as const).map((b) => (<option key={b} value={b}>{getBloodTypeName(b)}</option>))}
            </select>
          </Field>
          <Field label="Rh血型 *">
            <select className="select" value={applyForm.rhType} onChange={(e) => setApplyForm({ ...applyForm, rhType: e.target.value as RhType })}>
              <option value="positive">RhD 阳性(+)</option>
              <option value="negative">RhD 阴性(-)</option>
            </select>
          </Field>
          <Field label="血液成分 *">
            <select className="select" value={applyForm.componentType} onChange={(e) => setApplyForm({ ...applyForm, componentType: e.target.value as BloodComponentType })}>
              {(['RBC','FFP','PLT','CRY'] as const).map((t) => (<option key={t} value={t}>{getComponentTypeName(t)}</option>))}
            </select>
          </Field>
          <Field label="申请数量 *">
            <div className="flex gap-2">
              <input type="number" className="input flex-1" value={applyForm.units} min={1} onChange={(e) => setApplyForm({ ...applyForm, units: Number(e.target.value) })} />
              <span className="flex items-center text-sm text-slate-500">单位 (U)</span>
            </div>
          </Field>
          <Field label="申请医生"><input className="input" value={applyForm.requestDoctor} onChange={(e) => setApplyForm({ ...applyForm, requestDoctor: e.target.value })} /></Field>
          <Field label="联系电话"><input className="input" value={applyForm.requestPhone} onChange={(e) => setApplyForm({ ...applyForm, requestPhone: e.target.value })} /></Field>
        </div>
      </Modal>

      <Modal open={matchModal} onClose={() => setMatchModal(false)} title="交叉配血" size="xl" footer={<><button className="btn btn-secondary" onClick={() => setMatchModal(false)}>取消</button><button className="btn btn-success" onClick={handleSaveMatch}>配血相合，保存结果</button></>}>
        {selected && (
          <div className="space-y-5">
            <div className="p-4 rounded-xl bg-primary-50 border border-primary-200">
              <p className="text-sm font-medium text-primary-700">申请单号：{selected.requestNo}</p>
              <p className="text-sm text-primary-600 mt-1">患者：{selected.patientName} · {getBloodTypeName(selected.bloodType)} {getRhTypeName(selected.rhType)} · {selected.componentTypeName} {selected.units}U</p>
            </div>
            <div>
              <label className="form-label">主侧配血（受血者血清 + 供血者红细胞）</label>
              <div className="flex gap-2 mb-3">
                <MatchSelect name="major" okL="配血相合" badL="配血不相合" />
              </div>
              <label className="form-label mt-3">凝集程度</label>
              <select className="select"><option>-（无凝集）</option><option>1+（弱凝集）</option><option>2+（中凝集）</option></select>
            </div>
            <div>
              <label className="form-label">次侧配血</label>
              <div className="flex gap-2 mb-3"><MatchSelect name="minor" okL="配血相合" badL="配血不相合" /></div>
              <label className="form-label mt-3">凝集程度</label>
              <select className="select"><option>-（无凝集）</option></select>
            </div>
            <div>
              <label className="form-label">可匹配库存（推荐）</label>
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <table className="data-table">
                  <thead><tr><th className="w-8"><input type="checkbox" defaultChecked /></th><th>成分编号</th><th>类型</th><th>血型</th><th>Rh</th><th>剩余天数</th><th>库位</th></tr></thead>
                  <tbody>
                    {inventory.filter((i) => i.componentType === selected.componentType && i.bloodType === selected.bloodType && i.rhType === selected.rhType && i.status !== 'expired').slice(0, 4).map((i) => (
                      <tr key={i.id}>
                        <td><input type="checkbox" defaultChecked /></td>
                        <td className="font-mono text-xs text-primary-600 font-semibold">{i.componentNo}</td>
                        <td>{i.componentTypeName}</td>
                        <td>{getBloodTypeName(i.bloodType)}</td>
                        <td>{getRhTypeName(i.rhType)}</td>
                        <td className={cn('font-semibold', i.daysLeft <= 7 ? 'text-warning-600' : 'text-success-600')}>{i.daysLeft}天</td>
                        <td className="font-mono text-xs">{i.location}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <Field label="配血技师"><input className="input max-w-xs" defaultValue="刘技师" /></Field>
          </div>
        )}
      </Modal>

      <Modal open={issueModal} onClose={() => setIssueModal(false)} title="确认发血" size="2xl" footer={<><button className="btn btn-secondary" onClick={() => setIssueModal(false)}>取消</button><button className="btn btn-success" onClick={handleConfirmIssue}>确认发血</button></>}>
        {selected && (
          <div className="space-y-5">
            <div className="p-5 rounded-xl bg-gradient-to-r from-success-50 to-info-50 border border-success-200">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-success-600 flex items-center justify-center shrink-0 shadow-lg shadow-success-500/30"><Send className="w-6 h-6 text-white" /></div>
                <div><h4 className="text-lg font-bold text-slate-800">发血确认</h4><p className="text-sm text-slate-600 mt-0.5">请仔细核对以下信息，确认无误后完成发血</p></div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div><h5 className="text-sm font-semibold text-slate-700 mb-3">发往信息</h5>
                <div className="space-y-2 text-sm p-4 rounded-xl bg-white border border-slate-200">
                  <KVRow label="医院" value={selected.hospital} />
                  <KVRow label="科室" value={selected.department} />
                  <KVRow label="患者" value={`${selected.patientName} (${selected.patientGender === 'male' ? '男' : '女'} ${selected.patientAge}岁)`} />
                  <KVRow label="诊断" value={selected.diagnosis} />
                  <KVRow label="申请医生" value={selected.requestDoctor} />
                </div>
              </div>
              <div><h5 className="text-sm font-semibold text-slate-700 mb-3">血液信息</h5>
                <div className="space-y-2 text-sm p-4 rounded-xl bg-white border border-slate-200">
                  <KVRow label="申请单号" value={selected.requestNo} mono />
                  <KVRow label="血型" value={`${getBloodTypeName(selected.bloodType)} ${getRhTypeName(selected.rhType)}`} />
                  <KVRow label="成分类型" value={selected.componentTypeName} />
                  <KVRow label="发血数量" value={`${selected.units} U / ${selected.volume} ml`} />
                </div>
              </div>
            </div>

            <div>
              <h5 className="text-sm font-semibold text-slate-700 mb-3">血液明细核对</h5>
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <table className="data-table">
                  <thead><tr><th>成分编号</th><th>类型</th><th>血型</th><th>Rh</th><th>规格</th><th>有效期</th><th>库位</th></tr></thead>
                  <tbody>
                    {inventory.filter((i) => i.componentType === selected.componentType && i.bloodType === selected.bloodType && i.rhType === selected.rhType && i.status !== 'expired').slice(0, selected.units).map((i) => (
                      <tr key={i.id}>
                        <td className="font-mono text-xs font-semibold text-primary-600">{i.componentNo}</td>
                        <td>{i.componentTypeName}</td>
                        <td>{getBloodTypeName(i.bloodType)}</td>
                        <td>{getRhTypeName(i.rhType)}</td>
                        <td>{i.volume} ml</td>
                        <td>{i.expireDate}</td>
                        <td className="font-mono text-xs">{i.location}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="发血人 *"><select className="select" value={issueForm.operator} onChange={(e) => setIssueForm({ ...issueForm, operator: e.target.value })}>
                {['金发血员', '李发血员', '张发血员', '刘发血员'].map((n) => (<option key={n}>{n}</option>))}
              </select></Field>
              <Field label="收血人/取血人 *"><input className="input" placeholder="取血人签字" value={issueForm.receiver} onChange={(e) => setIssueForm({ ...issueForm, receiver: e.target.value })} /></Field>
            </div>

            <div className="p-4 rounded-xl bg-warning-50 border border-warning-200 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-warning-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-warning-800">发血核对须知</p>
                <p className="text-xs text-warning-700 mt-1">发血前须核对：血型、成分、效期、配血结果。发血后24小时内不可退回。</p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function StatCard({ icon: Icon, color, label, value, sub, valueClass }: any) {
  return (
    <div className={cn('stat-card card-hover', color)}>
      <div className="flex items-center justify-between">
        <div><p className="text-sm text-slate-500">{label}</p><p className={cn('mt-1 text-2xl font-bold text-slate-800', valueClass)}>{value}</p></div>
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
    <div className="flex items-center justify-between py-1.5 border-b border-slate-200/60 last:border-0">
      <span className="text-xs text-slate-500">{label}</span>
      <span className={cn('text-slate-800 font-medium text-right', mono && 'font-mono')}>{value}</span>
    </div>
  );
}

function MatchCell({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (<div className="p-2 rounded-lg bg-slate-50"><p className="text-slate-500">{label}</p><p className={cn('font-semibold mt-0.5', ok ? 'text-success-600' : 'text-red-600')}>{value}</p></div>);
}

function MatchSelect({ name, okL, badL }: { name: string; okL: string; badL: string }) {
  return (
    <>
      <label className="flex-1 p-3 rounded-xl border-2 cursor-pointer text-center transition-all border-success-200 bg-success-50 text-success-700 hover:border-success-400">
        <input type="radio" name={name} defaultChecked className="sr-only" />
        <p className="text-sm font-semibold">{okL}</p>
      </label>
      <label className="flex-1 p-3 rounded-xl border-2 cursor-pointer text-center transition-all border-red-200 bg-red-50 text-red-700 hover:border-red-400">
        <input type="radio" name={name} className="sr-only" />
        <p className="text-sm font-semibold">{badL}</p>
      </label>
    </>
  );
}
