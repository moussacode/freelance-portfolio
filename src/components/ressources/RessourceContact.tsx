'use client';

import { Accented } from '@/components/Accented';
import { useApp } from '@/components/AppContext';
import { useContent } from '@/components/ContentContext';
import { TLink } from '@/components/TLink';
import { buildWhatsAppLink } from '@/lib/contact';

/** Fin de page d'une ressource : mène à une action de contact (WhatsApp, ou devis). */
export function RessourceContact() {
  const { locale, dict } = useApp();
  const { settings } = useContent();
  const wa = buildWhatsAppLink(settings, { context: 'contact', lang: locale });
  const t = dict.ressources;
  return (
    <section className="rs-contact" aria-labelledby="rs-contact-title">
      <h2 id="rs-contact-title">
        <Accented text={t.contactTitle} />
      </h2>
      <p>{t.contactLead}</p>
      <div className="rs-contact__actions">
        {wa && (
          <a className="btn btn--wa btn--big" href={wa} target="_blank" rel="noopener noreferrer">
            {dict.hero.primary}
            <span className="sr"> ({dict.a11y.newTab})</span>
          </a>
        )}
        <TLink className={wa ? 'btn btn--big' : 'btn btn--solid btn--big'} href={`/${locale}#contact`}>
          {dict.nav.quote}
        </TLink>
      </div>
    </section>
  );
}
