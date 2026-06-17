import type { BloodComponent } from '@/types';
import { collections } from './collections';
import { getComponentTypeName, formatDateTime, addDays } from '@/utils';

const componentTypes: Array<{ type: BloodComponent['componentType']; life: number }> = [
  { type: 'RBC', life: 35 },
  { type: 'FFP', life: 365 },
  { type: 'PLT', life: 5 },
  { type: 'CRY', life: 365 },
];

const operators = ['王制备员', '李制备员', '张制备员', '刘制备员', '陈制备员'];
const locations = ['冷藏库A区', '冷藏库B区', '低温库A区', '低温库B区', '血小板振荡箱', '速冻库'];

function generateComponents(index: number): BloodComponent[] {
  const colIndex = index % collections.length;
  const collection = collections[colIndex];
  if (collection.status !== 'qualified' && collection.status !== 'separating') {
    return [];
  }

  const colDate = new Date(collection.collectionTime);
  const sepDate = new Date(colDate);
  sepDate.setHours(sepDate.getHours() + 4 + Math.floor(Math.random() * 6));

  const result: BloodComponent[] = [];
  const typesToGenerate = collection.volume >= 400
    ? [componentTypes[0], componentTypes[1], Math.random() > 0.7 ? componentTypes[3] : null].filter(Boolean)
    : collection.volume >= 300
    ? [componentTypes[0], componentTypes[1]]
    : [componentTypes[0]];

  typesToGenerate.forEach((ct, i) => {
    if (!ct) return;
    const compDate = new Date(sepDate);
    compDate.setMinutes(compDate.getMinutes() + i * 15);
    result.push({
      id: `comp_${index}_${i}`,
      componentNo: `${ct.type}202${6}${String(Math.floor(Math.random() * 12) + 1).padStart(2, '0')}${String(10000 + index * 10 + i).padStart(5, '0')}`,
      sourceCollectionId: collection.id,
      sourceBagNo: collection.bloodBagNo,
      componentType: ct.type,
      componentTypeName: getComponentTypeName(ct.type),
      volume: ct.type === 'RBC' ? (collection.volume >= 400 ? 2 : 1) * 200 :
              ct.type === 'FFP' ? (collection.volume >= 400 ? 400 : 200) :
              ct.type === 'PLT' ? 200 :
              20,
      bloodType: collection.screeningBloodType || 'A',
      rhType: collection.rhType || 'positive',
      separationTime: formatDateTime(compDate),
      operator: operators[Math.floor(Math.random() * operators.length)],
      expireDate: addDays(compDate, ct.life),
      storageLocation: ct.type === 'PLT' ? locations[4] : ct.type === 'FFP' || ct.type === 'CRY' ? locations[2 + Math.floor(Math.random() * 2)] : locations[Math.floor(Math.random() * 2)],
      status: ct.type === 'PLT'
        ? (Math.random() > 0.7 ? 'issued' : 'in_stock')
        : Math.random() > 0.85 ? 'issued' : Math.random() > 0.08 ? 'in_stock' : Math.random() > 0.5 ? 'discarded' : 'reserved',
      donorName: collection.donorName,
    });
  });

  if (Math.random() > 0.7) {
    const pltDate = new Date(sepDate);
    pltDate.setHours(pltDate.getHours() + 1);
    result.push({
      id: `comp_${index}_plt`,
      componentNo: `PLT202${6}${String(Math.floor(Math.random() * 12) + 1).padStart(2, '0')}${String(20000 + index).padStart(5, '0')}`,
      sourceCollectionId: collection.id,
      sourceBagNo: collection.bloodBagNo,
      componentType: 'PLT',
      componentTypeName: getComponentTypeName('PLT'),
      volume: 200,
      bloodType: collection.screeningBloodType || 'A',
      rhType: collection.rhType || 'positive',
      separationTime: formatDateTime(pltDate),
      operator: operators[Math.floor(Math.random() * operators.length)],
      expireDate: addDays(pltDate, 5),
      storageLocation: locations[4],
      status: Math.random() > 0.4 ? 'issued' : 'in_stock',
      donorName: collection.donorName,
    });
  }

  return result;
}

export const components: BloodComponent[] = Array.from({ length: 100 }, (_, i) => generateComponents(i + 1)).flat();

export default components;
