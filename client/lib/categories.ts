// lib/categories.ts

type Node = { _id: string; parentId?: string | null };

// একটা category-র সব নিচের স্তর (সন্তান, নাতি...)। cycle থাকলেও থেমে যায়।
export const descendantIds = (all: Node[], id: string): Set<string> => {
  const children = new Map<string, string[]>();

  for (const item of all) {
    if (!item.parentId) continue;

    const list = children.get(item.parentId) ?? [];
    list.push(item._id);
    children.set(item.parentId, list);
  }

  const found = new Set<string>();
  const queue = [id];

  while (queue.length) {
    const current = queue.pop() as string;

    for (const child of children.get(current) ?? []) {
      if (!found.has(child)) {
        found.add(child);
        queue.push(child);
      }
    }
  }

  return found;
};

// প্রতিটি category-র সরাসরি সন্তানের সংখ্যা
export const childCounts = (all: Node[]): Map<string, number> => {
  const counts = new Map<string, number>();

  for (const item of all) {
    if (item.parentId) {
      counts.set(item.parentId, (counts.get(item.parentId) ?? 0) + 1);
    }
  }

  return counts;
};
