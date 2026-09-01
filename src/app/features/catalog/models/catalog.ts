export interface Catalog {
  id: number;
  businessId: number;
  name: string;
  description?: string;
  currency: string;
  active: boolean;
  displayOrder: number;
}
