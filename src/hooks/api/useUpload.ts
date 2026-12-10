import { uploadImage } from "@/services/upload.services"
import { useMutation } from "@tanstack/react-query"

export const useUploadImage = () => {
    return useMutation({
        mutationFn: uploadImage
    })
}