import Business from "../models/Business.js";
import User from "../models/User.js";
import { HttpError } from "../utils/HttpError.js";

function slugBase(name) {
  return name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "business";
}

async function uniqueSlug(name) {
  const base = slugBase(name);
  let slug = base;
  let suffix = 2;
  while (await Business.exists({ slug })) {
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  return slug;
}

export function serializeBusiness(business) {
  return {
    id: String(business._id),
    name: business.name,
    slug: business.slug,
    type: business.type,
    logo: business.logo,
    coverImage: business.coverImage,
    description: business.description,
    phone: business.phone,
    address: business.address,
    razorpayLinkedAccountId: business.razorpayLinkedAccountId || "",
    theme: business.theme,
    settings: business.settings,
    isAcceptingOrders: business.isAcceptingOrders,
    status: business.status,
    createdAt: business.createdAt,
    updatedAt: business.updatedAt,
  };
}

export async function listOwnedBusinesses(ownerId) {
  const businesses = await Business.find({ ownerId, status: "ACTIVE" }).sort({ createdAt: 1 }).lean();
  return businesses.map(serializeBusiness);
}

export async function createBusiness(ownerId, values) {
  const slug = await uniqueSlug(values.name);
  try {
    const business = await Business.create({
      ownerId,
      name: values.name,
      slug,
      type: values.type,
      logo: values.logo,
      coverImage: values.coverImage,
      phone: values.phone,
      address: values.address,
      razorpayLinkedAccountId: values.razorpayLinkedAccountId,
      description: values.description,
      theme: { primaryColor: values.primaryColor, accentColor: values.accentColor },
      isAcceptingOrders: values.isAcceptingOrders,
    });
    await User.updateOne({ _id: ownerId }, { $addToSet: { businessIds: business._id } });
    return serializeBusiness(business);
  } catch (error) {
    if (error?.code === 11000 && error.keyPattern?.slug) throw new HttpError(409, "That business URL is being claimed. Please try again.");
    throw error;
  }
}

export async function updateOwnedBusiness(ownerId, businessId, values) {
  const business = await Business.findOneAndUpdate(
    { _id: businessId, ownerId, status: "ACTIVE" },
    { $set: {
      name: values.name,
      type: values.type,
      logo: values.logo,
      coverImage: values.coverImage,
      phone: values.phone,
      address: values.address,
      razorpayLinkedAccountId: values.razorpayLinkedAccountId,
      description: values.description,
      "theme.primaryColor": values.primaryColor,
      "theme.accentColor": values.accentColor,
      isAcceptingOrders: values.isAcceptingOrders,
    } },
    { new: true, runValidators: true },
  ).lean();
  if (!business) throw new HttpError(404, "Business not found.");
  return serializeBusiness(business);
}

export async function getOwnedBusiness(ownerId, businessId) {
  const business = await Business.findOne({ _id: businessId, ownerId, status: "ACTIVE" }).lean();
  if (!business) throw new HttpError(404, "Business not found.");
  return serializeBusiness(business);
}
