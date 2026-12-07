import { BRAND } from '../brand';
import { isModifiedClick, toolPath } from '../utils/route';

const CONTACT_EMAIL = BRAND.contactEmail;

/** The privacy page at /privacy. Keep it in step with what the site really does (analytics, outside calls). */
export function PrivacyView({ onSelectTool }: { onSelectTool: (id: string) => void }) {
  const toolLink = (id: string, name: string) => (
    <a
      href={toolPath(id)}
      onClick={(e) => {
        if (isModifiedClick(e)) return;
        e.preventDefault();
        onSelectTool(id);
      }}
    >
      {name}
    </a>
  );
  return (
    <article className="privacy-page">
      <h1 className="tool-title">Privacy</h1>
      <p className="tool-description">
        {BRAND.product} is made so that what you work on stays on your device. This page says exactly what happens
        to your data.
      </p>

      <h2>Your data stays in your browser</h2>
      <ul>
        <li>Every tool runs in your browser. What you paste, type or open is processed on your device.</li>
        <li>Nothing you paste is uploaded to us or stored on a server. There are no accounts and no sign-in.</li>
        <li>
          Your settings (theme, favourites, recently used tools and some tool inputs) are kept in your browser's own
          storage, on your device only. Clearing your browser's site data removes them.
        </li>
      </ul>

      <h2>No cookies, no tracking</h2>
      <p>
        The site sets no cookies and shows no ads. Visits are counted with Cloudflare Web Analytics, which uses no
        cookies and does not follow you across sites; it records page views, not what you put into the tools.
      </p>

      <h2>Tools that contact other sites</h2>
      <p>A few tools must reach the internet to do their job. They do so only when you use them, straight from your browser:</p>
      <ul>
        <li>
          {toolLink('api-tester', 'API Tester')}: sends the request you build to the address you enter.
        </li>
        <li>
          {toolLink('network-diagnostics', 'DNS, Port & SSL Checker')}: looks up DNS records over DNS-over-HTTPS
          through Cloudflare (<code>cloudflare-dns.com</code>) or Google (<code>dns.google</code>), and fetches the
          address you enter when you check its headers.
        </li>
        <li>
          {toolLink('exchange-rate', 'Currency Converter')}: downloads current exchange rates from{' '}
          <code>frankfurter.dev</code>.
        </li>
      </ul>
      <p>Those services see your IP address and what you asked them for, under their own privacy policies.</p>

      <h2>Hosting</h2>
      <p>
        The site is served by Cloudflare Pages. Like any web host, Cloudflare handles your IP address and browser
        details to deliver the pages and protect the site from abuse.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about privacy: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. Found a security issue? See{' '}
        <a href="/.well-known/security.txt">security.txt</a>.
      </p>
      <p className="muted">
        {BRAND.studio} · {BRAND.developer} · Last updated December 2026
      </p>
    </article>
  );
}
