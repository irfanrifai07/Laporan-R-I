import React, { useState, useMemo, useEffect } from 'react';
import { District, FacilityProfile, PatientRecord, User, Village } from '../types';
import { StorageService } from '../services/storage';
import { ALOKON_KODE_OPTIONS, methodToDefaultAlokonKode } from '../data/initialData';
import { Printer, Calendar, FileSpreadsheet, Building2, Download, MapPin, Search, Maximize2 } from 'lucide-react';
import { MobileLandscapeModal } from './MobileLandscapeModal';

interface RekapitulasiF2KBProps {
  facility: FacilityProfile;
  villages: Village[];
  districts?: District[];
  onSelectDistrict?: (districtName: string) => void;
  records?: PatientRecord[];
  currentUser?: User | null;
}

export const RekapitulasiF2KB: React.FC<RekapitulasiF2KBProps> = ({
  facility,
  villages,
  districts = [],
  onSelectDistrict,
  records,
  currentUser,
}) => {
  const isUserDesa =
    currentUser?.role === 'admin_desa' || currentUser?.role === 'bidan_desa';
  const isAdminInduk =
    currentUser?.role === 'admin_induk' ||
    currentUser?.role === 'admin_kabupaten' ||
    !currentUser;
  const [selectedMonth, setSelectedMonth] = useState<number>(0); // 0 = Semua Bulan
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showMobileLandscapeTable, setShowMobileLandscapeTable] = useState<boolean>(false);
  const [selectedVillage, setSelectedVillage] = useState<string>(
    isUserDesa && currentUser?.village ? currentUser.village : 'SEMUA'
  );

  useEffect(() => {
    if (isUserDesa && currentUser?.village) {
      setSelectedVillage(currentUser.village);
    } else {
      setSelectedVillage('SEMUA');
    }
  }, [isUserDesa, currentUser?.village, currentUser?.district]);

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
    (records || []).forEach((r) => {
      if (r.serviceDate) {
        const y = Number(r.serviceDate.split('-')[0]);
        if (!isNaN(y) && y >= 2026) set.add(y);
      }
    });
    return Array.from(set).sort((a, b) => a - b);
  }, [facility?.years, records]);

  const searchedRecords = useMemo(() => {
    const source = records || StorageService.getRecords();
    const q = searchTerm.trim().toLowerCase();
    if (!q) return source;
    return source.filter((r) => {
      const alokonCode =
        r.alokonKode && r.alokonKode >= 1 && r.alokonKode <= 11
          ? r.alokonKode
          : methodToDefaultAlokonKode(r.method);
      const alokonOpt = ALOKON_KODE_OPTIONS.find((o) => o.code === alokonCode);
      const alokonLabel = alokonOpt ? alokonOpt.label.toLowerCase() : '';
      return (
        (r.wifeName || '').toLowerCase().includes(q) ||
        (r.husbandName || '').toLowerCase().includes(q) ||
        (r.wifeNik || '').includes(q) ||
        (r.village || '').toLowerCase().includes(q) ||
        (r.address || '').toLowerCase().includes(q) ||
        alokonLabel.includes(q)
      );
    });
  }, [records, searchTerm]);

  // Calculate table data (recalculates automatically when realtime Firebase records or villages update)
  const matrixData = useMemo(() => {
    return StorageService.calculateMonthlyF2KB(
      selectedMonth,
      selectedYear,
      selectedVillage,
      currentUser?.district,
      searchedRecords,
      villages
    );
  }, [selectedMonth, selectedYear, selectedVillage, currentUser?.district, searchedRecords, villages]);

  // Calculate totals
  const totalSum = useMemo(() => {
    return matrixData.reduce(
      (acc, row) => ({
        baruBukanPasca: acc.baruBukanPasca + row.baruBukanPasca,
        baruPascaSalin: acc.baruPascaSalin + row.baruPascaSalin,
        baruPascaGugur: acc.baruPascaGugur + row.baruPascaGugur,
        totalBaru: acc.totalBaru + row.totalBaru,
        gantiCara: acc.gantiCara + row.gantiCara,
        ulangan: acc.ulangan + row.ulangan,
        statusKomplikasi: acc.statusKomplikasi + row.statusKomplikasi,
        totalPelayanan: acc.totalPelayanan + row.totalPelayanan,
        informedConsent: acc.informedConsent + row.informedConsent,
        tindakanPemasangan: acc.tindakanPemasangan + row.tindakanPemasangan,
        tindakanCabutPasang: acc.tindakanCabutPasang + row.tindakanCabutPasang,
        tindakanPencabutan: acc.tindakanPencabutan + row.tindakanPencabutan,
        komplikasi: acc.komplikasi + row.komplikasi,
        kegagalan: acc.kegagalan + row.kegagalan,
        cabutAlokon: acc.cabutAlokon + row.cabutAlokon,
        asuransiBpjs: acc.asuransiBpjs + row.asuransiBpjs,
        asuransiLainnya: acc.asuransiLainnya + row.asuransiLainnya,
        asuransiTidak: acc.asuransiTidak + row.asuransiTidak,
        apbn: acc.apbn + row.apbn,
        apbd: acc.apbd + row.apbd,
        mandiri: acc.mandiri + row.mandiri,
        nonApbn: acc.nonApbn + row.nonApbn,
        pelayananBergerak: acc.pelayananBergerak + row.pelayananBergerak,
      }),
      {
        baruBukanPasca: 0,
        baruPascaSalin: 0,
        baruPascaGugur: 0,
        totalBaru: 0,
        gantiCara: 0,
        ulangan: 0,
        statusKomplikasi: 0,
        totalPelayanan: 0,
        informedConsent: 0,
        tindakanPemasangan: 0,
        tindakanCabutPasang: 0,
        tindakanPencabutan: 0,
        komplikasi: 0,
        kegagalan: 0,
        cabutAlokon: 0,
        asuransiBpjs: 0,
        asuransiLainnya: 0,
        asuransiTidak: 0,
        apbn: 0,
        apbd: 0,
        mandiri: 0,
        nonApbn: 0,
        pelayananBergerak: 0,
      }
    );
  }, [matrixData]);

  const activeVillageObj = useMemo(() => {
    const targetName =
      selectedVillage !== 'SEMUA'
        ? selectedVillage
        : isUserDesa && currentUser?.village
        ? currentUser.village
        : villages.length === 1
        ? villages[0].name
        : undefined;
    if (!targetName) return undefined;
    return villages.find((v) => v.name.toLowerCase() === targetName.toLowerCase());
  }, [selectedVillage, isUserDesa, currentUser?.village, villages]);

  const displayRegisterCode = activeVillageObj?.registerNumber || facility.k0kbCode;

  const periodLabel = useMemo(() => {
    const mStr = selectedMonth === 0 ? 'SEMUA BULAN' : monthNames[selectedMonth - 1].toUpperCase();
    const yStr = selectedYear === 0 ? 'SEMUA TAHUN' : String(selectedYear);
    return `${mStr} ${yStr}`;
  }, [selectedMonth, selectedYear]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadExcel = () => {
    const regionLabel =
      selectedVillage === 'SEMUA'
        ? currentUser?.district
          ? `SELURUH DESA KECAMATAN ${facility.district.toUpperCase()}`
          : 'SELURUH KABUPATEN BOJONEGORO (DINAS P3AKB)'
        : `DESA ${selectedVillage.toUpperCase()} - KEC. ${facility.district.toUpperCase()}`;

    const rowsHtml = matrixData
      .map(
        (row) => `
          <tr style="text-align:center; font-family:Consolas,monospace;">
            <td style="border:1px solid #64748b; padding:5px; font-weight:bold; color:#475569;">${row.alokonKode}</td>
            <td style="border:1px solid #64748b; padding:5px; text-align:left; font-family:Arial,sans-serif; font-weight:bold; color:#1e293b;">${row.methodLabel}</td>
            <td style="border:1px solid #64748b; padding:5px;">${row.baruBukanPasca || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px;">${row.baruPascaSalin || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px;">${row.baruPascaGugur || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px; font-weight:bold; background-color:#ecfdf5; color:#064e3b;">${row.totalBaru || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px; background-color:#fffbeb; color:#78350f;">${row.gantiCara || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px; background-color:#eff6ff; color:#1e3a8a;">${row.ulangan || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px; background-color:#fff1f2; color:#9f1239;">${row.statusKomplikasi || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px; font-weight:bold; background-color:#f1f5f9; color:#0f172a; font-size:10.5pt;">${row.totalPelayanan || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px;">${row.informedConsent || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px;">${row.tindakanPemasangan || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px;">${row.tindakanCabutPasang || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px;">${row.tindakanPencabutan || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px; color:#be123c;">${row.komplikasi || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px; color:#be123c;">${row.kegagalan || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px;">${row.asuransiBpjs || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px;">${row.asuransiLainnya || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px;">${row.asuransiTidak || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px;">${row.apbn || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px;">${row.apbd || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px;">${row.mandiri || '-'}</td>
            <td style="border:1px solid #64748b; padding:5px;">${row.pelayananBergerak || '-'}</td>
          </tr>
        `
      )
      .join('');

    const excelHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="UTF-8" />
        <!--[if gte mso 9]>
        <xml>
          <x:ExcelWorkbook>
            <x:ExcelWorksheets>
              <x:ExcelWorksheet>
                <x:Name>Formulir R-I-KB</x:Name>
                <x:WorksheetOptions>
                  <x:DisplayGridlines/>
                </x:WorksheetOptions>
              </x:ExcelWorksheet>
            </x:ExcelWorksheets>
          </x:ExcelWorkbook>
        </xml>
        <![endif]-->
      </head>
      <body style="font-family:Arial,sans-serif; font-size:9.5pt; color:#0f172a;">
        <table style="border-collapse:collapse; width:100%;">
          <tr>
            <td colspan="11" style="font-family:Consolas,monospace; font-size:9.5pt; font-weight:bold; padding:2px;">
              KODE REGISTER: ${displayRegisterCode}
            </td>
            <td colspan="12" style="text-align:right; font-size:10pt; font-weight:bold; padding:2px;">
              FORMULIR R/I/KB
            </td>
          </tr>
          <tr>
            <td colspan="23" style="text-align:center; font-size:13pt; font-weight:bold; padding-top:6px;">
              REKAPITULASI PELAYANAN KONTRASEPSI BULANAN
            </td>
          </tr>
          <tr>
            <td colspan="23" style="text-align:center; font-size:11pt; font-weight:bold;">
              ${facility.name.toUpperCase()}
            </td>
          </tr>
          <tr>
            <td colspan="23" style="text-align:center; font-size:9.5pt; color:#475569;">
              ${facility.regency}, Provinsi ${facility.province}
            </td>
          </tr>
          <tr>
            <td colspan="23" style="text-align:center; font-size:9.5pt; font-weight:bold; padding-top:4px; padding-bottom:10px;">
              PERIODE LAPORAN: ${periodLabel} &bull; CAKUPAN WILAYAH: ${regionLabel}
            </td>
          </tr>
        </table>

        <table style="border-collapse:collapse; width:100%; font-size:9pt;">
          <thead>
            <tr style="background-color:#f1f5f9; text-align:center; font-weight:bold;">
              <th rowspan="2" style="border:1px solid #475569; padding:5px;">NO</th>
              <th rowspan="2" style="border:1px solid #475569; padding:5px; text-align:left;">JENIS ALOKON</th>
              <th colspan="4" style="border:1px solid #475569; padding:5px; background-color:#ecfdf5;">PESERTA KB BARU</th>
              <th rowspan="2" style="border:1px solid #475569; padding:5px; background-color:#fffbeb;">GANTI</th>
              <th rowspan="2" style="border:1px solid #475569; padding:5px; background-color:#eff6ff;">ULANGAN</th>
              <th rowspan="2" style="border:1px solid #475569; padding:5px; background-color:#fff1f2;">KOMP. BERAT /<br/>KEGAGALAN /<br/>PENCABUTAN</th>
              <th rowspan="2" style="border:1px solid #475569; padding:5px; background-color:#e2e8f0; font-weight:bold;">TOTAL<br/>PELAYANAN</th>
              <th rowspan="2" style="border:1px solid #475569; padding:5px; background-color:#f8fafc;">INFORMED<br/>CONSENT</th>
              <th colspan="3" style="border:1px solid #475569; padding:5px; background-color:#eef2ff;">JENIS TINDAKAN</th>
              <th colspan="2" style="border:1px solid #475569; padding:5px; background-color:#fff1f2;">KASUS</th>
              <th colspan="3" style="border:1px solid #475569; padding:5px; background-color:#f0fdfa;">PENGGUNAAN ASURANSI</th>
              <th colspan="3" style="border:1px solid #475569; padding:5px; background-color:#faf5ff;">SUMBER ALOKON</th>
              <th rowspan="2" style="border:1px solid #475569; padding:5px; background-color:#f8fafc;">PELAYANAN<br/>BERGERAK</th>
            </tr>
            <tr style="background-color:#f1f5f9; text-align:center; font-weight:bold; font-size:8.5pt;">
              <th style="border:1px solid #475569; padding:4px; background-color:#ecfdf5;">Bukan Pasca</th>
              <th style="border:1px solid #475569; padding:4px; background-color:#ecfdf5;">Pasca Persalinan</th>
              <th style="border:1px solid #475569; padding:4px; background-color:#ecfdf5;">Pasca Keguguran</th>
              <th style="border:1px solid #475569; padding:4px; background-color:#d1fae5; font-weight:bold;">Jumlah Baru</th>
              <th style="border:1px solid #475569; padding:4px; background-color:#eef2ff;">Operatif / Pemasangan</th>
              <th style="border:1px solid #475569; padding:4px; background-color:#eef2ff;">Cabut &amp; Pasang</th>
              <th style="border:1px solid #475569; padding:4px; background-color:#eef2ff;">Pencabutan</th>
              <th style="border:1px solid #475569; padding:4px; background-color:#fff1f2;">Komplikasi Berat</th>
              <th style="border:1px solid #475569; padding:4px; background-color:#fff1f2;">Kegagalan</th>
              <th style="border:1px solid #475569; padding:4px; background-color:#f0fdfa;">BPJS Kesehatan</th>
              <th style="border:1px solid #475569; padding:4px; background-color:#f0fdfa;">Lainnya</th>
              <th style="border:1px solid #475569; padding:4px; background-color:#f0fdfa;">Tidak</th>
              <th style="border:1px solid #475569; padding:4px; background-color:#faf5ff;">Alokon APBN</th>
              <th style="border:1px solid #475569; padding:4px; background-color:#faf5ff;">Alokon APBD</th>
              <th style="border:1px solid #475569; padding:4px; background-color:#faf5ff;">Alokon Mandiri</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            <tr style="background-color:#e2e8f0; font-weight:bold; text-align:center; font-family:Consolas,monospace;">
              <td colspan="2" style="border:1px solid #1e293b; padding:7px; text-align:right; font-family:Arial,sans-serif;">
                JUMLAH TOTAL PELAYANAN
              </td>
              <td style="border:1px solid #1e293b; padding:7px;">${totalSum.baruBukanPasca}</td>
              <td style="border:1px solid #1e293b; padding:7px;">${totalSum.baruPascaSalin}</td>
              <td style="border:1px solid #1e293b; padding:7px;">${totalSum.baruPascaGugur}</td>
              <td style="border:1px solid #1e293b; padding:7px; background-color:#a7f3d0; color:#022c22;">${totalSum.totalBaru}</td>
              <td style="border:1px solid #1e293b; padding:7px; background-color:#fde68a; color:#451a03;">${totalSum.gantiCara}</td>
              <td style="border:1px solid #1e293b; padding:7px; background-color:#bfdbfe; color:#172554;">${totalSum.ulangan}</td>
              <td style="border:1px solid #1e293b; padding:7px; background-color:#fecdd3; color:#881337;">${totalSum.statusKomplikasi}</td>
              <td style="border:1px solid #1e293b; padding:7px; background-color:#cbd5e1; color:#020617; font-size:11pt;">${totalSum.totalPelayanan}</td>
              <td style="border:1px solid #1e293b; padding:7px;">${totalSum.informedConsent}</td>
              <td style="border:1px solid #1e293b; padding:7px;">${totalSum.tindakanPemasangan}</td>
              <td style="border:1px solid #1e293b; padding:7px;">${totalSum.tindakanCabutPasang}</td>
              <td style="border:1px solid #1e293b; padding:7px;">${totalSum.tindakanPencabutan}</td>
              <td style="border:1px solid #1e293b; padding:7px; color:#9f1239;">${totalSum.komplikasi}</td>
              <td style="border:1px solid #1e293b; padding:7px; color:#9f1239;">${totalSum.kegagalan}</td>
              <td style="border:1px solid #1e293b; padding:7px;">${totalSum.asuransiBpjs}</td>
              <td style="border:1px solid #1e293b; padding:7px;">${totalSum.asuransiLainnya}</td>
              <td style="border:1px solid #1e293b; padding:7px;">${totalSum.asuransiTidak}</td>
              <td style="border:1px solid #1e293b; padding:7px;">${totalSum.apbn}</td>
              <td style="border:1px solid #1e293b; padding:7px;">${totalSum.apbd}</td>
              <td style="border:1px solid #1e293b; padding:7px;">${totalSum.mandiri}</td>
              <td style="border:1px solid #1e293b; padding:7px;">${totalSum.pelayananBergerak}</td>
            </tr>
          </tbody>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob(['\uFEFF', excelHtml], {
      type: 'application/vnd.ms-excel;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const monthFilePart = selectedMonth === 0 ? 'Semua_Bulan' : monthNames[selectedMonth - 1];
    const yearFilePart = selectedYear === 0 ? 'Semua_Tahun' : selectedYear;
    link.download = `Rekapitulasi_RIKB_${monthFilePart}_${yearFilePart}_${selectedVillage}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const renderMatrixTable = (compact: boolean) => (
    <table
      className={`w-full border-collapse border border-slate-400 text-slate-900 ${
        compact ? 'text-[8px] leading-tight' : 'text-[10.5px] print:text-[8.5px]'
      }`}
    >
      <thead>
        <tr className="bg-slate-100 text-center font-bold leading-tight">
          <th rowSpan={2} className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5 w-5' : 'p-1.5 w-9'}`}>
            NO
          </th>
          <th
            rowSpan={2}
            className={`border border-slate-400 text-left ${
              compact ? 'px-1 py-0.5 min-w-[92px]' : 'p-1.5 min-w-[165px]'
            }`}
          >
            JENIS ALOKON
          </th>
          <th colSpan={4} className={`border border-slate-400 bg-emerald-50 ${compact ? 'p-0.5' : 'p-1'}`}>
            PESERTA KB BARU
          </th>
          <th rowSpan={2} className={`border border-slate-400 bg-amber-50 ${compact ? 'px-0.5 py-0.5' : 'p-1 w-12'}`}>
            GANTI
          </th>
          <th rowSpan={2} className={`border border-slate-400 bg-blue-50 ${compact ? 'px-0.5 py-0.5' : 'p-1 w-12'}`}>
            ULANGAN
          </th>
          <th
            rowSpan={2}
            className={`border border-slate-400 bg-rose-50 text-rose-900 leading-tight ${
              compact ? 'px-0.5 py-0.5 text-[7px]' : 'p-1 w-20 text-[9px]'
            }`}
          >
            {compact ? (
              <>
                KOMP/
                <br />
                GAGAL/
                <br />
                CABUT
              </>
            ) : (
              <>
                KOMP. BERAT /
                <br />
                KEGAGALAN /
                <br />
                PENCABUTAN
              </>
            )}
          </th>
          <th
            rowSpan={2}
            className={`border border-slate-400 bg-slate-200 font-extrabold ${compact ? 'px-0.5 py-0.5' : 'p-1.5 w-16'}`}
          >
            TOTAL
            {!compact && <br />}
            {!compact && 'PELAYANAN'}
          </th>
          <th rowSpan={2} className={`border border-slate-400 bg-slate-50 ${compact ? 'px-0.5 py-0.5' : 'p-1 w-14'}`}>
            {compact ? 'IC' : (
              <>
                INFORMED
                <br />
                CONSENT
              </>
            )}
          </th>
          <th colSpan={3} className={`border border-slate-400 bg-indigo-50 ${compact ? 'p-0.5' : 'p-1'}`}>
            JENIS TINDAKAN
          </th>
          <th colSpan={2} className={`border border-slate-400 bg-rose-50 ${compact ? 'p-0.5' : 'p-1'}`}>
            KASUS
          </th>
          <th colSpan={3} className={`border border-slate-400 bg-teal-50 ${compact ? 'p-0.5' : 'p-1'}`}>
            ASURANSI
          </th>
          <th colSpan={3} className={`border border-slate-400 bg-purple-50 ${compact ? 'p-0.5' : 'p-1'}`}>
            SUMBER ALOKON
          </th>
          <th rowSpan={2} className={`border border-slate-400 bg-slate-50 ${compact ? 'px-0.5 py-0.5' : 'p-1 w-14'}`}>
            {compact ? 'BERGERAK' : (
              <>
                PELAYANAN
                <br />
                BERGERAK
              </>
            )}
          </th>
        </tr>
        <tr
          className={`bg-slate-100 text-center font-semibold leading-tight ${
            compact ? 'text-[7.5px]' : 'text-[10px] print:text-[8px]'
          }`}
        >
          <th className={`border border-slate-400 bg-emerald-50 ${compact ? 'px-0.5 py-0.5' : 'p-1 w-12'}`}>
            {compact ? 'Bkn' : 'Bukan Pasca'}
          </th>
          <th className={`border border-slate-400 bg-emerald-50 ${compact ? 'px-0.5 py-0.5' : 'p-1 w-12'}`}>
            {compact ? 'Salin' : 'Pasca Persalinan'}
          </th>
          <th className={`border border-slate-400 bg-emerald-50 ${compact ? 'px-0.5 py-0.5' : 'p-1 w-12'}`}>
            {compact ? 'Gugur' : 'Pasca Keguguran'}
          </th>
          <th className={`border border-slate-400 font-bold bg-emerald-100 ${compact ? 'px-0.5 py-0.5' : 'p-1 w-12'}`}>
            {compact ? 'Jml' : 'Jumlah Baru'}
          </th>
          <th className={`border border-slate-400 bg-indigo-50 ${compact ? 'px-0.5 py-0.5' : 'p-1 w-14'}`}>
            {compact ? 'Pasang' : 'Operatif / Pemasangan'}
          </th>
          <th className={`border border-slate-400 bg-indigo-50 ${compact ? 'px-0.5 py-0.5' : 'p-1 w-12'}`}>
            {compact ? 'C&P' : 'Cabut & Pasang'}
          </th>
          <th className={`border border-slate-400 bg-indigo-50 ${compact ? 'px-0.5 py-0.5' : 'p-1 w-12'}`}>
            {compact ? 'Cabut' : 'Pencabutan'}
          </th>
          <th className={`border border-slate-400 bg-rose-50 ${compact ? 'px-0.5 py-0.5' : 'p-1 w-12'}`}>
            {compact ? 'Komp' : 'Komplikasi Berat'}
          </th>
          <th className={`border border-slate-400 bg-rose-50 ${compact ? 'px-0.5 py-0.5' : 'p-1 w-12'}`}>
            {compact ? 'Gagal' : 'Kegagalan'}
          </th>
          <th className={`border border-slate-400 bg-teal-50 ${compact ? 'px-0.5 py-0.5' : 'p-1 w-12'}`}>
            {compact ? 'BPJS' : 'BPJS Kesehatan'}
          </th>
          <th className={`border border-slate-400 bg-teal-50 ${compact ? 'px-0.5 py-0.5' : 'p-1 w-12'}`}>
            Lainnya
          </th>
          <th className={`border border-slate-400 bg-teal-50 ${compact ? 'px-0.5 py-0.5' : 'p-1 w-11'}`}>
            Tidak
          </th>
          <th className={`border border-slate-400 bg-purple-50 ${compact ? 'px-0.5 py-0.5' : 'p-1 w-12'}`}>
            {compact ? 'APBN' : 'Alokon APBN'}
          </th>
          <th className={`border border-slate-400 bg-purple-50 ${compact ? 'px-0.5 py-0.5' : 'p-1 w-12'}`}>
            {compact ? 'APBD' : 'Alokon APBD'}
          </th>
          <th className={`border border-slate-400 bg-purple-50 ${compact ? 'px-0.5 py-0.5' : 'p-1 w-12'}`}>
            {compact ? 'Mandiri' : 'Alokon Mandiri'}
          </th>
        </tr>
      </thead>
      <tbody>
        {matrixData.map((row) => (
          <tr key={row.alokonKode} className="hover:bg-slate-50 text-center font-mono tabular-nums">
            <td className={`border border-slate-400 font-semibold text-slate-600 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>
              {row.alokonKode}
            </td>
            <td
              className={`border border-slate-400 text-left font-sans font-medium text-slate-800 ${
                compact ? 'px-1 py-0.5 whitespace-nowrap' : 'p-1.5'
              }`}
            >
              {row.methodLabel}
            </td>
            <td className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{row.baruBukanPasca || '-'}</td>
            <td className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{row.baruPascaSalin || '-'}</td>
            <td className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{row.baruPascaGugur || '-'}</td>
            <td className={`border border-slate-400 font-bold bg-emerald-50/50 text-emerald-900 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>
              {row.totalBaru || '-'}
            </td>
            <td className={`border border-slate-400 bg-amber-50/40 text-amber-900 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>
              {row.gantiCara || '-'}
            </td>
            <td className={`border border-slate-400 bg-blue-50/40 text-blue-900 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>
              {row.ulangan || '-'}
            </td>
            <td className={`border border-slate-400 bg-rose-50/40 text-rose-800 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>
              {row.statusKomplikasi || '-'}
            </td>
            <td className={`border border-slate-400 font-bold bg-slate-100 text-slate-900 ${compact ? 'px-0.5 py-0.5' : 'p-1.5 text-xs'}`}>
              {row.totalPelayanan || '-'}
            </td>
            <td className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{row.informedConsent || '-'}</td>
            <td className={`border border-slate-400 bg-indigo-50/30 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{row.tindakanPemasangan || '-'}</td>
            <td className={`border border-slate-400 bg-indigo-50/30 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{row.tindakanCabutPasang || '-'}</td>
            <td className={`border border-slate-400 bg-indigo-50/30 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{row.tindakanPencabutan || '-'}</td>
            <td className={`border border-slate-400 text-rose-700 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{row.komplikasi || '-'}</td>
            <td className={`border border-slate-400 text-rose-700 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{row.kegagalan || '-'}</td>
            <td className={`border border-slate-400 bg-teal-50/30 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{row.asuransiBpjs || '-'}</td>
            <td className={`border border-slate-400 bg-teal-50/30 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{row.asuransiLainnya || '-'}</td>
            <td className={`border border-slate-400 bg-teal-50/30 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{row.asuransiTidak || '-'}</td>
            <td className={`border border-slate-400 bg-purple-50/30 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{row.apbn || '-'}</td>
            <td className={`border border-slate-400 bg-purple-50/30 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{row.apbd || '-'}</td>
            <td className={`border border-slate-400 bg-purple-50/30 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{row.mandiri || '-'}</td>
            <td className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{row.pelayananBergerak || '-'}</td>
          </tr>
        ))}

        {/* TOTAL ROW */}
        <tr className="bg-slate-200 font-extrabold text-center font-mono tabular-nums border-t-2 border-slate-800">
          <td colSpan={2} className={`border border-slate-400 text-right font-sans uppercase ${compact ? 'px-1 py-0.5' : 'p-2'}`}>
            JUMLAH TOTAL
          </td>
          <td className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{totalSum.baruBukanPasca}</td>
          <td className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{totalSum.baruPascaSalin}</td>
          <td className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{totalSum.baruPascaGugur}</td>
          <td className={`border border-slate-400 bg-emerald-200/70 text-emerald-950 font-black ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>
            {totalSum.totalBaru}
          </td>
          <td className={`border border-slate-400 bg-amber-200/70 text-amber-950 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{totalSum.gantiCara}</td>
          <td className={`border border-slate-400 bg-blue-200/70 text-blue-950 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{totalSum.ulangan}</td>
          <td className={`border border-slate-400 bg-rose-200/70 text-rose-950 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{totalSum.statusKomplikasi}</td>
          <td className={`border border-slate-400 bg-slate-300 text-slate-950 font-black ${compact ? 'px-0.5 py-0.5' : 'p-1.5 text-sm'}`}>
            {totalSum.totalPelayanan}
          </td>
          <td className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{totalSum.informedConsent}</td>
          <td className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{totalSum.tindakanPemasangan}</td>
          <td className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{totalSum.tindakanCabutPasang}</td>
          <td className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{totalSum.tindakanPencabutan}</td>
          <td className={`border border-slate-400 text-rose-800 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{totalSum.komplikasi}</td>
          <td className={`border border-slate-400 text-rose-800 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{totalSum.kegagalan}</td>
          <td className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{totalSum.asuransiBpjs}</td>
          <td className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{totalSum.asuransiLainnya}</td>
          <td className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{totalSum.asuransiTidak}</td>
          <td className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{totalSum.apbn}</td>
          <td className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{totalSum.apbd}</td>
          <td className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{totalSum.mandiri}</td>
          <td className={`border border-slate-400 ${compact ? 'px-0.5 py-0.5' : 'p-1.5'}`}>{totalSum.pelayananBergerak}</td>
        </tr>
      </tbody>
    </table>
  );

  const renderMiniTables = (compact: boolean) => (
    <div className={`grid ${compact ? 'grid-cols-5 gap-1.5' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3'}`}>
      {/* Mini Tabel 1: Status Peserta KB */}
      <table className={`w-full border-collapse border border-slate-300 bg-white ${compact ? 'text-[8.5px]' : 'text-[11px]'}`}>
        <thead>
          <tr className="bg-emerald-50 text-emerald-950 font-bold">
            <th colSpan={2} className="border border-slate-300 px-1.5 py-1 text-left">
              Status Peserta KB
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">Baru (Bukan Pasca)</td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono font-bold">{totalSum.baruBukanPasca}</td>
          </tr>
          <tr>
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">Baru Pasca Persalinan</td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono font-bold">{totalSum.baruPascaSalin}</td>
          </tr>
          <tr>
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">Baru Pasca Keguguran</td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono font-bold">{totalSum.baruPascaGugur}</td>
          </tr>
          <tr>
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">Ganti</td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono font-bold">{totalSum.gantiCara}</td>
          </tr>
          <tr>
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">Ulangan</td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono font-bold">{totalSum.ulangan}</td>
          </tr>
          <tr>
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">
              Komplikasi Berat / Kegagalan / Pencabutan
            </td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono font-bold text-rose-700">{totalSum.statusKomplikasi}</td>
          </tr>
          <tr className="bg-slate-100 font-bold">
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-900">Total Pelayanan</td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono text-slate-950">{totalSum.totalPelayanan}</td>
          </tr>
        </tbody>
      </table>

      {/* Mini Tabel 2: Jenis Tindakan */}
      <table className={`w-full border-collapse border border-slate-300 bg-white self-start ${compact ? 'text-[8.5px]' : 'text-[11px]'}`}>
        <thead>
          <tr className="bg-indigo-50 text-indigo-950 font-bold">
            <th colSpan={2} className="border border-slate-300 px-1.5 py-1 text-left">
              Jenis Tindakan
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">Operatif / Pemasangan</td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono font-bold">{totalSum.tindakanPemasangan}</td>
          </tr>
          <tr>
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">Cabut &amp; Pasang</td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono font-bold">{totalSum.tindakanCabutPasang}</td>
          </tr>
          <tr>
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">Pencabutan</td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono font-bold">{totalSum.tindakanPencabutan}</td>
          </tr>
        </tbody>
      </table>

      {/* Mini Tabel 3: Kondisi & Kasus */}
      <table className={`w-full border-collapse border border-slate-300 bg-white self-start ${compact ? 'text-[8.5px]' : 'text-[11px]'}`}>
        <thead>
          <tr className="bg-rose-50 text-rose-950 font-bold">
            <th colSpan={2} className="border border-slate-300 px-1.5 py-1 text-left">
              Kasus &amp; Kondisi
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">Informed Consent</td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono font-bold">{totalSum.informedConsent}</td>
          </tr>
          <tr>
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">Komplikasi Berat</td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono font-bold text-rose-700">{totalSum.komplikasi}</td>
          </tr>
          <tr>
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">Kegagalan</td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono font-bold text-rose-700">{totalSum.kegagalan}</td>
          </tr>
          <tr>
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">Pelayanan Bergerak</td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono font-bold">{totalSum.pelayananBergerak}</td>
          </tr>
        </tbody>
      </table>

      {/* Mini Tabel 4: Penggunaan Asuransi */}
      <table className={`w-full border-collapse border border-slate-300 bg-white self-start ${compact ? 'text-[8.5px]' : 'text-[11px]'}`}>
        <thead>
          <tr className="bg-teal-50 text-teal-950 font-bold">
            <th colSpan={2} className="border border-slate-300 px-1.5 py-1 text-left">
              Penggunaan Asuransi
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">BPJS Kesehatan</td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono font-bold">{totalSum.asuransiBpjs}</td>
          </tr>
          <tr>
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">Lainnya</td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono font-bold">{totalSum.asuransiLainnya}</td>
          </tr>
          <tr>
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">Tidak</td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono font-bold">{totalSum.asuransiTidak}</td>
          </tr>
        </tbody>
      </table>

      {/* Mini Tabel 5: Sumber Alokon */}
      <table className={`w-full border-collapse border border-slate-300 bg-white self-start ${compact ? 'text-[8.5px]' : 'text-[11px]'}`}>
        <thead>
          <tr className="bg-purple-50 text-purple-950 font-bold">
            <th colSpan={2} className="border border-slate-300 px-1.5 py-1 text-left">
              Sumber Alokon
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">Alokon APBN</td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono font-bold">{totalSum.apbn}</td>
          </tr>
          <tr>
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">Alokon APBD</td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono font-bold">{totalSum.apbd}</td>
          </tr>
          <tr>
            <td className="border border-slate-300 px-1.5 py-0.5 text-slate-600">Alokon Mandiri</td>
            <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono font-bold">{totalSum.mandiri}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-2.5 sm:space-y-5">
      {/* Control & Filter Bar (hidden when printing) */}
      <div className="bg-white p-3 sm:p-5 rounded-xl border border-slate-200 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-2.5 sm:gap-4 print:hidden">
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center space-x-1.5">
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Rekapitulasi Pelayanan (Format R/I/KB)</span>
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 w-full lg:w-auto">
          {/* Search input */}
          <div className="col-span-2 sm:col-span-1 relative sm:min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari nama, NIK, desa, alokon..."
              className="w-full text-[11px] sm:text-xs pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-500 text-slate-800"
            />
          </div>

          {/* Month & Year selector */}
          <div className="col-span-2 sm:col-span-1 flex items-center space-x-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
            <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="text-[11px] sm:text-xs font-semibold bg-transparent border-none focus:outline-none text-slate-800 cursor-pointer flex-1 min-w-0"
            >
              <option value={0}>Semua Bulan</option>
              {monthNames.map((name, idx) => (
                <option key={idx + 1} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="text-[11px] sm:text-xs font-semibold bg-transparent border-none focus:outline-none text-slate-800 ml-1 cursor-pointer"
            >
              <option value={0}>Semua Tahun</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          {/* District selector for Admin Induk */}
          {isAdminInduk && (
            <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 min-w-0">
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

          {/* Village selector */}
          <div className={`flex items-center space-x-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 min-w-0 ${!isAdminInduk ? 'col-span-2 sm:col-span-1' : ''}`}>
            <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <select
              value={selectedVillage}
              onChange={(e) => setSelectedVillage(e.target.value)}
              disabled={isUserDesa}
              className="text-[11px] sm:text-xs font-semibold bg-transparent border-none focus:outline-none text-slate-800 disabled:opacity-80 cursor-pointer min-w-0 w-full"
            >
              {!isUserDesa && (
                <option value="SEMUA">
                  {currentUser?.district
                    ? `Semua Desa (Kec. ${facility.district})`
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

          {/* Action buttons */}
          <button
            onClick={handleDownloadExcel}
            className="inline-flex items-center justify-center space-x-1.5 px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 rounded-lg transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Excel</span>
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center justify-center space-x-1.5 px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak</span>
          </button>
        </div>
      </div>

      {/* MOBILE SUMMARY CARD (TABEL DISEMBUNYIKAN DI HP) */}
      <div className="md:hidden bg-white rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-2.5 print:hidden">
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-900 truncate">
            Tabel Laporan R/I/KB ({periodLabel})
          </p>
          <p className="text-[11px] text-slate-500 font-mono tabular-nums truncate">
            Total {totalSum.totalPelayanan} · Baru {totalSum.totalBaru} · Ganti {totalSum.gantiCara} · Ulangan {totalSum.ulangan}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowMobileLandscapeTable(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Tampilkan</span>
        </button>
      </div>

      {/* PRINTABLE OFFICIAL R/I/KB SHEET (TAMPIL DI DESKTOP/TABLET & PRINT, DISEMBUNYIKAN DI HP) */}
      <div className="hidden md:block print:block bg-white p-5 sm:p-7 rounded-xl border border-slate-200 print:p-0 print:border-none print:shadow-none font-sans">
        {/* Official Header */}
        <div className="border-b-2 border-slate-800 pb-4 mb-4 text-center">
          <div className="flex items-center justify-between mb-2">
            <div className="text-left text-[11px] font-mono font-semibold text-slate-600">
              <div>KODE REGISTER: <b className="text-slate-900">{displayRegisterCode}</b></div>
            </div>
            <div className="px-2.5 py-1 border border-slate-800 rounded font-bold text-xs bg-slate-50 text-slate-900">
              FORMULIR R/I/KB
            </div>
          </div>

          <h1 className="text-base sm:text-lg font-extrabold uppercase text-slate-900 tracking-wide">
            REKAPITULASI PELAYANAN KONTRASEPSI BULANAN
          </h1>
          <h2 className="text-xs sm:text-sm font-bold uppercase text-slate-800">
            {facility.name}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {currentUser?.district ? `Kecamatan ${facility.district}, ` : ''}{facility.regency}, Provinsi {facility.province}
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-slate-800 bg-slate-50 py-1.5 px-4 rounded-lg border border-slate-200 inline-block">
            <span>PERIODE LAPORAN: <b>{periodLabel}</b></span>
            <span>•</span>
            <span>
              CAKUPAN WILAYAH:{' '}
              <b>
                {selectedVillage === 'SEMUA'
                  ? currentUser?.district
                    ? `SELURUH DESA KECAMATAN ${facility.district.toUpperCase()}`
                    : 'SELURUH KABUPATEN BOJONEGORO (DINAS P3AKB)'
                  : `DESA ${selectedVillage.toUpperCase()} - KEC. ${facility.district.toUpperCase()}`}
              </b>
            </span>
          </div>
        </div>

        {/* R/I/KB Matrix Table (Compact & Legible, Aligned with Entry Form Options) */}
        <div className="overflow-x-auto">{renderMatrixTable(false)}</div>

        {/* Tabel Kecil-Kecil Rekapan Ringkas (Mudah Dibaca & Sesuai Tabel Utama) */}
        <div className="mt-5 pt-4 border-t border-slate-200 print:hidden">
          {renderMiniTables(false)}
        </div>
      </div>

      {/* OVERLAY LANDSCAPE PENUH LAYAR SAAT TABEL R/I/KB DITAMPILKAN DI HP */}
      <MobileLandscapeModal
        isOpen={showMobileLandscapeTable}
        onClose={() => setShowMobileLandscapeTable(false)}
        title={`Laporan R/I/KB · ${periodLabel}`}
        subtitle={`Total ${totalSum.totalPelayanan}`}
        headerExtra={
          <button
            type="button"
            onClick={handleDownloadExcel}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3 h-3" />
            <span>Excel</span>
          </button>
        }
      >
        <div className="space-y-2.5">
          <div className="overflow-x-auto">{renderMatrixTable(true)}</div>
          {renderMiniTables(true)}
        </div>
      </MobileLandscapeModal>
    </div>
  );
};
