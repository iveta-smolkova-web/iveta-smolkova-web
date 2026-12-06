// Texty, které se používají na úvodní stránce i v souborech pro vyhledávače a AI (llms.txt).
// Měnit jen tady, ať se obojí nerozejde.

// Osm služeb z původního webu, texty zkrácené a bez slibů, které nejdou doložit.
export const services = [
  { icon: 'house', pik: 'servis', title: 'Kompletní realitní servis', text: 'Postarám se o celý prodej nebo pronájem. Vy do něj dáte minimum času.' },
  { icon: 'messages-square', pik: 'konzultace', title: 'Konzultace vaší situace', text: 'Probereme, co potřebujete, a navrhnu postup, který vám bude sedět.' },
  { icon: 'hand-coins', pik: 'finance', title: 'Finanční poradenství', text: 'Doporučím finanční poradce, se kterými mám dobrou zkušenost.' },
  { icon: 'tag', pik: 'prodej', title: 'Nastavení prodeje', text: 'Cenu a strategii stavím na datech z trhu, ne na odhadu od oka.' },
  { icon: 'sofa', pik: 'homestaging', title: 'Homestaging', text: 'Připravím nemovitost tak, aby se kupcům líbila na první pohled.' },
  { icon: 'camera', pik: 'foto', title: 'Profesionální fotografie', text: 'Fotky, které ukážou to nejlepší z každé místnosti.' },
  { icon: 'video', pik: 'video', title: 'Videoprezentace', text: 'Video, díky kterému si zájemce byt projde ještě před prohlídkou.' },
  { icon: 'scale', pik: 'pravo', title: 'Právní podpora', text: 'Smlouvy, úschova kupní ceny i katastr pod dohledem právníků.' },
] as const;

// Čím se Iveta liší. Každý bod je konkrétní závazek, který jde ověřit, žádná přídavná jména.
// Vychází z toho, co už na webu bylo (služby, časté dotazy). Před spuštěním musí každý bod potvrdit Iveta.
export const differences = [
  { title: 'Jednáte jen se mnou', text: 'Od ocenění po předání klíčů. Žádný koordinátor ani call centrum, máte moje přímé číslo.' },
  { title: 'Cenu vám doložím', text: 'Ukážu vám, za kolik se podobné nemovitosti v okolí skutečně prodaly. Cenu nestavím na tom, co chcete slyšet.' },
  { title: 'Nemovitost nejdřív připravím', text: 'Homestaging, profesionální fotky a video. Do inzerce jde až ve chvíli, kdy vypadá nejlíp, jak může.' },
  { title: 'Prohlídky vedu já', text: 'Termíny domlouvám a zájemce provázím sama. Vy u toho být nemusíte.' },
  { title: 'Víte, co se děje', text: 'Pravidelně vám píšu, kolik lidí se ozvalo a co říkali na prohlídkách.' },
  { title: 'Ze smlouvy můžete odejít', text: 'Provizi znáte písemně předem. A když nemovitost v dohodnutém čase neprodám, odstoupíte bez sankcí.' },
] as const;

export const steps = [
  { n: '01', icon: 'message-circle', title: 'Ozvěte se mi', text: 'Zavolejte nebo napište. Žádné fotky ani dokumenty zatím nepotřebujete.' },
  { n: '02', icon: 'search-check', title: 'Probereme, co dává smysl', text: 'Přijedu se podívat a řeknu vám, za kolik a jak nemovitost prodat. Zdarma a nezávazně.' },
  { n: '03', icon: 'key-round', title: 'Postarám se o prodej', text: 'Inzerce, prohlídky, smlouvy i katastr. Vy přijdete podepsat a převzít peníze.' },
] as const;

// Skutečné reference převzaté ze stránky Reference na původním webu, krácené jen vypuštěním vět.
export const refs = [
  {
    quote:
      'Spolupráci hodnotíme z naší strany velice kladně, příjemné jednání a hlavně jednání na rovinu, přivedla mnoho potencionálních zájemců, nic nenutila, jednání bylo vždy rychlé, vstřícné a velmi ochotné.',
    name: 'Iva a Jakub',
    location: 'prodej bytu',
  },
  {
    quote:
      'Pozitivní přístup, milé vystupování, ochota při prodeji mého bytu v Litovli byla velmi příjemnou zkušeností s paní Smolkovou. Vše proběhlo v pořádku a mohu jen doporučit.',
    name: 'Dagmar',
    location: 'prodej bytu, Litovel',
  },
  {
    quote:
      'Byt byl prodán asi za měsíc za cenu, která dokonce předčila moje očekávání. Při prodeji druhého bytu v Olomouci – Lazcích už jsem se rovnou obrátil na tuto makléřku.',
    name: 'Zdeněk',
    location: 'prodej dvou bytů, Olomouc',
  },
  {
    quote:
      'Realitní služby paní Smolkové využívám po velmi dobré zkušenosti již opakovaně. Oceňuji především profesionalitu a seriózní jednání. Vím, že se na ni můžu ve všech ohledech spolehnout.',
    name: 'Iva',
    location: 'opakovaná spolupráce',
  },
  {
    quote:
      'Druhý den po prohlídce jsme se rozhodli pro koupi bytu, ještě téhož dne jsme podepisovali rezervační smlouvu. I po podpisu smluv a předání bytu se paní Smolková zajímala, zda-li potřebujeme s něčím pomoci.',
    name: 'Pavla a Lukáš',
    location: 'koupě bytu',
  },
];

