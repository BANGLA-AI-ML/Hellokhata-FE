import {
  bulkUploadItems,
  createItem,
  deleteItem,
  exportItem,
  getItemBatches,
  getItems,
  getItemsStatus,
  getSingleItem,
  transferItem,
  updateItem,
} from "@/services/item.services";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export const useCreateItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["items"] });
      queryClient.invalidateQueries({ queryKey: ["itemsStatus"] });
    },
  });
};

export const useGetItems = (filters?: {
  search?: string;
  categoryId?: string;
  branchId?: string;
  lowStock?: boolean;
  outOfStock?: boolean;
  inStock?: boolean;
  sortBy?: string;
  page?: number;
  limit?: number;
}) => {
  return useQuery({
    queryKey: ["items", filters],
    queryFn: () => getItems(filters),
    placeholderData: (previousData) => previousData,
    select: (data) => data.data
  });
};

export const useGetSingleItem = (id: string) => {
  return useQuery({
    queryKey: ["item", id],
    queryFn: () => getSingleItem(id),
    enabled: !!id,
  });
};
export const useGetItemBatches = (itemId: string, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ['itemBatches', itemId],
    queryFn: () => getItemBatches(itemId),
    enabled: !!itemId && (options?.enabled ?? true),
    select: (data) => data?.data,
    ...options,
  });
};
export const useGetItemsStatus = () => {
  return useQuery({
    queryKey: ["itemsStatus"],
    queryFn: getItemsStatus,
  });
};


export const useUpdateItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["items"] });
      queryClient.invalidateQueries({ queryKey: ["itemsStatus"] });
    },
  });
};
export const useDeleteItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["items"] });
      queryClient.invalidateQueries({ queryKey: ["itemsStatus"] });
    },
  });
};

export const useTransferItem = () => {
  return useMutation({
    mutationFn: transferItem,
  });
};

export const useExportItems = (options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ['export-items'],
    queryFn: exportItem,
    enabled: options?.enabled ?? false,
    ...options,
  });
};

export const useBulkUploadItems = () =>{
  return useMutation({
    mutationKey:['items'],
    mutationFn: bulkUploadItems,
  })
}