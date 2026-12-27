import { OptionGroup } from '../../item/models/option-group';

export interface PublicBusiness {
  name: string;
  slug: string;
  description: string;
  businessType: string;
  phone: string;
  whatsapp: string;
  address: string;
  logoUrl: string | null;
  coverImageUrl: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
}

export interface PublicItem {
  id: number;
  name: string;
  description: string;
  price: number;
  promotionalPrice: number | null;
  unit: string | null;
  imageUrl: string | null;
  available: boolean;
  featured: boolean;
  optionGroups: OptionGroup[];
}

export interface PublicCategory {
  id: number;
  name: string;
  description: string;
  items: PublicItem[];
}

export interface PublicMenuResponse {
  business: PublicBusiness;
  categories: PublicCategory[];
}

export interface PublicTable {
  name: string;
  businessSlug: string;
  /** false si el local no puede cobrar: se ve el menú, pero no se puede pedir. */
  acceptsOrders: boolean;
}

export interface PublicItemDetailResponse {
  business: PublicBusiness;
  item: PublicItem;
}
