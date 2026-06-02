import { IdentityProvider } from "../../application/auth/idp";
import { UserId } from "../../domain/valueObjects/id";

type TokenPayload = {
  sub: string;
  email: string;
  role?: string;
  exp: number;
};

export type ApiValidationError = {
  type: string;
  loc?: Array<string | number>;
  msg: string;
  ctx?: Record<string, unknown>;
};

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly validationErrors: ApiValidationError[] = [],
  ) {
    super(message);
    this.name = "AuthError";
  }
}

export class BackendIdentityProvider implements IdentityProvider {
  private readonly baseUrl = import.meta.env.VITE_API_BASE_URL ?? "/api";
  private token: string | null = null;
  private payload: TokenPayload | null = null;

  async init(): Promise<void> {
    this.setToken(localStorage.getItem("unijobs_access_token"));
  }

  async login(email: string, password: string): Promise<void> {
    await this.authenticate("/auth/login", email, password);
  }

  async register(email: string, password: string): Promise<void> {
    await this.authenticate("/auth/register", email, password);
  }

  async logout(): Promise<void> {
    this.setToken(null);
  }

  isAuthenticated(): boolean {
    return !!this.token && !!this.payload && this.payload.exp * 1000 > Date.now();
  }

  getUsername(): string | null {
    return this.payload?.email ?? null;
  }

  getUserId(): UserId | null {
    return this.payload?.sub ?? null;
  }

  getRoles(): string[] {
    return this.payload?.role ? [this.payload.role] : [];
  }

  async getToken(): Promise<string | null> {
    if (!this.isAuthenticated()) {
      await this.logout();
      return null;
    }

    return this.token;
  }

  private async authenticate(path: string, email: string, password: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as {
        detail?: string;
        errors?: ApiValidationError[];
      } | null;
      const firstValidationMessage = body?.errors?.[0]?.msg;
      throw new AuthError(
        firstValidationMessage ?? body?.detail ?? "Authentication failed",
        response.status,
        body?.errors ?? [],
      );
    }

    const body = (await response.json()) as { access_token: string };
    this.setToken(body.access_token);
  }

  private setToken(token: string | null): void {
    this.token = token;
    this.payload = token ? this.decodePayload(token) : null;

    if (token) {
      localStorage.setItem("unijobs_access_token", token);
    } else {
      localStorage.removeItem("unijobs_access_token");
    }
  }

  private decodePayload(token: string): TokenPayload | null {
    try {
      const payload = token.split(".")[1];
      return JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    } catch {
      return null;
    }
  }
}
