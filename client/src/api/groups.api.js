import { http } from './http.js';

export async function fetchGroups() {
  const { data } = await http.get('/groups');
  return data.data.groups;
}

export async function createGroup(payload) {
  const { data } = await http.post('/groups', payload);
  return data.data.group;
}

export async function joinGroup(inviteCode) {
  const { data } = await http.post('/groups/join', { inviteCode });
  return data.data.group;
}

export async function fetchGroupById(groupId) {
  const { data } = await http.get(`/groups/${groupId}`);
  return data.data.group;
}

export async function fetchGroupExpenses(groupId, params = {}) {
  const { data } = await http.get(`/groups/${groupId}/expenses`, { params });
  return data.data;
}

export async function createExpense(groupId, payload) {
  const { data } = await http.post(`/groups/${groupId}/expenses`, payload);
  return data.data.expense;
}

export async function updateExpense(groupId, expenseId, payload) {
  const { data } = await http.patch(`/groups/${groupId}/expenses/${expenseId}`, payload);
  return data.data.expense;
}

export async function deleteExpense(groupId, expenseId) {
  await http.delete(`/groups/${groupId}/expenses/${expenseId}`);
}

export async function fetchGroupBalances(groupId) {
  const { data } = await http.get(`/groups/${groupId}/balances`);
  return data.data;
}

export async function createSettlement(groupId, payload) {
  const { data } = await http.post(`/groups/${groupId}/settlements`, payload);
  return data.data.settlement;
}

export async function fetchGroupSummary(groupId, month) {
  const { data } = await http.get(`/groups/${groupId}/summary`, {
    params: month ? { month } : undefined,
  });
  return data.data;
}

export async function fetchGroupActivity(groupId, params = {}) {
  const { data } = await http.get(`/groups/${groupId}/activity`, { params });
  return data.data;
}

export async function chatWithMunshi(groupId, payload) {
  const { data } = await http.post(`/groups/${groupId}/assistant/chat`, payload);
  return data.reply;
}

export async function parseExpenseWithMunshi(groupId, payload) {
  const { data } = await http.post(`/groups/${groupId}/assistant/parse-expense`, payload);
  return data.draft;
}
