export interface CreateBusinessRequest {
  name: string;
  description?: string;
  businessType: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
  primaryColor?: string;
  secondaryColor?: string;
}
