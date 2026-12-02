import { createSmsTemplate, deleteSmsTemplate, getSmsTemplate, updateSmsTemplate } from "@/services/sms.services"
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
}