// Variations print in blocks below their section. Rows whose runs and original
// lines match share a block. Takes rows in score order, each { part, variations }
// with a { passes, lines } per variation. Returns the { part, variation } entries
// of each block, in the order they print.
export function variationBlocks(rows) {
  const byKey = new Map(), blocks = [], written = [];
  for (const { part, variations } of rows) {
    written.push(variations.map(({ passes, lines }, variation) => {
      const key = JSON.stringify([passes, lines]);
      if (!byKey.has(key)) byKey.set(key, []);
      const groups = byKey.get(key);
      let block = groups.find((group) => !group.some((entry) => entry.part === part));
      if (!block) groups.push(block = []);
      block.push({ part, variation });
      return block;
    }));
  }
  const waiting = [...byKey.values()].flat();
  // A block waits for every block that one of its parts writes earlier, so a part
  // with few variations can't push its block above the others. Where parts
  // disagree, the first part to write a block decides.
  const ready = (block) => written.every((order) => {
    const at = order.indexOf(block);
    return !order.slice(0, Math.max(at, 0)).some((earlier) => waiting.includes(earlier));
  });
  while (waiting.length) blocks.push(...waiting.splice(Math.max(waiting.findIndex(ready), 0), 1));
  return blocks;
}
