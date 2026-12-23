/**
 * Sample area lists for "Where", Level 1 down to Level 4.
 * A prototype: a small made-up slice per country, not a real boundary list.
 * Countries without a list here use the Level 1 names already on the calendar.
 */
import { CAMPAIGNS } from '../view/data';

export type Area = { name: string; kids?: Area[] };

const leafs = (...names: string[]): Area[] => names.map((name) => ({ name }));

const LISTS: Record<string, Area[]> = {
  NGA: [
    {
      name: 'Kano',
      kids: [
        {
          name: 'Dala',
          kids: [
            { name: 'Adakawa', kids: leafs('Adakawa North', 'Adakawa South') },
            { name: 'Bakin Ruwa', kids: leafs('Bakin Ruwa East', 'Bakin Ruwa West') },
            { name: 'Gwammaja', kids: leafs('Gwammaja I', 'Gwammaja II') },
          ],
        },
        { name: 'Fagge', kids: [{ name: 'Fagge A', kids: leafs('Fagge A Central') }, { name: 'Kwachiri', kids: leafs('Kwachiri Market') }] },
        { name: 'Gwale', kids: [{ name: 'Dandago', kids: leafs('Dandago Central') }, { name: 'Goron Dutse', kids: leafs('Goron Dutse Hill') }] },
      ],
    },
    { name: 'Katsina', kids: [{ name: 'Katsina', kids: leafs('Shinkafi', 'Wakilin Kudu') }, { name: 'Daura', kids: leafs('Daura Central') }] },
    { name: 'Sokoto', kids: [{ name: 'Sokoto North', kids: leafs('Magajin Gari') }, { name: 'Wamakko', kids: leafs('Gumbi', 'Arkilla') }] },
    { name: 'Borno', kids: [{ name: 'Maiduguri', kids: leafs('Bolori', 'Gwange') }, { name: 'Jere', kids: leafs('Dusuman', 'Mashamari') }, { name: 'Konduga', kids: leafs('Auno') }] },
    { name: 'Kebbi', kids: [{ name: 'Birnin Kebbi', kids: leafs('Nassarawa I') }, { name: 'Argungu', kids: leafs('Gulma') }] },
  ],
  ETH: [
    { name: 'Gambella', kids: [{ name: 'Anuak', kids: [{ name: 'Abobo', kids: leafs('Abobo town') }, { name: 'Gambella Zuria', kids: leafs('Bonga') }] }, { name: 'Nuer', kids: [{ name: 'Akobo', kids: leafs('Akobo town') }, { name: 'Lare', kids: leafs('Kuergeng') }] }] },
    { name: 'Afar', kids: [{ name: 'Awsi Rasu', kids: [{ name: 'Asayita', kids: leafs('Asayita town') }, { name: 'Dubti', kids: leafs('Dubti town') }] }] },
    { name: 'Somali', kids: [{ name: 'Jarar', kids: [{ name: 'Degehabur', kids: leafs('Degehabur town') }] }] },
    { name: 'Oromia', kids: [{ name: 'East Hararghe', kids: [{ name: 'Babile', kids: leafs('Babile town') }] }] },
  ],
  KEN: [
    { name: 'Turkana', kids: [{ name: 'Turkana Central', kids: [{ name: 'Kanamkemer', kids: leafs('Nakwamekwi') }] }, { name: 'Loima', kids: [{ name: 'Lorugum', kids: leafs('Lorugum centre') }] }] },
    { name: 'Garissa', kids: [{ name: 'Garissa Township', kids: [{ name: 'Iftin', kids: leafs('Iftin centre') }] }, { name: 'Dadaab', kids: [{ name: 'Dertu', kids: leafs('Dertu centre') }] }] },
    { name: 'Kisumu', kids: [{ name: 'Kisumu East', kids: [{ name: 'Kolwa East', kids: leafs('Kolwa market') }] }] },
  ],
  MOZ: [
    { name: 'Nampula', kids: [{ name: 'Nampula City', kids: [{ name: 'Muhala', kids: leafs('Muhala Expansão') }] }, { name: 'Monapo', kids: [{ name: 'Monapo Sede', kids: leafs('Monapo centre') }] }] },
    { name: 'Zambezia', kids: [{ name: 'Quelimane', kids: [{ name: 'Coalane', kids: leafs('Coalane centre') }] }, { name: 'Mocuba', kids: [{ name: 'Mocuba Sede', kids: leafs('Mocuba centre') }] }] },
    { name: 'Tete', kids: [{ name: 'Tete City', kids: [{ name: 'Matundo', kids: leafs('Matundo centre') }] }] },
    { name: 'Manica', kids: [{ name: 'Chimoio', kids: [{ name: 'Chimoio Sede', kids: leafs('Chimoio centre') }] }] },
    { name: 'Cabo Delgado', kids: [{ name: 'Pemba', kids: [{ name: 'Natite', kids: leafs('Natite centre') }] }] },
  ],
  TCD: [
    { name: "N'Djamena", kids: [{ name: '1st Arrondissement', kids: [{ name: 'Farcha', kids: leafs('Farcha Milezi') }] }] },
    { name: 'Lac', kids: [{ name: 'Mamdi', kids: [{ name: 'Bol', kids: leafs('Bol centre') }] }] },
    { name: 'Ouaddaï', kids: [{ name: 'Ouara', kids: [{ name: 'Abéché', kids: leafs('Abéché centre') }] }] },
  ],
  NER: [
    { name: 'Zinder', kids: [{ name: 'Mirriah', kids: [{ name: 'Mirriah town', kids: leafs('Mirriah centre') }] }] },
    { name: 'Maradi', kids: [{ name: 'Madarounfa', kids: [{ name: 'Madarounfa town', kids: leafs('Madarounfa centre') }] }] },
    { name: 'Niamey', kids: [{ name: 'Niamey I', kids: [{ name: 'Goudel', kids: leafs('Goudel centre') }] }] },
  ],
};

/** Level 1 areas for a country. */
export function areasOf(country: string): Area[] {
  if (LISTS[country]) return LISTS[country];
  const names = [...new Set(CAMPAIGNS.filter((c) => c.country === country).flatMap((c) => c.districts))].sort();
  return leafs(...names);
}

/** The areas one level below a picked path, or [] at the bottom. */
export function kidsOf(country: string, path: string[]): Area[] {
  let list = areasOf(country);
  for (const name of path) {
    const hit = list.find((a) => a.name === name);
    if (!hit) return [];
    list = hit.kids ?? [];
  }
  return list;
}
