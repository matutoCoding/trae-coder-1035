import type { BloodTest } from '@/types';
import { collections } from './collections';
import { formatDateTime, addDays } from '@/utils';

const testers = ['陈检验师', '李检验师', '王检验师', '赵检验师', '刘检验师', '周检验师'];

function generateTest(index: number): BloodTest {
  const colIndex = index % collections.length;
  const collection = collections[colIndex];
  const isRecheck = Math.random() > 0.88;
  const altUnqualified = Math.random() > 0.9;
  const hbsagPositive = Math.random() > 0.97;
  const hcvPositive = Math.random() > 0.98;
  const hivPositive = Math.random() > 0.99;
  const tpPositive = Math.random() > 0.98;

  const anyUnqualified = altUnqualified || hbsagPositive || hcvPositive || hivPositive || tpPositive;
  const isPending = Math.random() > 0.85;
  const needRecheck = anyUnqualified && Math.random() > 0.5;

  let result: BloodTest['result'];
  if (isPending) {
    result = 'pending';
  } else if (isRecheck) {
    result = anyUnqualified ? 'unqualified' : 'qualified';
  } else if (needRecheck) {
    result = 'recheck';
  } else if (anyUnqualified) {
    result = 'unqualified';
  } else {
    result = 'qualified';
  }

  const colDate = new Date(collection.collectionTime);
  colDate.setHours(colDate.getHours() + 2 + Math.floor(Math.random() * 4));

  return {
    id: `test_${index}`,
    testBatchNo: `PC${2026}${String(Math.floor(Math.random() * 12) + 1).padStart(2, '0')}${String(Math.floor(Math.random() * 100)).padStart(2, '0')}${String(Math.floor(Math.random() * 100)).padStart(2, '0')}`,
    collectionId: collection.id,
    bloodBagNo: collection.bloodBagNo,
    donorName: collection.donorName,
    bloodType: collection.screeningBloodType || 'A',
    testTime: formatDateTime(colDate),
    tester: testers[Math.floor(Math.random() * testers.length)],
    alt: altUnqualified
      ? Math.floor(Math.random() * 60) + 45
      : Math.floor(Math.random() * 25) + 10,
    hbsag: hbsagPositive ? 'positive' : 'negative',
    hcv: hcvPositive ? 'positive' : 'negative',
    hiv: hivPositive ? 'positive' : 'negative',
    tp: tpPositive ? 'positive' : 'negative',
    isRecheck,
    recheckOf: isRecheck ? `test_${Math.max(1, index - 5)}` : undefined,
    result,
  };
}

export const tests: BloodTest[] = Array.from({ length: 120 }, (_, i) => generateTest(i + 1));

export default tests;
