import type { ProjectRequestGateway } from '../domain/ports';
import {
  validateProjectRequest,
  type ProjectRequest,
  type ProjectRequestErrors,
} from '../domain/projectRequest';

export type SubmitResult =
  | { status: 'sent' }
  | { status: 'invalid'; errors: ProjectRequestErrors }
  | { status: 'failed' };

export function createSubmitProjectRequest(gateway: ProjectRequestGateway) {
  return async (request: ProjectRequest): Promise<SubmitResult> => {
    const errors = validateProjectRequest(request);
    if (Object.keys(errors).length > 0) return { status: 'invalid', errors };

    try {
      await gateway.send(request);
      return { status: 'sent' };
    } catch (error) {
      console.error('No se pudo enviar la solicitud', error);
      return { status: 'failed' };
    }
  };
}
