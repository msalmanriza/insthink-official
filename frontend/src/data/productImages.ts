const assetModules = import.meta.glob('../product-assets/*.{jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default',
}) as Record<string, string>

export interface ProductPhoto {
  file: string
  src: string
}

export const productPhotos: ProductPhoto[] = Object.entries(assetModules)
  .map(([path, src]) => ({ file: path.split('/').pop() ?? path, src }))
  .filter(({ file }) => file.startsWith('pr-'))
  .sort((a, b) => a.file.localeCompare(b.file, undefined, { numeric: true }))

const imagesByBase: Record<string, string> = {}

for (const { file, src } of productPhotos) {
  imagesByBase[file.replace(/\.[^.]+$/, '')] = src
}

export const productImage = (name: string): string => imagesByBase[name] ?? ''
