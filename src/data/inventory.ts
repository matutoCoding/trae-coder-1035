import type { InventoryBatch, InventoryStatus } from '@/types';
import { components } from './components';
import { getComponentTypeName, daysFromNow, formatDate } from '@/utils';

const rackLocations = [
  'A-01-01', 'A-01-02', 'A-01-03', 'A-01-04',
  'A-02-01', 'A-02-02', 'A-02-03', 'A-02-04',
  'B-01-01', 'B-01-02', 'B-01-03', 'B-01-04',
  'B-02-01', 'B-02-02', 'B-02-03', 'B-02-04',
  'C-01-01', 'C-01-02', 'C-01-03', 'C-01-04',
];

function generateInventory(comp: typeof components[0], index: number): InventoryBatch | null {
  if (comp.status === 'issued' || comp.status === 'discarded' || comp.status === 'transferred') {
    return null;
  }

  const daysLeft = daysFromNow(comp.expireDate);
  let status: InventoryStatus = 'normal';
  if (daysLeft <= 0) status = 'expired';
  else if (comp.componentType === 'PLT' && daysLeft <= 2) status = 'warning';
  else if (comp.componentType === 'RBC' && daysLeft <= 7) status = 'warning';
  else if (daysLeft <= 14) status = 'warning';

  return {
    id: `inv_${index}`,
    componentId: comp.id,
    componentNo: comp.componentNo,
    componentType: comp.componentType,
    componentTypeName: getComponentTypeName(comp.componentType),
    bloodType: comp.bloodType,
    rhType: comp.rhType,
    volume: comp.volume,
    stockTime: comp.separationTime.split(' ')[0],
    expireDate: comp.expireDate,
    daysLeft,
    location: rackLocations[index % rackLocations.length],
    status,
    donorName: comp.donorName,
  };
}

export const inventory: InventoryBatch[] = components
  .map((comp, i) => generateInventory(comp, i + 1))
  .filter((item): item is InventoryBatch => item !== null);

export default inventory;
