import type { BloodRequest } from '@/types';
import { getComponentTypeName, formatDateTime, addDays } from '@/utils';

const hospitals = [
  '北京协和医院',
  '北京大学第一医院',
  '北京大学人民医院',
  '北京朝阳医院',
  '北京天坛医院',
  '北京安贞医院',
  '北京同仁医院',
  '北京友谊医院',
];
const departments = ['急诊科', 'ICU', '外科', '内科', '妇产科', '血液科', '肿瘤科', '手术室', '心内科'];
const diagnoses = [
  '急性失血',
  '消化道出血',
  '宫外孕破裂',
  '重度贫血',
  '白血病化疗',
  '手术备血',
  '创伤性失血',
  '凝血功能障碍',
  '产后出血',
  '骨髓增生异常综合征',
];
const patientFirstNames = ['王', '李', '张', '刘', '陈', '杨', '赵', '黄', '周', '吴', '徐', '孙', '马', '朱'];
const patientLastNames = ['明', '华', '强', '芳', '国', '建军', '丽', '伟', '敏', '静', '磊', '洋'];
const doctors = ['王医生', '李医生', '张医生', '刘主任', '陈主任', '赵医生'];
const bloodTypes = ['A', 'B', 'O', 'AB'] as const;

function generateRequest(index: number): BloodRequest {
  const firstName = patientFirstNames[Math.floor(Math.random() * patientFirstNames.length)];
  const lastName = patientLastNames[Math.floor(Math.random() * patientLastNames.length)];
  const patientName = firstName + lastName;
  const patientGender = Math.random() > 0.45 ? 'male' : 'female';
  const patientAge = Math.floor(Math.random() * 75) + 16;
  const bloodType = bloodTypes[Math.floor(Math.random() * bloodTypes.length)];
  const rhType = Math.random() > 0.04 ? 'positive' : 'negative';
  const compTypeRand = Math.random();
  const componentType = compTypeRand > 0.5 ? 'RBC' : compTypeRand > 0.25 ? 'FFP' : compTypeRand > 0.1 ? 'PLT' : 'CRY';
  const units = componentType === 'CRY' ? Math.floor(Math.random() * 8) + 4
              : componentType === 'PLT' ? Math.floor(Math.random() * 3) + 1
              : Math.floor(Math.random() * 6) + 1;
  const volume = componentType === 'RBC' ? units * 200
               : componentType === 'FFP' ? units * 200
               : componentType === 'PLT' ? units * 200
               : units * 20;
  const urgencyRand = Math.random();
  const urgency = urgencyRand > 0.85 ? 'emergency' : urgencyRand > 0.6 ? 'urgent' : 'normal';
  const daysAgo = Math.floor(Math.random() * 30);
  const requestDate = new Date();
  requestDate.setDate(requestDate.getDate() - daysAgo);
  requestDate.setHours(8 + Math.floor(Math.random() * 12), Math.floor(Math.random() * 60));

  const statusRand = Math.random();
  const status: BloodRequest['status'] = daysAgo === 0
    ? (statusRand > 0.6 ? 'pending' : statusRand > 0.3 ? 'approved' : 'matching')
    : daysAgo < 2
    ? (statusRand > 0.5 ? 'matching' : statusRand > 0.25 ? 'matched' : 'issued')
    : (statusRand > 0.9 ? 'rejected' : 'issued');

  const crossMatch = (status === 'matched' || status === 'issued') ? {
    majorMatch: Math.random() > 0.03 ? 'compatible' as const : 'incompatible' as const,
    minorMatch: Math.random() > 0.05 ? 'compatible' as const : 'incompatible' as const,
    result: '主次侧配血相合，可发血',
    operator: doctors[Math.floor(Math.random() * doctors.length)],
    matchTime: formatDateTime(new Date(requestDate.getTime() + 3600000 * (1 + Math.random() * 3))),
  } : status === 'matching' ? {
    majorMatch: 'pending' as const,
    minorMatch: 'pending' as const,
    result: '',
    operator: '',
    matchTime: '',
  } : undefined;

  return {
    id: `req_${index}`,
    requestNo: `SQ202${6}${String(requestDate.getMonth() + 1).padStart(2, '0')}${String(requestDate.getDate()).padStart(2, '0')}${String(1000 + index).padStart(4, '0')}`,
    hospital: hospitals[Math.floor(Math.random() * hospitals.length)],
    department: departments[Math.floor(Math.random() * departments.length)],
    patientName,
    patientGender,
    patientAge,
    diagnosis: diagnoses[Math.floor(Math.random() * diagnoses.length)],
    bloodType,
    rhType,
    componentType,
    componentTypeName: getComponentTypeName(componentType),
    volume,
    units,
    urgency,
    requestTime: formatDateTime(requestDate),
    requestDoctor: doctors[Math.floor(Math.random() * doctors.length)],
    requestPhone: `13${Math.floor(Math.random() * 9) + 5}${String(Math.floor(Math.random() * 100000000)).padStart(8, '0')}`,
    status,
    crossMatch,
  };
}

export const requests: BloodRequest[] = Array.from({ length: 60 }, (_, i) => generateRequest(i + 1));

export default requests;
