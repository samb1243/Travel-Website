/** Up to `count` different items, in random order. Leaves the list as it was. */
export function pickRandom<T>(list: readonly T[], count: number, random: () => number = Math.random): T[] {
  const rest = [...list];
  const picked: T[] = [];
  while (picked.length < count && rest.length) {
    picked.push(...rest.splice(Math.floor(random() * rest.length), 1));
  }
  return picked;
}
