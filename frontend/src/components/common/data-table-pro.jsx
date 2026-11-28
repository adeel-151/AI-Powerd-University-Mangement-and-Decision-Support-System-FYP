import { useState } from 'react';
import {
  Search,
  X,
  Download,
  Printer,
  SlidersHorizontal,
  Inbox,
  FilterX,
  FileSpreadsheet,
} from 'lucide-react';
import { toast } from 'sonner';
import { exportToCsv, printTable } from '../../lib/export-table';

/**
 * Universal Toolbar for Data Tables with Search, Density Toggle, and CSV/Print Export
 */
export function DataTableProToolbar({
  searchQuery = '',
  onSearchChange,
  placeholder = 'Search records...',
  totalRecords = 0,
  filteredRecordsCount = 0,
  density = 'comfortable', // 'comfortable' | 'compact'
  onDensityChange,
  exportFilename = 'export',
  exportTitle = 'University Records',
  columns = [],
  data = [],
  children,
}) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExportCsv = () => {
    if (!data || data.length === 0) {
      toast.error('No data available to export');
      return;
    }
    setIsExporting(true);
    try {
      const success = exportToCsv({
        filename: exportFilename,
        columns,
        data,
      });
      if (success) {
        toast.success(`Exported ${data.length} records to ${exportFilename}.csv`);
      }
    } catch (err) {
      toast.error('Failed to export CSV: ' + err.message);
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    if (!data || data.length === 0) {
      toast.error('No data available to print');
      return;
    }
    printTable({
      title: exportTitle,
      columns,
      data,
    });
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-card rounded-2xl border border-border shadow-xs">
      {/* Left: Quick Search Input */}
      <div className="relative flex-1 max-w-md">
        <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-9 pr-8 py-2 rounded-xl bg-muted/40 border border-border text-xs focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-foreground placeholder:text-muted-foreground"
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange && onSearchChange('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 rounded cursor-pointer"
            title="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Right Controls: Custom Children, Density, Export Suite & Counts */}
      <div className="flex items-center flex-wrap gap-2">
        {children}

        {/* Density Toggle */}
        {onDensityChange && (
          <div className="flex items-center bg-muted/40 rounded-xl p-0.5 border border-border">
            <button
              onClick={() => onDensityChange('comfortable')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                density === 'comfortable'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
              title="Comfortable spacing"
            >
              Comfortable
            </button>
            <button
              onClick={() => onDensityChange('compact')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                density === 'compact'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
              title="Compact rows"
            >
              Compact
            </button>
          </div>
        )}

        {/* 1-Click Export Dropdown / Buttons */}
        {columns.length > 0 && (
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleExportCsv}
              disabled={isExporting || data.length === 0}
              className="btn-secondary !py-1.5 !px-3 !text-xs"
              title="Download formatted CSV spreadsheet"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
              <span>CSV</span>
            </button>

            <button
              onClick={handlePrint}
              disabled={data.length === 0}
              className="btn-secondary !py-1.5 !px-3 !text-xs"
              title="Print table or Save as PDF"
            >
              <Printer className="w-3.5 h-3.5 text-blue-500" />
              <span>Print</span>
            </button>
          </div>
        )}

        {/* Live Records Count Badge */}
        <span className="text-[11px] font-mono text-muted-foreground px-2.5 py-1 rounded-lg bg-muted/50 border border-border/60">
          {filteredRecordsCount !== totalRecords ? (
            <span>
              <strong className="text-foreground">{filteredRecordsCount}</strong> / {totalRecords}
            </span>
          ) : (
            <span>
              <strong className="text-foreground">{totalRecords}</strong> total
            </span>
          )}
        </span>
      </div>
    </div>
  );
}

/**
 * Universal Illustrated Empty State for filtered or empty datasets
 */
export function TableEmptyState({
  title = 'No records found',
  description = 'Try adjusting your search criteria or resetting filters to find what you are looking for.',
  onReset,
  resetLabel = 'Clear Search & Filters',
  className = '',
}) {
  return (
    <div className={`p-12 text-center flex flex-col items-center justify-center space-y-3.5 bg-card rounded-2xl border border-dashed border-border ${className}`}>
      <div className="w-14 h-14 rounded-2xl bg-muted/60 text-muted-foreground flex items-center justify-center shadow-xs">
        <Inbox className="w-7 h-7" />
      </div>
      <div className="space-y-1 max-w-sm">
        <h3 className="font-extrabold text-sm text-foreground">{title}</h3>
        <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
      </div>
      {onReset && (
        <button
          onClick={onReset}
          className="btn-secondary mt-2"
        >
          <FilterX className="w-3.5 h-3.5 text-primary" />
          <span>{resetLabel}</span>
        </button>
      )}
    </div>
  );
}
