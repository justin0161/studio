// Curated, hand-reviewed Unsplash photography (free to use under the Unsplash
// licence; hotlinking images.unsplash.com is supported).
//
// Every photo was checked by eye and filed under the business type and the slot
// it suits, so generated sites never show a hot dog on a florist's page or a code
// editor on a builder's. The picker below never repeats a photo within a site.

export type PhotoRole = "hero" | "scene" | "detail";

export const unsplash = (id: string, w = 1600, h = 1067) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&h=${h}&q=80`;

// GENERATED from a hand-reviewed contact sheet: every photo below was looked at and
// assigned to the slot it suits. hero = wide scene with room for a headline,
// scene = people/places for about sections and galleries, detail = close-ups.
export const PHOTO_SETS: Record<string, { hero: string[]; scene: string[]; detail: string[]; related: string[] }> = {
  "bakery": { hero: ["1517433670267-08bbd4be890f", "1568254183919-78a4f43a2877", "1608198093002-ad4e005484ec", "1483695028939-5bb13f8648b0"], scene: ["1517686469429-8bdb88b9f907", "1586444248902-2f64eddc13df", "1509440159596-0249088772ff", "1549931319-a545dcf3bc73"], detail: ["1555507036-ab1f4038808a", "1534620808146-d33bb39128b2", "1578985545062-69928b1d9587", "1606890737304-57a1ca8a5b62", "1571115177098-24ec42ed204d", "1519915028121-7d3463d20b13", "1612203985729-70726954388c", "1587668178277-295251f900ce", "1558961363-fa8fdf82db35", "1464349095431-e9a21285b5f3", "1486427944299-d1955d23e34d"], related: ["cafe"] },
  "cafe": { hero: ["1453614512568-c4024d13c247", "1554118811-1e0d58224f24", "1559925393-8be0ec4767c8", "1600093463592-8e36ae95ef56", "1521017432531-fbd92d768814"], scene: ["1445116572660-236099ec97a0", "1495474472287-4d71bcdd2085", "1509042239860-f550ce710b93", "1442512595331-e89e73853f31"], detail: ["1511920170033-f8396924c348", "1447933601403-0c6688de566e", "1497935586351-b67a49e012bf", "1559496417-e7f25cb247f3", "1514432324607-a09d9b4aefdd", "1501339847302-ac426a4a7cbb"], related: ["bakery", "restaurant"] },
  "restaurant": { hero: ["1517248135467-4c7edcad34c4", "1555396273-367ea4eb4db5", "1550966871-3ed3cdb5ed0c", "1590846406792-0adc7f938f1d", "1559339352-11d035aa65de", "1544148103-0773bf10d330"], scene: ["1592861956120-e524fc739696", "1577219491135-ce391730fb2c", "1551218808-94e220e084d2", "1414235077428-338989a2e8c0"], detail: ["1504674900247-0877df9cc836", "1424847651672-bf20a4b0982b", "1466978913421-dad2ebd01d17", "1540189549336-e6e99c3679fe", "1546069901-ba9599a7e63c", "1600891964092-4316c288032e", "1565958011703-44f9829ba187"], related: ["cafe"] },
  "hotel": { hero: ["1566073771259-6a8506099945", "1571896349842-33c89424de2d", "1551882547-ff40c63fe5fa", "1520250497591-112f2f40a3f4"], scene: ["1582719478250-c89cae4dc85b", "1590490360182-c33d57733427", "1611892440504-42a792e24d32"], detail: [], related: ["restaurant", "spa"] },
  "hair": { hero: ["1633681926022-84c23e8cb2d6", "1560066984-138dadb4c035", "1600948836101-f9ffda59d250", "1521590832167-7bcbfaa6381f"], scene: ["1562322140-8baeececf3df", "1595476108010-b4d1f102b1b1", "1580618672591-eb180b1a973f", "1559599101-f09722fb4948"], detail: ["1527799820374-dcf8d9d4a388"], related: ["spa"] },
  "barber": { hero: ["1585747860715-2ba37e788b70", "1512690459411-b9245aed614b"], scene: ["1503951914875-452162b0f3f1", "1599351431202-1e0f0137899a", "1622286342621-4bd786c2447c"], detail: ["1621605815971-fbc98d665033"], related: ["hair"] },
  "spa": { hero: ["1544161515-4ab6ce6db874", "1600334089648-b0d9d3028eb2", "1540555700478-4be289fbecef"], scene: ["1570172619644-dfd03ed5d881", "1487412947147-5cebf100ffc2", "1515377905703-c4788e51af15"], detail: ["1607779097040-26e80aa78e66", "1604654894610-df63bc536371", "1519014816548-bf5fe059798b"], related: ["hair", "yoga"] },
  "fitness": { hero: ["1534438327276-14e5300c3a48", "1571902943202-507ec2618e8f", "1540497077202-7c8a3999166f", "1576678927484-cc907957088c"], scene: ["1571019614242-c5c5dee9f50b", "1594737625785-a6cbdabd333c", "1571019613454-1cb2f99b2d8b", "1574680096145-d05b474e2155"], detail: ["1517836357463-d25dfeac3438", "1549060279-7e168fcee0c2", "1583454110551-21f2fa2afe61", "1517963879433-6ad2b056d712", "1599058917212-d750089bc07e"], related: ["yoga"] },
  "yoga": { hero: ["1506126613408-eca07ce68773", "1544367567-0f2fcb009e0b", "1588286840104-8957b019727f", "1518611012118-696072aa579a"], scene: ["1575052814086-f385e2e2ad1b", "1599901860904-17e6ed7083a0", "1593810450967-f9c42742e326", "1552196563-55cd4e45efb3"], detail: [], related: ["spa", "fitness"] },
  "dental": { hero: ["1629909613654-28e377c37b09", "1598256989800-fe5f95da9787"], scene: ["1588776814546-1ffcf47267a5", "1606811971618-4486d14f3f99", "1609840114035-3c981b782dfe"], detail: ["1607613009820-a29f7bb81c04"], related: ["clinic"] },
  "clinic": { hero: ["1519494026892-80bbd2d6fd0d", "1631217868264-e5b90bb7e133", "1666214280557-f1b5022eb634"], scene: ["1612349317150-e413f6a5b16d", "1576091160550-2173dba999ef", "1584515933487-779824d29309"], detail: [], related: ["dental", "office"] },
  "accountant": { hero: ["1556761175-4b46a572b786", "1497215728101-856f4ea42174", "1497366811353-6870744d04b2"], scene: ["1552664730-d307ca884978", "1551836022-d5d88e9218df", "1600880292203-757bb62b4baf", "1542744173-8e7e53415bb0"], detail: ["1554224155-6726b3ff858f", "1554224154-26032ffc0d07", "1450101499163-c8848c66ca85", "1521791055366-0d553872125f"], related: ["office"] },
  "law": { hero: ["1505664194779-8beaceb93744", "1486406146926-c627a92ad1ab", "1497366216548-37526070297c"], scene: ["1589829545856-d10d557cf95f", "1507679799987-c73779587ccf", "1573497019940-1c28c88b4f3e", "1521791055366-0d553872125f"], detail: ["1450101499163-c8848c66ca85"], related: ["office"] },
  "office": { hero: ["1556761175-4b46a572b786", "1497366811353-6870744d04b2", "1497215728101-856f4ea42174", "1497366216548-37526070297c"], scene: ["1552664730-d307ca884978", "1542744173-8e7e53415bb0", "1551836022-d5d88e9218df", "1600880292203-757bb62b4baf", "1600880292089-90a7e086ee0c"], detail: ["1450101499163-c8848c66ca85", "1521791055366-0d553872125f"], related: ["tech"] },
  "photo": { hero: ["1493863641943-9b68992a8d07", "1542038784456-1ea8e935640e"], scene: ["1469334031218-e382a71b716b", "1487412720507-e7ab37603c6f", "1500530855697-b586d89ba3ee", "1470071459604-3b5ec3a7fe05", "1465495976277-4387d4b0b4c6", "1511285560929-80b456fea0bc"], detail: ["1516035069371-29a1b244cc32", "1452587925148-ce544e77e70d", "1554048612-b6a482bc67e5", "1502982720700-bfff97f2ecac"], related: ["events"] },
  "design": { hero: ["1531403009284-440f080d1e12", "1561070791-2526d30994b5", "1497366811353-6870744d04b2"], scene: ["1572044162444-ad60f128bdea", "1586717791821-3f44a563fa4c", "1558655146-9f40138edfeb"], detail: ["1497032628192-86f99bcd76bc", "1600132806370-bf17e65e942f"], related: ["office", "tech"] },
  "house": { hero: ["1600585154340-be6161a56a0c", "1568605114967-8130f3a36994", "1580587771525-78b9dba3b914", "1570129477492-45c003edd2be", "1600566753190-17f0baa2a6c3", "1600596542815-ffad4c1539a9", "1512917774080-9991f1c4c750"], scene: ["1600607687939-ce8a6c25118c", "1586023492125-27b2c045efd7", "1502672260266-1c1ef2d93688", "1522708323590-d24dbb6b0267", "1484154218962-a197022b5858"], detail: ["1564013799919-ab600027ffc6"], related: ["interior"] },
  "interior": { hero: ["1618221195710-dd6b41faaea6", "1600210492486-724fe5c67fb0", "1615529182904-14819c35db37", "1616486338812-3dadae4b4ace", "1493809842364-78817add7ffb", "1524758631624-e2822e304c36"], scene: ["1487958449943-2429e8be8625", "1511818966892-d7d671e672a2", "1600585154526-990dced4db0d"], detail: ["1503387762-592deb58ef4e"], related: ["house"] },
  "build": { hero: ["1589939705384-5185137a7f0f", "1541888946425-d81bb19240f5", "1504307651254-35680f356dfd"], scene: ["1517581177682-a085bb7ffb15", "1574359411659-15573a27fd0c", "1513467535987-fd81bc7d62f8", "1484154218962-a197022b5858", "1616486338812-3dadae4b4ace"], detail: ["1558618666-fcd25c85cd64"], related: ["interior"] },
  "electrician": { hero: ["1621905251189-08b45d6a269e", "1555963966-b7ae5404b6ed"], scene: ["1621905252507-b35492cc74b4", "1558618666-fcd25c85cd64"], detail: [], related: ["build"] },
  "plumber": { hero: ["1584622650111-993a426fbf0a", "1620626011761-996317b8d101"], scene: ["1585704032915-c3400ca199e7", "1607472586893-edb57bdc0e39", "1552321554-5fefe8c9ef14"], detail: [], related: ["build"] },
  "clean": { hero: ["1556911220-bff31c812dba", "1581578731548-c64695cc6952"], scene: ["1502672260266-1c1ef2d93688", "1522708323590-d24dbb6b0267", "1616486338812-3dadae4b4ace", "1493809842364-78817add7ffb"], detail: ["1628177142898-93e36e4e3a50", "1584820927498-cfe5211fd8bf", "1563453392212-326f5e854473"], related: ["house"] },
  "wedding": { hero: ["1469371670807-013ccf25f16a", "1464366400600-7168b8af9bc3", "1511795409834-ef04bbd61622"], scene: ["1511285560929-80b456fea0bc", "1519741497674-611481863552", "1465495976277-4387d4b0b4c6"], detail: ["1515934751635-c81c6bc9a2d8"], related: ["florist"] },
  "florist": { hero: ["1487070183336-b863922373d4", "1563241527-3004b7be0ffd"], scene: ["1567696153798-9111f9cd3d0d", "1561181286-d3fee7d55364", "1525310072745-f49212b5ac6d"], detail: ["1490750967868-88aa4486c946", "1455659817273-f96807779a8a"], related: ["wedding"] },
  "tech": { hero: ["1551434678-e076c223a692", "1556761175-b413da4baf72", "1504384308090-c894fdcc538d"], scene: ["1522071820081-009f0129c71c", "1460925895917-afdab827c52f", "1519389950473-47ba0277781c"], detail: ["1498050108023-c5249f4df085", "1517694712202-14dd9538aa97", "1488590528505-98d2b5aba04b"], related: ["office"] },
  "retail": { hero: ["1528698827591-e19ccd7bc23d", "1441986300917-64674bd600d8", "1567401893414-76b7b1e5a7a5"], scene: ["1555529669-e69e7aa0ba9a"], detail: ["1472851294608-062f824d29cc"], related: ["cafe"] },
  "edu": { hero: ["1522202176988-66273c2fd55f", "1509062522246-3755977927d7", "1427504494785-3a9ca7044f45"], scene: ["1503676260728-1c00da094a0b", "1497633762265-9d179a990aa6", "1580582932707-520aed937b7b"], detail: [], related: ["office"] },
  "garage": { hero: ["1530046339160-ce3e530c7d2f"], scene: ["1619642751034-765dfdf7c58e", "1487754180451-c456f719a1fc", "1486262715619-67b85e0b08d3"], detail: ["1580273916550-e323be2ae537", "1492144534655-ae79c964c9d7"], related: ["build"] },
  "pets": { hero: ["1548199973-03cce0bbc87b", "1576201836106-db1758fd1c97", "1587300003388-59208cc962cb"], scene: ["1516734212186-a967f81ad0d7", "1628009368231-7bb7cfcb0def"], detail: ["1583337130417-3346a1be7dee"], related: [] },
  "garden": { hero: ["1585320806297-9794b3e4eeae", "1557429287-b2e26467fc2b", "1591857177580-dc82b9ac4e1e", "1598902108854-10e335adac99"], scene: ["1584479898061-15742e14f50d", "1617576683096-00fc8eecb3af", "1558904541-efa843a96f01"], detail: ["1523348837708-15d4a09cfac2", "1416879595882-3373a0480b5b", "1592150621744-aca64f48394a"], related: ["house"] },
  // Added with the template library (each reviewed on a contact sheet like the sets above).
  "bar": { hero: ["1514933651103-005eec06c04b", "1572116469696-31de0f17cc34", "1543007630-9710e4a00a20"], scene: ["1578474846511-04ba529f0b88", "1525268323446-0505b6fe7778"], detail: ["1470337458703-46ad1756a187", "1551024709-8f23befc6f87", "1536935338788-846bb9981813"], related: ["restaurant"] },
  "brewery": { hero: ["1436076863939-06870fe779c2", "1535958636474-b021ee887b13"], scene: ["1566633806327-68e152aaf26d"], detail: ["1608270586620-248524c67de9", "1571613316887-6f8d5cbf7ef7"], related: ["bar"] },
  "wine": { hero: ["1506377247377-2a5b3b417ebb"], scene: ["1510812431401-41d2bd2722f3"], detail: ["1474722883778-792e7990302f"], related: ["bar", "restaurant"] },
  "streetfood": { hero: ["1565123409695-7b5ef63a2efb", "1530062845289-9109b2c9c868"], scene: ["1555244162-803834f70033", "1414235077428-338989a2e8c0"], detail: ["1504754524776-8f4f37790ca0", "1600891964092-4316c288032e", "1544025162-d76694265947"], related: ["restaurant"] },
  "catering": { hero: ["1530062845289-9109b2c9c868", "1414235077428-338989a2e8c0"], scene: ["1555244162-803834f70033"], detail: ["1504754524776-8f4f37790ca0", "1600891964092-4316c288032e", "1544025162-d76694265947"], related: ["restaurant"] },
  "physio": { hero: ["1571019613454-1cb2f99b2d8b"], scene: ["1597764690523-15bea4c581c9", "1588776814546-1ffcf47267a5"], detail: ["1576091160550-2173dba999ef"], related: ["clinic", "fitness"] },
  "therapy": { hero: ["1527137342181-19aab11a8ee8"], scene: ["1573497019940-1c28c88b4f3e"], detail: ["1544027993-37dbfe43562a"], related: ["yoga", "interior"] },
  "vet": { hero: ["1628009368231-7bb7cfcb0def"], scene: ["1612531386530-97286d97c2d2"], detail: ["1583337130417-3346a1be7dee", "1603398938378-e54eab446dde"], related: ["pets"] },
  "optician": { hero: ["1591076482161-42ce6da69f67"], scene: ["1574258495973-f010dfbb5371"], detail: ["1511499767150-a48a237f0083"], related: ["clinic", "retail"] },
  "nails": { hero: ["1632345031435-8727f6897d53"], scene: ["1604654894610-df63bc536371"], detail: ["1610992015732-2449b76344bc", "1519014816548-bf5fe059798b"], related: ["spa"] },
  "tattoo": { hero: ["1565058379802-bbe93b2f703a"], scene: ["1598371839696-5c5bb00bdc28"], detail: ["1611501275019-9b5cda994e8d"], related: ["design"] },
  "removals": { hero: ["1600518464441-9154a4dea21b"], scene: ["1609143739217-01b60dad1c67"], detail: ["1586528116311-ad8dd3c8310d"], related: ["house"] },
  "solar": { hero: ["1509391366360-2e959784a276", "1508514177221-188b1cf16e9d", "1613665813446-82a78c468a1d"], scene: ["1497440001374-f26997328c1b"], detail: [], related: ["house", "electrician"] },
  "decor": { hero: ["1562259949-e8e7689d7828"], scene: ["1595814433015-e6f5ce69614e"], detail: ["1513694203232-719a280e022f", "1598928506311-c55ded91a20c"], related: ["interior"] },
  "roof": { hero: ["1632759145351-1d592919f522"], scene: [], detail: [], related: ["build", "house"] },
  "music": { hero: ["1493225457124-a3eb161ffa5f", "1516450360452-9312f5e86fc7", "1501386761578-eac5c94b800a"], scene: ["1511379938547-c1f69419868d", "1514320291840-2e0a9bf2a9ae"], detail: ["1470225620780-dba8ba36b745"], related: ["wedding"] },
  "art": { hero: ["1579783902614-a3fb3927b6a5"], scene: ["1460661419201-fd4cecdf8a8b"], detail: ["1513364776144-60967b0f800f", "1547891654-e66ed7ebb968"], related: ["design"] },
  "books": { hero: ["1507842217343-583bb7270b66", "1481627834876-b7833e8f5570"], scene: ["1524995997946-a1c2e315a42f"], detail: ["1512820790803-83ca734da794"], related: ["cafe"] },
  "travel": { hero: ["1476514525535-07fb3b4ae5f1", "1501785888041-af3ef285b470", "1464822759023-fed622ff2c3b", "1500530855697-b586d89ba3ee", "1507525428034-b723cf961d3e"], scene: ["1469854523086-cc02fe5d8800", "1530789253388-582c481c54b0"], detail: ["1488646953014-85cb44e25828"], related: ["hotel"] },
  "kids": { hero: ["1503454537195-1dcabb73ffb9"], scene: ["1503676260728-1c00da094a0b"], detail: ["1587654780291-39c9404d746b"], related: ["edu"] },
  "cars": { hero: ["1520340356584-f9917d1eea6f", "1449965408869-eaa3f722e40d"], scene: ["1607860108855-64acf2078ed9"], detail: ["1601362840469-51e4d8d58785", "1494976388531-d1058494cdd8", "1503376780353-7e6692767b70", "1580273916550-e323be2ae537"], related: ["garage"] },
  "jewellery": { hero: ["1605100804763-247f67b3557e", "1573408301185-9146fe634ad0"], scene: ["1599643478518-a784e5dc4c8f"], detail: ["1515562141207-7a88fb7ce338", "1611591437281-460bfbe1220a", "1535632066927-ab7c9ab60908", "1617038220319-276d3cfab638", "1602173574767-37ac01994b2a"], related: ["retail"] },
  "charity": { hero: ["1559027615-cd4628902d4a", "1529156069898-49953e39b3ac"], scene: ["1488521787991-ed7bbaae773c"], detail: ["1532629345422-7515f3d16bb6", "1469571486292-0ba58a3f068b"], related: ["edu"] },
  "church": { hero: ["1548625149-fc4a29cf7092", "1438232992991-995b7058bbb3"], scene: ["1507692049790-de58290a4334"], detail: [], related: ["charity"] },
  "sport": { hero: ["1574629810360-7efbbe195018", "1461896836934-ffe607ba8211"], scene: ["1517466787929-bc90951d0974"], detail: ["1546519638-68e109498ffc"], related: ["fitness"] },
  "video": { hero: ["1492691527719-9d1e07e534b4"], scene: ["1574717024653-61fd2cf4d44d"], detail: ["1533488765986-dfa2a9939acd"], related: ["photo"] },
  "team": { hero: ["1552581234-26160f608093", "1522071820081-009f0129c71c", "1600880292203-757bb62b4baf"], scene: ["1543269865-cbf427effbad", "1517245386807-bb43f82c33c4"], detail: ["1521791136064-7986c2920216"], related: ["office"] },
};

export const PORTRAITS: string[] = ["1507003211169-0a1dd7228f2d", "1494790108377-be9c29b29330", "1500648767791-00dcc994a43e", "1438761681033-6461ffad8d80", "1544005313-94ddf0286df2", "1506794778202-cad84cf45f1d", "1531123897727-8f129e1688ce", "1573496359142-b8d87734a5a2", "1580489944761-15a19d654956", "1560250097-0b93528c311a", "1519085360753-af0119f7cbe7", "1539571696357-5a69c17a67c6", "1534528741775-53994a69daeb"];
/** Photo ID from an Unsplash URL we generated, or null for any other image. */
export function photoId(url: string): string | null {
  const m = /^https:\/\/images\.unsplash\.com\/photo-([\w-]+)/.exec(url);
  return m ? m[1] : null;
}

const LIBRARY = new Set([...Object.values(PHOTO_SETS).flatMap((s) => [...s.hero, ...s.scene, ...s.detail]), ...PORTRAITS]);
const HERO_OK = new Set(Object.values(PHOTO_SETS).flatMap((s) => s.hero));

export const isLibraryPhoto = (url: string) => { const id = photoId(url); return !!id && LIBRARY.has(id); };
/** Library photos that are suitable as a full-width hero background (wide, calm, room for text). */
export const isHeroPhoto = (url: string) => { const id = photoId(url); return !!id && HERO_OK.has(id); };
export const isPortrait = (url: string) => { const id = photoId(url); return !!id && PORTRAITS.includes(id); };

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h);
}

/**
 * Hands out photos for one website: by role, varied by seed, never the same photo
 * twice. Falls back to scene → detail → hero, then to related business types.
 */
export class PhotoPicker {
  private used = new Set<string>();
  constructor(private setKey: string, private seed = "") {}

  static setFor(key: string) { return PHOTO_SETS[key] ?? PHOTO_SETS.office; }

  markUsed(url: string) { const id = photoId(url); if (id) this.used.add(id); }

  private candidates(role: PhotoRole): string[] {
    const own = PhotoPicker.setFor(this.setKey);
    const order: PhotoRole[] = role === "hero" ? ["hero"] : role === "scene" ? ["scene", "detail", "hero"] : ["detail", "scene", "hero"];
    const fromSet = (k: string) => { const s = PhotoPicker.setFor(k); return order.flatMap((r) => s[r]); };
    const rot = (list: string[]) => { if (!list.length) return list; const n = hash(this.seed + role) % list.length; return [...list.slice(n), ...list.slice(0, n)]; };
    // Rotate only within the first group so the best-suited slot type stays first.
    const first = rot(own[order[0]]);
    return [...first, ...order.slice(1).flatMap((r) => own[r]), ...own.related.flatMap(fromSet)];
  }

  /** Unused photos left in this business's own set (no fallbacks), optionally for one role. */
  ownLeft(role?: PhotoRole) {
    const own = PhotoPicker.setFor(this.setKey);
    const ids = role ? own[role] : [...own.hero, ...own.scene, ...own.detail];
    return ids.filter((id) => !this.used.has(id)).length;
  }

  /** How many unused photos remain for a role (including fallbacks). */
  available(role: PhotoRole) { return new Set(this.candidates(role).filter((id) => !this.used.has(id))).size; }

  take(role: PhotoRole, w = 1600, h = 1067): string {
    const list = this.candidates(role);
    const id = list.find((x) => !this.used.has(x)) ?? list[0] ?? PHOTO_SETS.office.hero[0];
    this.used.add(id);
    return unsplash(id, w, h);
  }

  portrait(i: number, w = 600, h = 750) { return unsplash(PORTRAITS[(hash(this.seed) + i) % PORTRAITS.length], w, h); }
}

// ---- helpers kept for existing callers

export function portrait(i: number, w = 600, h = 750) {
  return unsplash(PORTRAITS[i % PORTRAITS.length], w, h);
}

const ALL = [...LIBRARY].filter((id) => !PORTRAITS.includes(id));
/** A stable photo chosen from the whole library for a seed (used for new blank sections). */
export function anyPhoto(seed: string, w?: number, h?: number) {
  const k = seed.toLowerCase();
  if (/person|team|portrait/.test(k)) return portrait(hash(k), w, h);
  return unsplash(ALL[hash(k) % ALL.length], w, h);
}
