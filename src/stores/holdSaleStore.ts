// Hello Khata OS - POS Hold Sale Store
// হ্যালো খাতা - পিওএস হোল্ড বিল স্টোর

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export interface HeldSaleItemPayload {
  itemId: string;
  batchId?: string;
  itemName: string;
  quantity: number;
  unitPrice: number;
}

export interface HeldSalePaymentPayload {
  paymentId: string;
  paymentType: "cash" | "bank" | "mobile_banking";
  amount: number;
}

export interface HeldSalePayload {
  customerPhone?: string;
  customerName: string;
  discount: number;
  discountType?: "fixed" | "percent";
  discountValue?: string;
  tax: number;
  vatConfig?: { type: "flat" | "percent"; value: number };
  additionalCharges: number;
  notes?: string;
  items: HeldSaleItemPayload[];
  paymentMethods: HeldSalePaymentPayload[];
}

export interface HeldSaleRecord {
  id: string;
  billNumber: string;
  heldAt: string;
  createdAt: string;
  cashierName: string;
  counterName?: string;
  payload: HeldSalePayload;
}

interface HoldSaleState {
  heldBills: HeldSaleRecord[];
  billSequence: number;
  pendingResumeBillId: string | null;

  addHeldBill: (input: {
    cashierName: string;
    counterName?: string;
    payload: HeldSalePayload;
  }) => HeldSaleRecord;
  removeHeldBill: (id: string) => void;
  clearHeldBills: () => void;
  getHeldBillById: (id: string) => HeldSaleRecord | undefined;
  setPendingResumeBillId: (id: string | null) => void;
}

export const useHoldSaleStore = create<HoldSaleState>()(
  persist(
    (set, get) => ({
      heldBills: [],
      billSequence: 1001,
      pendingResumeBillId: null,

      addHeldBill: ({ cashierName, counterName, payload }) => {
        const now = new Date();
        const nextSeq = get().billSequence;
        const hours = now.getHours();
        const minutes = String(now.getMinutes()).padStart(2, "0");
        const formattedTime = `${hours % 12 || 12}:${minutes}`;

        const newRecord: HeldSaleRecord = {
          id: `hold-${now.getTime()}`,
          billNumber: `#${nextSeq.toLocaleString()}`,
          heldAt: formattedTime,
          createdAt: now.toISOString(),
          cashierName,
          counterName,
          payload,
        };

        set((state) => ({
          heldBills: [newRecord, ...state.heldBills],
          billSequence: state.billSequence + 1,
        }));

        return newRecord;
      },

      removeHeldBill: (id) => {
        set((state) => ({
          heldBills: state.heldBills.filter((bill) => bill.id !== id),
          pendingResumeBillId:
            state.pendingResumeBillId === id ? null : state.pendingResumeBillId,
        }));
      },

      clearHeldBills: () => {
        set({ heldBills: [], pendingResumeBillId: null });
      },

      getHeldBillById: (id) => {
        return get().heldBills.find((bill) => bill.id === id);
      },

      setPendingResumeBillId: (id) => {
        set({ pendingResumeBillId: id });
      },
    }),
    {
      name: "hk-pos-held-sales",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        heldBills: state.heldBills,
        billSequence: state.billSequence,
      }),
    },
  ),
);
