/** Crime heads for admin search. Patterns match Hindi and English crime-type text. */

export type CrimeHead = {
  id: string;
  en: string;
  hi: string;
  patterns: string[];
};

export const CRIME_HEADS: CrimeHead[] = [
  { id: "arms", en: "Arms Act", hi: "आर्म्स एक्ट", patterns: ["arms", "आर्म्स", "आयुध"] },
  { id: "ndps", en: "NDPS", hi: "एनडीपीएस", patterns: ["ndps", "एनडीपीएस", "narcotic"] },
  { id: "murder", en: "Murder", hi: "हत्या", patterns: ["murder", "हत्या"] },
  { id: "extortion", en: "Extortion", hi: "छिरौती", patterns: ["extortion", "छिरौती", "अपहरण"] },
  { id: "dacoity", en: "Dacoity", hi: "डकैती", patterns: ["dacoity", "डकैती"] },
  { id: "robbery", en: "Robbery", hi: "लूट", patterns: ["robbery", "लूट"] },
  { id: "burglary", en: "Burglary", hi: "गृह भेदन", patterns: ["burglary", "गृह भेदन", "house break"] },
  { id: "snatching", en: "Snatching", hi: "छिनतई", patterns: ["snatching", "छिनतई"] },
  { id: "vehicle_theft", en: "Vehicle theft", hi: "वाहन चोरी", patterns: ["vehicle theft", "वाहन चोरी"] },
  { id: "theft", en: "Theft", hi: "चोरी", patterns: ["theft", "चोरी"] },
  { id: "excise", en: "Excise", hi: "आबकारी", patterns: ["excise", "आबकारी"] },
  { id: "acid", en: "Acid attack", hi: "अम्ल", patterns: ["acid", "अम्ल"] },
  { id: "contact", en: "Contact-related", hi: "सम्पर्क मूलक", patterns: ["contact", "सम्पर्क"] },
  { id: "other", en: "Other crimes", hi: "अन्य", patterns: ["other crime", "अन्य अपराध", "^other$", "^अन्य$"] },
];

export function crimeHeadById(id: string | null | undefined): CrimeHead | undefined {
  const key = id?.trim();
  if (!key || key === "all") return undefined;
  return CRIME_HEADS.find((head) => head.id === key);
}
