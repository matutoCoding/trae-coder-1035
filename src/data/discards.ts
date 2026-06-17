import type { DiscardRecord, MonthlyStats } from '@/types';
import { components } from './components';
import { getDiscardTypeName, getComponentTypeName, formatDateTime, addDays } from '@/utils';

const bloodTypes = ['A', 'B', 'O', 'AB'] as const;
const discardReasons: Record<string, string[]> = {
  expired: ['超过有效期自动报废', '库存时间过长，接近效期'],
  quality: ['溶血现象', '脂血严重', '纤维蛋白析出', '颜色异常'],
  abnormal: ['血袋破损渗漏', '冷链异常', '标签错误', '污染可疑'],
  other: ['检测初筛阳性', '献血者召回', '临床退回'],
};

const applicants = ['库管员王', '库管员李', '库管员张'];
const approvers = ['质量科刘主任', '质量科陈主任'];

function generateDiscard(index: number): DiscardRecord {
  const discardTypeRand = Math.random();
  const discardType = discardTypeRand > 0.55 ? 'expired'
                      : discardTypeRand > 0.3 ? 'quality'
                      : discardTypeRand > 0.1 ? 'abnormal'
                      : 'other';
  const reasons = discardReasons[discardType];
  const reason = reasons[Math.floor(Math.random() * reasons.length)];

  const compIndex = index % components.length;
  const comp = components[compIndex];

  const daysAgo = Math.floor(Math.random() * 60);
  const applyDate = new Date();
  applyDate.setDate(applyDate.getDate() - daysAgo);
  applyDate.setHours(9 + Math.floor(Math.random() * 8), Math.floor(Math.random() * 60));

  const statusRand = Math.random();
  const status: DiscardRecord['status'] = daysAgo < 1 && statusRand > 0.5 ? 'pending'
                                         : statusRand > 0.1 ? 'approved'
                                         : 'rejected';

  return {
    id: `disc_${index}`,
    discardNo: `BF202${6}${String(applyDate.getMonth() + 1).padStart(2, '0')}${String(applyDate.getDate()).padStart(2, '0')}${String(1000 + index).padStart(4, '0')}`,
    componentId: comp?.id || `comp_disc_${index}`,
    componentNo: comp?.componentNo || `${comp?.componentType || 'RBC'}202${6}${String(Math.floor(Math.random() * 12) + 1).padStart(2, '0')}${String(50000 + index).padStart(5, '0')}`,
    componentType: comp?.componentType || ['RBC', 'FFP', 'PLT', 'CRY'][index % 4] as any,
    componentTypeName: comp?.componentTypeName || getComponentTypeName(comp?.componentType || 'RBC'),
    bloodType: comp?.bloodType || bloodTypes[index % 4],
    rhType: comp?.rhType || 'positive',
    volume: comp?.volume || 200,
    discardType: discardType as any,
    discardTypeName: getDiscardTypeName(discardType),
    reason,
    applicant: applicants[Math.floor(Math.random() * applicants.length)],
    applyTime: formatDateTime(applyDate),
    approver: status !== 'pending' ? approvers[Math.floor(Math.random() * approvers.length)] : undefined,
    approvalTime: status !== 'pending' ? formatDateTime(new Date(applyDate.getTime() + 3600000 * (2 + Math.random() * 24))) : undefined,
    status,
    approvalComment: status === 'approved' ? '同意报废，请按规定处理' : status === 'rejected' ? '请核实报废原因，补充材料' : undefined,
  };
}

export const discards: DiscardRecord[] = Array.from({ length: 40 }, (_, i) => generateDiscard(i + 1));

export const monthlyStats: MonthlyStats[] = [
  { month: '2026-01', collectionCount: 428, collectionVolume: 168200, issueCount: 386, issueVolume: 152400, discardCount: 18, discardVolume: 7200, inventoryCount: 512 },
  { month: '2026-02', collectionCount: 356, collectionVolume: 139600, issueCount: 402, issueVolume: 158800, discardCount: 22, discardVolume: 8600, inventoryCount: 456 },
  { month: '2026-03', collectionCount: 486, collectionVolume: 190800, issueCount: 445, issueVolume: 176200, discardCount: 15, discardVolume: 5800, inventoryCount: 498 },
  { month: '2026-04', collectionCount: 512, collectionVolume: 201200, issueCount: 478, issueVolume: 188600, discardCount: 20, discardVolume: 7800, inventoryCount: 536 },
  { month: '2026-05', collectionCount: 498, collectionVolume: 195600, issueCount: 462, issueVolume: 182400, discardCount: 16, discardVolume: 6200, inventoryCount: 562 },
  { month: '2026-06', collectionCount: 524, collectionVolume: 206400, issueCount: 488, issueVolume: 192800, discardCount: 19, discardVolume: 7400, inventoryCount: 586 },
];

export default discards;
