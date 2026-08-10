export interface AuthUser {
  id: number;
  name: string;
  email: string;
  pictureUrl: string | null;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}
