import { UserId } from "../../domain/valueObjects/id";

export interface IdentityProvider {
  init(): Promise<void>;
  login(email: string, password: string): Promise<void>;
  register(email: string, password: string): Promise<void>;
  logout(): Promise<void>;
  isAuthenticated(): boolean;
  getUsername(): string | null;
  getUserId(): UserId | null;
  getRoles(): string[];
  getToken(): Promise<string | null>;
}
