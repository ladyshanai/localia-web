export interface Business {
  id: number;
  name: string;
  slug: string;
  description?: string;
  businessType: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  primaryColor?: string;
  secondaryColor?: string;
  published: boolean;
}
