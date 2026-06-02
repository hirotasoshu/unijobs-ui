import { Application } from "../../../domain/entities/application";
import { ApplicationId } from "../../../domain/valueObjects/id";
import { ApplicationDataMapper } from "../../../application/ports/dataMappers/application";
import { AuthContextType } from "../../../application/auth/authContext";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "/api";

export class HttpApplicationDataMapper implements ApplicationDataMapper {
  private baseUrl: string;
  constructor(baseUrl: string = apiBaseUrl) {
    this.baseUrl = baseUrl;
  }

  async insert(entity: Application, auth: AuthContextType): Promise<void> {
    const token = await auth.getToken();

    const body = {
      vacancy_id: entity.vacancyId,
      cover_letter: entity.coverLetter,
    };

    const res = await fetch(`${this.baseUrl}/users/me/applications`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error(
        `Failed to insert application: ${res.status} ${res.statusText}`,
      );
    }
  }

  async update(
    id: ApplicationId,
    changes: Partial<Application>,
    auth: AuthContextType,
  ): Promise<void> {
    const token = await auth.getToken();

    const coverLetter = changes.coverLetter;

    if (coverLetter === undefined) {
      return;
    }

    const body = { cover_letter: coverLetter };

    const res = await fetch(`${this.baseUrl}/users/me/applications/${id}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error(
        `Failed to update application ${id}: ${res.status} ${res.statusText}`,
      );
    }
  }

  async delete(id: ApplicationId, auth: AuthContextType): Promise<void> {
    const token = await auth.getToken();

    const res = await fetch(`${this.baseUrl}/users/me/applications/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      throw new Error(
        `Failed to delete application ${id}: ${res.status} ${res.statusText}`,
      );
    }
  }
}
