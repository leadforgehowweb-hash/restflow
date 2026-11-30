import React, { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Printer, Search, X } from 'lucide-react';
import { TableState } from '../../types/restaurant';
import { ApiCallFn } from '../../types/api';
import {
  buildTableGuestUrl,
  getStoredQrBaseUrl,
  getSuggestedSharedUrl,
  setStoredQrBaseUrl,
} from '../../utils/qrUrl';
import { QrCodeSvg } from '../QrCodeSvg';

interface TableZonesManagerTabProps {
  tables: TableState[];
  tableZones?: string[];
  canEdit: boolean;
  apiCall: ApiCallFn;
  onOpenGuestTable: (tableId: string) => void;
}

export const TableZonesManagerTab: React.FC<TableZonesManagerTabProps> = ({
  tables,
  tableZones,
  canEdit,
  apiCall,
  onOpenGuestTable,
}) => {
  const availableZones = useMemo(() => {
    const base =
      Array.isArray(tableZones) && tableZones.length > 0
        ? [...tableZones]
        : [
            'Main Hall',
            'Family Tables',
            'Just Gents Tables',
            'Just Ladies Tables',
            'Outdoor Tables',
            'Room Tables',
          ];
    for (const t of tables) {
      if (t.zone && !base.includes(t.zone)) base.push(t.zone);
    }
    return base;
  }, [tableZones, tables]);

  const [totalTablesInput, setTotalTablesInput] = useState<number>(tables.length || 200);
  const [renamingZone, setRenamingZone] = useState<string | null>(null);
  const [renameZoneInput, setRenameZoneInput] = useState('');

  const [rangeFrom, setRangeFrom] = useState(1);
  const [rangeTo, setRangeTo] = useState(40);
  const [rangeZone, setRangeZone] = useState<string>('Family Tables');
  const [selectedTableIds, setSelectedTableIds] = useState<string[]>([]);

  React.useEffect(() => {
    setTotalTablesInput(tables.length || 200);
  }, [tables.length]);

  const [qrZoneFilter, setQrZoneFilter] = useState<string>('All');
  const [qrSearch, setQrSearch] = useState('');
  const [qrPage, setQrPage] = useState(1);
  const [qrShowAll, setQrShowAll] = useState(false);
  const [qrBaseUrl, setQrBaseUrl] = useState<string>(() => getStoredQrBaseUrl());
  const [copiedTableId, setCopiedTableId] = useState<string | null>(null);
  const suggestedSharedUrl = getSuggestedSharedUrl();

  const filteredQrTables = useMemo(() => {
    const q = qrSearch.trim().toLowerCase();
    return tables.filter((t) => {
      if (qrZoneFilter !== 'All' && t.zone !== qrZoneFilter) return false;
      if (!q) return true;
      return (
        t.id.toLowerCase().includes(q) ||
        t.label.toLowerCase().includes(q) ||
        String(t.number) === q ||
        t.zone.toLowerCase().includes(q)
      );
    });
  }, [tables, qrZoneFilter, qrSearch]);

  const QR_PAGE_SIZE = 20;
  const totalQrPages = Math.max(1, Math.ceil(filteredQrTables.length / QR_PAGE_SIZE));
  const safeQrPage = Math.min(qrPage, totalQrPages);
  const visibleQrTables = useMemo(() => {
    if (qrShowAll) return filteredQrTables;
    const start = (safeQrPage - 1) * QR_PAGE_SIZE;
    return filteredQrTables.slice(start, start + QR_PAGE_SIZE);
  }, [filteredQrTables, qrShowAll, safeQrPage]);

  return (
    <div className="w-full min-w-0 space-y-5">
      {canEdit && (
        <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          {/* Left Card: Total Tables + Simple 1-Step Divide Section Form */}
          <div className="w-full min-w-0 bg-white border border-gray-200 rounded-xl p-6 flex flex-col justify-between gap-6 shadow-2xs">
            {/* 1. Total Tables */}
            <div className="space-y-3 pb-5 border-b border-gray-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">1. Total Tables</h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Set total active tables for your restaurant (e.g. 50, 100, 200).
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 bg-gray-100 px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0">
                  Active: <strong className="text-gray-900 font-mono">{tables.length}</strong>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={totalTablesInput}
                  onChange={(e) => setTotalTablesInput(Number(e.target.value))}
                  className="w-32 font-mono text-sm font-semibold border border-gray-200 rounded-lg px-3.5 py-2 bg-gray-50 focus:bg-white focus:border-[#8B1E3F] outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    apiCall(
                      '/api/tables/set-count',
                      'POST',
                      {
                        targetCount: totalTablesInput,
                        defaultZone: availableZones[0] || 'Main Hall',
                      },
                      `Total tables set to ${totalTablesInput}.`
                    )
                  }
                  className="px-5 py-2.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  Save Total
                </button>
              </div>
            </div>

            {/* 2. Divide Tables (Section Name + From / To in 1 step) */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const cleanZone = rangeZone.trim();
                if (!cleanZone) return;
                const res = await apiCall(
                  '/api/tables/assign-zone',
                  'POST',
                  {
                    zone: cleanZone,
                    fromNumber: rangeFrom,
                    toNumber: rangeTo,
                  },
                  `Tables ${rangeFrom}–${rangeTo} divided into "${cleanZone}".`
                );
                if (res.ok) {
                  const nextFrom = Math.min(tables.length, Math.max(rangeFrom, rangeTo) + 1);
                  const nextTo = Math.min(tables.length, nextFrom + 39);
                  setRangeFrom(nextFrom);
                  setRangeTo(nextTo);
                }
              }}
              className="space-y-4"
            >
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  2. Divide Tables into Section
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Type any section name (new or existing), pick Table From – To, and divide in 1 click.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-700 block">
                  Section Name
                </label>
                <input
                  required
                  list="table-sections-suggestions"
                  value={rangeZone}
                  onChange={(e) => setRangeZone(e.target.value)}
                  placeholder="e.g. Family Tables, Outdoor Tables, Room Tables, Just Gents..."
                  className="w-full text-sm border border-gray-200 rounded-lg px-3.5 py-2.5 focus:border-[#8B1E3F] outline-none"
                />
                <datalist id="table-sections-suggestions">
                  {availableZones.map((z) => (
                    <option key={z} value={z} />
                  ))}
                </datalist>
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[11px] text-gray-400 mr-1">Quick pick:</span>
                  {[
                    'Family Tables',
                    'Just Gents Tables',
                    'Just Ladies Tables',
                    'Outdoor Tables',
                    'Room Tables',
                    'Main Hall',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRangeZone(preset)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                        rangeZone === preset
                          ? 'bg-[#8B1E3F]/10 border-[#8B1E3F] text-[#8B1E3F]'
                          : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    Table From #
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={500}
                    value={rangeFrom}
                    onChange={(e) => setRangeFrom(Number(e.target.value))}
                    className="w-full font-mono text-sm font-semibold border border-gray-200 rounded-lg px-3 py-2.5 focus:border-[#8B1E3F] outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    Table To #
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={500}
                    value={rangeTo}
                    onChange={(e) => setRangeTo(Number(e.target.value))}
                    className="w-full font-mono text-sm font-semibold border border-gray-200 rounded-lg px-3 py-2.5 focus:border-[#8B1E3F] outline-none"
                  />
                </div>
                <div>
                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 rounded-lg bg-[#8B1E3F] hover:bg-[#731834] text-white text-xs font-bold whitespace-nowrap"
                  >
                    Divide Tables
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Right Card: Clean Divided Sections Overview Table */}
          <div className="w-full min-w-0 bg-white border border-gray-200 rounded-xl p-6 flex flex-col shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-gray-900">
                  Divided Sections ({availableZones.length})
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  View assigned table ranges, rename sections, or click Use to divide more tables into a section.
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-gray-800 bg-gray-100 px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0">
                {tables.length} Tables
              </span>
            </div>

            <div className="mt-3 flex-1 overflow-y-auto max-h-80 divide-y divide-gray-100">
              {availableZones.map((z) => {
                const zoneTables = tables
                  .filter((t) => t.zone === z)
                  .sort((a, b) => a.number - b.number);
                const count = zoneTables.length;
                const rangeLabel =
                  count === 0
                    ? 'No tables yet'
                    : count === 1
                    ? `T${zoneTables[0].number}`
                    : `T${zoneTables[0].number} – T${zoneTables[count - 1].number}`;
                const isRenaming = renamingZone === z;

                return (
                  <div
                    key={z}
                    className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    {isRenaming ? (
                      <div className="w-full flex items-center gap-2">
                        <input
                          value={renameZoneInput}
                          onChange={(e) => setRenameZoneInput(e.target.value)}
                          className="flex-1 min-w-0 text-sm border border-[#8B1E3F] rounded-lg px-3 py-1.5 outline-none"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            const r = await apiCall(
                              '/api/table-zones',
                              'PATCH',
                              { oldName: z, newName: renameZoneInput },
                              `Renamed "${z}" to "${renameZoneInput}".`
                            );
                            if (r.ok) setRenamingZone(null);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingZone(null)}
                          className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-medium whitespace-nowrap shrink-0"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setRangeZone(z);
                            setQrZoneFilter(z);
                            setQrPage(1);
                          }}
                          className="flex-1 min-w-[160px] text-left group"
                        >
                          <div className="text-sm font-bold text-gray-900 group-hover:text-[#8B1E3F] truncate">
                            {z}
                          </div>
                          <div className="text-xs text-gray-500 font-mono mt-0.5">
                            {count} tables · {rangeLabel}
                          </div>
                        </button>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setRangeZone(z)}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap ${
                              rangeZone === z
                                ? 'border-[#8B1E3F] bg-[#8B1E3F]/10 text-[#8B1E3F]'
                                : 'border-gray-200 hover:bg-gray-50 text-gray-700'
                            }`}
                          >
                            {rangeZone === z ? 'Selected' : 'Select'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingZone(z);
                              setRenameZoneInput(z);
                            }}
                            className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-[#8B1E3F] whitespace-nowrap"
                          >
                            Rename
                          </button>
                          {availableZones.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                apiCall(
                                  '/api/table-zones',
                                  'DELETE',
                                  { name: z },
                                  `Removed section "${z}".`
                                )
                              }
                              className="p-1.5 rounded-lg border border-gray-200 text-gray-400 hover:text-rose-600 hover:bg-rose-50"
                              title="Delete section"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* QR Base URL & Filter Controls for all Tables */}
      <div className="w-full bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-gray-900">
              Table QR Codes ({filteredQrTables.length} of {tables.length} Tables)
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Real scannable ISO QR codes for every table ({tables[0]?.id}–
              {tables[tables.length - 1]?.id}). Filter by section, reassign individual tables, or print QRs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canEdit && selectedTableIds.length > 0 && (
              <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1">
                <span className="text-[11px] font-bold text-[#8B1E3F]">
                  {selectedTableIds.length} selected →
                </span>
                <select
                  value={availableZones.includes(rangeZone) ? rangeZone : availableZones[0]}
                  onChange={(e) => setRangeZone(e.target.value)}
                  className="text-[11px] border border-rose-200 rounded px-1.5 py-1 bg-white"
                >
                  {availableZones.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    const r = await apiCall(
                      '/api/tables/assign-zone',
                      'POST',
                      { zone: rangeZone, tableIds: selectedTableIds },
                      `Moved ${selectedTableIds.length} tables to ${rangeZone}.`
                    );
                    if (r.ok) setSelectedTableIds([]);
                  }}
                  className="px-2 py-1 rounded bg-[#8B1E3F] text-white text-[11px] font-bold"
                >
                  Move
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTableIds([])}
                  className="text-[11px] text-gray-500 px-1"
                >
                  Clear
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setQrShowAll(true);
                setTimeout(() => window.print(), 120);
              }}
              className="px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-gray-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Filtered QRs</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="w-full lg:w-80 shrink-0 relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={qrSearch}
              onChange={(e) => {
                setQrSearch(e.target.value);
                setQrPage(1);
              }}
              placeholder="Search table (e.g. T120, Family, Room)..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 text-xs focus:border-[#8B1E3F] outline-none"
            />
          </div>
          <div className="flex-1 flex flex-wrap items-center gap-2">
            {['All', ...availableZones].map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => {
                  setQrZoneFilter(z);
                  setQrPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  qrZoneFilter === z
                    ? 'bg-[#8B1E3F] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {z} (
                {z === 'All'
                  ? tables.length
                  : tables.filter((t) => t.zone === z).length}
                )
              </button>
            ))}
          </div>
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-gray-700 shrink-0">QR Base Link:</span>
          <input
            value={qrBaseUrl}
            onChange={(e) => {
              const next = e.target.value;
              setQrBaseUrl(next);
              setStoredQrBaseUrl(next);
            }}
            placeholder={window.location.origin}
            className="flex-1 min-w-[220px] px-2.5 py-1.5 rounded border border-gray-200 bg-white font-mono text-[11px]"
          />
          {suggestedSharedUrl && qrBaseUrl !== suggestedSharedUrl && (
            <button
              type="button"
              onClick={() => {
                const saved = setStoredQrBaseUrl(suggestedSharedUrl);
                setQrBaseUrl(saved);
              }}
              className="px-2.5 py-1.5 rounded bg-sky-600 text-white text-[11px] font-semibold hover:bg-sky-700"
            >
              Use Public Shared URL for Mobile Scan
            </button>
          )}
          {qrBaseUrl !== window.location.origin && (
            <button
              type="button"
              onClick={() => {
                const saved = setStoredQrBaseUrl(window.location.origin);
                setQrBaseUrl(saved);
              }}
              className="px-2.5 py-1.5 rounded border border-gray-200 bg-white text-[11px] font-semibold text-gray-700"
            >
              Reset
            </button>
          )}
        </div>

        {/* Pagination bar for fast 200-table rendering */}
        {filteredQrTables.length > QR_PAGE_SIZE && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            <span className="text-gray-500">
              Showing{' '}
              <strong className="text-gray-900">
                {qrShowAll
                  ? `1–${filteredQrTables.length}`
                  : `${(safeQrPage - 1) * QR_PAGE_SIZE + 1}–${Math.min(
                      safeQrPage * QR_PAGE_SIZE,
                      filteredQrTables.length
                    )}`}
              </strong>{' '}
              of {filteredQrTables.length} tables
            </span>
            <div className="flex items-center gap-1.5">
              {!qrShowAll && (
                <>
                  <button
                    type="button"
                    disabled={safeQrPage <= 1}
                    onClick={() => setQrPage((p) => Math.max(1, p - 1))}
                    className="px-2.5 py-1 rounded border border-gray-200 bg-white font-semibold disabled:opacity-40"
                  >
                    Prev
                  </button>
                  <span className="px-2 font-mono text-[11px] text-gray-700">
                    Page {safeQrPage} / {totalQrPages}
                  </span>
                  <button
                    type="button"
                    disabled={safeQrPage >= totalQrPages}
                    onClick={() => setQrPage((p) => Math.min(totalQrPages, p + 1))}
                    className="px-2.5 py-1 rounded border border-gray-200 bg-white font-semibold disabled:opacity-40"
                  >
                    Next
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setQrShowAll((v) => !v)}
                className="px-2.5 py-1 rounded border border-gray-200 bg-gray-100 hover:bg-gray-200 font-semibold text-gray-800"
              >
                {qrShowAll ? 'Show 20 / Page' : `Show All (${filteredQrTables.length})`}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {visibleQrTables.map((t) => {
          const tableUrl = buildTableGuestUrl(t.id, qrBaseUrl);
          const isCopied = copiedTableId === t.id;
          const isSelected = selectedTableIds.includes(t.id);
          return (
            <div
              key={t.id}
              className={`bg-white border rounded-xl p-4 flex flex-col items-center text-center space-y-2.5 break-inside-avoid ${
                isSelected ? 'border-[#8B1E3F] ring-1 ring-[#8B1E3F]/30' : 'border-gray-200'
              }`}
            >
              <div className="w-full flex items-center justify-between gap-1 text-xs">
                <label className="inline-flex items-center gap-1.5 font-extrabold text-gray-900 cursor-pointer">
                  {canEdit && (
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedTableIds((prev) => [...prev, t.id]);
                        } else {
                          setSelectedTableIds((prev) => prev.filter((id) => id !== t.id));
                        }
                      }}
                      className="rounded border-gray-300 text-[#8B1E3F]"
                    />
                  )}
                  <span>
                    {t.label} ({t.id})
                  </span>
                </label>
                <span className="text-[10px] font-semibold text-gray-500 truncate max-w-[95px]">
                  {t.seats} seats
                </span>
              </div>

              {canEdit ? (
                <select
                  value={t.zone}
                  onChange={(e) =>
                    apiCall(
                      `/api/tables/${t.id}`,
                      'PATCH',
                      { zone: e.target.value },
                      `Moved ${t.label} to ${e.target.value}.`
                    )
                  }
                  aria-label={`Section for ${t.label}`}
                  className="w-full text-[11px] font-semibold text-[#8B1E3F] bg-rose-50/70 border border-rose-200 rounded-lg px-2 py-1"
                >
                  {availableZones.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="text-[11px] font-semibold text-[#8B1E3F]">{t.zone}</div>
              )}

              <div className="p-1.5 rounded-xl border border-gray-200 bg-white">
                <QrCodeSvg value={tableUrl} size={140} />
              </div>
              <div className="text-[10px] font-mono text-gray-500 truncate w-full px-1">
                /?mode=guest&amp;table={t.id}
              </div>
              <div className="w-full grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(tableUrl);
                    } catch {
                      // ignore
                    }
                    setCopiedTableId(t.id);
                    setTimeout(() => setCopiedTableId(null), 1800);
                  }}
                  className="py-1.5 px-2 rounded-lg border border-gray-200 text-[11px] font-semibold text-gray-700 hover:bg-gray-50 inline-flex items-center justify-center gap-1"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy URL</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenGuestTable(t.id)}
                  className="py-1.5 px-2 rounded-lg bg-[#8B1E3F] text-white text-[11px] font-semibold hover:bg-[#731834] inline-flex items-center justify-center gap-1"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Preview</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
