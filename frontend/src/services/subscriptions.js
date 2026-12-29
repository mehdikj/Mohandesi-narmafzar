import api from "./api";

const PLAN_ENDPOINT = "/subscription-plans/";
const MY_SUBSCRIPTIONS_ENDPOINT = "/my-subscriptions/";
const ADMIN_PLANS_ENDPOINT = "/admin/subscription-plans/";
const ADMIN_SUBSCRIPTIONS_ENDPOINT = "/admin/subscriptions/";
const PLAN_RESOURCES_ENDPOINT = "/admin/subscription-plan-resources/";
const PLAN_COLLECTIONS_ENDPOINT = "/admin/subscription-plan-collections/";

const unwrap = (response) => response.data;

export const getSubscriptionPlans = async (params = {}) =>
  unwrap(await api.get(PLAN_ENDPOINT, { params }));

export const getMySubscriptions = async (params = {}) =>
  unwrap(await api.get(MY_SUBSCRIPTIONS_ENDPOINT, { params }));

export const cancelMySubscription = async (subscriptionId) =>
  unwrap(await api.post(`${MY_SUBSCRIPTIONS_ENDPOINT}${subscriptionId}/cancel/`));

export const getAdminSubscriptionPlans = async (params = {}) =>
  unwrap(await api.get(ADMIN_PLANS_ENDPOINT, { params }));

export const createAdminSubscriptionPlan = async (payload) =>
  unwrap(await api.post(ADMIN_PLANS_ENDPOINT, payload));

export const updateAdminSubscriptionPlan = async (planId, payload) =>
  unwrap(await api.patch(`${ADMIN_PLANS_ENDPOINT}${planId}/`, payload));

export const getPlanResources = async (planId, extraParams = {}) =>
  unwrap(await api.get(PLAN_RESOURCES_ENDPOINT, {
    params: { ...extraParams, ...(planId ? { plan: planId } : {}) },
  }));

export const assignResourceToPlan = async (payload) =>
  unwrap(await api.post(PLAN_RESOURCES_ENDPOINT, payload));

export const removeResourceFromPlan = async (mappingId) =>
  unwrap(await api.delete(`${PLAN_RESOURCES_ENDPOINT}${mappingId}/`));

export const getPlanCollections = async (planId, extraParams = {}) =>
  unwrap(await api.get(PLAN_COLLECTIONS_ENDPOINT, {
    params: { ...extraParams, ...(planId ? { plan: planId } : {}) },
  }));

export const assignCollectionToPlan = async (payload) =>
  unwrap(await api.post(PLAN_COLLECTIONS_ENDPOINT, payload));

export const removeCollectionFromPlan = async (mappingId) =>
  unwrap(await api.delete(`${PLAN_COLLECTIONS_ENDPOINT}${mappingId}/`));

export const getAdminSubscriptions = async (params = {}) =>
  unwrap(await api.get(ADMIN_SUBSCRIPTIONS_ENDPOINT, { params }));

export const createAdminSubscription = async (payload) =>
  unwrap(await api.post(ADMIN_SUBSCRIPTIONS_ENDPOINT, payload));

export const runAdminSubscriptionAction = async (subscriptionId, action) =>
  unwrap(await api.post(
    `${ADMIN_SUBSCRIPTIONS_ENDPOINT}${subscriptionId}/${action}/`
  ));
