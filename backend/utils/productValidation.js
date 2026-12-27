export const validateProductFields = (fields, existingProduct = null) => {
  const price = fields.price ?? existingProduct?.price;
  const discountPrice = fields.discountPrice === undefined ? existingProduct?.discountPrice : fields.discountPrice;
  if (discountPrice !== undefined && discountPrice !== null && Number(discountPrice) >= Number(price)) {
    throw new Error("Discount price must be lower than the regular price");
  }
  if (fields.price !== undefined && (!Number.isFinite(Number(fields.price)) || Number(fields.price) < 0)) {
    throw new Error("Price must be a valid non-negative number");
  }
  if (fields.stocks !== undefined && (!Number.isInteger(Number(fields.stocks)) || Number(fields.stocks) < 0)) {
    throw new Error("Stock must be a non-negative whole number");
  }
};
