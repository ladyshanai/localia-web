export type BusinessRole = 'OWNER' | 'EMPLOYEE';

export interface Business {
  id: number;
  name: string;
  slug: string;
  active?: boolean;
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
  /** Rol del usuario actual en este negocio. */
  role: BusinessRole;
}
