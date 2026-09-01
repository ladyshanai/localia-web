export interface Category {
  id: number;
  catalogId: number;
  name: string;
  description?: string;
  active: boolean;
  displayOrder: number;
}
