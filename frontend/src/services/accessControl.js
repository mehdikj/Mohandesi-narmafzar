import api from "./api";

const GROUPS_ENDPOINT = "/access-control/groups/";
const GRANTS_ENDPOINT = "/access-control/grants/";
const AUDIT_ENDPOINT = "/access-control/audit-logs/";

export const getAccessGroups = async () => {
  const response = await api.get(GROUPS_ENDPOINT);
  return response.data;
};

export const createAccessGroup = async (groupData) => {
  const response = await api.post(GROUPS_ENDPOINT, groupData);
  return response.data;
};

export const updateAccessGroup = async (groupId, groupData) => {
  const response = await api.patch(`${GROUPS_ENDPOINT}${groupId}/`, groupData);
  return response.data;
};

export const deleteAccessGroup = async (groupId) => {
  const response = await api.delete(`${GROUPS_ENDPOINT}${groupId}/`);
  return response.data;
};

export const addAccessGroupMember = async (groupId, userId) => {
  const response = await api.post(
    `${GROUPS_ENDPOINT}${groupId}/members/${userId}/`
  );
  return response.data;
};

export const removeAccessGroupMember = async (groupId, userId) => {
  const response = await api.delete(
    `${GROUPS_ENDPOINT}${groupId}/members/${userId}/`
  );
  return response.data;
};

export const getAccessGrants = async () => {
  const response = await api.get(GRANTS_ENDPOINT);
  return response.data;
};

export const createAccessGrant = async (grantData) => {
  const response = await api.post(GRANTS_ENDPOINT, grantData);
  return response.data;
};

export const revokeAccessGrant = async (grantId) => {
  const response = await api.delete(`${GRANTS_ENDPOINT}${grantId}/`);
  return response.data;
};

export const getAuditLogs = async (params = {}) => {
  const response = await api.get(AUDIT_ENDPOINT, { params });
  return response.data;
};

export const getCollections = async (params = {}) => {
  const response = await api.get("/collections/", { params });
  return response.data;
};

export const createCollection = async (collectionData) => {
  const response = await api.post("/collections/", collectionData);
  return response.data;
};

export const updateCollection = async (collectionId, collectionData) => {
  const response = await api.patch(`/collections/${collectionId}/`, collectionData);
  return response.data;
};

export const deleteCollection = async (collectionId) => {
  const response = await api.delete(`/collections/${collectionId}/`);
  return response.data;
};
