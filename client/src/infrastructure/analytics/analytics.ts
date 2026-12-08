/** Google Analytics y Microsoft Clarity. Solo se cargan si hay identificadores configurados. */

declare global {
  interface Window {
    dataLayer?: unknown[];
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
  }
}

function injectScript(src: string): void {
  const script = document.createElement('script');
  script.async = true;
  script.src = src;
  document.head.append(script);
}

export function startAnalytics({ gaId, clarityId }: { gaId?: string; clarityId?: string }): void {
  if (gaId) {
    window.dataLayer = window.dataLayer ?? [];
    const dataLayer = window.dataLayer;
    // gtag.js exige recibir el objeto `arguments`, no un arreglo.
    const gtag: (...args: unknown[]) => void = function () {
      // eslint-disable-next-line prefer-rest-params
      dataLayer.push(arguments);
    };
    gtag('js', new Date());
    gtag('config', gaId);
    injectScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`);
  }

  if (clarityId) {
    window.clarity =
      window.clarity ??
      Object.assign((...args: unknown[]) => void (window.clarity!.q ??= []).push(args), {});
    injectScript(`https://www.clarity.ms/tag/${encodeURIComponent(clarityId)}`);
  }
}
