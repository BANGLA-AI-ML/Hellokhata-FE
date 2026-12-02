import client from "@/lib/axios"

export const getSmsTemplate = async() =>{
    const res = await client.get('/api/sms-server/template-request');
    return res.data 
}

export const createSmsTemplate = async(data) =>{
    const res = await client.post('/api/sms-server/template-request',data);
    return res.data
};

export const updateSmsTemplate = async(data) =>{
    const res = await client.patch('/api/sms-server/template-request',data);
    return res.data
};

export const deleteSmsTemplate = async() =>{
    const res = await client.delete('/api/sms-server/template-request');
    return res.data
}