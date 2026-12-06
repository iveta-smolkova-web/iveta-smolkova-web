import { site } from './site';

/** Strukturovaná data o Ivetě a její praxi, vkládají se na každou stránku. */
export function agentJsonLd(siteUrl: string) {
  const url = siteUrl.replace(/\/$/, '');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': `${url}/#iveta`,
        name: site.name,
        jobTitle: site.role,
        image: `${url}/brand/iveta-portrait.jpg`,
        url,
        telephone: site.phoneHref.replace('tel:', ''),
        email: site.email,
        worksFor: { '@id': `${url}/#agent` },
        areaServed: ['Olomouc', 'Olomoucký kraj', 'Brno', 'Zlín'],
        sameAs: [site.srealityUrl],
      },
      {
        '@type': ['RealEstateAgent', 'LocalBusiness'],
        '@id': `${url}/#agent`,
        name: `${site.name} – realitní makléřka`,
        image: `${url}/brand/iveta-logo-full.png`,
        url,
        telephone: site.phoneHref.replace('tel:', ''),
        email: site.email,
        address: {
          '@type': 'PostalAddress',
          streetAddress: site.address.street,
          addressLocality: 'Olomouc',
          addressRegion: 'Olomoucký kraj',
          postalCode: site.address.zip,
          addressCountry: 'CZ',
        },
        parentOrganization: { '@type': 'Organization', name: site.partner },
        employee: { '@id': `${url}/#iveta` },
        sameAs: [site.srealityUrl],
      },
    ],
  };
}

export function faqJsonLd(faqs: readonly { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}
