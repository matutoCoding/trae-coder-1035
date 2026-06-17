import { useAppStore } from '@/store';
import {
  Users,
  Droplets,
  Package,
  HeartHandshake,
  TrendingUp,
  AlertTriangle,
  Clock,
  ArrowUpRight,
  Calendar,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
  CellProps,
} from 'recharts';
import { cn, formatDateTime, getBloodTypeName, getComponentTypeName } from '@/utils';

const BLOOD_COLORS = {
  A: '#C8102E',
  B: '#D97706',
  O: '#059669',
  AB: '#2563EB',
};

export default function Dashboard() {
  const {
    donors,
    collections,
    inventory,
    requests,
    issues,
    monthlyStats,
    discards,
  } = useAppStore();

  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const todayCollections = collections.filter((c) =>
    c.collectionTime.startsWith(todayStr.slice(0, 10))
  );
  const todayIssues = issues.filter((i) =>
    i.issueTime.startsWith(todayStr.slice(0, 10))
  );

  const totalVolume = collections.reduce((sum, c) => sum + c.volume, 0);
  const totalIssueVolume = issues.reduce((sum, i) => sum + i.totalVolume, 0);

  const bloodTypeDist = (['A', 'B', 'O', 'AB'] as const).map((bt) => ({
    name: getBloodTypeName(bt),
    value: inventory.filter((i) => i.bloodType === bt).length,
    fill: BLOOD_COLORS[bt],
  }));

  const componentTypeDist = (['RBC', 'FFP', 'PLT', 'CRY'] as const).map((ct) => ({
    name: getComponentTypeName(ct),
    value: inventory.filter((i) => i.componentType === ct).length,
  }));

  const expiringSoon = inventory
    .filter((i) => i.status !== 'normal' && i.status !== 'expired')
    .sort((a, b) => a.daysLeft - b.daysLeft)
    .slice(0, 5);

  const latestCollections = [...collections]
    .sort(
      (a, b) =>
        new Date(b.collectionTime).getTime() - new Date(a.collectionTime).getTime()
    )
    .slice(0, 5);

  const pendingRequests = requests
    .filter((r) => r.status === 'pending' || r.status === 'approved')
    .slice(0, 5);

  const stats = [
    {
      label: '今日采血',
      value: todayCollections.length,
      sub: `总 ${todayCollections.reduce((s, c) => s + c.volume, 0)} ml`,
      icon: Droplets,
      colorClass: 'stat-card-primary',
      trend: '+12%',
      trendUp: true,
    },
    {
      label: '今日发血',
      value: todayIssues.length,
      sub: `总 ${todayIssues.reduce((s, i) => s + i.totalVolume, 0)} ml`,
      icon: HeartHandshake,
      colorClass: 'stat-card-success',
      trend: '+8%',
      trendUp: true,
    },
    {
      label: '在库库存',
      value: inventory.length,
      sub: totalIssueVolume > totalVolume ? '库存充足' : '库存偏低',
      icon: Package,
      colorClass: 'stat-card-warning',
      trend: inventory.filter((i) => i.status === 'expired').length + ' 过期',
      trendUp: false,
    },
    {
      label: '累计献血者',
      value: donors.length,
      sub: `本月新增 ${donors.filter((d) => d.createTime.startsWith('2026-0' + (today.getMonth() + 1))).length} 人`,
      icon: Users,
      colorClass: 'stat-card-info',
      trend: '+156',
      trendUp: true,
    },
  ];

  const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    const RADIAN = Math.PI / 180;
    const radius = Number(innerRadius) + (Number(outerRadius) - Number(innerRadius)) * 0.5;
    const x = Number(cx) + radius * Math.cos(-Number(midAngle) * RADIAN);
    const y = Number(cy) + radius * Math.sin(-Number(midAngle) * RADIAN);
    return (
      <text
        x={x}
        y={y}
        fill="white"
        textAnchor="middle"
        dominantBaseline="central"
        className="text-xs font-semibold"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">业务概览</h1>
          <p className="mt-1 text-sm text-slate-500 flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            {formatDateTime(new Date())} · 欢迎使用血站采供血管理系统
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div key={idx} className={`stat-card ${stat.colorClass} card-hover`}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-sm text-slate-500">{stat.label}</p>
                  <p className="mt-2 text-3xl font-bold text-slate-800 tracking-tight">
                    {stat.value.toLocaleString()}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">{stat.sub}</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <div className="p-2.5 rounded-lg bg-primary-50 text-primary-600">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span
                    className={cn(
                      'inline-flex items-center gap-0.5 text-xs font-medium',
                      stat.trendUp ? 'text-success-600' : 'text-warning-600'
                    )}
                  >
                    {stat.trendUp ? (
                      <ArrowUpRight className="w-3 h-3" />
                    ) : (
                      <AlertTriangle className="w-3 h-3" />
                    )}
                    {stat.trend}
                  </span>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs">
                <TrendingUp className="w-3.5 h-3.5 text-success-600" />
                <span className="text-slate-500">
                  较昨日{' '}
                  <span className="text-slate-600 font-medium">稳步增长</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-semibold text-slate-800">
              采供血趋势
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              近6个月采血量与发血量对比（单位：ml）
            </p>
          </div>
        </div>
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={monthlyStats} margin={{ top: 5, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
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
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <Line
                type="monotone"
                dataKey="collectionVolume"
                name="采血量"
                stroke="#C8102E"
                strokeWidth={2.5}
                dot={{ fill: '#C8102E', r: 4 }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="issueVolume"
                name="发血量"
                stroke="#059669"
                strokeWidth={2.5}
                dot={{ fill: '#059669', r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <div className="mb-5">
            <h3 className="text-base font-semibold text-slate-800">
              血型库存分布
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">当前在库各血型占比</p>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={bloodTypeDist}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={renderCustomLabel as any}
                outerRadius={95}
                innerRadius={55}
                paddingAngle={3}
                dataKey="value"
              >
                {bloodTypeDist.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {bloodTypeDist.map((item) => (
              <div key={item.name} className="flex items-center gap-2 text-xs">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: item.fill }}
                />
                <span className="text-slate-600">{item.name}</span>
                <span className="font-semibold text-slate-800 ml-auto">
                  {item.value}U
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        <div className="card p-5">
          <div className="mb-5">
            <h3 className="text-base font-semibold text-slate-800">
              各成分库存统计
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">各类成分血在库数量</p>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={componentTypeDist} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
              <XAxis type="number" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} width={90} />
              <Tooltip cursor={{ fill: '#f1f5f9' }} />
              <Bar dataKey="value" name="数量" radius={[0, 6, 6, 0]} barSize={28}>
                {componentTypeDist.map((_, idx) => (
                  <Cell key={idx} fill={['#C8102E', '#059669', '#2563EB', '#D97706'][idx]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-semibold text-slate-800">近期采血记录</h3>
              <p className="text-xs text-slate-500 mt-0.5">最新采血登记</p>
            </div>
          </div>
          <div className="space-y-3">
            {latestCollections.map((col) => (
              <div key={col.id} className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors">
                <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center shrink-0">
                  <Droplets className="w-5 h-5 text-primary-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">
                    {col.donorName}
                  </p>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {col.collectionTime.slice(5, 16)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="tag tag-primary">{col.volume}ml</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-semibold text-slate-800">效期预警</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {expiringSoon.length} 份即将到期
              </p>
            </div>
            <span className="tag tag-warning">需关注</span>
          </div>
          {expiringSoon.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm">
              暂无即将到期血液
            </div>
          ) : (
              <div className="space-y-3">
                {expiringSoon.map((item) => (
                  <div
                    key={item.id} className="flex items-center gap-3 p-3 rounded-lg border border-warning-100 bg-warning-50/50">
                    <div className={cn(
                      'w-10 h-10 rounded-lg flex items-center justify-center shrink-0',
                      item.daysLeft <= 3 ? 'bg-red-100 text-red-600' : 'bg-warning-100 text-warning-600'
                    )}>
                      <Clock className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">
                        {item.componentTypeName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {getBloodTypeName(item.bloodType)} · {item.componentNo.slice(0, 12)}...
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className={cn(
                        'text-sm font-bold',
                        item.daysLeft <= 3 ? 'text-red-600' : 'text-warning-600'
                      )}>
                        {item.daysLeft <= 0 ? '已过期' : `${item.daysLeft}天`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>待处理申请</span>
              <span className="font-semibold text-slate-700">{pendingRequests.length} 单</span>
            </div>
            <div className="mt-3 space-y-2">
              {pendingRequests.slice(0, 3).map((req) => (
                <div key={req.id} className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 truncate max-w-[70%">{req.hospital}</span>
                  <span className={cn(
                    'tag shrink-0',
                    req.urgency === 'emergency' ? 'tag-danger' :
                    req.urgency === 'urgent' ? 'tag-warning' : 'tag-info'
                  )}>
                    {req.urgency === 'emergency' ? '紧急' :
                    req.urgency === 'urgent' ? '加急' : '普通'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
