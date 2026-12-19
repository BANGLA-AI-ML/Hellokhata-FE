import client from "@/lib/axios";

export const uploadImage = async (image: File) => {
  const formData = new FormData();
  formData.append("file", image);

  const res = await client.post("/api/media/upload", formData);
  return res.data;
};
