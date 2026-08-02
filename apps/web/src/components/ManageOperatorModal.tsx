"use client";

import { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { Company, updateCompanyStatus, updateCompanyDetails } from '@/lib/companies';

/** Shared by admin/operators/page.tsx (list) and admin/operators/[id]/page.tsx (detail) - Next.js page.tsx files may only export the framework's recognized special exports, so this can't live in a page file. */
export function ManageOperatorModal({ company, onClose, onSaved }: { company: Company; onClose: () => void; onSaved: () => void }) {
  const bank = (company.settlementBankDetails ?? {}) as Record<string, string>;
  const mobile = (company.settlementMobileMoney ?? {}) as Record<string, string>;

  const [commissionPct, setCommissionPct] = useState(String(Math.round(parseFloat(company.commissionRate) * 100)));
  const [bankName, setBankName] = useState(bank.bankName ?? '');
  const [accountNumber, setAccountNumber] = useState(bank.accountNumber ?? '');
  const [mobileProvider, setMobileProvider] = useState(mobile.provider ?? '');
  const [mobileNumber, setMobileNumber] = useState(mobile.phoneNumber ?? '');
  const [licenseDocs, setLicenseDocs] = useState(company.licenseDocs.join(', '));
  const [contractDocs, setContractDocs] = useState(company.contractDocs.join(', '));
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const parseUrlList = (s: string) => s.split(',').map((u) => u.trim()).filter(Boolean);

  async function handleSave() {
    setSaving(true);
    setErr(null);
    try {
      const rate = parseFloat(commissionPct) / 100;
      if (!Number.isNaN(rate) && rate !== parseFloat(company.commissionRate)) {
        await updateCompanyStatus(company.id, company.status, rate);
      }
      await updateCompanyDetails(company.id, {
        licenseDocs: parseUrlList(licenseDocs),
        contractDocs: parseUrlList(contractDocs),
        settlementBankDetails: bankName || accountNumber ? { bankName, accountNumber } : undefined,
        settlementMobileMoney: mobileProvider || mobileNumber ? { provider: mobileProvider, phoneNumber: mobileNumber } : undefined,
      });
      onSaved();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to save operator details');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="font-bold text-slate-900 text-lg">Manage {company.name}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-5">
          {err && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-lg">{err}</div>}

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase">Commission Rate (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={commissionPct}
              onChange={(e) => setCommissionPct(e.target.value)}
              className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase mb-2">Settlement — Bank</h3>
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="Bank name" value={bankName} onChange={(e) => setBankName(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input placeholder="Account number" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase mb-2">Settlement — Mobile Money</h3>
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="Provider (e.g. Telebirr)" value={mobileProvider} onChange={(e) => setMobileProvider(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input placeholder="Phone number" value={mobileNumber} onChange={(e) => setMobileNumber(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase">License Docs (comma-separated URLs)</label>
            <input value={licenseDocs} onChange={(e) => setLicenseDocs(e.target.value)} className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase">Contract Docs (comma-separated URLs)</label>
            <input value={contractDocs} onChange={(e) => setContractDocs(e.target.value)} className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
          </div>
        </div>
        <div className="flex justify-end gap-2 p-5 border-t border-slate-100">
          <button onClick={onClose} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 rounded-lg">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg flex items-center gap-2">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />} Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
