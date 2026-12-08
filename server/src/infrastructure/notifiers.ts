import nodemailer from 'nodemailer';
import type { Notifier, ProjectRequest } from '../domain/projectRequest.js';
import type { Config } from './config.js';

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ENTITIES[char]!);

export function adminEmailHtml(request: ProjectRequest): string {
  const rows: [string, string][] = [
    ['Cliente', `${request.name} (${request.email})`],
    ['Empresa', request.company || 'N/A'],
    ['Servicios', request.projectTypes.join(', ')],
    ['Presupuesto', request.budgetRange || 'N/A'],
    ['Descripción', request.description || 'Sin descripción'],
  ];
  return `<h1>Nueva solicitud de proyecto</h1>${rows
    .map(([label, value]) => `<p><strong>${label}:</strong> ${escapeHtml(value)}</p>`)
    .join('')}`;
}

export class SmtpNotifier implements Notifier {
  private readonly transporter;

  constructor(private readonly smtp: NonNullable<Config['smtp']>) {
    this.transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: { user: smtp.user, pass: smtp.pass },
    });
  }

  async notify(request: ProjectRequest): Promise<void> {
    await this.transporter.sendMail({
      from: { name: 'Fantasma Digital', address: this.smtp.user },
      to: this.smtp.user,
      replyTo: request.email,
      subject: `Nueva solicitud - ${request.name}`,
      html: adminEmailHtml(request),
    });

    // La respuesta automática no repite texto del visitante, para que no sirva para enviar spam.
    await this.transporter.sendMail({
      from: { name: 'Fantasma Digital', address: this.smtp.user },
      to: request.email,
      subject: 'Recibimos tu solicitud - Fantasma Digital',
      text: 'Recibimos tu solicitud. Te responderemos en menos de 24 horas hábiles.\n\nFantasma Digital',
    });
  }
}

export class DiscordNotifier implements Notifier {
  constructor(private readonly webhookUrl: string) {}

  async notify(request: ProjectRequest): Promise<void> {
    const field = (name: string, value: string) => ({ name, value: value.slice(0, 1024) });
    const response = await fetch(this.webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(8_000),
      body: JSON.stringify({
        allowed_mentions: { parse: [] },
        embeds: [
          {
            title: 'Nueva solicitud de proyecto',
            color: 0xfab61e,
            fields: [
              field('Cliente', request.name),
              field('Email', request.email),
              field('Empresa', request.company || 'No especificada'),
              field('Servicios', request.projectTypes.join(', ')),
              field('Presupuesto', request.budgetRange || 'N/A'),
              field('Descripción', request.description || 'Sin descripción'),
            ],
          },
        ],
      }),
    });
    if (!response.ok) throw new Error(`Discord respondió ${response.status}`);
  }
}
