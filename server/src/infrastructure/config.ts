import { z } from 'zod';

const optional = z
  .string()
  .optional()
  .transform((value) => value || undefined);

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(6677),
  ALLOWED_ORIGINS: z.string().default('http://localhost:5173'),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  DB_HOST: optional,
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: optional,
  DB_PASS: z.string().default(''),
  DB_NAME: optional,
  SMTP_HOST: z.string().default('smtp.gmail.com'),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z.enum(['true', 'false']).default('false'),
  SMTP_USER: optional,
  SMTP_PASS: optional,
  DISCORD_WEBHOOK_URL: optional,
});

export function loadConfig(source: NodeJS.ProcessEnv) {
  const env = schema.parse(source);

  const database =
    env.DB_HOST && env.DB_USER && env.DB_NAME
      ? { host: env.DB_HOST, port: env.DB_PORT, user: env.DB_USER, password: env.DB_PASS, database: env.DB_NAME }
      : undefined;

  const hasNotifier = Boolean((env.SMTP_USER && env.SMTP_PASS) || env.DISCORD_WEBHOOK_URL);
  if (env.NODE_ENV === 'production' && !database && !hasNotifier) {
    throw new Error('En producción hace falta base de datos (DB_*), correo (SMTP_*) o DISCORD_WEBHOOK_URL.');
  }

  return {
    port: env.PORT,
    trustProxy: env.TRUST_PROXY,
    allowedOrigins: env.ALLOWED_ORIGINS.split(',').map((origin) => origin.trim()),
    database,
    requireDelivery: env.NODE_ENV === 'production' && !database,
    smtp:
      env.SMTP_USER && env.SMTP_PASS
        ? {
            host: env.SMTP_HOST,
            port: env.SMTP_PORT,
            secure: env.SMTP_SECURE === 'true',
            user: env.SMTP_USER,
            pass: env.SMTP_PASS,
          }
        : undefined,
    discordWebhookUrl: env.DISCORD_WEBHOOK_URL,
  };
}

export type Config = ReturnType<typeof loadConfig>;
