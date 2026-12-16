import { site } from './site';
import { services } from './content';

const profiles = [site.srealityUrl, site.proradostUrl, ...site.social.map((x) => x.href)];
const about =
  'Mgr. Iveta Smolková je realitní makléřka z Olomouce. Realitám se věnuje 12 let, prodává a pronajímá byty, domy a pozemky na Olomoucku, v Brně, ve Zlíně a v Ostravě. Prodej vede osobně od ocenění po předání klíčů. Je smluvní partnerkou REALITY PRORADOST s.r.o.';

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
        honorificPrefix: 'Mgr.',
        givenName: 'Iveta',
        familyName: 'Smolková',
        alternateName: 'Iveta Smolková',
        description: about,
        jobTitle: site.role,
        knowsLanguage: 'cs',
        knowsAbout: ['prodej nemovitostí', 'pronájem nemovitostí', 'ocenění nemovitosti', 'homestaging', 'realitní trh na Olomoucku'],
        image: `${url}/brand/iveta-portrait.jpg`,
        url,
        telephone: site.phoneHref.replace('tel:', ''),
        email: site.email,
        worksFor: { '@id': `${url}/#agent` },
        areaServed: ['Olomouc', 'Olomoucký kraj', 'Brno', 'Zlín', 'Ostrava'],
        sameAs: profiles,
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
          addressLocality: 'Olomouc',
          addressRegion: 'Olomoucký kraj',
          addressCountry: 'CZ',
        },
        parentOrganization: { '@type': 'Organization', name: site.partner },
        employee: { '@id': `${url}/#iveta` },
        founder: { '@id': `${url}/#iveta` },
        description: about,
        areaServed: ['Olomouc', 'Olomoucký kraj', 'Brno', 'Zlín', 'Ostrava'],
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Realitní služby',
          itemListElement: services.map((x) => ({
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: x.title, description: x.text },
          })),
        },
        sameAs: profiles,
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

/** Strukturovaná data inzerátu na jeho detailu. */
export function listingJsonLd(
  siteUrl: string,
  listing: {
    slug: string;
    title: string;
    description: string;
    price: number | null;
    status: string;
    first_seen_at: string;
  },
  images: string[],
) {
  const url = siteUrl.replace(/\/$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: listing.title,
    description: listing.description,
    url: `${url}/nabidka/${listing.slug}`,
    datePosted: listing.first_seen_at.slice(0, 10),
    image: images,
    ...(listing.price != null &&
      listing.status !== 'sold' && {
        offers: {
          '@type': 'Offer',
          price: listing.price,
          priceCurrency: 'CZK',
          availability:
            listing.status === 'active' ? 'https://schema.org/InStock' : 'https://schema.org/LimitedAvailability',
          seller: { '@id': `${url}/#agent` },
        },
      }),
  };
}

/** Strukturovaná data služby (stránky Prodej a Pronájem). Poskytovatelem je Iveta z agentJsonLd. */
export function serviceJsonLd(siteUrl: string, service: { name: string; description: string; path: string }) {
  const url = siteUrl.replace(/\/$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.name,
    description: service.description,
    url: `${url}${service.path}`,
    provider: { '@id': `${url}/#agent` },
    areaServed: ['Olomouc', 'Olomoucký kraj', 'Brno', 'Zlín', 'Ostrava'],
  };
}

/** Strukturovaná data článku. Autorkou je Iveta z agentJsonLd. */
export function articleJsonLd(
  siteUrl: string,
  article: { slug: string; title: string; description: string; date: string; modified: string },
) {
  const url = siteUrl.replace(/\/$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    datePublished: article.date,
    dateModified: article.modified,
    inLanguage: 'cs',
    mainEntityOfPage: `${url}/blog/${article.slug}`,
    author: { '@id': `${url}/#iveta` },
    publisher: { '@id': `${url}/#agent` },
  };
}
