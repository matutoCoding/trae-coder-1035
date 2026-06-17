import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDateTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return `${formatDate(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function daysBetween(date1: string | Date, date2: string | Date): number {
  const d1 = typeof date1 === 'string' ? new Date(date1) : date1;
  const d2 = typeof date2 === 'string' ? new Date(date2) : date2;
  const diff = d2.getTime() - d1.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function daysFromNow(date: string | Date): number {
  return daysBetween(new Date(), date);
}

export function getBloodTypeName(type: string): string {
  const map: Record<string, string> = {
    A: 'A型',
    B: 'B型',
    O: 'O型',
    AB: 'AB型',
  };
  return map[type] || type;
}

export function getRhTypeName(type: string): string {
  return type === 'positive' ? 'RhD(+)' : 'RhD(-)';
}

export function getComponentTypeName(type: string): string {
  const map: Record<string, string> = {
    RBC: '红细胞悬液',
    FFP: '新鲜冰冻血浆',
    PLT: '单采血小板',
    CRY: '冷沉淀',
  };
  return map[type] || type;
}

export function getDiscardTypeName(type: string): string {
  const map: Record<string, string> = {
    expired: '过期报废',
    quality: '质量报废',
    abnormal: '异常报废',
    other: '其他',
  };
  return map[type] || type;
}

export function getUrgencyName(urgency: string): string {
  const map: Record<string, string> = {
    normal: '普通',
    urgent: '加急',
    emergency: '紧急',
  };
  return map[urgency] || urgency;
}

export function calculateBMI(height: number, weight: number): number {
  if (!height || !weight) return 0;
  return Number((weight / ((height / 100) ** 2)).toFixed(1));
}

export function generateId(prefix = ''): string {
  return prefix + Math.random().toString(36).substring(2, 9) + Date.now().toString(36).slice(-4);
}

export function generateDonorNo(): string {
  const year = new Date().getFullYear();
  const rand = String(Math.floor(Math.random() * 900000) + 100000);
  return `XD${year}${rand}`;
}

export function generateCollectionNo(): string {
  const now = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = String(Math.floor(Math.random() * 9000) + 1000);
  return `CX${dateStr}${rand}`;
}

export function generateComponentNo(type: string): string {
  const now = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = String(Math.floor(Math.random() * 9000) + 1000);
  return `${type}${dateStr}${rand}`;
}

export function generateRequestNo(): string {
  const now = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = String(Math.floor(Math.random() * 9000) + 1000);
  return `SQ${dateStr}${rand}`;
}

export function generateIssueNo(): string {
  const now = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = String(Math.floor(Math.random() * 9000) + 1000);
  return `FX${dateStr}${rand}`;
}

export function generateDiscardNo(): string {
  const now = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = String(Math.floor(Math.random() * 9000) + 1000);
  return `BF${dateStr}${rand}`;
}

export function generateBloodBagNo(): string {
  const now = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const rand = String(Math.floor(Math.random() * 9000000) + 1000000);
  return `BD${dateStr}${rand}`;
}

export function generateTransferNo(): string {
  const now = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = String(Math.floor(Math.random() * 9000) + 1000);
  return `DB${dateStr}${rand}`;
}

export function getTransferTypeName(type: string): string {
  return type === 'in' ? '调入' : '调出';
}

export function addDays(date: string | Date, days: number): string {
  const d = typeof date === 'string' ? new Date(date) : new Date(date);
  d.setDate(d.getDate() + days);
  return formatDate(d);
}
