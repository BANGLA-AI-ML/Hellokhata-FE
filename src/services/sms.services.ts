import client from "@/lib/axios"


/* ========SMS Templates ===========*/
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
};

/* =========== SMS Groups ==========*/

export  const getSmsGroups = async() =>{
    const res = await client.get('/api/sms-server/groups')
    return res.data
};


export const getSmsGroupById = async(id:string) =>{
    const res = await client.get(`/api/sms-server/groups/${id}`);
    return res.data
}

export const createSmsGroup = async(data) =>{
    const res = await client.post('/api/sms-server/groups',data);
    return res.data
};

export const updateSmsGroup = async({groupId,groupData}) =>{
    console.log(groupData)
    const res = await client.patch(`/api/sms-server/groups/${groupId}`,groupData);
    return res.data
};

export const deleteSmsGroup = async(groupId:string) =>{
    const res = await client.delete(`/api/sms-server/groups/${groupId}`);
    return res.data
};



/* =========== SMS Packages ===========*/

export const getSmsPackages = async() =>{
    const res = await client.get('/api/sms-server/packages')
    return res.data
};


/* =========== Buy SMS Pack ===========*/
export const buySmsPack = async({packId, clientRedirectUrl}:{packId:string;clientRedirectUrl:string}) =>{
    const res = await client.post(`/api/sms-server/packages/${packId}/purchase`,{clientRedirectUrl});
    return res.data?.data
};


/* =========== SMS Stats ===========*/
export const getSmsStats =async() =>{
    const res = await client.post('/api/sms-server/stats');
    return res.data
};


/* =========== SMS Purchase Transactions ===========*/
export const getSmsPurchaseTransactions = async(purpose?:string) =>{
    const res = await client.get('/api/payment-gateway/transactions',{params: {purpose:purpose}});
    return res.data
};

/* =========== Quick Send SMS ===========*/
export const quickSendSms = async(data:any) => {
    const res = await client.post('/api/sms-server/quick-send',data);
    return res.data
};


/* =========== Group Send ===========*/

export const sendGroupSms = async(data) =>{
    const res = await client.post('/api/sms-server/group-send',data);
    return res.data
};

/* ===========  Send Due Reminder SMS===========*/
export const sendDueReminderSms = async(data) =>{
    const res = await client.post('/api/sms-server/due-reminder',data); 
    return res.data
};



/* =========== SMS History ===========*/

export const getSmsHistory = async(filters?: Record<string, any>) =>{
    const res = await client.get('/api/sms-server/logs', { params: filters })
    return res.data
}
