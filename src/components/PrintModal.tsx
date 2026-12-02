import React from 'react';
import { Printer, X } from 'lucide-react';
import type { CompanyProfile } from '../types/erp';

interface PrintModalProps {
  open: boolean;
  title: string;
  company: CompanyProfile;
  onClose: () => void;
  children: React.ReactNode;
}

export const PrintModal: React.FC<PrintModalProps> = ({
  open,
  title,
  company,
  onClose,
  children,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="no-print px-5 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Document
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-200/60"
              aria-label="Close print preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-8 overflow-y-auto print-area bg-white text-slate-900">
          <div className="border-b-2 border-slate-900 pb-4 mb-6 flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src={company.companyLogo}
                alt={company.companyName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 object-contain border border-slate-200 rounded p-1 bg-white"
              />
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900">
                  {company.companyName}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">{company.address}</p>
                <p className="text-xs text-slate-500 mt-0.5 font-mono">
                  Reg: {company.regNo} · PAN: {company.pan} · GSTIN: {company.gstin}
                </p>
              </div>
            </div>
            <div className="text-right text-xs text-slate-500 shrink-0">
              <div className="font-semibold text-slate-900 text-sm">{title}</div>
              <div className="mt-0.5 tabular-nums">Printed: {new Date().toISOString().slice(0, 10)}</div>
            </div>
          </div>

          {children}

          <div className="mt-10 pt-4 border-t border-slate-200 flex items-end justify-between text-xs text-slate-600">
            <div>
              <p className="font-medium text-slate-800">Computer Generated Institutional Record</p>
              <p className="text-slate-500 mt-0.5">
                {company.email} · {company.phoneNo}
              </p>
            </div>
            <div className="text-right">
              <img
                src={company.signatory}
                alt="Authorized Signatory"
                referrerPolicy="no-referrer"
                className="h-10 w-36 object-contain ml-auto mb-1"
              />
              <div className="border-t border-slate-400 pt-1 px-2 font-medium text-slate-800">
                Authorized Signatory
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
