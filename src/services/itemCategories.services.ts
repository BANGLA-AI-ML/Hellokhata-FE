import client from "@/lib/axios";

export const createItemCategories = async (data: {
  name: string;
  nameBn?: string;
  description?: string;
}) => {
  const res = await client.post("/api/items/categories", data);
  return res.data;
};

export const getItemsCategories = async () => {
  const res = await client.get("/api/items/categories");
  return res.data;
};