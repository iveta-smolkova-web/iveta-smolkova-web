// Zástupné obrázky vygenerované z modelu Ivetiny podoby (s jejím souhlasem).
// Jen pro návrhy a testovací adresu. Před přepnutím na ostrou doménu je nahradí fotky z focení:
// stačí vyměnit soubory a popisy tady, stránky berou obrázky jen odsud.
import type { ImageMetadata } from 'astro';
import heroVyskaHalenka from './hero-vyska-halenka.webp';
import heroVyskaSako from './hero-vyska-sako.webp';
import heroSirkaSako from './hero-sirka-sako.webp';
import heroSirkaHalenka from './hero-sirka-halenka.webp';
import jednaniKancelar from './jednani-kancelar.webp';
import jednaniKuchyn from './jednani-kuchyn.webp';
import prohlidkaByt from './prohlidka-byt.webp';
import prohlidkaDvere from './prohlidka-dvere.webp';
import portretSako from './portret-sako.webp';
import portretHalenka from './portret-halenka.webp';
import detailKliceRuka from './detail-klice-ruka.webp';
import detailKliceStul from './detail-klice-stul.webp';
import vyrezHalenkaBila from './vyrez/halenka-bila.webp';
import vyrezSako from './vyrez/sako.webp';
import vyrezHalenkaCerna from './vyrez/halenka-cerna.webp';
import vyrezKlice from './vyrez/klice.webp';
import vyrezProhlidka from './vyrez/prohlidka.webp';

export interface Placeholder {
  src: ImageMetadata;
  alt: string;
  /** Proč obrázek zatím na webu není. */
  defect?: string;
}

export const placeholders = {
  heroVyskaHalenka: { src: heroVyskaHalenka, alt: 'Mgr. Iveta Smolková v bílé halence ve světlém bytě' },
  heroVyskaSako: {
    src: heroVyskaSako,
    alt: 'Mgr. Iveta Smolková v modrém saku v obývacím pokoji',
    defect: 'V horní části je vložený nesmyslný text.',
  },
  heroSirkaSako: {
    src: heroSirkaSako,
    alt: 'Mgr. Iveta Smolková v modrém saku, vedle světlý obývací pokoj',
    defect: 'Dvojobraz s vloženým nesmyslným textem.',
  },
  heroSirkaHalenka: {
    src: heroSirkaHalenka,
    alt: 'Mgr. Iveta Smolková v bílé halence, vedle výhled z okna bytu',
    defect: 'Dvojobraz s vloženým nesmyslným textem.',
  },
  jednaniKancelar: { src: jednaniKancelar, alt: 'Mgr. Iveta Smolková u stolu při jednání s klienty' },
  jednaniKuchyn: { src: jednaniKuchyn, alt: 'Mgr. Iveta Smolková prochází s klientkou dokumenty u kuchyňského stolu' },
  prohlidkaByt: { src: prohlidkaByt, alt: 'Mgr. Iveta Smolková provází zájemce prázdným světlým bytem' },
  prohlidkaDvere: { src: prohlidkaDvere, alt: 'Mgr. Iveta Smolková vítá zájemce ve dveřích bytu' },
  portretSako: { src: portretSako, alt: 'Portrét Mgr. Ivety Smolkové v petrolejovém saku' },
  portretHalenka: { src: portretHalenka, alt: 'Portrét Mgr. Ivety Smolkové v černé halence' },
  detailKliceRuka: { src: detailKliceRuka, alt: 'Mgr. Iveta Smolková podává klíče od bytu' },
  detailKliceStul: {
    src: detailKliceStul,
    alt: 'Klíče, model domku a smlouva na stole',
    defect: 'Na smlouvě je čitelný nesmyslný text.',
  },
  // Postavy vyříznuté z obrázků výše (průhledné pozadí), pro komponentu Cutout.
  vyrezHalenkaBila: { src: vyrezHalenkaBila, alt: 'Mgr. Iveta Smolková v bílé halence' },
  vyrezSako: { src: vyrezSako, alt: 'Mgr. Iveta Smolková v modrém saku' },
  vyrezHalenkaCerna: { src: vyrezHalenkaCerna, alt: 'Mgr. Iveta Smolková v černé halence' },
  vyrezKlice: { src: vyrezKlice, alt: 'Mgr. Iveta Smolková podává klíče od bytu' },
  vyrezProhlidka: { src: vyrezProhlidka, alt: 'Mgr. Iveta Smolková ukazuje na nabídku nemovitostí' },
} satisfies Record<string, Placeholder>;