// Celé znění referencí pro stránku /reference. Převzato ze stránky Reference na původním webu.
// Text je beze změn, opravená je jen interpunkce (uvozovky, mezery, chybějící závorka).
export const refsFull = [
  {
    quote:
      'Paní Ivetu Smolkovou jsem si vybral jak na základě kladných referencí od známého, tak i první schůzky, která už proběhla v mnou prodávaném bytě v Olomouci – Holici. Vše od nafocení bytu, přes vystavení inzerce a komunikaci se zájemci probíhalo přesně podle mých představ. Mile mě překvapila i časová flexibilita, snaha makléřky poradit i s méně standardními situacemi a zapálení pro danou věc. Byt byl prodán asi za měsíc za cenu, která dokonce předčila moje očekávání. Při prodeji druhého bytu v Olomouci – Lazcích už jsem se rovnou obrátil na tuto makléřku a i v tomto případě jsem ocenil hladký průběh celého prodeje. I přesto, že se jednalo o poměrně komplikovanou situaci (prodej bytu v dědictví, dědicové byli tři), vše proběhlo ke spokojenosti všech zúčastněných a Ivetu Smolkovou rádi doporučíme dalším zájemcům.',
    name: 'Zdeněk',
    location: 'prodej dvou bytů, Olomouc',
  },
  {
    quote:
      'S paní Smolkovou jsme spolupracovali celkem dlouhou dobu při prodeji našeho bytu. Spolupráci hodnotíme z naší strany velice kladně, příjemné jednání a hlavně jednání na rovinu, přivedla mnoho potencionálních zájemců, nic nenutila, jednání bylo vždy rychlé, vstřícné a velmi ochotné a to opravdu v kterýkoli den i hodinu. Popravdě jsem ani nevěřil, že takoví makléři ještě dnes existují a to jsem opravdu nedůvěřivý člověk. Ještě jednou děkujeme!',
    name: 'Iva a Jakub',
    location: 'prodej bytu',
  },
  {
    quote:
      'Vyhlídli jsme si byt na stránkách realitní kanceláře a ihned jsme kontaktovali paní Mgr. Smolkovou. Ta během pár dní domluvila prohlídku, na které nám předala veškeré důležité a podstatné informace k nemovitosti. Druhý den po prohlídce jsme se rozhodli pro koupi bytu, ještě téhož dne jsme podepisovali rezervační smlouvu. Pak už vše díky paní Mgr. Smolkové postupovalo rychle, doporučila nám i skvělého finančního poradce. I po podpisu smluv a předání bytu se paní Smolková zajímala, zda-li potřebujeme s něčím pomoci. Ještě jednou jí moc za vše děkujeme, protože díky ní jsme opravdu velice rychle bydleli. Všem můžeme doporučit.',
    name: 'Pavla a Lukáš',
    location: 'koupě bytu',
  },
  {
    quote:
      'Pozitivní přístup, milé vystupování, ochota při prodeji mého bytu v Litovli byla velmi příjemnou zkušeností s paní Smolkovou. Vše proběhlo v pořádku a mohu jen doporučit.',
    name: 'Dagmar',
    location: 'prodej bytu, Litovel',
  },
  {
    quote:
      'Realitní služby paní Smolkové využívám po velmi dobré zkušenosti již opakovaně. Oceňuji především profesionalitu a seriózní jednání. Vím, že se na ni můžu ve všech ohledech spolehnout.',
    name: 'Iva',
    location: 'opakovaná spolupráce',
  },
];

// Prodej krok za krokem pro stránku /prodej-nemovitosti. Nic nového netvrdí,
// skládá se ze služeb, rozdílů a častých dotazů v tomto souboru.
export const saleSteps = [
  { title: 'Ocenění', text: 'Přijedu se podívat a porovnám nemovitost s tím, co se v okolí skutečně prodalo. Řeknu vám cenu, za kterou má smysl ji nabídnout. Zdarma a nezávazně.' },
  { title: 'Dohoda na podmínkách', text: 'Provizi i to, co za ni dostanete, znáte písemně předem. Když nemovitost v dohodnutém čase neprodám, odstoupíte od smlouvy bez sankcí.' },
  { title: 'Příprava nemovitosti', text: 'Homestaging, profesionální fotky a video. Do inzerce jde nemovitost až ve chvíli, kdy vypadá nejlíp, jak může.' },
  { title: 'Inzerce a prohlídky', text: 'Termíny domlouvám a zájemce provázím sama. Pravidelně vám píšu, kolik lidí se ozvalo a co říkali.' },
  { title: 'Rezervace a kupní smlouva', text: 'Rezervační i kupní smlouvu připraví právníci. Vy podepisujete na předem domluvených schůzkách.' },
  { title: 'Úschova a katastr', text: 'Kupní cena jde přes advokátní nebo notářskou úschovu a uvolní se vám až po zápisu nového vlastníka. Návrh na vklad do katastru zařídím.' },
  { title: 'Předání', text: 'Nemovitost předám novému majiteli. Vy přijdete podepsat a převzít peníze.' },
] as const;

