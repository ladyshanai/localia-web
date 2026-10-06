export interface UpdateItemRequest {
  name?: string;
  description?: string;
  price?: number;
  promotionalPrice?: number;
  unit?: string | null;
  imageUrl?: string;
}
