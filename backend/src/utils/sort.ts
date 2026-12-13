export type SortOrder = Record<string, 1 | -1>;

export const buildProductSort = (sort?: string): SortOrder => {
  switch ((sort ?? '').trim().toLowerCase()) {
    case 'price':
    case 'price_asc':
    case 'price-asc':
    case 'asc':
      return { price: 1 };
    case 'price_desc':
    case 'price-desc':
    case 'desc':
      return { price: -1 };
    case 'rating':
    case 'rating_desc':
      return { rating: -1, createdAt: -1 };
    case 'name':
    case 'name_asc':
      return { name: 1 };
    case 'featured':
      return { isFeatured: -1, createdAt: -1 };
    case 'oldest':
      return { createdAt: 1 };
    case 'newest':
    default:
      return { createdAt: -1 };
  }
};
