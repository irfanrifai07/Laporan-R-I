import React, { useState, useMemo, useEffect } from 'react';
import { District, FacilityProfile, PatientRecord, User, Village } from '../types';
import {
  METHOD_SHORT_LABELS,
  ALOKON_KODE_OPTIONS,
  STATUS_PESERTA_KODE_LABELS,
  deriveR1KBRow,
  exportRegisterR1KBToExcel,
  parseR1KBHeaderCodes,
} from '../data/initialData';
import {
  Search,
  Plus,
  Printer,
  Download,
  Eye,
  Edit2,
  Trash2,
  X,
  UserCheck,
  Maximize2,
} from 'lucide-react';
import { MobileLandscapeModal } from './MobileLandscapeModal';

interface RegisterTableProps {
  records: PatientRecord[];
  villages: Village[];
  districts?: District[];
  onSelectDistrict?: (districtName: string) => void;
  facility: FacilityProfile;
  currentUser: User | null;
  onAddNew: () => void;
  onEdit: (record: PatientRecord) => void;
  onDelete: (id: string) => void;
  onOpenPrint: () => void;
  onClearRecords?: () => void;
}

export const RegisterTable: React.FC<RegisterTableProps> = ({
  records,
  villages,
  districts = [],
  onSelectDistrict,
  facility,
  currentUser,
  onAddNew,
  onEdit,
  onDelete,
  onOpenPrint,
  onClearRecords,
}) => {
  const isUserDesa =
    currentUser?.role === 'admin_desa' || currentUser?.role === 'bidan_desa';
  const isAdminKecamatan = currentUser?.role === 'admin_kecamatan';
  const isAdminInduk =
    currentUser?.role === 'admin_induk' ||
    currentUser?.role === 'admin_kabupaten' ||
    !currentUser;

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedVillage, setSelectedVillage] = useState<string>(
    isUserDesa && currentUser?.village ? currentUser.village : 'SEMUA'
  );
  const [selectedMethod, setSelectedMethod] = useState<string>('SEMUA');
  const [selectedStatus, setSelectedStatus] = useState<string>('SEMUA');
  const [selectedMonth, setSelectedMonth] = useState<number>(0); // 0 = Semua Bulan
  const [selectedYear, setSelectedYear] = useState<number>(2026);

  const [detailRecord, setDetailRecord] = useState<PatientRecord | null>(null);
  const [showMobileLandscapeTable, setShowMobileLandscapeTable] = useState(false);

  useEffect(() => {
    if (isUserDesa && currentUser?.village) {
      setSelectedVillage(currentUser.village);
    } else {
      setSelectedVillage('SEMUA');
    }
  }, [currentUser?.village, currentUser?.district, isUserDesa]);

  useEffect(() => {
    if (!detailRecord) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [detailRecord]);

  const monthNames = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];

  const availableYears = useMemo(() => {
    const fromProfile = facility?.years && Array.isArray(facility.years) && facility.years.length > 0
      ? facility.years
      : [2026, 2027];
    const set = new Set(fromProfile.filter((y) => typeof y === 'number' && y >= 2026));
    set.add(2026);
    records.forEach((r) => {
      if (r.serviceDate) {
        const y = Number(r.serviceDate.split('-')[0]);
        if (!isNaN(y) && y >= 2026) set.add(y);
      }
    });
    return Array.from(set).sort((a, b) => a - b);
  }, [facility?.years, records]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (
        selectedVillage !== 'SEMUA' &&
        r.village.toLowerCase() !== selectedVillage.toLowerCase()
      ) {
        return false;
      }
      if (selectedMethod !== 'SEMUA' && r.method !== selectedMethod) {
        return false;
      }
      if (selectedStatus !== 'SEMUA' && r.participantStatus !== selectedStatus) {
        return false;
      }
      if (r.serviceDate) {
        const [rYear, rMonth] = r.serviceDate.split('-').map(Number);
        if (selectedYear !== 0 && rYear !== selectedYear) return false;
        if (selectedMonth !== 0 && rMonth !== selectedMonth) return false;
      }
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchName =
          r.wifeName.toLowerCase().includes(q) ||
          (r.husbandName && r.husbandName.toLowerCase().includes(q));
        const matchNik =
          (r.wifeNik && r.wifeNik.includes(q)) ||
          (r.husbandNik && r.husbandNik.includes(q));
        const matchAddr = r.address && r.address.toLowerCase().includes(q);
        if (!matchName && !matchNik && !matchAddr) return false;
      }
      return true;
    });
  }, [
    records,
    selectedVillage,
    selectedMethod,
    selectedStatus,
    selectedMonth,
    selectedYear,
    searchTerm,
  ]);

  const activeVillageNameForHeader =
    selectedVillage !== 'SEMUA'
      ? selectedVillage
      : isUserDesa && currentUser?.village
      ? currentUser.village
      : villages.length === 1
      ? villages[0].name
      : undefined;

  const activeVillageObj = activeVillageNameForHeader
    ? villages.find(
        (v) => v.name.toLowerCase() === activeVillageNameForHeader.toLowerCase()
      )
    : undefined;

  const activeDistrictObj = districts.find(
    (d) =>
      d.name.toLowerCase() ===
      (activeVillageObj?.district || currentUser?.district || facility.district || '').toLowerCase()
  );

  const headerCodes = parseR1KBHeaderCodes({
    village: activeVillageObj,
    districtCode: activeDistrictObj?.k0kbCode,
    facilityCode: facility.k0kbCode,
  });

  const faskesDisplayName =
    selectedVillage !== 'SEMUA'
      ? `Pustu ${selectedVillage}`
      : isUserDesa && currentUser?.village
      ? `Pustu ${currentUser.village}`
      : facility.name;

  // Download Excel persis format Cetak PDF 24 Kolom R/I/KB/20
  const handleDownloadExcel = () => {
    const monthStr = selectedMonth > 0 ? monthNames[selectedMonth - 1] : 'Semua_Bulan';
    exportRegisterR1KBToExcel({
      records: filteredRecords,
      faskesName: faskesDisplayName,
      selectedMonth,
      selectedYear: selectedYear || 2026,
      filename: `Register_RIKB20_${monthStr}_${selectedYear || 'Semua'}.xls`,
      registerCodes: headerCodes,
    });
  };

  const renderRegisterSheet = (compact = false) => (
    <div
      className={
        compact
          ? 'bg-white space-y-1.5'
          : 'bg-white rounded-2xl border border-slate-400 shadow-xs overflow-hidden p-3 sm:p-5 space-y-3'
      }
    >
      {/* KOP FORMULIR R/I/KB/20 */}
      {compact ? (
        <div className="flex flex-wrap items-center justify-start gap-x-3 gap-y-0.5 pb-1 border-b border-slate-300 text-[9px] text-slate-900 bg-white">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="bg-black text-white font-bold px-1.5 py-0.5 text-[8px] shrink-0">
              R/I/KB/20
            </span>
            <span className="font-bold uppercase truncate">
              REGISTER PELAYANAN KB · {faskesDisplayName}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 font-mono text-[8px] font-semibold text-slate-700">
            <span>No. Reg: {headerCodes.displayRegisterNumber}</span>
            <span>·</span>
            <span>
              {selectedMonth > 0 ? monthNames[selectedMonth - 1] : 'Semua Bulan'} {selectedYear || 2026}
            </span>
          </div>
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row items-start lg:items-end justify-between gap-4 pb-2 text-xs text-slate-900">
          {/* Left: 1. Petugas Entri Data & Nama Faskes */}
          <div className="space-y-2">
            <div className="border border-slate-800 px-3 py-1.5 w-44 text-[11px] font-medium leading-tight">
              1. Petugas Entri
              <br />
              Data
            </div>
            <div className="flex items-baseline space-x-2 text-xs">
              <span className="font-semibold uppercase leading-tight">
                NAMA FASKES/
                <br />
                JARINGAN/JEJARING
              </span>
              <span>:</span>
              <span className="border-b border-slate-800 px-2 pb-0.5 min-w-[180px] font-semibold">
                {faskesDisplayName}
              </span>
            </div>
          </div>

          {/* Center: REGISTER PELAYANAN KB + Kotak Kode */}
          <div className="flex flex-col items-center mx-auto">
            <h3 className="text-lg sm:text-xl font-normal tracking-wide uppercase text-slate-950 mb-2">
              REGISTER PELAYANAN KB
            </h3>
            <div className="flex items-start gap-2 text-center font-mono text-xs">
              <div>
                <div className="flex border border-slate-800">
                  <span className="w-6 h-6 flex items-center justify-center border-r border-slate-800 font-bold">
                    {headerCodes.provDigits[0]}
                  </span>
                  <span className="w-6 h-6 flex items-center justify-center font-bold">
                    {headerCodes.provDigits[1]}
                  </span>
                </div>
                <span className="text-[9px] font-sans block mt-0.5">Kode Provinsi</span>
              </div>
              <div>
                <div className="flex border border-slate-800">
                  <span className="w-6 h-6 flex items-center justify-center border-r border-slate-800 font-bold">
                    {headerCodes.kabDigits[0]}
                  </span>
                  <span className="w-6 h-6 flex items-center justify-center font-bold">
                    {headerCodes.kabDigits[1]}
                  </span>
                </div>
                <span className="text-[9px] font-sans block mt-0.5 leading-tight">
                  Kode
                  <br />
                  Kabupaten/Kota
                </span>
              </div>
              <div>
                <div className="flex border border-slate-800">
                  <span className="w-6 h-6 flex items-center justify-center border-r border-slate-800 font-bold">
                    {headerCodes.faskesDigits[0]}
                  </span>
                  <span className="w-6 h-6 flex items-center justify-center border-r border-slate-800 font-bold">
                    {headerCodes.faskesDigits[1]}
                  </span>
                  <span className="w-6 h-6 flex items-center justify-center font-bold">
                    {headerCodes.faskesDigits[2]}
                  </span>
                </div>
                <span className="text-[9px] font-sans block mt-0.5">No. Register Faskes</span>
              </div>
              <div>
                <div className="flex border border-slate-800">
                  <span className="w-6 h-6 flex items-center justify-center border-r border-slate-800 font-bold">
                    {headerCodes.jaringanDigits[0]}
                  </span>
                  <span className="w-6 h-6 flex items-center justify-center font-bold">
                    {headerCodes.jaringanDigits[1]}
                  </span>
                </div>
                <span className="text-[9px] font-sans block mt-0.5 leading-tight">
                  No. Jaringan/
                  <br />
                  Jejaring Faskes
                </span>
              </div>
            </div>
            {activeVillageObj?.registerNumber && (
              <div className="mt-1 text-[10px] font-mono font-bold text-slate-700">
                No. Register Desa: {activeVillageObj.registerNumber}
              </div>
            )}
          </div>

          {/* Right: R/I/KB/20, Lembar, Bulan & Tahun */}
          <div className="flex flex-col items-end space-y-2 self-end">
            <div className="flex items-end space-x-4">
              <div className="bg-black text-white font-bold px-3 py-1 text-xs tracking-wider">
                R/I/KB/20
              </div>
              <div className="text-[11px]">
                Lembar <span className="border-b border-slate-800 px-3">1</span>
              </div>
            </div>
            <div className="flex items-center space-x-1.5 text-[11px]">
              <span>Bulan :</span>
              <div className="border border-slate-800 text-[10px] font-mono">
                <div className="grid grid-cols-6 border-b border-slate-800">
                  {[1, 2, 3, 4, 5, 6].map((m) => (
                    <span
                      key={m}
                      className="w-5 h-4 flex items-center justify-center border-r last:border-r-0 border-slate-800"
                    >
                      {selectedMonth === m ? 'V' : m}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-6">
                  {[7, 8, 9, 10, 11, 12].map((m) => (
                    <span
                      key={m}
                      className="w-5 h-4 flex items-center justify-center border-r last:border-r-0 border-slate-800 font-bold"
                    >
                      {selectedMonth === m || (selectedMonth === 0 && m === 9) ? 'V' : m}
                    </span>
                  ))}
                </div>
              </div>
              <div className="border border-slate-800 px-2.5 py-1.5 font-mono font-bold text-xs">
                {selectedYear || 2026}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TABEL 24 KOLOM R/I/KB/20 */}
      <div
        className={
          compact
            ? 'w-fit min-w-full border border-slate-800'
            : 'overflow-auto max-h-[70vh] min-h-[300px] border border-slate-800'
        }
      >
        <table
          className={
            compact
              ? 'w-full text-left text-[7.5px] leading-tight border-separate border-spacing-0 text-slate-950 min-w-[900px]'
              : 'w-full text-left text-[11px] border-separate border-spacing-0 text-slate-950 min-w-[1440px]'
          }
        >
          <thead className="sticky top-0 z-10 bg-white">
            {/* ROW 1 HEADER */}
            <tr className="text-center font-normal bg-white">
              <th rowSpan={3} className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-8'}`}>
                NO.
              </th>
              <th rowSpan={3} className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-20'}`}>
                TANGGAL
              </th>
              <th colSpan={21} className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1'}`}>
                PESERTA KB
              </th>
              <th rowSpan={3} className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-9'}`}>
                <div
                  className={`[writing-mode:vertical-rl] rotate-180 mx-auto leading-none whitespace-normal ${
                    compact ? 'text-[6.5px] py-0.5 max-h-[64px]' : 'text-[10px] py-1 max-h-[105px]'
                  }`}
                >
                  STATUS PESERTA KB (Kode)
                </div>
              </th>
              <th rowSpan={3} className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-8'}`}>
                <div
                  className={`[writing-mode:vertical-rl] rotate-180 mx-auto leading-none whitespace-normal ${
                    compact ? 'text-[6.5px] py-0.5 max-h-[64px]' : 'text-[10px] py-1 max-h-[105px]'
                  }`}
                >
                  INFORMED CONSENT
                </div>
              </th>
              <th rowSpan={3} className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-8'}`}>
                <div
                  className={`[writing-mode:vertical-rl] rotate-180 mx-auto leading-none whitespace-normal ${
                    compact ? 'text-[6.5px] py-0.5 max-h-[64px]' : 'text-[10px] py-1 max-h-[105px]'
                  }`}
                >
                  PASCA PERSALINAN
                </div>
              </th>
              <th rowSpan={3} className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-8'}`}>
                <div
                  className={`[writing-mode:vertical-rl] rotate-180 mx-auto leading-none whitespace-normal ${
                    compact ? 'text-[6.5px] py-0.5 max-h-[64px]' : 'text-[10px] py-1 max-h-[105px]'
                  }`}
                >
                  PASCA KEGUGURAN
                </div>
              </th>
              <th colSpan={3} rowSpan={2} className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1'}`}>
                JENIS TINDAKAN
                <br />
                (Kode)
              </th>
              <th colSpan={2} rowSpan={2} className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1'}`}>
                Kasus
                <br />
                (Kode)
              </th>
              <th colSpan={3} rowSpan={2} className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1'}`}>
                PENGGUNAAN
                <br />
                ASURANSI
              </th>
              <th colSpan={3} rowSpan={2} className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1'}`}>
                SUMBER ALOKON
              </th>
              <th rowSpan={3} className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-8'}`}>
                <div
                  className={`[writing-mode:vertical-rl] rotate-180 mx-auto leading-none whitespace-normal ${
                    compact ? 'text-[6.5px] py-0.5 max-h-[64px]' : 'text-[10px] py-1 max-h-[105px]'
                  }`}
                >
                  PELAYANAN BERGERAK
                </div>
              </th>
              <th
                rowSpan={3}
                className={`border-b border-slate-800 bg-slate-100 print:hidden ${
                  compact ? 'px-0.5 py-0.5' : 'p-1 w-16'
                }`}
              >
                AKSI
              </th>
            </tr>

            {/* ROW 2 HEADER */}
            <tr className="text-center font-normal bg-white">
              <th rowSpan={2} className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1.5 w-32'}`}>
                NAMA SUAMI
              </th>
              <th colSpan={18} className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1'}`}>
                ISTRI
              </th>
              <th rowSpan={2} className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1.5 w-32'}`}>
                ALAMAT
              </th>
              <th rowSpan={2} className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1.5 w-24'}`}>
                NO. HP
              </th>
            </tr>

            {/* ROW 3 HEADER */}
            <tr className={`text-center font-normal bg-white ${compact ? 'text-[6.5px]' : 'text-[10px]'}`}>
              <th colSpan={16} className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1'}`}>
                NIK (NOMOR INDUK KEPENDUDUKAN)
              </th>
              <th className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-32'}`}>NAMA</th>
              <th className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-20'}`}>
                TANGGAL
                <br />
                LAHIR
              </th>
              {/* 13, 14, 15 */}
              <th className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-10'}`}>
                <div className={`[writing-mode:vertical-rl] rotate-180 mx-auto leading-none whitespace-normal py-0.5 ${compact ? 'max-h-[56px]' : 'max-h-[96px]'}`}>
                  OPERATIF / PEMBERIAN / PEMASANGAN
                </div>
              </th>
              <th className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-9'}`}>
                <div className={`[writing-mode:vertical-rl] rotate-180 mx-auto leading-none whitespace-normal py-0.5 ${compact ? 'max-h-[56px]' : 'max-h-[96px]'}`}>
                  PENCABUTAN DAN PEMASANGAN
                </div>
              </th>
              <th className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-8'}`}>
                <div className={`[writing-mode:vertical-rl] rotate-180 mx-auto leading-none whitespace-normal py-0.5 ${compact ? 'max-h-[56px]' : 'max-h-[96px]'}`}>
                  PENCABUTAN
                </div>
              </th>
              {/* 16, 17 */}
              <th className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-9'}`}>
                <div className={`[writing-mode:vertical-rl] rotate-180 mx-auto leading-none whitespace-normal py-0.5 ${compact ? 'max-h-[56px]' : 'max-h-[96px]'}`}>
                  KOMPLIKASI BERAT
                </div>
              </th>
              <th className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-8'}`}>
                <div className={`[writing-mode:vertical-rl] rotate-180 mx-auto leading-none whitespace-normal py-0.5 ${compact ? 'max-h-[56px]' : 'max-h-[96px]'}`}>
                  KEGAGALAN
                </div>
              </th>
              {/* 18, 19, 20 */}
              <th className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-8'}`}>
                <div className={`[writing-mode:vertical-rl] rotate-180 mx-auto leading-none whitespace-normal py-0.5 ${compact ? 'max-h-[56px]' : 'max-h-[96px]'}`}>
                  BPJS KESEHATAN
                </div>
              </th>
              <th className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-8'}`}>
                <div className={`[writing-mode:vertical-rl] rotate-180 mx-auto leading-none whitespace-normal py-0.5 ${compact ? 'max-h-[56px]' : 'max-h-[96px]'}`}>
                  LAINNYA
                </div>
              </th>
              <th className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-8'}`}>
                <div className={`[writing-mode:vertical-rl] rotate-180 mx-auto leading-none whitespace-normal py-0.5 ${compact ? 'max-h-[56px]' : 'max-h-[96px]'}`}>
                  TIDAK
                </div>
              </th>
              {/* 21, 22, 23 */}
              <th className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-8'}`}>
                <div className={`[writing-mode:vertical-rl] rotate-180 mx-auto leading-none whitespace-normal py-0.5 ${compact ? 'max-h-[56px]' : 'max-h-[96px]'}`}>
                  APBN
                </div>
              </th>
              <th className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-8'}`}>
                <div className={`[writing-mode:vertical-rl] rotate-180 mx-auto leading-none whitespace-normal py-0.5 ${compact ? 'max-h-[56px]' : 'max-h-[96px]'}`}>
                  APBD
                </div>
              </th>
              <th className={`border-r border-b border-slate-800 bg-white ${compact ? 'px-0.5 py-0.5' : 'p-1 w-8'}`}>
                <div className={`[writing-mode:vertical-rl] rotate-180 mx-auto leading-none whitespace-normal py-0.5 ${compact ? 'max-h-[56px]' : 'max-h-[96px]'}`}>
                  MANDIRI
                </div>
              </th>
            </tr>

            {/* ROW 4: NOMOR KOLOM 1 s/d 24 */}
            <tr className={`text-center font-normal bg-white ${compact ? 'text-[6.5px]' : 'text-[10px]'}`}>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">1</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">2</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">3</th>
              <th colSpan={16} className="border-r border-b border-slate-800 bg-white py-0.5">
                4
              </th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">5</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">6</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">7</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">8</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">9</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">10</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">11</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">12</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">13</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">14</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">15</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">16</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">17</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">18</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">19</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">20</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">21</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">22</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">23</th>
              <th className="border-r border-b border-slate-800 bg-white py-0.5">24</th>
              <th className="border-b border-slate-800 py-0.5 bg-slate-100 print:hidden">Aksi</th>
            </tr>
          </thead>

          <tbody>
            {filteredRecords.map((r, index) => {
              const d = deriveR1KBRow(r);
              const tdPad = compact ? 'px-0.5 py-0.5' : 'p-1.5';
              return (
                <tr key={r.id} className="hover:bg-amber-50/40 transition-colors">
                  <td className={`border-r border-b border-slate-800 ${tdPad} text-center`}>{index + 1}</td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} text-center whitespace-nowrap`}>
                    {d.tanggalFormatted}
                  </td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} uppercase`}>{d.husbandName}</td>
                  {d.nikDigits.map((digit, dIdx) => (
                    <td
                      key={dIdx}
                      className={`border-r border-b border-slate-800 text-center font-mono ${
                        compact ? 'px-[1px] py-0.5 text-[6.5px]' : 'px-1 py-1.5 text-[10px] w-4'
                      }`}
                    >
                      {digit}
                    </td>
                  ))}
                  <td className={`border-r border-b border-slate-800 ${tdPad} uppercase`}>{d.wifeName}</td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} text-center whitespace-nowrap`}>
                    {d.wifeDobFormatted}
                  </td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} uppercase`}>{d.alamat}</td>
                  <td
                    className={`border-r border-b border-slate-800 ${tdPad} text-center font-mono ${
                      compact ? 'text-[6.5px]' : 'text-[10px]'
                    }`}
                  >
                    {d.phone}
                  </td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} text-center`}>{d.col9}</td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} text-center`}>{d.col10}</td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} text-center`}>{d.col11}</td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} text-center`}>{d.col12}</td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} text-center`}>{d.col13}</td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} text-center`}>{d.col14}</td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} text-center`}>{d.col15}</td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} text-center`}>{d.col16}</td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} text-center`}>{d.col17}</td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} text-center`}>{d.col18}</td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} text-center`}>{d.col19}</td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} text-center`}>{d.col20}</td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} text-center`}>{d.col21}</td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} text-center`}>{d.col22}</td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} text-center`}>{d.col23}</td>
                  <td className={`border-r border-b border-slate-800 ${tdPad} text-center`}>{d.col24}</td>
                  <td
                    className={`border-b border-slate-800 text-center whitespace-nowrap bg-slate-50 print:hidden ${
                      compact ? 'p-0.5' : 'p-1'
                    }`}
                  >
                    <div className="flex items-center justify-center space-x-0.5">
                      <button
                        onClick={() => setDetailRecord(r)}
                        className="p-0.5 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded transition cursor-pointer"
                        title="Detail"
                      >
                        <Eye className={compact ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'} />
                      </button>
                      <button
                        onClick={() => onEdit(r)}
                        className="p-0.5 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded transition cursor-pointer"
                        title="Edit"
                      >
                        <Edit2 className={compact ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'} />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`Hapus data register ${r.wifeName}?`)) {
                            onDelete(r.id);
                          }
                        }}
                        className="p-0.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded transition cursor-pointer"
                        title="Hapus"
                      >
                        <Trash2 className={compact ? 'w-2.5 h-2.5 text-rose-500' : 'w-3.5 h-3.5 text-rose-500'} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* KETERANGAN KODE PERSIS DOKUMEN R/I/KB/20 */}
      <div className={`${compact ? 'pt-1 space-y-1 text-[8px]' : 'pt-2 space-y-2 text-[11px]'} text-slate-900`}>
        <div className="font-medium">1) Keterangan Kode</div>
        <table
          className={`border-collapse border border-slate-800 w-full ${
            compact ? 'text-[7px] leading-tight min-w-[900px]' : 'text-[10px] max-w-5xl'
          }`}
        >
          <thead>
            <tr className="text-center font-medium">
              <th colSpan={2} className={`border border-slate-800 ${compact ? 'py-0.5 px-1' : 'py-1 px-3'} w-1/3`}>
                STATUS PESERTA KB
              </th>
              <th colSpan={6} className={`border border-slate-800 ${compact ? 'py-0.5 px-1' : 'py-1 px-3'}`}>
                KODE JENIS ALOKON (Diisi Pada Jenis Tindakan dan Kasus)
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={`border-l border-slate-800 ${compact ? 'py-0.5 px-1' : 'py-1 px-3'}`}>
                1 : Peserta KB Baru
              </td>
              <td className={`border-r border-slate-800 ${compact ? 'py-0.5 px-1' : 'py-1 px-3'}`}>
                3 : Peserta KB Ulangan
              </td>
              <td className={compact ? 'py-0.5 px-1' : 'py-1 px-2'}>1 : Suntikan 1 Bulanan</td>
              <td className={compact ? 'py-0.5 px-1' : 'py-1 px-2'}>3 : Suntikan 3 Bulanan</td>
              <td className={compact ? 'py-0.5 px-1' : 'py-1 px-2'}>5 : Pil Progestin</td>
              <td className={compact ? 'py-0.5 px-1' : 'py-1 px-2'}>7 : Implan 1 Batang</td>
              <td className={compact ? 'py-0.5 px-1' : 'py-1 px-2'}>9 : IUD</td>
              <td className={`border-r border-slate-800 ${compact ? 'py-0.5 px-1' : 'py-1 px-2'}`}>
                11 : Tubektomi
              </td>
            </tr>
            <tr className="border-b border-slate-800">
              <td className={`border-l border-slate-800 ${compact ? 'py-0.5 px-1' : 'py-1 px-3'}`}>
                2 : Peserta KB Ganti
              </td>
              <td className={`border-r border-slate-800 ${compact ? 'py-0.5 px-1' : 'py-1 px-3'}`}>
                4 : Komplikasi Berat / Kegagalan / Pencabutan
              </td>
              <td className={compact ? 'py-0.5 px-1' : 'py-1 px-2'}>2 : Suntikan 3 Bulanan</td>
              <td className={compact ? 'py-0.5 px-1' : 'py-1 px-2'}>4 : Pil Kombinasi</td>
              <td className={compact ? 'py-0.5 px-1' : 'py-1 px-2'}>6 : Kondom</td>
              <td className={compact ? 'py-0.5 px-1' : 'py-1 px-2'}>8 : Implan 2 Batang</td>
              <td className={compact ? 'py-0.5 px-1' : 'py-1 px-2'} colSpan={2}>
                10 : Vasektomi
              </td>
            </tr>
          </tbody>
        </table>
        <div className="font-medium">
          2) SELAIN STATUS PESERTA KB, JENIS TINDAKAN DAN KASUS DIISI TANDA CENTANG (V)
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-2.5 sm:space-y-4">
      {/* Top Action Toolbar */}
      <div className="bg-white p-3 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-2.5 sm:gap-3">
        <div>
          <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs text-slate-500 font-medium mb-0.5">
            <span className="text-emerald-700 font-semibold">
              {isAdminInduk
                ? `Admin Induk Dinas P3AKB${currentUser?.district ? ` · Kec. ${currentUser.district}` : ''}`
                : isAdminKecamatan
                ? `Admin Kecamatan ${currentUser?.district || facility.district}`
                : `Admin Desa ${currentUser?.village || ''}`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-bold text-slate-900">R/I/KB/20</span>
          </div>
          <h2 className="text-sm sm:text-lg font-bold text-slate-900 tracking-tight">
            {isUserDesa
              ? `Register Pelayanan KB Desa ${currentUser?.village || ''}`
              : isAdminKecamatan
              ? `Register Pelayanan KB Kecamatan ${facility.district}`
              : 'Register Pelayanan KB Kabupaten Bojonegoro'}
          </h2>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 w-full md:w-auto">
          <button
            onClick={onAddNew}
            className="col-span-2 sm:order-3 inline-flex items-center justify-center space-x-1.5 px-3 sm:px-4 py-2 text-[11px] sm:text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg sm:rounded-xl shadow-sm transition active:scale-98 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>
              {isUserDesa
                ? `+ Entri Pasien Desa ${currentUser?.village || ''}`
                : '+ Entri Register R/I/KB'}
            </span>
          </button>

          <button
            onClick={onOpenPrint}
            className="sm:order-1 inline-flex items-center justify-center space-x-1 px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg sm:rounded-xl transition shadow-2xs cursor-pointer active:scale-95"
          >
            <Printer className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-600" />
            <span>Cetak / PDF</span>
          </button>

          <button
            onClick={handleDownloadExcel}
            className="sm:order-2 inline-flex items-center justify-center space-x-1 px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 rounded-lg sm:rounded-xl transition shadow-2xs cursor-pointer active:scale-95"
          >
            <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600" />
            <span>Unduh Excel</span>
          </button>

          {isAdminInduk && records.length > 0 && onClearRecords && (
            <button
              onClick={() => {
                if (
                  window.confirm(
                    'PERINGATAN: Apakah Anda yakin ingin mengosongkan seluruh data register pelayanan KB?'
                  )
                ) {
                  onClearRecords();
                }
              }}
              className="col-span-2 sm:order-4 inline-flex items-center justify-center space-x-1 px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg sm:rounded-xl transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-600" />
              <span>Kosongkan</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs space-y-2">
        <div
          className={`grid grid-cols-2 sm:grid-cols-2 ${
            isAdminInduk ? 'lg:grid-cols-7' : 'lg:grid-cols-6'
          } gap-1.5 sm:gap-2`}
        >
          <div className="col-span-2 lg:col-span-2 relative">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari Nama, NIK 16 digit, Alamat..."
              className="w-full pl-8 pr-7 py-1.5 sm:py-2 text-[11px] sm:text-xs bg-slate-50 border border-slate-200 rounded-lg sm:rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
            />
            <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 absolute left-2.5 sm:left-3 top-2 sm:top-2.5" />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 sm:right-3 top-2 sm:top-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="w-full py-1.5 sm:py-2 px-2 sm:px-2.5 text-[11px] sm:text-xs bg-slate-50 border border-slate-200 rounded-lg sm:rounded-xl focus:bg-white focus:outline-none font-medium"
            >
              <option value={0}>Semua Bulan</option>
              {monthNames.map((name, idx) => (
                <option key={idx + 1} value={idx + 1}>
                  Bulan: {name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="w-full py-1.5 sm:py-2 px-2 sm:px-2.5 text-[11px] sm:text-xs bg-slate-50 border border-slate-200 rounded-lg sm:rounded-xl focus:bg-white focus:outline-none font-medium"
            >
              <option value={0}>Semua Tahun</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  Tahun {yr}
                </option>
              ))}
            </select>
          </div>

          {isAdminInduk && (
            <div>
              <select
                value={currentUser?.district || 'SEMUA'}
                onChange={(e) => {
                  setSelectedVillage('SEMUA');
                  if (onSelectDistrict) onSelectDistrict(e.target.value);
                }}
                className="w-full py-1.5 sm:py-2 px-2 sm:px-2.5 text-[11px] sm:text-xs bg-emerald-50/70 border border-emerald-200 text-emerald-950 font-semibold rounded-lg sm:rounded-xl focus:bg-white focus:outline-none"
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

          <div>
            <select
              value={selectedVillage}
              onChange={(e) => setSelectedVillage(e.target.value)}
              disabled={isUserDesa}
              className="w-full py-1.5 sm:py-2 px-2 sm:px-2.5 text-[11px] sm:text-xs bg-slate-50 border border-slate-200 font-medium rounded-lg sm:rounded-xl focus:bg-white focus:outline-none disabled:opacity-75"
            >
              {!isUserDesa && (
                <option value="SEMUA">
                  {currentUser?.district ? `Semua Desa (${currentUser.district})` : 'Semua Desa'}
                </option>
              )}
              {villages.map((v) => (
                <option key={v.id} value={v.name}>
                  Desa {v.name}{!currentUser?.district && v.district ? ` (${v.district})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedMethod}
              onChange={(e) => setSelectedMethod(e.target.value)}
              className="w-full py-1.5 sm:py-2 px-2 sm:px-2.5 text-[11px] sm:text-xs bg-slate-50 border border-slate-200 rounded-lg sm:rounded-xl focus:bg-white focus:outline-none"
            >
              <option value="SEMUA">Semua Metode KB</option>
              {Object.entries(METHOD_SHORT_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  Metode: {label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredRecords.length === 0 && (
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-6 sm:p-12 text-center shadow-xs my-3">
          <div className="w-12 h-12 sm:w-16 sm:h-16 bg-emerald-50 text-emerald-600 rounded-xl sm:rounded-2xl flex items-center justify-center mx-auto mb-3 sm:mb-4 border border-emerald-200">
            <Plus className="w-6 h-6 sm:w-8 sm:h-8" />
          </div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-1">
            {records.length === 0
              ? 'Belum Ada Data Register Pelayanan KB'
              : 'Tidak Ada Data yang Sesuai Filter'}
          </h3>
          <p className="text-[11px] sm:text-xs text-slate-500 max-w-md mx-auto mb-4 sm:mb-6 leading-relaxed">
            Silakan klik tombol di bawah untuk mengentri data pelayanan KB baru sesuai format R/I/KB/20 (Kolom 1 s/d 24).
          </p>
          <button
            onClick={onAddNew}
            className="inline-flex items-center space-x-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Entri Data Pasien KB Baru</span>
          </button>
        </div>
      )}

      {/* MOBILE COMPACT TABLE TRIGGER BAR (Tabel disembunyikan by default di HP) */}
      {filteredRecords.length > 0 && (
        <div className="md:hidden bg-white px-3 py-2.5 rounded-xl border border-slate-200/80 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900">
              Tabel Register R/I/KB/20
            </p>
            <p className="text-[11px] text-slate-500 font-mono tabular-nums">
              {filteredRecords.length} Pasien · 24 Kolom
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowMobileLandscapeTable(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Tampilkan</span>
          </button>
        </div>
      )}

      {/* MOBILE COMPACT PATIENT CARDS */}
      {filteredRecords.length > 0 && (
        <div className="md:hidden space-y-2">
          {filteredRecords.map((r, index) => {
            const d = deriveR1KBRow(r);
            return (
              <div
                key={r.id}
                className="bg-white rounded-xl border border-slate-200 p-2.5 shadow-2xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-[10px] font-mono text-slate-500">
                      <span className="font-bold text-slate-800">#{index + 1}</span>
                      <span>·</span>
                      <span>{d.tanggalFormatted}</span>
                      <span>·</span>
                      <span className="text-emerald-700 font-bold">Kode {d.col9}</span>
                    </div>
                    <h4 className="text-xs font-bold text-slate-900 mt-0.5 truncate">{d.wifeName}</h4>
                    <p className="text-[11px] text-slate-600 truncate">
                      NIK: <span className="font-mono font-semibold">{r.wifeNik || '-'}</span>
                    </p>
                    <p className="text-[11px] text-slate-600 truncate">
                      Suami: <span className="font-semibold text-slate-800">{d.husbandName}</span> · {d.alamat}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-900 text-white font-mono">
                      Alokon {d.col13 || d.col14 || d.col15}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDetailRecord(r)}
                    className="flex-1 py-1.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold flex items-center justify-center space-x-1 cursor-pointer"
                  >
                    <Eye className="w-3 h-3" />
                    <span>Detail</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(r)}
                    className="flex-1 py-1.5 px-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1 cursor-pointer"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Hapus data register ${r.wifeName}?`)) {
                        onDelete(r.id);
                      }
                    }}
                    className="py-1.5 px-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-lg text-[11px] font-bold flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* OFFICIAL BKKBN R/I/KB/20 TABLE (DESKTOP INLINE) */}
      {filteredRecords.length > 0 && (
        <div className="hidden md:block">
          {renderRegisterSheet(false)}
        </div>
      )}

      {/* MOBILE FULLSCREEN LANDSCAPE MODAL FOR 24-COL TABLE */}
      <MobileLandscapeModal
        isOpen={showMobileLandscapeTable}
        onClose={() => setShowMobileLandscapeTable(false)}
        title="Register Pelayanan KB (R/I/KB/20)"
        subtitle={`${filteredRecords.length} Pasien`}
        headerExtra={
          <button
            type="button"
            onClick={handleDownloadExcel}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-[11px] font-bold cursor-pointer"
          >
            <Download className="w-3 h-3" />
            <span>Excel</span>
          </button>
        }
      >
        {renderRegisterSheet(true)}
      </MobileLandscapeModal>

      {/* DETAIL MODAL */}
      {detailRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/60 backdrop-blur-xs overscroll-none touch-none animate-fade-in">
          <div className="w-full max-w-lg bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col touch-auto">
            <div className="bg-slate-900 text-white p-3.5 sm:p-5 flex items-center justify-between shrink-0">
              <div className="min-w-0">
                <span className="text-[10px] sm:text-[11px] font-mono text-emerald-400 uppercase tracking-wider">
                  FORMULIR R/I/KB/20 • {detailRecord.serviceDate}
                </span>
                <h3 className="text-base sm:text-lg font-bold mt-0.5 uppercase truncate">{detailRecord.wifeName}</h3>
                <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                  Suami: {detailRecord.husbandName || '-'} • Alamat: {detailRecord.address}
                </p>
              </div>
              <button
                onClick={() => setDetailRecord(null)}
                className="p-1.5 sm:p-2 text-white/80 hover:text-white rounded-xl hover:bg-white/10 transition cursor-pointer shrink-0"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>

            {(() => {
              const d = deriveR1KBRow(detailRecord);
              const alokonLabel =
                ALOKON_KODE_OPTIONS.find(
                  (o) => o.code === Number(d.col13 || d.col14 || d.col15)
                )?.label || detailRecord.method;
              return (
                <div className="p-3.5 sm:p-6 space-y-3 sm:space-y-4 flex-1 min-h-0 overflow-y-auto overscroll-contain text-[11px] sm:text-xs text-slate-700">
                  <div>
                    <h4 className="font-bold text-slate-900 text-xs mb-2 border-b border-slate-100 pb-1 flex items-center space-x-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Rincian Kolom 1 s/d 24 (R/I/KB/20)</span>
                    </h4>
                    <div className="grid grid-cols-2 gap-2 sm:gap-2.5 bg-slate-50 p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border border-slate-200/80">
                      <div>
                        <span className="text-slate-400 block">(2) Tanggal:</span>
                        <span className="font-bold text-slate-900">{d.tanggalFormatted}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">(3) Nama Suami:</span>
                        <span className="font-bold text-slate-900">{d.husbandName}</span>
                      </div>
                      <div className="col-span-2">
                        <span className="text-slate-400 block">(4) NIK Istri (16 Digit):</span>
                        <span className="font-mono font-bold text-slate-900 tracking-widest">
                          {detailRecord.wifeNik || '-'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">(5) Nama Istri:</span>
                        <span className="font-bold text-slate-900">{d.wifeName}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">(6) Tanggal Lahir:</span>
                        <span className="font-bold text-slate-900">{d.wifeDobFormatted}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">(7) Alamat:</span>
                        <span className="font-bold text-slate-900">{d.alamat}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">(8) No. Handphone:</span>
                        <span className="font-mono font-bold text-slate-900">{d.phone || '-'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">(9) Status Peserta KB:</span>
                        <span className="font-bold text-emerald-700">
                          {STATUS_PESERTA_KODE_LABELS[d.col9] || d.col9}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">(13-15) Jenis Tindakan:</span>
                        <span className="font-bold text-slate-900">{alokonLabel}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">(18-20) Asuransi:</span>
                        <span className="font-bold text-slate-900">
                          {d.col18 ? 'BPJS Kesehatan' : d.col19 ? 'Lainnya' : 'Tidak'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">(21-23) Sumber Alokon:</span>
                        <span className="font-bold text-slate-900">
                          {d.col21 ? 'APBN' : d.col22 ? 'APBD' : 'MANDIRI'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end space-x-2 shrink-0">
              <button
                onClick={() => {
                  const rec = detailRecord;
                  setDetailRecord(null);
                  onEdit(rec);
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Edit Data
              </button>
              <button
                onClick={() => setDetailRecord(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