// Pronájem krok za krokem pro stránku /pronajem-nemovitosti. Vychází z obecných služeb výše.
// Před spuštěním musí Iveta potvrdit, že takhle pronájem opravdu vede.
export const rentSteps = [
  { title: 'Podívám se na byt', text: 'Přijedu, projdeme ho spolu a řeknu vám, za jaké nájemné má smysl ho nabídnout. Vycházím z toho, za kolik se v okolí skutečně pronajímá.' },
  { title: 'Připravím nabídku', text: 'Profesionální fotky a inzerát, ze kterého zájemce pozná, co ho čeká, ještě než přijde.' },
  { title: 'Provedu zájemce', text: 'Termíny prohlídek domlouvám a zájemce provázím sama. Vy u toho být nemusíte.' },
  { title: 'Nájemní smlouva', text: 'Smlouvu připraví právníci, se kterými spolupracuji. Dostanete ji k přečtení předem a všechno vám vysvětlím.' },
  { title: 'Předání bytu', text: 'Byt předám nájemníkovi a vy dostanete podklady k tomu, v jakém stavu ho přebíral.' },
] as const;

export const faqs = [
  {
    q: 'Kolik stojí vaše služby a jaká je provize?',
    a: 'Přesnou částku vám řeknu na první schůzce, ještě než cokoli podepíšete, a bude napsaná ve smlouvě. Je v ní všechno, co k prodeji patří. Ocenění, příprava nemovitosti, fotky a video, inzerce, prohlídky i právní servis. Nic dalšího nedoplácíte.',
  },
  {
    q: 'Kdo platí provizi, prodávající, nebo kupující?',
    a: 'Provizi hradí strana, se kterou mám podepsanou zprostředkovatelskou smlouvu, nejčastěji prodávající. Kdo co platí, víte předem a černé na bílém, žádné překvapení u podpisu.',
  },
  {
    q: 'Jak dlouho trvá prodej nemovitosti?',
    a: 'Záleží na nemovitosti, lokalitě a nastavené ceně. Dobře připravený a správně oceněný byt se obvykle prodá v řádu týdnů. Reálný odhad vám řeknu po prohlídce.',
  },
  {
    q: 'Co když se byt nepodaří prodat?',
    a: 'Smlouvu uzavírám s jasnými výstupy a milníky. Pokud nemovitost v dohodnutém čase neprodáme, máte právo od smlouvy bez sankcí odstoupit.',
  },
  {
    q: 'Jak stanovíte cenu nemovitosti?',
    a: 'Cenu stavím na reálných datech z dané lokality a z aktuální poptávky, ne na přání. Tržní odhad ceny vám udělám nezávazně a zdarma ještě před tím, než se do prodeje pustíme.',
  },
  {
    q: 'Co potřebuju k prodeji zděděného bytu?',
    a: 'Hlavní je mít pravomocně skončené dědické řízení a být zapsaný jako vlastník v katastru. Pak stačí výpis z katastru, nabývací titul (usnesení o dědictví) a doklad totožnosti. Pokud je dědiců víc, provedu vás i dohodou mezi spoluvlastníky. Zbytek papírů zařídím za vás.',
  },
  {
    q: 'Jde prodat nemovitost, kterou vlastní víc lidí?',
    a: 'Ano. K prodeji celé nemovitosti je potřeba souhlas všech spoluvlastníků. Pomůžu s komunikací mezi nimi i s rozdělením výtěžku podle podílů, aby to bylo férové a bez sporů.',
  },
  {
    q: 'Jaký je rozdíl mezi vámi a velkou realitní kanceláří?',
    a: 'Nejsem franšíza ani algoritmus. Prodej vedu osobně, znáte mě jménem a máte na mě přímé číslo. Nedostanete koordinátora z call centra, jednáte pořád se mnou.',
  },
  {
    q: 'Zařídíte i smlouvy a převod v katastru?',
    a: 'Ano, kompletně. Rezervační i kupní smlouva, advokátní úschova, návrh na vklad do katastru i předání nemovitosti. Vy jen podepisujete na předem domluvených schůzkách.',
  },
  {
    q: 'Jak je ošetřené, že o peníze nepřijdu?',
    a: 'Kupní cena jde přes advokátní nebo notářskou úschovu a prodávajícímu se uvolní až po zápisu nového vlastníka do katastru. Ani jedna strana tak neriskuje.',
  },
  {
    q: 'V jakých lokalitách působíte?',
    a: 'Především Olomouc a okolí, běžně ale vedu obchody i v Brně a Zlíně. Když si nejste jistí, jestli k vám dojedu, zavolejte. Většinou to jde vyřešit.',
  },
];
