import type { Donor } from '@/types';
import { formatDate, addDays } from '@/utils';

const firstNames = ['张', '李', '王', '刘', '陈', '杨', '赵', '黄', '周', '吴', '徐', '孙', '马', '朱', '胡', '林', '郭', '何', '高', '罗'];
const lastNames = ['伟', '芳', '娜', '敏', '静', '丽', '强', '磊', '洋', '艳', '勇', '军', '杰', '娟', '涛', '明', '超', '秀英', '霞', '平'];
const bloodTypes: ('A' | 'B' | 'O' | 'AB')[] = ['A', 'B', 'O', 'AB'];
const cities = ['北京市朝阳区', '北京市海淀区', '北京市西城区', '北京市东城区', '北京市丰台区', '北京市通州区', '北京市顺义区', '上海市浦东新区', '上海市黄浦区', '广州市天河区'];

function generateDonor(index: number): Donor {
  const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
  const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
  const name = firstName + lastName;
  const gender = Math.random() > 0.4 ? 'male' : 'female';
  const birthYear = 1975 + Math.floor(Math.random() * 35);
  const birthMonth = Math.floor(Math.random() * 12) + 1;
  const birthDay = Math.floor(Math.random() * 28) + 1;
  const birthDate = `${birthYear}-${String(birthMonth).padStart(2, '0')}-${String(birthDay).padStart(2, '0')}`;
  const age = 2026 - birthYear;
  const bloodType = bloodTypes[Math.floor(Math.random() * bloodTypes.length)];
  const rhType = Math.random() > 0.05 ? 'positive' : 'negative';
  const donorType = Math.random() > 0.4 ? 'repeat' : 'first';
  const donationCount = donorType === 'repeat' ? Math.floor(Math.random() * 10) + 1 : 0;
  const totalVolume = donationCount * (Math.random() > 0.5 ? 400 : 200);
  const idCardStart = 110100 + Math.floor(Math.random() * 100);
  const idCard = `${idCardStart}${birthYear}${String(birthMonth).padStart(2, '0')}${String(birthDay).padStart(2, '0')}${String(Math.floor(Math.random() * 9000) + 1000)}`;
  const phone = `13${Math.floor(Math.random() * 9) + 5}${String(Math.floor(Math.random() * 100000000)).padStart(8, '0')}`;
  const healthStatusRandom = Math.random();
  const healthStatus: Donor['healthStatus'] = healthStatusRandom > 0.15 ? 'passed' : healthStatusRandom > 0.08 ? 'pending' : 'failed';
  const createTime = addDays(new Date(), -Math.floor(Math.random() * 365));
  const lastDonationDate = donationCount > 0 ? addDays(new Date(), -Math.floor(Math.random() * 180) - 30) : undefined;

  return {
    id: `donor_${index}`,
    donorNo: `XD202${Math.floor(Math.random() * 7)}${String(Math.floor(Math.random() * 900000) + 100000)}`,
    name,
    gender,
    birthDate,
    age,
    idCard,
    phone,
    bloodType,
    rhType,
    address: cities[Math.floor(Math.random() * cities.length)] + '街道' + Math.floor(Math.random() * 100) + '号',
    donorType,
    lastDonationDate,
    healthStatus,
    createTime,
    donationCount,
    totalVolume,
    physical: {
      height: Math.floor(Math.random() * 25) + 160,
      weight: Math.floor(Math.random() * 30) + 55,
      bmi: 0,
      systolicPressure: Math.floor(Math.random() * 30) + 110,
      diastolicPressure: Math.floor(Math.random() * 15) + 70,
      pulse: Math.floor(Math.random() * 30) + 65,
      temperature: Number((36 + Math.random() * 0.8).toFixed(1)),
      hemoglobin: Math.floor(Math.random() * 30) + 120,
    },
    questionnaire: {
      fever: false,
      cold: Math.random() > 0.9,
      surgery: Math.random() > 0.95,
      medication: Math.random() > 0.9,
      vaccine: Math.random() > 0.7,
      alcohol: Math.random() > 0.5,
      smoke: Math.random() > 0.6,
      travel: Math.random() > 0.85,
      highRisk: false,
      menstruation: gender === 'female' ? Math.random() > 0.7 : false,
      pregnancy: gender === 'female' ? Math.random() > 0.95 : false,
      breastfeeding: gender === 'female' ? Math.random() > 0.98 : false,
    },
  };
}

export const donors: Donor[] = Array.from({ length: 80 }, (_, i) => {
  const donor = generateDonor(i + 1);
  if (donor.physical) {
    donor.physical.bmi = Number(
      (donor.physical.weight / ((donor.physical.height / 100) ** 2)).toFixed(1)
    );
  }
  return donor;
});

export default donors;
