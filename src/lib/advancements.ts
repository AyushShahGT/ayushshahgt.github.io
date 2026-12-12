import data from '../data/advancements.json';
import { ICONS } from './icons';
import { url } from './url';

export type Link = { label: string; url: string };
export type Image = { src: string; alt?: string };
export type RawNode = {
  id: string;
  parent: string | null;
  title: string;
  description?: string;
  date?: string;
  icon?: string;
  status?: 'unlocked' | 'locked';
  color?: string;
  links?: Link[];
  images?: Image[];
};

export type TreeNode = RawNode & {
  depth: number;
  x: number;
  y: number;
  children: TreeNode[];
  branchColor: string;
  locked: boolean;
  /** Title of the top-level branch this node belongs to (empty for the root). */
  branch: string;
  /** Lower-case text used by the search box. */
  search: string;
};

// Default accent colours for top-level branches without a "color" field.
const BRANCH_COLORS = ['#5fb4ff', '#7ddc5a', '#ffb347', '#b483ff', '#ff7a8a', '#4ad6c8'];

// Layout spacing in pixels (the tree reads left to right).
export const COL_GAP = 200;
export const ROW_GAP = 116;
export const NODE_SIZE = 64;
export const PAD = 60;

function fail(msg: string): never {
  throw new Error(`[advancements.json] ${msg}`);
}

/** Validate the JSON and build a laid-out tree. Errors stop the build with a clear message. */
export function loadTree() {
  const raw = (data as { nodes: RawNode[] }).nodes;
  const byId = new Map<string, TreeNode>();

  for (const n of raw) {
    if (!n.id) fail(`a node is missing "id": ${JSON.stringify(n)}`);
    if (byId.has(n.id)) fail(`duplicate id "${n.id}"`);
    if (!n.title) fail(`node "${n.id}" is missing "title"`);
    if (n.status && n.status !== 'locked' && n.status !== 'unlocked')
      fail(`node "${n.id}" has status "${n.status}" (use "unlocked" or "locked")`);
    if (n.icon && !ICONS[n.icon])
      fail(`node "${n.id}" uses unknown icon "${n.icon}". Available: ${Object.keys(ICONS).join(', ')}`);
    byId.set(n.id, {
      ...n,
      depth: 0, x: 0, y: 0, children: [], branchColor: '#ffd84a', branch: '', search: '',
      locked: n.status === 'locked',
    });
  }

  const roots = [...byId.values()].filter((n) => n.parent === null || n.parent === undefined);
  if (roots.length !== 1) fail(`expected exactly one root node (parent: null), found ${roots.length}`);
  const root = roots[0];

  for (const n of byId.values()) {
    if (n === root) continue;
    const p = byId.get(n.parent as string);
    if (!p) fail(`node "${n.id}" has unknown parent "${n.parent}"`);
    p.children.push(n);
  }

  // Depth + branch colour, and detect nodes that never connect to the root.
  const seen = new Set<string>();
  const walk = (n: TreeNode, depth: number, color: string, branch: string) => {
    seen.add(n.id);
    n.depth = depth;
    n.branchColor = n.color ?? color;
    n.branch = depth === 1 ? n.title : branch;
    n.search = [n.title, n.description, n.date, n.branch, n.locked ? 'locked coming soon' : '']
      .join(' ').toLowerCase();
    n.children.forEach((c, i) =>
      walk(c, depth + 1, depth === 0 ? c.color ?? BRANCH_COLORS[i % BRANCH_COLORS.length] : n.branchColor, n.branch),
    );
  };
  walk(root, 0, root.color ?? '#ffd84a', '');
  const orphan = [...byId.keys()].find((id) => !seen.has(id));
  if (orphan) fail(`node "${orphan}" is part of a loop and never reaches the root`);

  // Simple tidy layout: leaves take the next free row, parents sit centred on their children.
  let nextRow = 0;
  const place = (n: TreeNode) => {
    n.x = PAD + n.depth * COL_GAP;
    if (n.children.length === 0) {
      n.y = PAD + nextRow++ * ROW_GAP;
    } else {
      n.children.forEach(place);
      n.y = (n.children[0].y + n.children[n.children.length - 1].y) / 2;
    }
  };
  place(root);

  const nodes = [...byId.values()];
  const width = Math.max(...nodes.map((n) => n.x)) + NODE_SIZE + PAD + 80;
  const height = Math.max(...nodes.map((n) => n.y)) + NODE_SIZE + PAD + 30;

  // Data for the client-side detail panel (image paths get the base prefix).
  const panelData = Object.fromEntries(
    nodes.map((n) => [
      n.id,
      {
        title: n.title,
        description: n.description ?? '',
        date: n.date ?? '',
        locked: n.locked,
        color: n.branchColor,
        links: n.links ?? [],
        images: (n.images ?? []).map((im) => ({ src: url(im.src), alt: im.alt ?? '' })),
      },
    ]),
  );

  return { root, nodes, width, height, panelData };
}
