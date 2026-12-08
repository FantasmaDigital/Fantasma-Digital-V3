/** Elementos comunes a todas las páginas: cabecera, pie y botón de WhatsApp. */
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { catalog } from '../../app/container';
import { lockScroll } from '../hooks/motion';

const NAVIGATION = [
  { to: '/solutions', label: 'Soluciones' },
  { to: '/#proyectos', label: 'Proyectos' },
  { to: '/#zenith', label: 'Zenith' },
  { to: '/philosophy', label: 'Filosofía' },
  { to: '/intake', label: 'Contacto' },
];

export function Header() {
  const [openAt, setOpenAt] = useState<string | null>(null);
  const location = useLocation();
  const here = location.pathname + location.hash;
  const open = openAt === here;
  const { name, city, socials } = catalog.company();

  useEffect(() => {
    if (!open) return;
    const close = () => setOpenAt(null);
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close();
    const desktop = window.matchMedia('(min-width: 861px)');
    lockScroll(true);
    window.addEventListener('keydown', onKey);
    desktop.addEventListener('change', close);
    return () => {
      lockScroll(false);
      window.removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', close);
    };
  }, [open]);

  return (
    <header className="header">
      <Link className="header__brand" to="/" onClick={() => setOpenAt(null)}>
        <img src="/brand/logo.png" alt="" width="30" height="28" />
        <span>{name}</span>
      </Link>
      <button
        className="header__toggle"
        type="button"
        aria-expanded={open}
        aria-controls="menu"
        onClick={() => setOpenAt(open ? null : here)}
      >
        <span className="visually-hidden">{open ? 'Cerrar menú' : 'Abrir menú'}</span>
        <i aria-hidden="true" />
        <i aria-hidden="true" />
      </button>
      <nav id="menu" className={open ? 'header__nav is-open' : 'header__nav'} aria-label="Principal">
        {NAVIGATION.map((item) =>
          item.to.includes('#') ? (
            <Link key={item.to} to={item.to} className={item.to === '/#zenith' ? 'is-product' : undefined} onClick={() => setOpenAt(null)}>
              {item.label}
            </Link>
          ) : (
            <NavLink key={item.to} to={item.to} onClick={() => setOpenAt(null)}>
              {item.label}
            </NavLink>
          ),
        )}
        <div className="menu__extra">
          <Link className="button button--solid" to="/intake" onClick={() => setOpenAt(null)}>
            Iniciar proyecto
          </Link>
          <a className="button" href={catalog.whatsappUrl()} target="_blank" rel="noreferrer">
            Escribir por WhatsApp
          </a>
          <ul>
            {socials.map((social) => (
              <li key={social.label}>
                <a href={social.href} target="_blank" rel="noreferrer">
                  {social.label}
                </a>
              </li>
            ))}
          </ul>
          <p>{city}</p>
        </div>
      </nav>
    </header>
  );
}

export function Footer() {
  const company = catalog.company();
  return (
    <footer className="footer">
      <div className="footer__cta">
        <p className="eyebrow">Respondemos en menos de 24 horas hábiles. Sin compromiso.</p>
        <Link className="footer__headline" to="/intake">
          Comencemos
          <br />
          algo grande →
        </Link>
      </div>
      <div className="footer__meta">
        <span>
          © {new Date().getFullYear()} {company.name} · {company.city}
        </span>
        <ul>
          <li>
            <a href={catalog.product().url} target="_blank" rel="noopener">
              {catalog.product().name}
            </a>
          </li>
          {company.socials.map((social) => (
            <li key={social.label}>
              <a href={social.href} target="_blank" rel="noreferrer">
                {social.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}

export function WhatsAppButton() {
  return (
    <a
      className="whatsapp"
      href={catalog.whatsappUrl()}
      target="_blank"
      rel="noreferrer"
      aria-label="Escribir por WhatsApp"
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
          d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3Zm-3 5c.5 3.6 3.4 6.5 7 7l1-1.6-2.2-1.1-1 1c-1.4-.6-2.5-1.7-3.1-3.1l1-1L10.600 7 9 8Z"
        />
      </svg>
      <span>WhatsApp</span>
    </a>
  );
}
