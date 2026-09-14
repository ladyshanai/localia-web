export interface Catalog {
  id: number;
  businessId: number;
  name: string;
  description?: string;
  currency: string;
  whatsappEnabled: boolean;
  active: boolean;
  displayOrder: number;
}
