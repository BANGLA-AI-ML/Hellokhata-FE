import { forgotPassword, getBusinessTypes, loginUser, logoutUser, registerUser, resendOTP, resetPassword, verifyForgetOTP, verifyOTP } from "@/services/user.services"
import { useMutation, useQuery } from "@tanstack/react-query"

export const useGetBusinessTypes = () =>{
    return useQuery({
        queryKey:['business-types'],
        queryFn: getBusinessTypes,
        select: (data) => data.data
    })
}
export const useRegisterUser = () => {
    return useMutation({
        mutationFn: registerUser
    })
};

export const useVerifyOTP = () => {
    return useMutation({
        mutationFn: verifyOTP
    })
};

export const useResendOTP = () => {
    return useMutation({
        mutationFn: resendOTP
    })
}

export const useLoginUser = () => {
    return useMutation({
        mutationFn: loginUser
    })
}

export const useForgotPassword = () => {
    return useMutation({
        mutationFn: forgotPassword
    })
}

export const useVerifyForgetOTP = () => {
    return useMutation({
        mutationFn: verifyForgetOTP
    })
}

export const useResetPassword = () => {
    return useMutation({
        mutationFn: resetPassword
    })
};

export const useLogout = () => {
    return useMutation({
        mutationFn: logoutUser,
        onSuccess(data) {
            if (data.success) {
                localStorage.removeItem('hello-khata-session');
            }
        }
    })
}