import { createSmsGroup, createSmsTemplate, deleteSmsGroup, deleteSmsTemplate, getSmsGroupById, getSmsGroups, getSmsTemplate, updateSmsGroup, updateSmsTemplate } from "@/services/sms.services"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"


// sms template
// get sms templates
export const useGetSmsTemplate = () =>{
    return useQuery({
        queryKey: ['sms-templates'],
        queryFn: getSmsTemplate,
        select: data => data.data
    })
    
}

// create sms
export const useCreatSmsTemplate = () =>{
     const queryClient = useQueryClient()
    return useMutation({
        mutationKey: ['create-sms-template'],
        mutationFn: createSmsTemplate,
        onSuccess:()=>{
        queryClient.invalidateQueries({queryKey:['sms-templates']})
        }
    })
};

// update sms
export const useUpdateSmsTemplate = () => {
     const queryClient = useQueryClient()
    return useMutation({
        mutationKey: ['update-sms-template'],
        mutationFn: updateSmsTemplate,
        onSuccess:()=>{
        queryClient.invalidateQueries({queryKey:['sms-templates']})
        }
    })
}

// delete api
export const useDeleteSmsTemplate = () =>{
    const queryClient = useQueryClient()
    return useMutation({
        mutationKey: ['delete-sms-template'],
        mutationFn: deleteSmsTemplate,
      onSuccess:()=>{
        queryClient.invalidateQueries({queryKey:['sms-templates']})
        }
    })    
};



// sms groups
// get sms groups
export const useGetSmsGroups = () =>{
    return useQuery({
        queryKey:['sms-groups'],
        queryFn: getSmsGroups,
        select: data => data.data
    })
};

// get groups by id
export const useGetSmsGroupsById = (
  id: string,
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: ["sms-group-by-id", id],
    queryFn: () => getSmsGroupById(id),
    select: (data) => data.data,
    enabled: options?.enabled ?? !!id,
  });
};
// create sms group
export const useCreateSmsGroup = () =>{
    const queryClient = useQueryClient()
    return useMutation({
        mutationKey:['create-sms-group'],
        mutationFn: createSmsGroup,
         onSuccess:()=>{
        queryClient.invalidateQueries({queryKey:['sms-groups']})
        }
    })
};

// update sms group
export const useUpdateSmsGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["update-sms-group"],
    mutationFn: updateSmsGroup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sms-groups"] });
      queryClient.invalidateQueries({ queryKey: ["sms-group-by-id"] });
    },
  });
};

// delete sms group
export const useDeleteSmsGroup = () =>{
     const queryClient = useQueryClient()
          return useMutation({
        mutationKey:['delete-sms-group'],
        mutationFn: deleteSmsGroup,
           onSuccess:()=>{
        queryClient.invalidateQueries({queryKey:['sms-groups']})
        }
    })
}