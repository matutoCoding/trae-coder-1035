export type BloodType = 'A' | 'B' | 'O' | 'AB';
export type RhType = 'positive' | 'negative';
export type BloodComponentType = 'RBC' | 'FFP' | 'PLT' | 'CRY';

export interface PhysicalExam {
  height: number;
  weight: number;
  bmi: number;
  systolicPressure: number;
  diastolicPressure: number;
  pulse: number;
  temperature: number;
  hemoglobin: number;
}

export interface Donor {
  id: string;
  donorNo: string;
  name: string;
  gender: 'male' | 'female';
  birthDate: string;
  age: number;
  idCard: string;
  phone: string;
  bloodType: BloodType;
  rhType: RhType;
  address: string;
  donorType: 'first' | 'repeat';
  lastDonationDate?: string;
  healthStatus: 'passed' | 'pending' | 'failed';
  createTime: string;
  physical?: PhysicalExam;
  questionnaire?: Record<string, boolean>;
  donationCount: number;
  totalVolume: number;
}

export type CollectionStatus =
  | 'collected'
  | 'testing'
  | 'separating'
  | 'qualified'
  | 'unqualified'
  | 'separated';

export interface BloodCollection {
  id: string;
  collectionNo: string;
  donorId: string;
  donorName: string;
  donorNo: string;
  collectionTime: string;
  volume: 200 | 300 | 400;
  collectionSite: string;
  nurseName: string;
  bloodBagNo: string;
  screeningBloodType?: BloodType;
  rhType?: RhType;
  reaction?: string;
  status: CollectionStatus;
  donorGender: 'male' | 'female';
  donorAge: number;
}

export type TestResult = 'pending' | 'qualified' | 'unqualified' | 'recheck';

export interface BloodTest {
  id: string;
  testBatchNo: string;
  collectionId: string;
  bloodBagNo: string;
  donorName: string;
  testTime: string;
  tester: string;
  alt: number;
  hbsag: 'negative' | 'positive';
  hcv: 'negative' | 'positive';
  hiv: 'negative' | 'positive';
  tp: 'negative' | 'positive';
  isRecheck: boolean;
  recheckOf?: string;
  result: TestResult;
  bloodType: BloodType;
}

export type ComponentStatus =
  | 'in_stock'
  | 'reserved'
  | 'issued'
  | 'discarded'
  | 'transferred';

export interface BloodComponent {
  id: string;
  componentNo: string;
  sourceCollectionId: string;
  sourceBagNo: string;
  componentType: BloodComponentType;
  componentTypeName: string;
  volume: number;
  bloodType: BloodType;
  rhType: RhType;
  separationTime: string;
  operator: string;
  expireDate: string;
  storageLocation: string;
  status: ComponentStatus;
  donorName: string;
}

export type InventoryStatus = 'normal' | 'warning' | 'expired';

export interface InventoryBatch {
  id: string;
  componentId: string;
  componentNo: string;
  componentType: BloodComponentType;
  componentTypeName: string;
  bloodType: BloodType;
  rhType: RhType;
  volume: number;
  stockTime: string;
  expireDate: string;
  daysLeft: number;
  location: string;
  status: InventoryStatus;
  donorName: string;
}

export type RequestStatus =
  | 'pending'
  | 'approved'
  | 'matching'
  | 'matched'
  | 'issued'
  | 'rejected';

export type Urgency = 'normal' | 'urgent' | 'emergency';

export interface CrossMatch {
  majorMatch: 'compatible' | 'incompatible' | 'pending';
  minorMatch: 'compatible' | 'incompatible' | 'pending';
  result: string;
  operator: string;
  matchTime: string;
}

export interface BloodRequest {
  id: string;
  requestNo: string;
  hospital: string;
  department: string;
  patientName: string;
  patientGender: 'male' | 'female';
  patientAge: number;
  diagnosis: string;
  bloodType: BloodType;
  rhType: RhType;
  componentType: BloodComponentType;
  componentTypeName: string;
  volume: number;
  units: number;
  urgency: Urgency;
  requestTime: string;
  requestDoctor: string;
  requestPhone: string;
  status: RequestStatus;
  crossMatch?: CrossMatch;
  matchedComponents?: string[];
}

export interface BloodIssueItem {
  componentId: string;
  componentNo: string;
  componentType: BloodComponentType;
  componentTypeName: string;
  bloodType: BloodType;
  volume: number;
}

export interface BloodIssue {
  id: string;
  issueNo: string;
  requestId: string;
  requestNo: string;
  hospital: string;
  patientName: string;
  issueTime: string;
  operator: string;
  receiver: string;
  components: BloodIssueItem[];
  totalVolume: number;
  totalUnits: number;
}

export type DiscardType = 'expired' | 'quality' | 'abnormal' | 'other';
export type DiscardStatus = 'pending' | 'approved' | 'rejected';

export interface DiscardRecord {
  id: string;
  discardNo: string;
  componentId: string;
  componentNo: string;
  componentType: BloodComponentType;
  componentTypeName: string;
  bloodType: BloodType;
  rhType: RhType;
  volume: number;
  discardType: DiscardType;
  discardTypeName: string;
  reason: string;
  applicant: string;
  applyTime: string;
  approver?: string;
  approvalTime?: string;
  status: DiscardStatus;
  approvalComment?: string;
}

export interface MonthlyStats {
  month: string;
  collectionCount: number;
  collectionVolume: number;
  issueCount: number;
  issueVolume: number;
  discardCount: number;
  discardVolume: number;
  inventoryCount: number;
}

export type TransferType = 'in' | 'out';
export type TransferStatus = 'pending' | 'approved' | 'rejected' | 'completed';

export interface TransferRecord {
  id: string;
  transferNo: string;
  transferType: TransferType;
  transferTypeName: string;
  bloodType: BloodType;
  rhType: RhType;
  componentType: BloodComponentType;
  componentTypeName: string;
  units: number;
  volume: number;
  counterparty: string;
  reason: string;
  applicant: string;
  applyTime: string;
  status: TransferStatus;
  approver?: string;
  approvalTime?: string;
  approvalComment?: string;
}
