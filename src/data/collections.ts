import type { BloodCollection } from '@/types';
import { donors } from './donors';
import { formatDateTime, addDays } from '@/utils';

const collectionSites = ['中心血站采血大厅', '流动采血车1号', '流动采血车2号', '大学城献血屋', '市民广场献血点', '火车站献血屋'];
const nurses = ['王护士', '李护士', '张护士', '刘护士', '陈护士', '赵护士', '孙护士', '周护士'];
const reactions = ['', '', '', '', '', '', '轻度头晕', '轻微恶心', '静脉穿刺点血肿', '血管迷走神经反应'];
const statuses: BloodCollection['status'][] = ['collected', 'testing', 'separating', 'qualified', 'qualified', 'qualified', 'qualified', 'unqualified'];

function generateCollection(index: number): BloodCollection {
  const donorIndex = index % donors.length;
  const donor = donors[donorIndex];
  const daysAgo = Math.floor(Math.random() * 60);
  const hoursAgo = Math.floor(Math.random() * 12);
  const collectionDate = new Date();
  collectionDate.setDate(collectionDate.getDate() - daysAgo);
  collectionDate.setHours(8 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 60));
  const volume: 200 | 300 | 400 = (Math.random() > 0.6 ? 400 : Math.random() > 0.5 ? 300 : 200);
  const status = daysAgo < 1 ? statuses[Math.floor(Math.random() * 3)] : daysAgo < 3 ? statuses[Math.floor(Math.random() * 4)] : statuses[Math.floor(Math.random() * statuses.length)];
  const reaction = reactions[Math.floor(Math.random() * reactions.length)];

  return {
    id: `col_${index}`,
    collectionNo: `CX202${6}${String(Math.floor((new Date().getMonth() + 1) * 100 + new Date().getDate() - daysAgo)).padStart(4, '0')}${String(1000 + index).padStart(4, '0')}`,
    donorId: donor.id,
    donorName: donor.name,
    donorNo: donor.donorNo,
    donorGender: donor.gender,
    donorAge: donor.age,
    collectionTime: formatDateTime(collectionDate),
    volume,
    collectionSite: collectionSites[Math.floor(Math.random() * collectionSites.length)],
    nurseName: nurses[Math.floor(Math.random() * nurses.length)],
    bloodBagNo: `BD202${6}${String(Math.floor(Math.random() * 12) + 1).padStart(2, '0')}${String(Math.floor(Math.random() * 9000000) + 1000000)}`,
    screeningBloodType: donor.bloodType,
    rhType: donor.rhType,
    reaction: reaction || undefined,
    status,
  };
}

export const collections: BloodCollection[] = Array.from({ length: 120 }, (_, i) => generateCollection(i + 1));

export default collections;
