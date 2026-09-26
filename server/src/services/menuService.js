import Business from "../models/Business.js";
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import { HttpError } from "../utils/HttpError.js";

async function requireOwnedBusiness(ownerId, businessId) {
  const business = await Business.findOne({ _id: businessId, ownerId, status: "ACTIVE" }).select("_id").lean();
  if (!business) throw new HttpError(404, "Business not found.");
  return business;
}

const serialize = (document) => ({ ...document, id: String(document._id), _id: undefined, businessId: undefined });

export async function listMenu(ownerId, businessId) {
  await requireOwnedBusiness(ownerId, businessId);
  const [categories, products] = await Promise.all([
    Category.find({ businessId }).sort({ sortOrder: 1, name: 1 }).lean(),
    Product.find({ businessId }).sort({ sortOrder: 1, name: 1 }).lean(),
  ]);
  return { categories: categories.map(serialize), products: products.map(serialize) };
}

export async function createCategory(ownerId, businessId, values) {
  await requireOwnedBusiness(ownerId, businessId);
  const category = await Category.create({ businessId, ...values });
  return serialize(category.toObject());
}

export async function updateCategory(ownerId, businessId, categoryId, values) {
  await requireOwnedBusiness(ownerId, businessId);
  const category = await Category.findOneAndUpdate({ _id: categoryId, businessId }, { $set: values }, { new: true, runValidators: true }).lean();
  if (!category) throw new HttpError(404, "Category not found.");
  return serialize(category);
}

export async function removeCategory(ownerId, businessId, categoryId) {
  await requireOwnedBusiness(ownerId, businessId);
  const exists = await Category.exists({ _id: categoryId, businessId });
  if (!exists) throw new HttpError(404, "Category not found.");
  if (await Product.exists({ categoryId, businessId })) throw new HttpError(409, "Move or remove this category’s products before deleting it.");
  await Category.deleteOne({ _id: categoryId, businessId });
  return { id: String(categoryId) };
}

export async function createProduct(ownerId, businessId, values) {
  await requireOwnedBusiness(ownerId, businessId);
  const category = await Category.exists({ _id: values.categoryId, businessId, isActive: true });
  if (!category) throw new HttpError(400, "Choose an active category in this business.");
  const product = await Product.create({ businessId, ...values });
  return serialize(product.toObject());
}

export async function updateProduct(ownerId, businessId, productId, values) {
  await requireOwnedBusiness(ownerId, businessId);
  const category = await Category.exists({ _id: values.categoryId, businessId, isActive: true });
  if (!category) throw new HttpError(400, "Choose an active category in this business.");
  const product = await Product.findOneAndUpdate({ _id: productId, businessId }, { $set: values }, { new: true, runValidators: true }).lean();
  if (!product) throw new HttpError(404, "Product not found.");
  return serialize(product);
}

export async function removeProduct(ownerId, businessId, productId) {
  await requireOwnedBusiness(ownerId, businessId);
  const product = await Product.findOneAndDelete({ _id: productId, businessId }).lean();
  if (!product) throw new HttpError(404, "Product not found.");
  return { id: String(product._id) };
}
