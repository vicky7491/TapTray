import { createBusiness, getOwnedBusiness, listOwnedBusinesses, updateOwnedBusiness } from "../services/businessService.js";
import { success } from "../utils/response.js";

export async function listBusinesses(req, res) {
  return success(res, { businesses: await listOwnedBusinesses(req.user.id) });
}

export async function createBusinessProfile(req, res) {
  return success(res, { business: await createBusiness(req.user.id, req.body) }, 201);
}

export async function getBusinessProfile(req, res) {
  return success(res, { business: await getOwnedBusiness(req.user.id, req.params.businessId) });
}

export async function updateBusinessProfile(req, res) {
  return success(res, { business: await updateOwnedBusiness(req.user.id, req.params.businessId, req.body) });
}

