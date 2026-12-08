import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, Download, Printer, Plus, Trash2 } from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { CrmReport } from '../../types/crm';
import { downloadCsv, formatCompactNumber, formatCurrency } from '../../utils/format';

const REPORT_TYPES: CrmReport['reportType'][] = [
  'Marketing Performance',
  'Campaign Report',
  'Sales Performance',
  'Lead Conversion',
  'Customer Growth',
  'Email Performance',
  'Revenue Report',
];

export function ReportsPage() {
  const { reports, campaigns, leads, deals, contacts, emailCampaigns, activeOrg, firebaseUser, createRecord, deleteRecord, notify } =
    useCrm();
  const [reportType, setReportType] = useState<CrmReport['reportType']>('Marketing Performance');
  const [dateRangeLabel, setDateRangeLabel] = useState('Last 30 Days');
  const [ownerFilter, setOwnerFilter] = useState('All Owners');
  const [previewReport, setPreviewReport] = useState<CrmReport | null>(null);

  const currency = activeOrg?.currency || 'USD';
  const uid = firebaseUser?.uid || '';

  const reportRows = useMemo(() => {
    if (reportType === 'Sales Performance' || reportType === 'Revenue Report') {
      return deals.map((d) => [d.name, d.companyName || '—', d.stage, `${d.probability}%`, formatCurrency(d.value, currency)]);
    }
    if (reportType === 'Lead Conversion') {
      return leads.map((l) => [l.name, l.company || '—', l.source, l.status, `${l.score}`]);
    }
    if (reportType === 'Customer Growth') {
      return contacts.map((c) => [c.name, c.companyName || '—', c.location || '—', `${c.engagementScore ?? 70}%`, formatCurrency(c.lifetimeValue || 0, currency)]);
    }
    if (reportType === 'Email Performance') {
      return emailCampaigns.map((e) => [e.name, e.segmentName || 'All', e.status, formatCompactNumber(e.sentCount || 0), formatCompactNumber(e.openedCount || 0)]);
    }
    return campaigns.map((c) => [c.name, c.channel, c.status, formatCompactNumber(c.conversions), formatCurrency(c.revenue, currency)]);
  }, [reportType, deals, leads, contacts, emailCampaigns, campaigns, currency]);

  const handleGenerateAndSave = async () => {
    const title = `${reportType} — ${dateRangeLabel}`;
    const summaryText = `Generated ${reportType} covering ${reportRows.length} workspace records (${ownerFilter}).`;
    const id = await createRecord('reports', {
      title,
      reportType,
      dateRange: dateRangeLabel,
      ownerFilter,
      metrics: ['Revenue', 'Conversions', 'Pipeline'],
      summaryText,
      createdBy: uid,
    }, 'generate_report', { noUpdatedAt: true });
    setPreviewReport({
      id,
      orgId: activeOrg?.id || '',
      title,
      reportType,
      dateRange: dateRangeLabel,
      ownerFilter,
      summaryText,
      createdBy: uid,
    });
    notify('Report generated and saved');
  };

  const handleExportCsv = () => {
    downloadCsv(
      `nexa-${reportType.toLowerCase().replace(/\s+/g, '-')}.csv`,
      ['Name', 'Group / Source', 'Stage / Status', 'Metric 1', 'Metric 2'],
      reportRows
    );
    notify('Report CSV downloaded');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--nexa-deep)]">Reports Center</h1>
          <p className="text-xs text-[var(--nexa-text-muted)] mt-1">
            Generate executive reports from live CRM records, export CSVs, or print PDF summaries.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={handleExportCsv} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)] text-xs font-semibold cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)] text-xs font-semibold cursor-pointer">
            <Printer className="w-3.5 h-3.5" /> Print / PDF
          </button>
          <button type="button" onClick={handleGenerateAndSave} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer">
            <Plus className="w-4 h-4" /> Save Snapshot
          </button>
        </div>
      </div>

      {/* Report Builder Controls */}
      <div className="nexa-card p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 no-print">
        <div>
          <label className="block text-[11px] font-semibold text-[var(--nexa-text-muted)] mb-1">Report Type</label>
          <select value={reportType} onChange={(e) => setReportType(e.target.value as CrmReport['reportType'])} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
            {REPORT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[var(--nexa-text-muted)] mb-1">Date Range</label>
          <select value={dateRangeLabel} onChange={(e) => setDateRangeLabel(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
            <option>Last 7 Days</option>
            <option>Last 30 Days</option>
            <option>Last 90 Days</option>
            <option>Year to Date</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[var(--nexa-text-muted)] mb-1">Owner Scope</label>
          <select value={ownerFilter} onChange={(e) => setOwnerFilter(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
            <option>All Owners</option>
            <option>My Assigned Records</option>
          </select>
        </div>
      </div>

      {/* Live Preview Table */}
      <div className="nexa-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold">{previewReport?.title || `${reportType} Preview`}</h2>
            <p className="text-xs text-[var(--nexa-text-muted)]">
              {activeOrg?.name} · {dateRangeLabel} · {reportRows.length} rows
            </p>
          </div>
          <FileSpreadsheet className="w-5 h-5 text-[var(--nexa-primary)]" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--nexa-border)] text-[11px] text-[var(--nexa-text-muted)]">
                <th className="py-2.5 px-3">Record</th>
                <th className="py-2.5 px-3">Category / Channel</th>
                <th className="py-2.5 px-3">Status / Stage</th>
                <th className="py-2.5 px-3 text-right">Volume / Score</th>
                <th className="py-2.5 px-3 text-right">Value / Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--nexa-border)]">
              {reportRows.slice(0, 25).map((row, idx) => (
                <tr key={idx}>
                  <td className="py-2.5 px-3 font-semibold">{row[0]}</td>
                  <td className="py-2.5 px-3 text-[var(--nexa-text-muted)]">{row[1]}</td>
                  <td className="py-2.5 px-3">{row[2]}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{row[3]}</td>
                  <td className="py-2.5 px-3 text-right font-bold tabular-nums">{row[4]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Saved Reports */}
      {reports.length > 0 && (
        <div className="nexa-card p-5 no-print">
          <h3 className="text-sm font-bold mb-3">Saved Report Snapshots ({reports.length})</h3>
          <div className="space-y-2">
            {reports.map((r) => (
              <div key={r.id} className="flex items-center justify-between p-3 rounded-xl bg-[var(--nexa-bg)] text-xs">
                <div>
                  <p className="font-semibold">{r.title}</p>
                  <p className="text-[11px] text-[var(--nexa-text-muted)]">{r.summaryText}</p>
                </div>
                <button type="button" onClick={() => deleteRecord('reports', r.id, 'delete_report')} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer" title="Delete snapshot">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
