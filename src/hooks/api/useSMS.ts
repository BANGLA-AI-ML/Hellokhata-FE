import { createSmsTemplate, deleteSmsTemplate, getSmsTemplate, updateSmsTemplate } from "@/services/sms.services"
import { useMutation, useQuery } from "@tanstack/react-query"


// sms template

// get sms templates
export const useGetSmsTemplate = () =>{
    return useQuery({
        queryKey: ['sms-templates'],
        queryFn: getSmsTemplate,
    })
    
}

// create sms
export const useCreatSmsTemplate = () =>{
    return useMutation({
        mutationKey: ['create-sms-template'],
        mutationFn: createSmsTemplate
    })
};

// update sms
export const useUpdateSmsTemplate = () => {
    return useMutation({
        mutationKey: ['update-sms-template'],
        mutationFn: updateSmsTemplate
    })
}

// delete api
export const useDeleteSmsTemplate = () =>{
    return useMutation({
        mutationKey: ['delete-sms-template'],
        mutationFn: deleteSmsTemplate
    })    
}