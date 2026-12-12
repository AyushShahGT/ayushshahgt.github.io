// Hand-drawn 8x8 pixel icons. Each string is one row; each character is one
// pixel, looked up in PALETTE ("." = transparent). To add an icon, add a new
// entry here and use its name as "icon" in src/data/advancements.json.
export const PALETTE: Record<string, string> = {
  k: '#1d1b24', // outline
  w: '#f4f1e8', // white
  s: '#a7adba', // stone grey
  S: '#6b7180', // dark grey
  y: '#ffd84a', // yellow
  o: '#f29b38', // orange
  r: '#e0504a', // red
  R: '#9c2f3a', // dark red
  g: '#6fcf57', // green
  G: '#3c8f3a', // dark green
  b: '#5fb4ff', // blue
  B: '#2f6bbd', // dark blue
  n: '#9a6a3f', // brown
  N: '#5e3e25', // dark brown
  p: '#b483ff', // purple
};

export const ICONS: Record<string, string[]> = {
  house: [
    '...rr...',
    '..rRRr..',
    '.rRRRRr.',
    'rRRRRRRr',
    '.wwwwww.',
    '.wbwwNw.',
    '.wwwwNw.',
    '.wwwwNw.',
  ],
  flask: [
    '..kkkk..',
    '...ww...',
    '...ww...',
    '..wbbw..',
    '.wbbbbw.',
    'wbbwbbbw',
    'wbbbbbbw',
    '.wwwwww.',
  ],
  book: [
    '.BBBBBB.',
    '.BwwwwBk',
    '.BwkkwBk',
    '.BwwwwBk',
    '.BwkkwBk',
    '.BwwwwBk',
    '.BBBBBBk',
    '..kkkkkk',
  ],
  scroll: [
    '.nwwwww.',
    '.Nwkkkw.',
    '..wwwww.',
    '..wkkkw.',
    '..wwwww.',
    '..wkkww.',
    '.nwwwwwN',
    '.Nnnnnn.',
  ],
  chart: [
    'k.......',
    'k.....g.',
    'k.....gG',
    'k...g.gG',
    'k.y.gGgG',
    'k.yogGgG',
    'k.yogGgG',
    'kkkkkkkk',
  ],
  dice: [
    'wwwwwww.',
    'wkwwwkwS',
    'wwwwwwwS',
    'wwwkwwwS',
    'wwwwwwwS',
    'wkwwwkwS',
    'wwwwwwwS',
    '.SSSSSSS',
  ],
  coin: [
    '..yyyy..',
    '.yooooy.',
    'yoyyyyoy',
    'yoyooyoy',
    'yoyooyoy',
    'yoyyyyoy',
    '.yooooy.',
    '..yyyy..',
  ],
  hammer: [
    '.ssssss.',
    '.sSSSSsk',
    '.ssssss.',
    '...nN...',
    '...nN...',
    '...nN...',
    '...nN...',
    '...NN...',
  ],
  gear: [
    '...ss...',
    '.s.ss.s.',
    '..ssss..',
    'sssSSsss',
    'sssSSsss',
    '..ssss..',
    '.s.ss.s.',
    '...ss...',
  ],
  star: [
    '...yy...',
    '...yy...',
    'yyyyyyyy',
    '.yyyyyy.',
    '..yooy..',
    '..yyyy..',
    '.yy..yy.',
    '.y....y.',
  ],
  trophy: [
    'yyyyyyyy',
    'yyowyyyy',
    '.yowyyy.',
    '.yoyyyy.',
    '..yyyy..',
    '...yy...',
    '..oooo..',
    '.oooooo.',
  ],
  lock: [
    '..kkkk..',
    '.k....k.',
    '.k....k.',
    'kyyyyyyk',
    'kyyyyyyk',
    'kyykkyyk',
    'kyyyyyyk',
    'kkkkkkkk',
  ],
  note: [
    '....kkkk',
    '....kkkk',
    '....k..k',
    '....k..k',
    '....k..k',
    '.kkkk.kk',
    'kkkkkkkk',
    '.kk..kk.',
  ],
  apple: [
    '....N...',
    '...Ng...',
    '.rrrRrr.',
    'rrwrrrrr',
    'rwrrrrrr',
    'rrrrrrrR',
    '.rrrrrR.',
    '..rRRR..',
  ],
  gamepad: [
    '........',
    '.SSSSSS.',
    'SSkSSSrS',
    'SkkkSrSS',
    'SSkSSSbS',
    'SSSSSSSS',
    'SS....SS',
    '........',
  ],
  heart: [
    '.rr..rr.',
    'rwrrrrrr',
    'rwrrrrrr',
    'rrrrrrrr',
    '.rrrrrr.',
    '..rrrr..',
    '...rr...',
    '........',
  ],
  person: [
    '..nnnn..',
    '..NwwN..',
    '..wkwk..',
    '..wwww..',
    '.bbbbbb.',
    '.wbbbbw.',
    '..BBBB..',
    '..N..N..',
  ],
  flag_gt: ['........', 'bbwwwwbb', 'bbwwwwbb', 'bbwggwbb', 'bbwggwbb', 'bbwwwwbb', 'bbwwwwbb', '........'],
  flag_jp: ['........', 'wwwwwwww', 'wwwrrwww', 'wwrrrrww', 'wwrrrrww', 'wwwrrwww', 'wwwwwwww', '........'],
  flag_in: ['........', 'oooooooo', 'oooooooo', 'wwwBBwww', 'wwwBBwww', 'gggggggg', 'gggggggg', '........'],
  flag_ca: ['........', 'rrwwwwrr', 'rrwrrwrr', 'rrwrrwrr', 'rrwwwwrr', 'rrwwwwrr', 'rrwwwwrr', '........'],
  flag_cr: ['........', 'BBBBBBBB', 'wwwwwwww', 'rrrrrrrr', 'rrrrrrrr', 'wwwwwwww', 'BBBBBBBB', '........'],
  flag_fr: ['........', 'BBwwwwrr', 'BBwwwwrr', 'BBwwwwrr', 'BBwwwwrr', 'BBwwwwrr', 'BBwwwwrr', '........'],
  phone: ['.kkkkkk.', '.kbbbbk.', '.kbwwbk.', '.kbbbbk.', '.kbwwbk.', '.kbbbbk.', '.kkwwkk.', '.kkkkkk.'],
  ball: ['..kkkk..', '.kwwwwk.', 'kwwkkwwk', 'kwkkkkwk', 'kwwkkwwk', 'kwwwwwwk', '.kwwwwk.', '..kkkk..'],
  pan: ['........', '........', '.kkkk...', 'kSwwSk..', 'kwyywkNN', 'kSwwSk..', '.kkkk...', '........'],
  trumpet: ['........', '..k.k...', '..y.y.yy', 'yyyyyyyy', '..oooooy', '......yy', '........', '........'],
  belt: ['........', 'kkkSSkkk', 'kkkSSkkk', '...kk...', '..k..k..', '..k..k..', '.k....k.', '........'],
};

export type Rect = { x: number; y: number; w: number; fill: string };

/** Turn an icon into horizontal pixel runs (fewer SVG elements). */
export function iconRects(name: string): Rect[] {
  const rows = ICONS[name] ?? ICONS.star;
  const rects: Rect[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let w = 1;
      while (row[x + w] === ch) w++;
      if (ch !== '.' && PALETTE[ch]) rects.push({ x, y, w, fill: PALETTE[ch] });
      x += w;
    }
  });
  return rects;
}
