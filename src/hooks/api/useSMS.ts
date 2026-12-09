import { buySmsPack, createSmsGroup, createSmsTemplate, deleteSmsGroup, deleteSmsTemplate, getSmsGroupById, getSmsGroups, getSmsHistory, getSmsPackages, getSmsPurchaseTransactions, getSmsStats, getSmsTemplate, quickSendSms, sendDueReminderSms, sendGroupSms, updateSmsGroup, updateSmsTemplate } from "@/services/sms.services"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"


/*=====================================
============= SMS template ==============
======================================= */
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



/*=====================================
============= SMS Groups ==============
======================================= */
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
};

/*=====================================
============= SMS Packages ==============
======================================= */

export const useGetSmsPackages = () =>{ 
 return useQuery({
    queryKey: ['sms-packages'],
    queryFn: getSmsPackages,
    select: data => data.data
  })
};


// buy sms pack
export const useBuySmsPack = () =>{
  return useMutation({
    mutationKey: ['sms-buy'],
    mutationFn: buySmsPack,
  })
};


export const useGetSmsStats = () =>{
  return useQuery({
    queryKey: ['sms-stats'],
    queryFn: getSmsStats,
    select: data => data.data
  })
};


// purchase transactions


export const useSmsPurchaseTransactions = (purpose?:string) =>{   
   return useQuery({
    queryKey: ['sms-purchase-transactions'],
    queryFn: () => getSmsPurchaseTransactions(purpose),
    select: data => data.data
  })
}


// quick send sms

export const useQuickSendSms = () =>{
  return useMutation({
    mutationKey: ['quick-send-sms'],
    mutationFn: quickSendSms
  })
};


// send group sms

export const useSendGroupSms = () =>{
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey:['send-group-sms'],
    mutationFn: sendGroupSms,
    onSuccess:()=>{
      queryClient.invalidateQueries({queryKey:['sms-groups']})
    }
  })
}


// send due reminder sms
export const useSendDueReminder = () =>{
  return useMutation({
    mutationKey:['send-due-reminder'],
    mutationFn: sendDueReminderSms
  })
};


// get sms history

export const useGetSmsHistory = () =>{
  return useQuery({
    queryKey:['sms-history'],
    queryFn: () => getSmsHistory(),
    select: (data) => data?.data
  })
}