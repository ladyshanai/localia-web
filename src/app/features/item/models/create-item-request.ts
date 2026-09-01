export interface CreateItemRequest {
  name: string;
  description?: string;
  price: number;
  promotionalPrice?: number;
  unit?: string;
  imageUrl?: string;
}
