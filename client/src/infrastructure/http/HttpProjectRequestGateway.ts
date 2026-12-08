import type { ProjectRequestGateway } from '../../domain/ports';
import type { ProjectRequest } from '../../domain/projectRequest';

const TIMEOUT_MS = 15_000;

/** Habla con `POST /api/projects/submit`, el mismo contrato que usaba la V2. */
export class HttpProjectRequestGateway implements ProjectRequestGateway {
  constructor(private readonly endpoint: string) {}

  async send(request: ProjectRequest): Promise<void> {
    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify({
        name: request.name.trim(),
        email: request.email.trim(),
        company: request.company.trim(),
        project_type: request.services,
        description: request.description.trim(),
        budget_range: `$${request.budget}`,
      }),
    });

    if (!response.ok) throw new Error(`El servidor respondió ${response.status}`);
  }
}
