import React, { useState, useMemo, useEffect } from 'react';
import { ContraceptiveMethod, District, FacilityProfile, PatientRecord, User, Village } from '../types';
import { METHOD_SHORT_LABELS, METHOD_LABELS } from '../data/initialData';
import { StorageService } from '../services/storage';
import {
  Calendar,
  Plus,
  ArrowRight,
  ClipboardList,
  Building2,
  Baby,
  RefreshCw,
  Sparkles,
  Heart,
  ShieldCheck,
  FileSpreadsheet,
  MapPin,
  TrendingUp,
  UserCheck,
  Clock,
  Shield,
  Eye,
  Maximize2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { MobileLandscapeModal } from './MobileLandscapeModal';

interface DashboardProps {
  records: PatientRecord[];
  villages: Village[];
  districts?: District[];
  onSelectDistrict?: (districtName: string) => void;
  onUpdateDistricts?: (d: District[]) => void;
  facility: FacilityProfile;
  currentUser?: User | null;
  onNavigateRegister: () => void;
  onNavigateRekap: () => void;
  onNavigateAdmin?: () => void;
  onAddNew: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  records,
  villages,
  districts: propDistricts,
  onSelectDistrict,
  onUpdateDistricts,
  facility,
  currentUser,
  onNavigateRegister,
  onNavigateRekap,
  onNavigateAdmin,
  onAddNew,
}) => {
  const isBidanDesa = currentUser?.role === 'admin_desa' || currentUser?.role === 'bidan_desa';
  const isAdminKecamatan = currentUser?.role === 'admin_kecamatan';
  const isAdminInduk = currentUser?.role === 'admin_induk' || currentUser?.role === 'admin_kabupaten' || !currentUser;
  const districts = propDistricts || StorageService.getDistricts();

  const [showVillageMonitoring, setShowVillageMonitoring] = useState(false);
  const [showMobileMethodTable, setShowMobileMethodTable] = useState(false);

  const [selectedMonth, setSelectedMonth] = useState<number>(0); // 0 = Semua Bulan
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [selectedVillage, setSelectedVillage] = useState<string>(
    isBidanDesa && currentUser?.village ? currentUser.village : 'SEMUA'
  );

  useEffect(() => {
    if (isBidanDesa && currentUser?.village) {
      setSelectedVillage(currentUser.village);
    } else {
      setSelectedVillage('SEMUA');
    }
  }, [isBidanDesa, currentUser?.village, currentUser?.district]);

  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const availableYears = useMemo(() => {
    const fromProfile = facility?.years && Array.isArray(facility.years) && facility.years.length > 0
      ? facility.years
      : [2026, 2027];
    const set = new Set(fromProfile.filter((y) => typeof y === 'number' && y >= 2026));
    set.add(2026);
    // Masukkan juga tahun dari records bila ada
    records.forEach((r) => {
      if (r.serviceDate) {
        const y = Number(r.serviceDate.split('-')[0]);
        if (!isNaN(y) && y >= 2026) set.add(y);
      }
    });
    return Array.from(set).sort((a, b) => a - b);
  }, [facility?.years, records]);

  // Filter records based on selected period and village
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (selectedVillage !== 'SEMUA' && r.village.toLowerCase() !== selectedVillage.toLowerCase()) {
        return false;
      }
      if (r.serviceDate) {
        const [y, m] = r.serviceDate.split('-').map(Number);
        if (selectedYear !== 0 && y !== selectedYear) return false;
        if (selectedMonth !== 0 && m !== selectedMonth) return false;
      }
      return true;
    });
  }, [records, selectedMonth, selectedYear, selectedVillage]);

  // Status Metrics (KBPP dan Ulangan dipisah secara tegas)
  const stats = useMemo(() => {
    const total = filteredRecords.length;
    const baruBukanPasca = filteredRecords.filter((r) => r.participantStatus === 'BARU_BUKAN_PASCA').length;
    const kbpp = filteredRecords.filter((r) => r.participantStatus === 'BARU_PASCA_SALIN').length; // KBPP dipisah
    const baruPascaGugur = filteredRecords.filter((r) => r.participantStatus === 'BARU_PASCA_GUGUR').length;
    const gantiCara = filteredRecords.filter((r) => r.participantStatus === 'GANTI_CARA').length;
    const ulangan = filteredRecords.filter((r) => r.participantStatus === 'ULANGAN').length; // Ulangan dipisah
    const apbn = filteredRecords.filter((r) => r.alokonSource === 'APBN').length;
    const apbd = filteredRecords.filter((r) => r.alokonSource === 'NON_APBN').length;
    const mandiri = filteredRecords.filter((r) => r.alokonSource === 'MANDIRI').length;

    return {
      total,
      baruBukanPasca,
      kbpp,
      baruPascaGugur,
      totalBaruSemua: baruBukanPasca + kbpp + baruPascaGugur,
      gantiCara,
      ulangan,
      apbn,
      apbd,
      mandiri,
    };
  }, [filteredRecords]);

  // Method Breakdown Matrix (KBPP dan Ulangan dipisah per kolom)
  const methodList: ContraceptiveMethod[] = [
    'SUNTIK_3_BLN',
    'SUNTIK_1_BLN',
    'IMPLAN_2_BATANG',
    'IMPLAN_1_BATANG',
    'IUD',
    'PIL',
    'KONDOM',
    'MOW',
    'MOP',
  ];

  const methodMatrix = useMemo(() => {
    return methodList.map((m) => {
      const recs = filteredRecords.filter((r) => r.method === m);
      const baru = recs.filter((r) => r.participantStatus === 'BARU_BUKAN_PASCA').length;
      const kbpp = recs.filter((r) => r.participantStatus === 'BARU_PASCA_SALIN').length; // KBPP
      const pascaGugur = recs.filter((r) => r.participantStatus === 'BARU_PASCA_GUGUR').length;
      const gantiCara = recs.filter((r) => r.participantStatus === 'GANTI_CARA').length;
      const ulangan = recs.filter((r) => r.participantStatus === 'ULANGAN').length; // Ulangan
      const apbn = recs.filter((r) => r.alokonSource === 'APBN').length;
      const apbd = recs.filter((r) => r.alokonSource === 'NON_APBN').length;
      const mandiri = recs.filter((r) => r.alokonSource === 'MANDIRI').length;

      return {
        key: m,
        label: METHOD_SHORT_LABELS[m] || m,
        fullLabel: METHOD_LABELS[m] || m,
        total: recs.length,
        baru,
        kbpp,
        pascaGugur,
        gantiCara,
        ulangan,
        apbn,
        apbd,
        mandiri,
      };
    });
  }, [filteredRecords]);

  // Recent entries
  const recentRecords = useMemo(() => {
    return [...filteredRecords]
      .sort((a, b) => new Date(b.serviceDate).getTime() - new Date(a.serviceDate).getTime())
      .slice(0, 5);
  }, [filteredRecords]);

  return (
    <div className="space-y-2.5 sm:space-y-4 pb-4 sm:pb-8 font-sans">
      {/* HEADER REKAP DATA & FILTER BAR */}
      <div className="bg-white p-3 sm:p-5 rounded-xl border border-slate-200/80 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-2.5 sm:gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] sm:text-xs text-slate-500 font-medium">
            <span className="text-emerald-700 font-semibold">
              {isAdminInduk
                ? `Admin Induk Dinas P3AKB${currentUser?.district ? ` · Kec. ${currentUser.district}` : ' · Semua Kecamatan'}`
                : isAdminKecamatan
                ? `Admin Kecamatan ${currentUser?.district || facility.district}`
                : `Admin Desa ${currentUser?.village || ''}`}
            </span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span className="hidden sm:inline">{facility.name}</span>
          </div>
          <h1 className="text-sm sm:text-lg font-bold text-slate-900 tracking-tight mt-0.5 leading-snug">
            {isBidanDesa
              ? `Ringkasan Pelayanan KB Desa ${currentUser?.village || ''}`
              : isAdminKecamatan
              ? `Monitoring Pelayanan KB Kecamatan ${facility.district}`
              : 'Ringkasan Eksekutif Pelayanan KB Kabupaten Bojonegoro'}
          </h1>
          <p className="hidden sm:block text-xs text-slate-500 mt-0.5">
            {isBidanDesa
              ? `Data pelayanan akseptor KB wilayah Desa ${currentUser?.village || ''}`
              : isAdminKecamatan
              ? `Rekapitulasi dan kepatuhan pelaporan desa di wilayah Kecamatan ${facility.district}`
              : 'Rekapitulasi capaian pelayanan KB seluruh kecamatan dan desa se-Kabupaten Bojonegoro'}
          </p>
        </div>

        {/* Filter Periode & Wilayah */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 w-full lg:w-auto">
          {/* Pilih Bulan */}
          <div className="col-span-2 sm:col-span-1 flex items-center space-x-1.5 bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="text-[11px] sm:text-xs font-semibold bg-transparent border-none focus:outline-none text-slate-800 cursor-pointer min-w-0 flex-1"
            >
              <option value={0}>Semua Bulan</option>
              {monthNames.map((name, idx) => (
                <option key={idx + 1} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>
            <span className="text-slate-300">·</span>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="text-[11px] sm:text-xs font-semibold bg-transparent border-none focus:outline-none text-slate-800 cursor-pointer"
            >
              <option value={0}>Semua Tahun</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          {/* Pilih Kecamatan (Khusus Admin Induk) */}
          {isAdminInduk && (
            <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5 min-w-0">
              <Building2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <select
                value={currentUser?.district || 'SEMUA'}
                onChange={(e) => {
                  setSelectedVillage('SEMUA');
                  if (onSelectDistrict) onSelectDistrict(e.target.value);
                }}
                className="text-[11px] sm:text-xs font-semibold bg-transparent border-none focus:outline-none text-slate-800 cursor-pointer min-w-0 w-full"
              >
                <option value="SEMUA">Semua Kecamatan</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.name}>
                    Kec. {d.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Pilih Desa */}
          <div className={`flex items-center space-x-1.5 bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5 min-w-0 ${!isAdminInduk ? 'col-span-2 sm:col-span-1' : ''}`}>
            <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <select
              value={selectedVillage}
              onChange={(e) => setSelectedVillage(e.target.value)}
              disabled={isBidanDesa}
              className="text-[11px] sm:text-xs font-semibold bg-transparent border-none focus:outline-none text-slate-800 disabled:opacity-80 cursor-pointer min-w-0 w-full"
            >
              {!isBidanDesa && (
                <option value="SEMUA">
                  {isAdminKecamatan || currentUser?.district
                    ? `Semua Desa (Kec. ${currentUser?.district || facility.district})`
                    : 'Semua Desa (Se-Kabupaten)'}
                </option>
              )}
              {villages.map((v) => (
                <option key={v.id} value={v.name}>
                  Desa {v.name}{!currentUser?.district && v.district ? ` (${v.district})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* SPECIAL WIDGET FOR ADMIN KECAMATAN: MONITORING DESA BINAAN */}
      {isAdminKecamatan && (
        <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
          <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <h3 className="text-xs sm:text-sm font-semibold text-slate-900">
                  Monitoring Entri Desa Binaan
                </h3>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  {villages.filter((v) => records.some((r) => r.village.toLowerCase() === v.name.toLowerCase())).length}/{villages.length} aktif
                </span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="text-xs text-slate-500">Kec. {facility.district}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {selectedVillage !== 'SEMUA' && (
                <button
                  type="button"
                  onClick={() => setSelectedVillage('SEMUA')}
                  className="px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Semua Desa
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowVillageMonitoring((prev) => !prev)}
                aria-expanded={showVillageMonitoring}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{showVillageMonitoring ? 'Sembunyikan' : 'Tampilkan'}</span>
                {showVillageMonitoring ? (
                  <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                )}
              </button>
            </div>
          </div>

          {showVillageMonitoring && (
            <div className="px-4 pb-3.5 pt-2.5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {villages.map((v) => {
                const count = records.filter(
                  (r) => r.village.toLowerCase() === v.name.toLowerCase()
                ).length;
                const hasEntries = count > 0;
                const isSelected = selectedVillage.toLowerCase() === v.name.toLowerCase();
                const bidanShort = v.assignedBidanName
                  ? v.assignedBidanName.replace(/Bd\.\s*/, '')
                  : 'Belum ada bidan';

                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVillage(isSelected ? 'SEMUA' : v.name)}
                    className={`px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50/60 hover:bg-slate-100/80 border-slate-200/80 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-semibold truncate ${
                          isSelected ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {v.name}
                      </span>
                      <span
                        className={`text-xs font-bold font-mono tabular-nums shrink-0 ${
                          isSelected
                            ? 'text-emerald-300'
                            : hasEntries
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {count}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-1.5 mt-0.5">
                      <span
                        className={`text-[10.5px] truncate ${
                          isSelected ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {bidanShort}
                      </span>
                      {!hasEntries && (
                        <span
                          className={`text-[10px] font-medium shrink-0 ${
                            isSelected ? 'text-amber-300' : 'text-amber-700'
                          }`}
                        >
                          Belum
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* RINGKASAN STATUS & ALOKON MINIMALIS */}
      <div className="space-y-2.5">
        <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          <div className="col-span-2 sm:col-span-1 px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-baseline justify-between sm:block">
            <span className="text-[11px] font-medium text-slate-500">Total Pelayanan</span>
            <div className="text-lg sm:text-xl font-bold text-slate-900 font-mono tabular-nums sm:mt-0.5">
              {stats.total}
            </div>
          </div>

          <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 border-r border-slate-100 sm:border-r-0">
            <span className="text-[11px] font-medium text-slate-500 block truncate">
              KB Baru (Bukan)
            </span>
            <div className="text-lg sm:text-xl font-bold text-teal-700 font-mono tabular-nums mt-0.5">
              {stats.baruBukanPasca}
            </div>
          </div>

          <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 bg-emerald-50/40">
            <span className="text-[11px] font-semibold text-emerald-800 block truncate">
              KBPP (Pasca Salin)
            </span>
            <div className="text-lg sm:text-xl font-bold text-emerald-700 font-mono tabular-nums mt-0.5">
              {stats.kbpp}
            </div>
          </div>

          <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 border-r border-slate-100 sm:border-r-0">
            <span className="text-[11px] font-medium text-slate-500 block truncate">
              Kunjungan Ulangan
            </span>
            <div className="text-lg sm:text-xl font-bold text-slate-900 font-mono tabular-nums mt-0.5">
              {stats.ulangan}
            </div>
          </div>

          <div className="px-3.5 py-2.5 sm:px-4 sm:py-3">
            <span className="text-[11px] font-medium text-slate-500 block truncate">
              Ganti Cara
            </span>
            <div className="text-lg sm:text-xl font-bold text-amber-700 font-mono tabular-nums mt-0.5">
              {stats.gantiCara}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden grid grid-cols-3 divide-x divide-slate-100">
          <div className="px-3 py-2 sm:px-4 sm:py-2.5 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5">
            <span className="text-[11px] font-medium text-slate-500 truncate">Alokon APBN</span>
            <div className="text-base sm:text-lg font-bold text-slate-900 font-mono tabular-nums">
              {stats.apbn}
              <span className="hidden sm:inline text-[11px] font-sans font-normal text-slate-400 ml-1">
                akseptor
              </span>
            </div>
          </div>

          <div className="px-3 py-2 sm:px-4 sm:py-2.5 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5">
            <span className="text-[11px] font-medium text-slate-500 truncate">Alokon APBD</span>
            <div className="text-base sm:text-lg font-bold text-slate-900 font-mono tabular-nums">
              {stats.apbd}
              <span className="hidden sm:inline text-[11px] font-sans font-normal text-slate-400 ml-1">
                akseptor
              </span>
            </div>
          </div>

          <div className="px-3 py-2 sm:px-4 sm:py-2.5 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5">
            <span className="text-[11px] font-medium text-slate-500 truncate">Alokon Mandiri</span>
            <div className="text-base sm:text-lg font-bold text-slate-900 font-mono tabular-nums">
              {stats.mandiri}
              <span className="hidden sm:inline text-[11px] font-sans font-normal text-slate-400 ml-1">
                akseptor
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* TABEL 1: REKAPITULASI PER METODE KONTRASEPSI (KOLOM KBPP & ULANGAN DIPISAH) */}
      <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
        <div className="px-3.5 py-2.5 sm:p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center space-x-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0" />
              <span className="truncate">Rekapitulasi Metode Kontrasepsi</span>
            </h2>
            <p className="hidden sm:block text-[11px] text-slate-500">
              Rincian capaian setiap metode dengan kolom <b>KBPP</b> dan <b>Ulangan</b> dipisah secara jelas
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateRekap}
            className="text-[11px] sm:text-xs font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center space-x-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Formulir R/I/KB</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* TAMPILAN HP: TABEL DISEMBUNYIKAN & TOMBOL TAMPILKAN LANDSCAPE */}
        <div className="md:hidden px-3.5 py-2.5 flex items-center justify-between gap-2.5 bg-white">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-slate-800">
              Tabel ringkasan ({methodMatrix.length} metode)
            </p>
            <p className="text-[10.5px] text-slate-500 font-mono tabular-nums truncate">
              Total {stats.total} · Baru {stats.baruBukanPasca} · KBPP {stats.kbpp} · Ulangan {stats.ulangan}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowMobileMethodTable(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Tampilkan</span>
          </button>
        </div>

        {/* TAMPILAN DESKTOP / TABLET */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse border border-slate-300">
            <thead>
              <tr className="bg-slate-100 text-center font-bold text-slate-800 border-b border-slate-300">
                <th className="border border-slate-300 p-2 w-10">No</th>
                <th className="border border-slate-300 p-2 text-left">Metode Kontrasepsi</th>
                <th className="border border-slate-300 p-2 w-20 bg-teal-50 text-teal-900">
                  Baru (Bukan)
                </th>
                <th className="border border-slate-300 p-2 w-24 bg-emerald-100 text-emerald-950 font-black">
                  KBPP (Pasca Salin)
                </th>
                <th className="border border-slate-300 p-2 w-20 bg-amber-50 text-amber-900">
                  Ganti Cara
                </th>
                <th className="border border-slate-300 p-2 w-20 bg-blue-100 text-blue-950 font-black">
                  Ulangan
                </th>
                <th className="border border-slate-300 p-2 w-24 bg-slate-200 font-extrabold text-slate-950">
                  Total Layanan
                </th>
                <th className="border border-slate-300 p-2 w-16 text-purple-900 bg-purple-50">APBN</th>
                <th className="border border-slate-300 p-2 w-16 text-indigo-900 bg-indigo-50">APBD</th>
                <th className="border border-slate-300 p-2 w-16 bg-slate-50">Mandiri</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {methodMatrix.map((row, idx) => (
                <tr
                  key={row.key}
                  className="hover:bg-slate-50 even:bg-slate-50/50 text-center font-mono tabular-nums transition-colors"
                >
                  <td className="border border-slate-300 p-2 text-slate-500 font-sans">{idx + 1}</td>
                  <td className="border border-slate-300 p-2 text-left font-sans font-bold text-slate-900">
                    {row.label}
                  </td>
                  <td className="border border-slate-300 p-2 bg-teal-50/40 text-teal-950">
                    {row.baru}
                  </td>
                  <td className="border border-slate-300 p-2 bg-emerald-50 text-emerald-950 font-black">
                    {row.kbpp > 0 ? (
                      <span className="text-emerald-700 font-bold">{row.kbpp}</span>
                    ) : (
                      <span className="text-slate-300 font-normal">0</span>
                    )}
                  </td>
                  <td className="border border-slate-300 p-2 bg-amber-50/40 text-amber-950">
                    {row.gantiCara}
                  </td>
                  <td className="border border-slate-300 p-2 bg-blue-50 text-blue-950 font-black">
                    {row.ulangan > 0 ? (
                      <span className="text-blue-700 font-bold">{row.ulangan}</span>
                    ) : (
                      <span className="text-slate-300 font-normal">0</span>
                    )}
                  </td>
                  <td className="border border-slate-300 p-2 font-bold bg-slate-100 text-slate-900">
                    {row.total}
                  </td>
                  <td className="border border-slate-300 p-2 text-purple-900 font-semibold">{row.apbn}</td>
                  <td className="border border-slate-300 p-2 text-indigo-900 font-semibold">{row.apbd}</td>
                  <td className="border border-slate-300 p-2 text-slate-600">{row.mandiri}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-200 font-black text-slate-950 text-center border-t-2 border-slate-400 tabular-nums">
                <td colSpan={2} className="border border-slate-300 p-2 text-right uppercase font-sans">
                  JUMLAH TOTAL :
                </td>
                <td className="border border-slate-300 p-2 font-mono text-teal-950">{stats.baruBukanPasca}</td>
                <td className="border border-slate-300 p-2 font-mono bg-emerald-200 text-emerald-950 font-black">
                  {stats.kbpp}
                </td>
                <td className="border border-slate-300 p-2 font-mono text-amber-950">{stats.gantiCara}</td>
                <td className="border border-slate-300 p-2 font-mono bg-blue-200 text-blue-950 font-black">
                  {stats.ulangan}
                </td>
                <td className="border border-slate-300 p-2 font-mono bg-slate-300 text-slate-950 font-black">
                  {stats.total}
                </td>
                <td className="border border-slate-300 p-2 font-mono text-purple-950">{stats.apbn}</td>
                <td className="border border-slate-300 p-2 font-mono text-indigo-950">{stats.apbd}</td>
                <td className="border border-slate-300 p-2 font-mono text-slate-800">{stats.mandiri}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* OVERLAY LANDSCAPE PENUH LAYAR SAAT TABEL DITAMPILKAN DI HP */}
      <MobileLandscapeModal
        isOpen={showMobileMethodTable}
        onClose={() => setShowMobileMethodTable(false)}
        title="Rekapitulasi Metode Kontrasepsi"
        subtitle={`Total ${stats.total}`}
        headerExtra={
          <button
            type="button"
            onClick={() => {
              setShowMobileMethodTable(false);
              onNavigateRekap();
            }}
            className="px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Formulir R/I/KB
          </button>
        }
      >
        <table className="w-full h-full text-[10px] sm:text-xs text-left border-collapse border border-slate-300">
          <thead>
            <tr className="bg-slate-100 text-center font-bold text-slate-800 border-b border-slate-300">
              <th className="border border-slate-300 px-1.5 py-1 w-7">No</th>
              <th className="border border-slate-300 px-2 py-1 text-left">Metode Kontrasepsi</th>
              <th className="border border-slate-300 px-1.5 py-1 bg-teal-50 text-teal-900 whitespace-nowrap">
                Baru
              </th>
              <th className="border border-slate-300 px-1.5 py-1 bg-emerald-100 text-emerald-950 font-black whitespace-nowrap">
                KBPP
              </th>
              <th className="border border-slate-300 px-1.5 py-1 bg-amber-50 text-amber-900 whitespace-nowrap">
                Ganti Cara
              </th>
              <th className="border border-slate-300 px-1.5 py-1 bg-blue-100 text-blue-950 font-black whitespace-nowrap">
                Ulangan
              </th>
              <th className="border border-slate-300 px-1.5 py-1 bg-slate-200 font-extrabold text-slate-950 whitespace-nowrap">
                Total
              </th>
              <th className="border border-slate-300 px-1.5 py-1 text-purple-900 bg-purple-50 whitespace-nowrap">
                APBN
              </th>
              <th className="border border-slate-300 px-1.5 py-1 text-indigo-900 bg-indigo-50 whitespace-nowrap">
                APBD
              </th>
              <th className="border border-slate-300 px-1.5 py-1 bg-slate-50 whitespace-nowrap">
                Mandiri
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {methodMatrix.map((row, idx) => (
              <tr
                key={row.key}
                className="even:bg-slate-50/50 text-center font-mono tabular-nums"
              >
                <td className="border border-slate-300 px-1.5 py-0.5 text-slate-500 font-sans">
                  {idx + 1}
                </td>
                <td className="border border-slate-300 px-2 py-0.5 text-left font-sans font-bold text-slate-900 whitespace-nowrap">
                  {row.label}
                </td>
                <td className="border border-slate-300 px-1.5 py-0.5 bg-teal-50/40 text-teal-950">
                  {row.baru}
                </td>
                <td className="border border-slate-300 px-1.5 py-0.5 bg-emerald-50 text-emerald-950 font-black">
                  {row.kbpp > 0 ? (
                    <span className="text-emerald-700 font-bold">{row.kbpp}</span>
                  ) : (
                    <span className="text-slate-300 font-normal">0</span>
                  )}
                </td>
                <td className="border border-slate-300 px-1.5 py-0.5 bg-amber-50/40 text-amber-950">
                  {row.gantiCara}
                </td>
                <td className="border border-slate-300 px-1.5 py-0.5 bg-blue-50 text-blue-950 font-black">
                  {row.ulangan > 0 ? (
                    <span className="text-blue-700 font-bold">{row.ulangan}</span>
                  ) : (
                    <span className="text-slate-300 font-normal">0</span>
                  )}
                </td>
                <td className="border border-slate-300 px-1.5 py-0.5 font-bold bg-slate-100 text-slate-900">
                  {row.total}
                </td>
                <td className="border border-slate-300 px-1.5 py-0.5 text-purple-900 font-semibold">
                  {row.apbn}
                </td>
                <td className="border border-slate-300 px-1.5 py-0.5 text-indigo-900 font-semibold">
                  {row.apbd}
                </td>
                <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">
                  {row.mandiri}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-200 font-black text-slate-950 text-center border-t-2 border-slate-400 tabular-nums">
              <td colSpan={2} className="border border-slate-300 px-2 py-1 text-right uppercase font-sans whitespace-nowrap">
                JUMLAH TOTAL :
              </td>
              <td className="border border-slate-300 px-1.5 py-1 font-mono text-teal-950">
                {stats.baruBukanPasca}
              </td>
              <td className="border border-slate-300 px-1.5 py-1 font-mono bg-emerald-200 text-emerald-950 font-black">
                {stats.kbpp}
              </td>
              <td className="border border-slate-300 px-1.5 py-1 font-mono text-amber-950">
                {stats.gantiCara}
              </td>
              <td className="border border-slate-300 px-1.5 py-1 font-mono bg-blue-200 text-blue-950 font-black">
                {stats.ulangan}
              </td>
              <td className="border border-slate-300 px-1.5 py-1 font-mono bg-slate-300 text-slate-950 font-black">
                {stats.total}
              </td>
              <td className="border border-slate-300 px-1.5 py-1 font-mono text-purple-950">
                {stats.apbn}
              </td>
              <td className="border border-slate-300 px-1.5 py-1 font-mono text-indigo-950">
                {stats.apbd}
              </td>
              <td className="border border-slate-300 px-1.5 py-1 font-mono text-slate-800">
                {stats.mandiri}
              </td>
            </tr>
          </tfoot>
        </table>
      </MobileLandscapeModal>

    </div>
  );
};
