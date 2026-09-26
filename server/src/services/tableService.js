import { randomBytes } from "node:crypto";
import Business from "../models/Business.js";
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import Table from "../models/Table.js";
import { HttpError } from "../utils/HttpError.js";
import { env } from "../config/env.js";

const serializeTable = (table) => ({
  id: String(table._id), name: table.name, type: table.type, number: table.number,
  capacity: table.capacity, publicCode: table.publicCode, isActive: table.isActive,
  createdAt: table.createdAt,
});

async function requireOwnedBusiness(ownerId, businessId) {
  const business = await Business.findOne({ _id: businessId, ownerId, status: "ACTIVE" }).select("_id").lean();
  if (!business) throw new HttpError(404, "Business not found.");
}

function codeFromName(name, number) {
  const tableNumber = Number.isInteger(number) && number > 0 ? number : name.match(/^(?:table\s*)?(\d+)$/i)?.[1];
  if (tableNumber) return `t${tableNumber}`;
  const value = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 35);
  return value || `q${randomBytes(3).toString("hex")}`;
}

async function uniqueCode(businessId, requested) {
  let code = requested;
  let suffix = 2;
  while (await Table.exists({ businessId, publicCode: code })) {
    code = `${requested.slice(0, 39)}-${suffix}`;
    suffix += 1;
  }
  return code;
}

export async function listTables(ownerId, businessId) {
  await requireOwnedBusiness(ownerId, businessId);
  const tables = await Table.find({ businessId }).sort({ type: 1, number: 1, createdAt: 1 }).lean();
  return tables.map(serializeTable);
}

export async function createTable(ownerId, businessId, values) {
  await requireOwnedBusiness(ownerId, businessId);
  const requestedCode = values.type === "COUNTER" ? "pickup" : codeFromName(values.name, values.number);
  const table = await Table.create({ ...values, businessId, publicCode: await uniqueCode(businessId, requestedCode) });
  return serializeTable(table);
}

export async function updateTable(ownerId, businessId, tableId, values) {
  await requireOwnedBusiness(ownerId, businessId);
  const table = await Table.findOneAndUpdate({ _id: tableId, businessId }, { $set: values }, { new: true, runValidators: true }).lean();
  if (!table) throw new HttpError(404, "Table or counter not found.");
  return serializeTable(table);
}

export async function disableTable(ownerId, businessId, tableId) {
  await requireOwnedBusiness(ownerId, businessId);
  const table = await Table.findOneAndUpdate({ _id: tableId, businessId }, { $set: { isActive: false } }, { new: true }).lean();
  if (!table) throw new HttpError(404, "Table or counter not found.");
  return serializeTable(table);
}

export async function regenerateTableCode(ownerId, businessId, tableId) {
  await requireOwnedBusiness(ownerId, businessId);
  const code = await uniqueCode(businessId, `q${randomBytes(4).toString("hex")}`);
  const table = await Table.findOneAndUpdate({ _id: tableId, businessId }, { $set: { publicCode: code, isActive: true } }, { new: true }).lean();
  if (!table) throw new HttpError(404, "Table or counter not found.");
  return serializeTable(table);
}

export async function loadPublicOrderingPage(slug, code) {
  const business = await Business.findOne({ slug, status: "ACTIVE" }).lean();
  if (!business) throw new HttpError(404, "This ordering page could not be found.");
  const table = await Table.findOne({ businessId: business._id, publicCode: code, isActive: true }).lean();
  if (!table) throw new HttpError(404, "This ordering code is no longer active.");
  const [categories, products] = await Promise.all([
    Category.find({ businessId: business._id, isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
    Product.find({ businessId: business._id }).sort({ sortOrder: 1, name: 1 }).lean(),
  ]);
  return {
    business: {
      name: business.name, slug: business.slug, type: business.type,
      logo: business.logo, coverImage: business.coverImage, description: business.description, phone: business.phone,
      theme: business.theme, currency: business.settings?.currency || "INR",
      isAcceptingOrders: business.isAcceptingOrders,
      onlinePaymentsAvailable: env.razorpayEnabled && Boolean(business.razorpayLinkedAccountId) && (business.settings?.currency || "INR") === "INR",
    },
    table: { name: table.name, type: table.type },
    categories: categories.map((category) => ({ id: category.publicId, name: category.name, description: category.description })),
    products: products.filter((product) => categories.some((category) => String(category._id) === String(product.categoryId))).map((product) => ({
      id: product.publicId, categoryId: categories.find((category) => String(category._id) === String(product.categoryId))?.publicId || "",
      name: product.name, description: product.description, imageUrl: product.imageUrl,
      price: product.price, isVegetarian: product.isVegetarian, isAvailable: product.isAvailable,
    })),
  };
}

export async function findOrderingContext(slug, code) {
  const business = await Business.findOne({ slug, status: "ACTIVE" }).lean();
  if (!business || !business.isAcceptingOrders) throw new HttpError(409, "This business is not taking orders right now.");
  const table = await Table.findOne({ businessId: business._id, publicCode: code, isActive: true }).lean();
  if (!table) throw new HttpError(404, "This ordering code is no longer active.");
  return { business, table };
}
