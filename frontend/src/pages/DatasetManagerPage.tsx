import React, { useMemo, useRef, useState } from 'react';
import { Database, FileCode, FolderOpen, Plus, Search, Tag } from 'lucide-react';
import { DataSourceBadge, SampleNoticeBanner } from '../components/SampleBadge';
import { SAMPLE_DATASET_CATALOG } from '../data/sampleData';
import type { DatasetEntry } from '../types/gpr';
import { UTILITY_CATEGORIES, UTILITY_CATEGORY_LIST } from '../utils/physics';

export const DatasetManagerPage: React.FC = () => {
  const [entries, setEntries] = useState<DatasetEntry[]>(SAMPLE_DATASET_CATALOG);
  const [splitFilter, setSplitFilter] = useState<'all' | 'train' | 'val' | 'test'>('all');
  const [query, setQuery] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<DatasetEntry | null>(SAMPLE_DATASET_CATALOG[0]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    return entries.filter((item) => {
      const matchesSplit = splitFilter === 'all' || item.split === splitFilter;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.filename.toLowerCase().includes(q) ||
        item.categories.some((c) => UTILITY_CATEGORIES[c].name.toLowerCase().includes(q));
      return matchesSplit && matchesQuery;
    });
  }, [entries, splitFilter, query]);

  const splitCounts = useMemo(() => {
    return {
      train: entries.filter((e) => e.split === 'train').length,
      val: entries.filter((e) => e.split === 'val').length,
      test: entries.filter((e) => e.split === 'test').length,
    };
  }, [entries]);

  const handleAddFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const newItems: DatasetEntry[] = Array.from(files).map((f, idx) => ({
      id: `user-ds-${Date.now()}-${idx}`,
      filename: f.name,
      split: 'train',
      resolution: 'Pending inspection',
      antennaMhz: 400,
      annotatedBoxes: 0,
      categories: [],
      source: 'User Uploaded',
      yoloLabelPreview: '# Pending YOLO annotation (.txt)',
    }));
    setEntries((prev) => [...newItems, ...prev]);
    setSelectedEntry(newItems[0]);
  };

  const dataYamlPreview = `path: ../dataset
train: images/train
val: images/val
test: images/test

names:
${UTILITY_CATEGORY_LIST.map((cat, idx) => `  ${idx}: ${cat.id} # ${cat.name}`).join('\n')}`;

  return (
    <div className="space-y-6">
      <SampleNoticeBanner
        title="Sample Dataset Catalog — Workspace `dataset/` Integration Ready"
        description="Entries below represent a sample YOLO dataset structure matching your project's dataset/ directory and Colab training taxonomy. Connect FastAPI `/api/v1/dataset` to sync live files from disk."
        action={
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-navy-950 hover:bg-cyan-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Stage B-Scan Images
          </button>
        }
      />

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={(e) => handleAddFiles(e.target.files)}
      />

      {/* Split Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="panel-surface rounded-xl p-4">
          <div className="font-mono text-[11px] uppercase text-slate-400">Train Split</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-white">{splitCounts.train}</span>
            <span className="font-mono text-xs text-cyan-300">images/train</span>
          </div>
        </div>
        <div className="panel-surface rounded-xl p-4">
          <div className="font-mono text-[11px] uppercase text-slate-400">Validation Split</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-white">{splitCounts.val}</span>
            <span className="font-mono text-xs text-blue-300">images/val</span>
          </div>
        </div>
        <div className="panel-surface rounded-xl p-4">
          <div className="font-mono text-[11px] uppercase text-slate-400">Test Split</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-white">{splitCounts.test}</span>
            <span className="font-mono text-xs text-emerald-300">images/test</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Catalog Table */}
        <div className="panel-surface overflow-hidden rounded-xl xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-500/15 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <Database className="h-4 w-4 text-cyan-400" />
              <span className="text-sm font-semibold text-white">B-Scan Dataset Catalog</span>
              <DataSourceBadge source="sample" />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'train', 'val', 'test'] as const).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSplitFilter(sp)}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] uppercase ${
                    splitFilter === sp
                      ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-800 bg-navy-950 text-slate-400 hover:text-white'
                  }`}
                >
                  {sp}
                </button>
              ))}
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search files..."
                  className="w-44 rounded-lg border border-slate-700 bg-navy-950 py-1 pl-8 pr-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-navy-950/70 font-mono text-[11px] uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">Filename</th>
                  <th className="px-4 py-3">Split</th>
                  <th className="px-4 py-3">Resolution</th>
                  <th className="px-4 py-3">Boxes</th>
                  <th className="px-4 py-3">Classes</th>
                  <th className="px-4 py-3">Origin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filtered.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedEntry(item)}
                    className={`cursor-pointer transition ${
                      selectedEntry?.id === item.id
                        ? 'bg-cyan-500/10'
                        : 'hover:bg-navy-800/40'
                    }`}
                  >
                    <td className="px-4 py-3 font-mono text-cyan-300">{item.filename}</td>
                    <td className="px-4 py-3 font-mono uppercase text-slate-300">{item.split}</td>
                    <td className="px-4 py-3 font-mono text-slate-400">{item.resolution}</td>
                    <td className="px-4 py-3 font-mono text-slate-200">{item.annotatedBoxes}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {item.categories.length > 0 ? (
                          item.categories.map((cat) => (
                            <span
                              key={cat}
                              className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${UTILITY_CATEGORIES[cat].badgeClass}`}
                            >
                              {UTILITY_CATEGORIES[cat].shortName}
                            </span>
                          ))
                        ) : (
                          <span className="font-mono text-[10px] text-slate-500">Unlabeled</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                        {item.source}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* YOLO Label & data.yaml Inspector */}
        <div className="space-y-5 xl:col-span-4">
          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-white">YOLO Label Preview</h2>
            </div>
            {selectedEntry ? (
              <div className="mt-3 space-y-2">
                <div className="font-mono text-xs text-cyan-300">
                  {selectedEntry.filename.replace(/\.[^.]+$/, '.txt')}
                </div>
                <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-navy-950 p-3 font-mono text-[11px] text-slate-300">
                  {selectedEntry.yoloLabelPreview}
                </pre>
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-400">Select an entry to preview YOLO labels.</p>
            )}
          </div>

          <div className="panel-surface rounded-xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCode className="h-4 w-4 text-cyan-400" />
                <h2 className="text-sm font-semibold text-white">Colab `data.yaml` Mapping</h2>
              </div>
              <FolderOpen className="h-4 w-4 text-slate-500" />
            </div>
            <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-800 bg-navy-950 p-3 font-mono text-[11px] text-cyan-200">
              {dataYamlPreview}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
