/**
 * K Smart Fleet Hub — Glanceable Emergency Directory & Action Playbooks (v2.0.1)
 * Concise 1-line action steps & large one-tap 📞 โทร buttons. 100% Offline-First.
 */

window.SmartFleetEmergency = (() => {
  'use strict';

  const SPEED_DIAL_DIRECTORY = [
    { id: 'sd-highway', name: 'ตำรวจทางหลวง', sub: '24 ชม.', phone: '1193', category: 'emergency', icon: '🚔' },
    { id: 'sd-ems', name: 'กู้ชีพฉุกเฉิน', sub: 'ทั่วไทย', phone: '1669', category: 'emergency', icon: '🚑' },
    { id: 'sd-pluz', name: 'PTT PluZ', sub: 'รีเซ็ตตู้ชาร์จ', phone: '1365', category: 'ev', icon: '🔌' },
    { id: 'sd-volta', name: 'PEA VOLTA', sub: '24 ชม.', phone: '1129', category: 'ev', icon: '🔋' },
    { id: 'sd-js100', name: 'จส.100', sub: 'จราจร', phone: '1137', category: 'emergency', icon: '📻' },
    { id: 'sd-police', name: 'เหตุด่วนเหตุร้าย', sub: 'ตำรวจ', phone: '191', category: 'emergency', icon: '🚨' }
  ];

  const PLAYBOOKS = [
    {
      id: 'ev-charge-release',
      badge: '⚡ EV',
      vehicleScope: 'EV',
      title: 'ปลดล็อกหัวชาร์จค้าง',
      accent: 'emerald',
      steps: [
        '1. กดปลดล็อกรถซ้ำ 2 ครั้ง',
        '2. ดึงสายฉุกเฉินท้ายรถ',
        '3. โทรค่ายตู้ชาร์จ (1365 / 1129)'
      ]
    },
    {
      id: 'ev-12v-dead',
      badge: '🔋 12V',
      vehicleScope: 'EV',
      title: 'แบต 12V หมด / เปิดรถไม่ติด',
      accent: 'sky',
      steps: [
        '1. ใช้กุญแจเหล็กในรีโมตไขประตู',
        '2. พ่วงเฉพาะขั้ว 12V (ห้ามแตะสายส้ม)',
        '3. เข้าโหมด READY ค้าง 15 นาที'
      ]
    },
    {
      id: 'ice-overheat',
      badge: '🌡️ เครื่องยนต์',
      vehicleScope: 'DIESEL',
      title: 'ความร้อนขึ้น / ยางแตก',
      accent: 'amber',
      steps: [
        '1. ชิดซ้าย ปิดแอร์ ห้ามเปิดฝาหม้อน้ำ',
        '2. วางป้ายสามเหลี่ยมห่าง 50 ม.',
        '3. คัดลอก GPS แล้วกดโทร 1193'
      ]
    }
  ];

  function getAccentClasses(accent) {
    switch (accent) {
      case 'emerald':
        return 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300';
      case 'sky':
        return 'border-sky-400/40 bg-sky-500/10 text-sky-300';
      case 'amber':
        return 'border-amber-400/40 bg-amber-500/10 text-amber-300';
      default:
        return 'border-red-400/40 bg-red-500/10 text-red-300';
    }
  }

  function renderPlaybooksHtml(vehicleType = 'EV') {
    const sorted = PLAYBOOKS.slice().sort((a, b) => {
      const aMatch = a.vehicleScope === vehicleType ? 0 : 1;
      const bMatch = b.vehicleScope === vehicleType ? 0 : 1;
      return aMatch - bMatch;
    });

    return sorted
      .map(
        (pb, idx) => `
      <details class="cockpit-subcard overflow-hidden" ${idx === 0 ? 'open' : ''}>
        <summary class="flex items-center justify-between gap-2 px-3.5 py-3 cursor-pointer list-none min-h-[48px]">
          <div class="flex items-center gap-2 min-w-0">
            <span class="text-[11px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${getAccentClasses(pb.accent)}">${pb.badge}</span>
            <h4 class="font-bold text-sm text-slate-100 leading-snug">${pb.title}</h4>
          </div>
          <span class="text-slate-400 text-base shrink-0">▾</span>
        </summary>
        <div class="px-3.5 pb-3 space-y-1.5 border-t border-white/10 pt-2.5 text-xs font-semibold text-slate-100">
          ${pb.steps.map((line) => `<div class="leading-snug">${line}</div>`).join('')}
        </div>
      </details>
    `
      )
      .join('');
  }

  function renderSpeedDialHtml(customContacts = [], activeVehicle = null) {
    const list = [...SPEED_DIAL_DIRECTORY];

    if (activeVehicle?.glovebox?.roadsidePhone) {
      const exists = list.some((c) => c.phone === activeVehicle.glovebox.roadsidePhone);
      if (!exists) {
        list.unshift({
          id: 'sd-vehicle-roadside',
          name: `ศูนย์ ${activeVehicle.name}`,
          sub: 'ฉุกเฉิน',
          phone: activeVehicle.glovebox.roadsidePhone,
          category: 'vehicle',
          icon: '⭐'
        });
      }
    }

    (customContacts || []).forEach((c) => {
      list.unshift({
        id: c.id || `custom-${c.phone}`,
        name: c.name,
        sub: c.note || '',
        phone: c.phone,
        category: 'custom',
        icon: '📞'
      });
    });

    return `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        ${list
          .map(
            (item) => `
          <a href="tel:${encodeURIComponent(item.phone)}"
             class="touch-btn cockpit-subcard flex items-center justify-between gap-2 px-3 py-2 hover:border-emerald-400/50 transition no-underline">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="text-lg shrink-0">${item.icon}</span>
              <div class="min-w-0">
                <div class="font-bold text-sm text-slate-100 truncate">${item.name}</div>
                <div class="mono-nums text-[11px] text-slate-400">${item.phone}</div>
              </div>
            </div>
            <span class="text-xs font-extrabold px-3 py-2 rounded-xl bg-emerald-500/25 text-emerald-200 border border-emerald-400/50 shrink-0 whitespace-nowrap">
              📞 โทร
            </span>
          </a>
        `
          )
          .join('')}
      </div>
    `;
  }

  function copyGpsLocation(onStatus) {
    if (!navigator.geolocation) {
      if (onStatus) onStatus('ไม่รองรับ GPS', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        const text = `พิกัด GPS: ${lat}, ${lng} https://maps.google.com/?q=${lat},${lng}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(
            () => onStatus && onStatus(`คัดลอก GPS แล้ว: ${lat}, ${lng}`, 'success'),
            () => onStatus && onStatus(`GPS: ${lat}, ${lng}`, 'success')
          );
        } else if (onStatus) {
          onStatus(`GPS: ${lat}, ${lng}`, 'success');
        }
      },
      () => onStatus && onStatus('เปิดสิทธิ์ GPS ก่อนใช้งาน', 'error'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }

  return {
    SPEED_DIAL_DIRECTORY,
    PLAYBOOKS,
    renderPlaybooksHtml,
    renderSpeedDialHtml,
    copyGpsLocation
  };
})();
