import type { Logger, Notifier, ProjectRequest, ProjectRequestRepository } from '../domain/projectRequest.js';

interface Dependencies {
  repository: ProjectRequestRepository;
  notifiers: readonly Notifier[];
  logger: Logger;
  /** Falla si ningún aviso se entrega (cuando no hay base de datos que conserve la solicitud). */
  requireDelivery?: boolean;
}

/**
 * Guarda la solicitud y avisa. Un fallo al avisar no pierde la solicitud ni hace fallar la petición.
 */
export function createSubmitProjectRequest({ repository, notifiers, logger, requireDelivery = false }: Dependencies) {
  return async (request: ProjectRequest): Promise<{ id: number }> => {
    const id = await repository.save(request);

    const results = await Promise.allSettled(notifiers.map((notifier) => notifier.notify(request)));
    for (const result of results) {
      if (result.status === 'rejected') logger.error(`No se pudo notificar la solicitud ${id}`, result.reason);
    }

    if (requireDelivery && !results.some((result) => result.status === 'fulfilled')) {
      throw new Error('La solicitud no se guardó ni se pudo enviar');
    }

    return { id };
  };
}

export type SubmitProjectRequest = ReturnType<typeof createSubmitProjectRequest>;
