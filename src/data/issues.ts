import type { BloodIssue } from '@/types';
import { requests } from './requests';
import { components } from './components';
import { getComponentTypeName, formatDateTime } from '@/utils';

const receivers = ['王师傅', '李师傅', '张师傅', '刘师傅', '陈师傅'];
const operators = ['金发血员', '李发血员', '张发血员', '刘发血员'];

function generateIssue(index: number): BloodIssue | null {
  const reqIndex = index % requests.length;
  const request = requests[reqIndex];
  if (request.status !== 'issued') return null;

  const issueDate = new Date(request.requestTime);
  issueDate.setHours(issueDate.getHours() + 2 + Math.floor(Math.random() * 5));

  const compatibleComponents = components.filter(
    (c) =>
      c.status === 'issued' &&
      c.bloodType === request.bloodType &&
      c.componentType === request.componentType
  );

  const pickedComponents = compatibleComponents.slice(0, Math.min(request.units, compatibleComponents.length, 3));

  if (pickedComponents.length === 0) {
    const fakeComponents = Array.from({ length: Math.min(request.units, 3) }, (_, i) => ({
      componentId: `fake_${index}_${i}`,
      componentNo: `${request.componentType}202${6}${String(30000 + index * 10 + i).padStart(5, '0')}`,
      componentType: request.componentType,
      componentTypeName: getComponentTypeName(request.componentType),
      bloodType: request.bloodType,
      volume: request.componentType === 'CRY' ? 20 : 200,
    }));

    const totalVolume = fakeComponents.reduce((sum, c) => sum + c.volume, 0);
    return {
      id: `issue_${index}`,
      issueNo: `FX202${6}${String(issueDate.getMonth() + 1).padStart(2, '0')}${String(issueDate.getDate()).padStart(2, '0')}${String(1000 + index).padStart(4, '0')}`,
      requestId: request.id,
      requestNo: request.requestNo,
      hospital: request.hospital,
      patientName: request.patientName,
      issueTime: formatDateTime(issueDate),
      operator: operators[Math.floor(Math.random() * operators.length)],
      receiver: receivers[Math.floor(Math.random() * receivers.length)],
      components: fakeComponents,
      totalVolume,
      totalUnits: fakeComponents.length,
    };
  }

  const totalVolume = pickedComponents.reduce((sum, c) => sum + c.volume, 0);

  return {
    id: `issue_${index}`,
    issueNo: `FX202${6}${String(issueDate.getMonth() + 1).padStart(2, '0')}${String(issueDate.getDate()).padStart(2, '0')}${String(1000 + index).padStart(4, '0')}`,
    requestId: request.id,
    requestNo: request.requestNo,
    hospital: request.hospital,
    patientName: request.patientName,
    issueTime: formatDateTime(issueDate),
    operator: operators[Math.floor(Math.random() * operators.length)],
    receiver: receivers[Math.floor(Math.random() * receivers.length)],
    components: pickedComponents.map((c) => ({
      componentId: c.id,
      componentNo: c.componentNo,
      componentType: c.componentType,
      componentTypeName: getComponentTypeName(c.componentType),
      bloodType: c.bloodType,
      volume: c.volume,
    })),
    totalVolume,
    totalUnits: pickedComponents.length,
  };
}

export const issues: BloodIssue[] = Array.from({ length: 50 }, (_, i) => generateIssue(i + 1))
  .filter((item): item is BloodIssue => item !== null);

export default issues;
