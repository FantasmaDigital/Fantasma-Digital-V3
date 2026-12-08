/** Solicitud de proyecto y sus reglas de validación. El servidor las vuelve a aplicar. */

export interface ProjectRequest {
  name: string;
  email: string;
  company: string;
  services: string[];
  description: string;
  budget: number;
}

export type ProjectRequestErrors = Partial<Record<keyof ProjectRequest, string>>;

export const BUDGET_RANGE = { min: 40, max: 25_000, initial: 5_000 } as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateProjectRequest(request: ProjectRequest): ProjectRequestErrors {
  const errors: ProjectRequestErrors = {};

  if (request.name.trim().length < 2) errors.name = 'Escribe al menos 2 caracteres.';
  if (!EMAIL_PATTERN.test(request.email.trim())) errors.email = 'Escribe un correo válido.';
  if (request.services.length === 0) errors.services = 'Elige al menos un servicio.';
  if (request.budget < BUDGET_RANGE.min || request.budget > BUDGET_RANGE.max) {
    errors.budget = `El presupuesto va de $${BUDGET_RANGE.min} a $${BUDGET_RANGE.max}.`;
  }

  return errors;
}
