/** Raíz de composición del servidor: la usan el proceso local y la función de Vercel. */
import { createSubmitProjectRequest } from './application/submitProjectRequest.js';
import type { Logger, Notifier, ProjectRequestRepository } from './domain/projectRequest.js';
import { loadConfig } from './infrastructure/config.js';
import { DiscordNotifier, SmtpNotifier } from './infrastructure/notifiers.js';
import { InMemoryProjectRequestRepository, MySqlProjectRequestRepository } from './infrastructure/repositories.js';
import { createApp } from './interfaces/http/app.js';

export function compose(env: NodeJS.ProcessEnv) {
  const config = loadConfig(env);
  const logger: Logger = { error: (message, error) => console.error(message, error) };

  const notifiers: Notifier[] = [];
  if (config.smtp) notifiers.push(new SmtpNotifier(config.smtp));
  if (config.discordWebhookUrl) notifiers.push(new DiscordNotifier(config.discordWebhookUrl));

  let repository: ProjectRequestRepository;
  if (config.database) {
    repository = new MySqlProjectRequestRepository(config.database);
  } else {
    console.warn('Sin base de datos configurada: las solicitudes no se guardan de forma permanente.');
    repository = new InMemoryProjectRequestRepository();
  }

  const app = createApp({
    // Sin base de datos, el aviso es la única copia: si no sale, la petición debe fallar.
    submit: createSubmitProjectRequest({ repository, notifiers, logger, requireDelivery: config.requireDelivery }),
    allowedOrigins: config.allowedOrigins,
    trustProxy: config.trustProxy,
    logger,
  });

  return { app, port: config.port };
}
