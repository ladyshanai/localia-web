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

export interface PublicCatalogInfo {
  id: number;
  name: string;
  description: string;
  currency: string;
  whatsappEnabled: boolean;
}

export interface PublicBusinessCatalog {
  id: number;
  name: string;
  description: string;
  currency: string;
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
}

export interface PublicCategory {
  id: number;
  name: string;
  description: string;
  items: PublicItem[];
}

export interface PublicCatalogResponse {
  business: PublicBusiness;
  catalog: PublicCatalogInfo;
  categories: PublicCategory[];
}

export interface PublicItemDetailResponse {
  business: PublicBusiness;
  catalog: PublicCatalogInfo;
  item: PublicItem;
}

export interface PublicBusinessPageResponse {
  business: PublicBusiness;
  catalogs: PublicBusinessCatalog[];
}
