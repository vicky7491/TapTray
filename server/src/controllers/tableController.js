import { createTable, disableTable, listTables, regenerateTableCode, updateTable } from "../services/tableService.js";
import { success } from "../utils/response.js";

export async function getTables(req, res) {
  return success(res, { tables: await listTables(req.user.id, req.params.businessId) });
}
export async function postTable(req, res) {
  return success(res, { table: await createTable(req.user.id, req.params.businessId, req.body) }, 201);
}
export async function patchTable(req, res) {
  return success(res, { table: await updateTable(req.user.id, req.params.businessId, req.params.tableId, req.body) });
}
export async function deleteTable(req, res) {
  return success(res, { table: await disableTable(req.user.id, req.params.businessId, req.params.tableId) });
}
export async function regenerateQr(req, res) {
  return success(res, { table: await regenerateTableCode(req.user.id, req.params.businessId, req.params.tableId) });
}
