export const slugify = (value: string): string => {
  const slug = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/['"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug || 'item';
};

export const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const uniqueSlug = async (
  base: string,
  isTaken: (slug: string) => Promise<boolean>
): Promise<string> => {
  const root = slugify(base);
  let slug = root;
  let suffix = 1;

  while (await isTaken(slug)) {
    suffix += 1;
    slug = `${root}-${suffix}`;
  }

  return slug;
};
