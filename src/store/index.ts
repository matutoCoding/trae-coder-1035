import { create } from 'zustand';
import type {
  Donor,
  BloodCollection,
  BloodTest,
  BloodComponent,
  InventoryBatch,
  BloodRequest,
  BloodIssue,
  DiscardRecord,
  MonthlyStats,
  TransferRecord,
} from '@/types';
import { donors as initialDonors } from '@/data/donors';
import { collections as initialCollections } from '@/data/collections';
import { tests as initialTests } from '@/data/tests';
import { components as initialComponents } from '@/data/components';
import { inventory as initialInventory } from '@/data/inventory';
import { requests as initialRequests } from '@/data/requests';
import { issues as initialIssues } from '@/data/issues';
import { discards as initialDiscards, monthlyStats as initialMonthlyStats } from '@/data/discards';
import { initialTransfers } from '@/data/transfers';

interface AppState {
  donors: Donor[];
  collections: BloodCollection[];
  tests: BloodTest[];
  components: BloodComponent[];
  inventory: InventoryBatch[];
  requests: BloodRequest[];
  issues: BloodIssue[];
  discards: DiscardRecord[];
  transfers: TransferRecord[];
  monthlyStats: MonthlyStats[];

  addDonor: (donor: Donor) => void;
  updateDonor: (id: string, donor: Partial<Donor>) => void;
  addCollection: (collection: BloodCollection) => void;
  updateCollection: (id: string, collection: Partial<BloodCollection>) => void;
  addTest: (test: BloodTest) => void;
  updateTest: (id: string, test: Partial<BloodTest>) => void;
  addComponent: (component: BloodComponent) => void;
  addComponents: (components: BloodComponent[]) => void;
  updateComponent: (id: string, component: Partial<BloodComponent>) => void;
  addRequest: (request: BloodRequest) => void;
  updateRequest: (id: string, request: Partial<BloodRequest>) => void;
  addIssue: (issue: BloodIssue) => void;
  addDiscard: (discard: DiscardRecord) => void;
  updateDiscard: (id: string, discard: Partial<DiscardRecord>) => void;
  addTransfer: (transfer: TransferRecord) => void;
  updateTransfer: (id: string, transfer: Partial<TransferRecord>) => void;
  issueComponents: (componentIds: string[]) => void;
  discardComponents: (componentIds: string[]) => void;
  transferOutComponents: (componentIds: string[]) => void;
  updateInventory: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  donors: initialDonors,
  collections: initialCollections,
  tests: initialTests,
  components: initialComponents,
  inventory: initialInventory,
  requests: initialRequests,
  issues: initialIssues,
  discards: initialDiscards,
  transfers: initialTransfers,
  monthlyStats: initialMonthlyStats,

  addDonor: (donor) => set((state) => ({ donors: [donor, ...state.donors] })),
  updateDonor: (id, donor) =>
    set((state) => ({
      donors: state.donors.map((d) => (d.id === id ? { ...d, ...donor } : d)),
    })),

  addCollection: (collection) =>
    set((state) => ({ collections: [collection, ...state.collections] })),
  updateCollection: (id, collection) =>
    set((state) => ({
      collections: state.collections.map((c) => (c.id === id ? { ...c, ...collection } : c)),
    })),

  addTest: (test) => set((state) => ({ tests: [test, ...state.tests] })),
  updateTest: (id, test) =>
    set((state) => ({
      tests: state.tests.map((t) => (t.id === id ? { ...t, ...test } : t)),
    })),

  addComponent: (component) =>
    set((state) => ({ components: [component, ...state.components] })),
  addComponents: (newComponents) =>
    set((state) => ({ components: [...newComponents, ...state.components] })),
  updateComponent: (id, component) =>
    set((state) => ({
      components: state.components.map((c) => (c.id === id ? { ...c, ...component } : c)),
    })),

  addRequest: (request) =>
    set((state) => ({ requests: [request, ...state.requests] })),
  updateRequest: (id, request) =>
    set((state) => ({
      requests: state.requests.map((r) => (r.id === id ? { ...r, ...request } : r)),
    })),

  addIssue: (issue) => set((state) => ({ issues: [issue, ...state.issues] })),

  addDiscard: (discard) =>
    set((state) => ({ discards: [discard, ...state.discards] })),
  updateDiscard: (id, discard) =>
    set((state) => ({
      discards: state.discards.map((d) => (d.id === id ? { ...d, ...discard } : d)),
    })),

  addTransfer: (transfer) =>
    set((state) => ({ transfers: [transfer, ...state.transfers] })),
  updateTransfer: (id, transfer) =>
    set((state) => ({
      transfers: state.transfers.map((t) => (t.id === id ? { ...t, ...transfer } : t)),
    })),

  issueComponents: (componentIds) => {
    set((state) => ({
      components: state.components.map((c) =>
        componentIds.includes(c.id) ? { ...c, status: 'issued' as const } : c
      ),
    }));
    get().updateInventory();
  },

  discardComponents: (componentIds) => {
    set((state) => ({
      components: state.components.map((c) =>
        componentIds.includes(c.id) ? { ...c, status: 'discarded' as const } : c
      ),
    }));
    get().updateInventory();
  },

  transferOutComponents: (componentIds) => {
    set((state) => ({
      components: state.components.map((c) =>
        componentIds.includes(c.id) ? { ...c, status: 'transferred' as const } : c
      ),
    }));
    get().updateInventory();
  },

  updateInventory: () => {
    const { components } = get();
    const updatedInventory: InventoryBatch[] = components
      .map((comp, i) => {
        if (comp.status === 'issued' || comp.status === 'discarded' || comp.status === 'transferred') {
          return null;
        }
        const now = new Date();
        const expire = new Date(comp.expireDate);
        const daysLeft = Math.ceil((expire.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        let status: InventoryBatch['status'] = 'normal';
        if (daysLeft <= 0) status = 'expired';
        else if (comp.componentType === 'PLT' && daysLeft <= 2) status = 'warning';
        else if (comp.componentType === 'RBC' && daysLeft <= 7) status = 'warning';
        else if (daysLeft <= 14) status = 'warning';

        const rackLocations = [
          'A-01-01', 'A-01-02', 'A-01-03', 'A-01-04',
          'A-02-01', 'A-02-02', 'A-02-03', 'A-02-04',
          'B-01-01', 'B-01-02', 'B-01-03', 'B-01-04',
        ];
        return {
          id: `inv_${i}_${Date.now()}`,
          componentId: comp.id,
          componentNo: comp.componentNo,
          componentType: comp.componentType,
          componentTypeName: comp.componentTypeName,
          bloodType: comp.bloodType,
          rhType: comp.rhType,
          volume: comp.volume,
          stockTime: comp.separationTime.split(' ')[0],
          expireDate: comp.expireDate,
          daysLeft,
          location: rackLocations[i % rackLocations.length],
          status,
          donorName: comp.donorName,
        };
      })
      .filter((item): item is InventoryBatch => item !== null);
    set({ inventory: updatedInventory });
  },
}));

export default useAppStore;
