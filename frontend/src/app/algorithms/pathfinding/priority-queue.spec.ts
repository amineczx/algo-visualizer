import { PriorityQueue } from './priority-queue';

describe('PriorityQueue', () => {
  it('pops by increasing priority, first-in first-out on ties', () => {
    const queue = new PriorityQueue<string>();
    [['c', 3], ['a', 1], ['b1', 2], ['d', 5], ['b2', 2], ['z', 0]].forEach(([item, p]) =>
      queue.push(item as string, p as number),
    );
    const out: string[] = [];
    while (!queue.isEmpty()) out.push((queue.pop() as { item: string }).item);
    expect(out).toEqual(['z', 'a', 'b1', 'b2', 'c', 'd']);
    expect(queue.pop()).toBeUndefined();
  });
});
