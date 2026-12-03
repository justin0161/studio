// Curated, hand-checked Unsplash photography (free to use under the Unsplash
// licence; hotlinking images.unsplash.com is supported). Each industry has a
// hero shot first, then supporting images for about sections and galleries.

export const unsplash = (id: string, w = 1600, h = 1067) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&h=${h}&q=80`;

export const INDUSTRY_PHOTOS: Record<string, string[]> = {
  landscaping: ["1585320806297-9794b3e4eeae", "1558904541-efa843a96f01", "1523348837708-15d4a09cfac2", "1416879595882-3373a0480b5b"],
  restaurant: ["1517248135467-4c7edcad34c4", "1414235077428-338989a2e8c0", "1555396273-367ea4eb4db5", "1504674900247-0877df9cc836", "1559339352-11d035aa65de", "1565299624946-b28f40a0ae38", "1495474472287-4d71bcdd2085", "1501339847302-ac426a4a7cbb"],
  trades: ["1621905251189-08b45d6a269e", "1504307651254-35680f356dfd", "1558618666-fcd25c85cd64"],
  cleaning: ["1581578731548-c64695cc6952", "1527515637462-cff94eecc1ac", "1585421514738-01798e348b17"],
  beauty: ["1544161515-4ab6ce6db874", "1540555700478-4be289fbecef", "1560066984-138dadb4c035", "1522337360788-8b13dee7a37e", "1487412947147-5cebf100ffc2"],
  fitness: ["1534438327276-14e5300c3a48", "1517836357463-d25dfeac3438", "1571019613454-1cb2f99b2d8b", "1571902943202-507ec2618e8f"],
  health: ["1629909613654-28e377c37b09", "1631217868264-e5b90bb7e133", "1576091160550-2173dba999ef", "1579684385127-1ef15d508118"],
  professional: ["1497366216548-37526070297c", "1521791136064-7986c2920216", "1600880292203-757bb62b4baf", "1450101499163-c8848c66ca85", "1556761175-5973dc0f32e7"],
  creative: ["1542038784456-1ea8e935640e", "1452587925148-ce544e77e70d", "1513475382585-d06e58bcb0e0", "1460925895917-afdab827c52f"],
  property: ["1600585154340-be6161a56a0c", "1600596542815-ffad4c1539a9", "1564013799919-ab600027ffc6", "1560518883-ce09059eeffa"],
  tech: ["1551434678-e076c223a692", "1460925895917-afdab827c52f", "1522071820081-009f0129c71c", "1556761175-b413da4baf72"],
  events: ["1519741497674-611481863552", "1469371670807-013ccf25f16a", "1511795409834-ef04bbd61622", "1464366400600-7168b8af9bc3"],
  general: ["1600880292203-757bb62b4baf", "1556761175-b413da4baf72", "1497366216548-37526070297c", "1521791136064-7986c2920216"],
};

export const PORTRAITS = [
  "1507003211169-0a1dd7228f2d", "1494790108377-be9c29b29330", "1500648767791-00dcc994a43e",
  "1438761681033-6461ffad8d80", "1472099645785-5658abf4ff4e", "1544005313-94ddf0286df2", "1517841905240-472988babdf9",
];

const ALL = [...new Set(Object.values(INDUSTRY_PHOTOS).flat())];

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h);
}

/** The i-th photo for an industry (wraps round). */
export function industryPhoto(key: string, i: number, w?: number, h?: number) {
  const list = INDUSTRY_PHOTOS[key] ?? INDUSTRY_PHOTOS.general;
  return unsplash(list[i % list.length], w, h);
}

export function portrait(i: number, w = 600, h = 750) {
  return unsplash(PORTRAITS[i % PORTRAITS.length], w, h);
}

/** A stable photo chosen from the whole library for a seed (used for new blank sections). */
export function anyPhoto(seed: string, w?: number, h?: number) {
  const k = seed.toLowerCase();
  if (/person|team|portrait/.test(k)) return portrait(hash(k), w, h);
  return unsplash(ALL[hash(k) % ALL.length], w, h);
}
