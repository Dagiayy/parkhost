"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft, Building2, MapPin, FileText, Banknote, Settings2, UploadCloud,
  CheckCircle2, Copy, AlertCircle, X, Lock,
} from 'lucide-react';
import { ApiError } from '@/lib/api';
import {
  createCompany, updateCompanyDetails, uploadCompanyDocument, uploadCompanyLogo,
  CompanyDocumentType, CompanyEntityType, SettlementMethod, SettlementCycle,
} from '@/lib/companies';

const DOCUMENT_TYPES: { type: CompanyDocumentType; label: string; hasExpiry?: boolean }[] = [
  { type: 'TRADE_LICENSE', label: 'Business / Trade License', hasExpiry: true },
  { type: 'LEGAL_REPRESENTATIVE_ID', label: 'Legal Representative ID (Kebele ID, Passport, or Driving License)' },
  { type: 'TAX_CLEARANCE', label: 'Tax Clearance Certificate' },
  { type: 'OPERATING_AGREEMENT', label: 'Signed Operating Agreement / Contract' },
];

interface StagedDoc {
  file: File;
  expiresAt: string;
}

export default function CreateOperatorPage() {
  const router = useRouter();

  // §1 Basic Company Information
  const [entityType, setEntityType] = useState<CompanyEntityType>('COMPANY');
  const [name, setName] = useState('');
  const [tradeLicenseNumber, setTradeLicenseNumber] = useState('');
  const [tinNumber, setTinNumber] = useState('');
  const [dateOfEstablishment, setDateOfEstablishment] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);

  // §2 Primary Contact & Location Details
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [addressCity, setAddressCity] = useState('Addis Ababa');
  const [addressSubCity, setAddressSubCity] = useState('');
  const [addressWoreda, setAddressWoreda] = useState('');
  const [addressKebele, setAddressKebele] = useState('');
  const [addressStreet, setAddressStreet] = useState('');

  // §3 Document Verification & Compliance - staged, uploaded once the company exists
  const [stagedDocs, setStagedDocs] = useState<Partial<Record<CompanyDocumentType, StagedDoc>>>({});

  // §4 Financial & Settlement Details
  const [settlementMethod, setSettlementMethod] = useState<SettlementMethod>('BANK_TRANSFER');
  const [bankName, setBankName] = useState('');
  const [branchName, setBranchName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolderName, setAccountHolderName] = useState('');
  const [mobileProvider, setMobileProvider] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');

  // §5 Platform Configuration & Commission
  const [commissionPct, setCommissionPct] = useState('10');
  const [settlementCycle, setSettlementCycle] = useState<SettlementCycle>('WEEKLY');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ companyId: string; companyName: string; loginCode: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const holderMismatch = accountHolderName.trim().length > 0 && name.trim().length > 0
    && accountHolderName.trim().toLowerCase() !== name.trim().toLowerCase();

  function setStagedDoc(type: CompanyDocumentType, file: File | null) {
    setStagedDocs((prev) => {
      const next = { ...prev };
      if (!file) {
        delete next[type];
      } else {
        next[type] = { file, expiresAt: prev[type]?.expiresAt ?? '' };
      }
      return next;
    });
  }

  function setStagedDocExpiry(type: CompanyDocumentType, expiresAt: string) {
    setStagedDocs((prev) => (prev[type] ? { ...prev, [type]: { ...prev[type]!, expiresAt } } : prev));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !ownerName.trim() || !ownerEmail.trim()) {
      setError('Company/trade name, legal representative name, and contact email are required.');
      return;
    }

    setSubmitting(true);
    try {
      const rate = parseFloat(commissionPct);
      const { company, loginCode } = await createCompany({
        name: name.trim(),
        entityType,
        tradeLicenseNumber: tradeLicenseNumber.trim() || undefined,
        tinNumber: tinNumber.trim() || undefined,
        dateOfEstablishment: dateOfEstablishment || undefined,
        ownerName: ownerName.trim(),
        ownerPhone: ownerPhone.trim() || undefined,
        ownerEmail: ownerEmail.trim(),
        addressCity: addressCity.trim() || undefined,
        addressSubCity: addressSubCity.trim() || undefined,
        addressWoreda: addressWoreda.trim() || undefined,
        addressKebele: addressKebele.trim() || undefined,
        addressStreet: addressStreet.trim() || undefined,
        commissionRate: Number.isNaN(rate) ? undefined : rate / 100,
        preferredSettlementMethod: settlementMethod,
        settlementCycle,
      });

      // Settlement details + logo + documents all require the companyId this created, so
      // they're follow-up calls rather than part of the atomic create - a partial failure
      // here still leaves a real operator account behind, just with less filled in yet
      // (all of these are editable again from the operator detail page).
      const followUps: Promise<unknown>[] = [];
      if (bankName.trim() || accountNumber.trim()) {
        followUps.push(
          updateCompanyDetails(company.id, {
            settlementBankDetails: { bankName, branchName, accountNumber, accountHolderName },
          }),
        );
      }
      if (mobileProvider.trim() || mobileNumber.trim()) {
        followUps.push(
          updateCompanyDetails(company.id, {
            settlementMobileMoney: { provider: mobileProvider, phoneNumber: mobileNumber },
          }),
        );
      }
      if (logoFile) followUps.push(uploadCompanyLogo(company.id, logoFile));
      for (const [type, doc] of Object.entries(stagedDocs) as [CompanyDocumentType, StagedDoc][]) {
        followUps.push(uploadCompanyDocument(company.id, type, doc.file, doc.expiresAt || undefined));
      }
      await Promise.all(followUps);

      setResult({ companyId: company.id, companyName: company.name, loginCode });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create operator');
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="max-w-2xl mx-auto py-16 animate-in fade-in duration-500">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">{result.companyName} created</h1>
          <p className="text-sm text-slate-500 mt-1">Status: Pending Review. The operator now has an account — relay this one-time login code to them.</p>

          <div className="mt-6 bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between">
            <span className="font-mono text-lg font-bold text-slate-800 tracking-wider">{result.loginCode}</span>
            <button
              onClick={() => { navigator.clipboard.writeText(result.loginCode); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              <Copy className="w-3.5 h-3.5" /> {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="text-[11px] text-amber-600 mt-2 flex items-center justify-center gap-1"><Lock className="w-3 h-3" /> This code is shown once and cannot be retrieved again.</p>

          <div className="flex justify-center gap-2 mt-6">
            <button onClick={() => router.push('/admin/operators')} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 border border-slate-200 rounded-lg">
              Back to Operators
            </button>
            <button onClick={() => router.push(`/admin/operators/${result.companyId}`)} className="px-4 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg">
              View Operator Profile
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-500 pb-16">
      <button type="button" onClick={() => router.push('/admin/operators')} className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm font-medium">
        <ArrowLeft className="w-4 h-4" /> Back to Operators
      </button>

      {/* Top action bar */}
      <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border border-slate-200 rounded-xl shadow-sm p-4 flex flex-col sm:flex-row justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Create Operator / Company</h1>
          <p className="text-xs text-slate-500">New operators start in Pending status with a Pending Review verification state.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="submit" disabled={submitting} className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-lg disabled:opacity-50">
            {submitting ? 'Creating…' : 'Create Operator'}
          </button>
        </div>
      </div>
      <p className="text-[11px] text-slate-400 -mt-2">
        A Company always exists paired with its owner login (CLAUDE.md §5), so &quot;Save as Draft&quot; isn&apos;t a separate state before that pair exists.
        Once created, use the operator detail page&apos;s status/verification actions for Submit for Verification, Approve &amp; Activate, and Suspend Account.
      </p>

      {error && (
        <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 rounded-lg">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> {error}
        </div>
      )}

      {/* §1 Basic Company Information */}
      <SectionCard title="1. Basic Company Information" icon={Building2}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SelectField label="Entity Type" value={entityType} onChange={(v) => setEntityType(v as CompanyEntityType)}>
            <option value="COMPANY">Parking Company / Corporation</option>
            <option value="INDIVIDUAL">Individual Operator / Sole Proprietor</option>
          </SelectField>
          <TextField label="Company / Trade Name" value={name} onChange={setName} required />
          <TextField label="Trade License Number" value={tradeLicenseNumber} onChange={setTradeLicenseNumber} />
          <TextField label="Tax Identification Number (TIN)" value={tinNumber} onChange={setTinNumber} />
          <TextField label="Date of Establishment" type="date" value={dateOfEstablishment} onChange={setDateOfEstablishment} />
          <LogoPicker file={logoFile} onChange={setLogoFile} />
        </div>
      </SectionCard>

      {/* §2 Primary Contact & Location Details */}
      <SectionCard title="2. Primary Contact & Location Details" icon={MapPin}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <TextField label="Legal Representative / Primary Contact Name" value={ownerName} onChange={setOwnerName} required />
          <TextField label="Contact Phone Number" placeholder="+251 911 ..." value={ownerPhone} onChange={setOwnerPhone} />
          <TextField label="Contact Email Address" type="email" value={ownerEmail} onChange={setOwnerEmail} required />
          <div />
          <TextField label="City" value={addressCity} onChange={setAddressCity} />
          <TextField label="Sub-city" value={addressSubCity} onChange={setAddressSubCity} />
          <TextField label="Woreda" value={addressWoreda} onChange={setAddressWoreda} />
          <TextField label="Kebele" value={addressKebele} onChange={setAddressKebele} />
          <div className="sm:col-span-2">
            <TextField label="Street / Building Details" value={addressStreet} onChange={setAddressStreet} />
          </div>
        </div>
        <p className="text-[11px] text-slate-400">
          Internal notes about this operator can be added from the operator detail page once created — notes are attached to the owner&apos;s account record.
        </p>
      </SectionCard>

      {/* §3 Document Verification & Compliance */}
      <SectionCard title="3. Document Verification & Compliance" icon={FileText}>
        <p className="text-[11px] text-slate-400 -mt-2">Documents upload immediately after the operator account is created below. Verification status starts at Pending Review — approve or reject from the operator detail page once documents are on file.</p>
        <div className="space-y-3">
          {DOCUMENT_TYPES.map(({ type, label, hasExpiry }) => (
            <DocumentPicker
              key={type}
              label={label}
              staged={stagedDocs[type]}
              hasExpiry={hasExpiry}
              onFile={(f) => setStagedDoc(type, f)}
              onExpiry={(v) => setStagedDocExpiry(type, v)}
            />
          ))}
        </div>
      </SectionCard>

      {/* §4 Financial & Settlement Details */}
      <SectionCard title="4. Financial & Settlement Details" icon={Banknote}>
        <div>
          <p className="text-[11px] font-bold text-slate-500 uppercase mb-2">Preferred Settlement Method</p>
          <div className="flex gap-4">
            <RadioOption label="Bank Transfer" checked={settlementMethod === 'BANK_TRANSFER'} onChange={() => setSettlementMethod('BANK_TRANSFER')} />
            <RadioOption label="Mobile Money" checked={settlementMethod === 'MOBILE_MONEY'} onChange={() => setSettlementMethod('MOBILE_MONEY')} />
          </div>
        </div>

        {settlementMethod === 'BANK_TRANSFER' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextField label="Bank Name" placeholder="e.g. Commercial Bank of Ethiopia" value={bankName} onChange={setBankName} />
            <TextField label="Branch Name" value={branchName} onChange={setBranchName} />
            <TextField label="Account Number" value={accountNumber} onChange={setAccountNumber} />
            <div>
              <TextField label="Account Holder Name" value={accountHolderName} onChange={setAccountHolderName} />
              {holderMismatch && (
                <p className="text-[11px] text-amber-600 flex items-center gap-1 mt-1"><AlertCircle className="w-3 h-3" /> Doesn&apos;t match the company name — double-check before saving.</p>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextField label="Provider" placeholder="e.g. Telebirr, CBE Birr, Amole, HelloCash" value={mobileProvider} onChange={setMobileProvider} />
            <TextField label="Registered Phone Number / Merchant ID" value={mobileNumber} onChange={setMobileNumber} />
          </div>
        )}
      </SectionCard>

      {/* §5 Platform Configuration & Commission */}
      <SectionCard title="5. Platform Configuration & Commission" icon={Settings2}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <TextField label="Commission Rate (%)" type="number" value={commissionPct} onChange={setCommissionPct} />
          <SelectField label="Settlement Cycle" value={settlementCycle} onChange={(v) => setSettlementCycle(v as SettlementCycle)}>
            <option value="DAILY">Daily</option>
            <option value="WEEKLY">Weekly</option>
            <option value="BIWEEKLY">Bi-weekly</option>
            <option value="MONTHLY">Monthly</option>
          </SelectField>
        </div>
        <p className="text-[11px] text-slate-400">
          Account Status starts at Pending and Assigned Facilities are managed after creation — see the operator detail page&apos;s status actions and Assigned Facilities tab.
        </p>
      </SectionCard>

      {/* §6 Phase 2 - grayed out, not persisted */}
      <SectionCard title="6. Phase 2 Features" icon={Lock} muted>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 opacity-50 pointer-events-none select-none">
          <TextField label="Operator Performance Score" value="" onChange={() => {}} disabled placeholder="Not available yet" />
          <TextField label="Contract Renewal Alert" type="date" value="" onChange={() => {}} disabled />
          <TextField label="Facility-Specific Commission" value="" onChange={() => {}} disabled placeholder="Not available yet" />
          <TextField label="Subscription Plan" value="" onChange={() => {}} disabled placeholder="Not available yet" />
        </div>
        <p className="text-[11px] text-slate-400">Deferred past MVP per the platform build priority.</p>
      </SectionCard>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => router.push('/admin/operators')} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 border border-slate-200 rounded-lg">
          Cancel
        </button>
        <button type="submit" disabled={submitting} className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-lg disabled:opacity-50">
          {submitting ? 'Creating…' : 'Create Operator'}
        </button>
      </div>
    </form>
  );
}

function SectionCard({ title, icon: Icon, children, muted }: { title: string; icon: React.ElementType; children: React.ReactNode; muted?: boolean }) {
  return (
    <div className={`bg-white rounded-xl border shadow-sm p-5 space-y-4 ${muted ? 'border-slate-100 bg-slate-50/50' : 'border-slate-200'}`}>
      <h2 className="font-bold text-slate-800 text-sm flex items-center gap-2">
        <Icon className="w-4 h-4 text-slate-400" /> {title}
      </h2>
      {children}
    </div>
  );
}

function TextField({
  label, value, onChange, type = 'text', placeholder, required, disabled,
}: {
  label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; required?: boolean; disabled?: boolean;
}) {
  return (
    <div>
      <label className="text-xs font-bold text-slate-500 uppercase">{label}{required && <span className="text-rose-500"> *</span>}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-slate-100"
      />
    </div>
  );
}

function SelectField({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-bold text-slate-500 uppercase">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-emerald-500">
        {children}
      </select>
    </div>
  );
}

function RadioOption({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
      <input type="radio" checked={checked} onChange={onChange} className="accent-emerald-600" /> {label}
    </label>
  );
}

function LogoPicker({ file, onChange }: { file: File | null; onChange: (f: File | null) => void }) {
  return (
    <div>
      <label className="text-xs font-bold text-slate-500 uppercase">Company Logo</label>
      {file ? (
        <div className="mt-1 flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs">
          <span className="flex-1 truncate">{file.name}</span>
          <button type="button" onClick={() => onChange(null)} className="text-slate-400 hover:text-slate-700"><X className="w-3.5 h-3.5" /></button>
        </div>
      ) : (
        <label className="mt-1 flex items-center gap-2 border border-dashed border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-500 cursor-pointer hover:bg-slate-50">
          <UploadCloud className="w-3.5 h-3.5" /> Upload logo (JPEG, PNG, or WEBP)
          <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => onChange(e.target.files?.[0] ?? null)} />
        </label>
      )}
    </div>
  );
}

function DocumentPicker({
  label, staged, hasExpiry, onFile, onExpiry,
}: {
  label: string; staged?: StagedDoc; hasExpiry?: boolean; onFile: (f: File | null) => void; onExpiry: (v: string) => void;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2.5">
      <div className="flex-1">
        <p className="text-xs font-semibold text-slate-700">{label}</p>
        {staged ? (
          <p className="text-[11px] text-emerald-600 truncate">{staged.file.name}</p>
        ) : (
          <p className="text-[11px] text-slate-400">Not uploaded</p>
        )}
      </div>
      {hasExpiry && staged && (
        <input
          type="date"
          value={staged.expiresAt}
          onChange={(e) => onExpiry(e.target.value)}
          title="Expiry date"
          className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs"
        />
      )}
      <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer whitespace-nowrap">
        <UploadCloud className="w-3.5 h-3.5" /> {staged ? 'Replace' : 'Upload'}
        <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
      </label>
    </div>
  );
}
