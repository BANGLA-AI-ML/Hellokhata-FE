
import { createItemCategories, getItemsCategories } from "@/services/itemCategories.services";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export const useCreateItemCategories = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createItemCategories,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["itemsCategory"] });
    },
  });
};

export const useGetItemsCategories = () => {
  return useQuery({
    queryKey: ["itemsCategory"],
    queryFn: getItemsCategories,
    select: (data) => data.data,
  });
};
