/** Elementos comunes a todas las páginas: cabecera, pie y botón de WhatsApp. */
import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ambientSound, catalog } from '../../app/container';

const NAVIGATION = [
  { to: '/solutions', label: 'Soluciones' },
  { to: '/#proyectos', label: 'Proyectos' },
  { to: '/philosophy', label: 'Filosofía' },
  { to: '/intake', label: 'Contacto' },
];

function SoundToggle() {
  const [on, setOn] = useState(ambientSound.isOn);
  return (
    <button className="sound" type="button" aria-pressed={on} onClick={() => void ambientSound.toggle().then(setOn)}>
      <span className="sound__bars" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      Sonido: {on ? 'sí' : 'no'}
    </button>
  );
}

export function Header() {
  const [openAt, setOpenAt] = useState<string | null>(null);
  const location = useLocation();
  const here = location.pathname + location.hash;
  const open = openAt === here;
  const { name } = catalog.company();

  return (
    <header className="header">
      <Link className="header__brand" to="/">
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
        {open ? 'Cerrar' : 'Menú'}
      </button>
      <nav id="menu" className={open ? 'header__nav is-open' : 'header__nav'} aria-label="Principal">
        {NAVIGATION.map((item) =>
          item.to.includes('#') ? (
            <Link key={item.to} to={item.to} onClick={() => setOpenAt(null)}>
              {item.label}
            </Link>
          ) : (
            <NavLink key={item.to} to={item.to} onClick={() => setOpenAt(null)}>
              {item.label}
            </NavLink>
          ),
        )}
        <SoundToggle />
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
