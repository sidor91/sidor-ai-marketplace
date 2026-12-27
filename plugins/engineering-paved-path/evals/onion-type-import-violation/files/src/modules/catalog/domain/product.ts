export interface ListingState {
  visible: boolean;
  stock: number;
}

/** A product is listed when it is visible and in stock. */
export function isListed(product: ListingState): boolean {
  return product.visible && product.stock > 0;
}
