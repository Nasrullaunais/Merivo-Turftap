type Page<T> = { content: T[]; totalPages: number };

/** Every item of a list, fetching page after page until the last one. */
export async function everyPage<T>(fetchPage: (page: number) => Promise<Page<T>>) {
  const items: T[] = [];
  for (let page = 0; ; page++) {
    const reply = await fetchPage(page);
    items.push(...reply.content);
    if (page + 1 >= reply.totalPages) return items;
  }
}
