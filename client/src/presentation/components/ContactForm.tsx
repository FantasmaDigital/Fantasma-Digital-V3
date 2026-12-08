import { useState, type FormEvent } from 'react';
import { catalog, submitProjectRequest } from '../../app/container';
import { BUDGET_RANGE, type ProjectRequest, type ProjectRequestErrors } from '../../domain/projectRequest';

const EMPTY: ProjectRequest = {
  name: '',
  email: '',
  company: '',
  services: [],
  description: '',
  budget: BUDGET_RANGE.initial,
};

type Status = 'idle' | 'sending' | 'sent' | 'failed';

export function ContactForm() {
  const [request, setRequest] = useState<ProjectRequest>(EMPTY);
  const [errors, setErrors] = useState<ProjectRequestErrors>({});
  const [status, setStatus] = useState<Status>('idle');

  const set = <K extends keyof ProjectRequest>(field: K, value: ProjectRequest[K]) => {
    setRequest((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const toggleService = (title: string) =>
    set(
      'services',
      request.services.includes(title)
        ? request.services.filter((service) => service !== title)
        : [...request.services, title],
    );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setStatus('sending');
    const result = await submitProjectRequest(request);
    if (result.status === 'invalid') {
      setErrors(result.errors);
      setStatus('idle');
      return;
    }
    if (result.status === 'sent') setRequest(EMPTY);
    setStatus(result.status);
  };

  if (status === 'sent') {
    return (
      <div className="form__done" role="status">
        <h2>Señal recibida.</h2>
        <p>Respondemos en menos de 24 horas hábiles.</p>
        <button className="button" type="button" onClick={() => setStatus('idle')}>
          Enviar otra solicitud
        </button>
      </div>
    );
  }

  const field = (
    name: 'name' | 'email' | 'company',
    label: string,
    type: string,
    autoComplete: string,
  ) => (
    <label className="form__field">
      <span>{label}</span>
      <input
        name={name}
        type={type}
        autoComplete={autoComplete}
        maxLength={120}
        value={request[name]}
        aria-invalid={Boolean(errors[name])}
        onChange={(event) => set(name, event.target.value)}
      />
      {errors[name] && <small role="alert">{errors[name]}</small>}
    </label>
  );

  return (
    <form className="form" onSubmit={submit} noValidate>
      {field('name', 'Tu nombre o el de tu proyecto', 'text', 'name')}
      {field('email', 'Tu correo electrónico', 'email', 'email')}
      {field('company', 'Empresa u organización (opcional)', 'text', 'organization')}

      <fieldset className="form__services">
        <legend>¿Qué necesitas construir?</legend>
        {catalog.services().map((service) => (
          <label key={service.slug}>
            <input
              type="checkbox"
              checked={request.services.includes(service.title)}
              onChange={() => toggleService(service.title)}
            />
            <span>{service.title}</span>
          </label>
        ))}
        {errors.services && <small role="alert">{errors.services}</small>}
      </fieldset>

      <label className="form__field">
        <span>¿Cuál es tu visión u objetivo?</span>
        <textarea
          rows={5}
          maxLength={3000}
          value={request.description}
          onChange={(event) => set('description', event.target.value)}
        />
      </label>

      <label className="form__field">
        <span>Presupuesto estimado: ${request.budget.toLocaleString('en-US')}</span>
        <input
          type="range"
          min={BUDGET_RANGE.min}
          max={BUDGET_RANGE.max}
          step={20}
          value={request.budget}
          onChange={(event) => set('budget', Number(event.target.value))}
        />
        {errors.budget && <small role="alert">{errors.budget}</small>}
      </label>

      {status === 'failed' && (
        <p className="form__error" role="alert">
          No pudimos enviar tu solicitud. Inténtalo de nuevo o{' '}
          <a href={catalog.whatsappUrl()} target="_blank" rel="noreferrer">
            escríbenos por WhatsApp
          </a>
          .
        </p>
      )}
      <button className="button button--solid" type="submit" disabled={status === 'sending'}>
        {status === 'sending' ? 'Enviando…' : 'Enviar solicitud'}
      </button>
    </form>
  );
}
