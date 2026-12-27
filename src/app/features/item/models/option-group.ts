export interface ItemOption {
  id: number;
  name: string;
  additionalPrice: number;
  available: boolean;
}

/** Variante (mínimo y máximo 1) o extras (mínimo 0) de un producto. */
export interface OptionGroup {
  id: number;
  name: string;
  minSelections: number;
  maxSelections: number;
  options: ItemOption[];
}

export interface OptionGroupRequest {
  /** Sin id, se crea un grupo nuevo. */
  id?: number;
  name: string;
  minSelections: number;
  maxSelections: number;
  options: {
    id?: number;
    name: string;
    additionalPrice: number;
    available: boolean;
  }[];
}
