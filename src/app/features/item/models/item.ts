export interface Item {
  id: number;
  categoryId: number;
  name: string;
  description?: string;
  price: number;
  promotionalPrice?: number;
  unit?: string;
  imageUrl?: string;
  available: boolean;
  featured: boolean;
  displayOrder: number;
  active: boolean;
}
