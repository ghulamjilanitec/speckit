const STORAGE_KEY = 'trade_portal_accounts_v1';

export function calculateLedgerTotals(entries = []) {
  return entries.reduce(
    (acc, item) => {
      const amount = Number(item.amount) || 0;
      if (item.type === 'debit') acc.debit += amount;
      if (item.type === 'credit') acc.credit += amount;
      acc.balance = acc.debit - acc.credit;
      return acc;
    },
    { debit: 0, credit: 0, balance: 0 }
  );
}

export function loadAccountsEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveAccountsEntry(entry) {
  const entries = loadAccountsEntries();
  const record = {
    id: `ACC-${Date.now()}`,
    date: entry.date || new Date().toISOString().slice(0, 10),
    reference: String(entry.reference || '').trim(),
    accountHead: String(entry.accountHead || 'General Ledger').trim(),
    type: entry.type === 'credit' ? 'credit' : 'debit',
    amount: Number(entry.amount) || 0,
    notes: String(entry.notes || '').trim()
  };
  entries.unshift(record);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {}
  return record;
}

export function exportAccountsCsv(entries = []) {
  const header = ['ID', 'Date', 'Reference', 'Account Head', 'Type', 'Amount'];
  const rows = entries.map((e) => [e.id, e.date, e.reference, e.accountHead, e.type, e.amount]);
  return [header, ...rows]
    .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
}
export function initAccountsPage() {}