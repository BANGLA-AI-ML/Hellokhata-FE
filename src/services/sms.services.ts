import client from "@/lib/axios"

export const getSmsTemplate = async() =>{
    const res = await client.get('/api/sms-server/template-requests');
    return res.data 
}

export const createSmsTemplate = async(data) =>{
    const res = await client.post('/api/sms-server/template-requests',data);
    return res.data
};

export const updateSmsTemplate = async({templateId,templateData}) =>{
    console.log(templateData)
    const res = await client.patch(`/api/sms-server/template-requests/${templateId}`,templateData);
    return res.data
};

export const deleteSmsTemplate = async(id:string) =>{
    const res = await client.delete(`/api/sms-server/template-requests/${id}`);
    return res.data
}