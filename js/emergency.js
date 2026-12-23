/**
 * K Smart Fleet Hub — Emergency Directory & Practical Action Guides
 * Includes:
 *  - Step-by-step Practical Emergency Guides (EV & 4WD Diesel)
 *  - Dedicated Manual EV Charge Release Guide (CHANGAN NEVO Q05 ULTRA)
 *  - One-Tap Speed Dial Directory (>= 48px touch targets)
 */

window.SmartFleetEmergency = (() => {
  'use strict';

  const SPEED_DIAL_DIRECTORY = [
    {
      id: 'sd-highway',
      name: 'ตำรวจทางหลวง (24 ชม.)',
      sub: 'แจ้งเหตุ ทล.4 / ทล.41 สายใต้',
      phone: '1193',
      category: 'emergency',
      icon: '🚔'
    },
    {
      id: 'sd-ems',
      name: 'สถาบันการแพทย์ฉุกเฉิน',
      sub: 'อุบัติเหตุ-เจ็บป่วยฉุกเฉินทั่วไทย',
      phone: '1669',
      category: 'emergency',
      icon: '🚑'
    },
    {
      id: 'sd-changan',
      name: 'CHANGAN Roadside 24 ชม.',
      sub: 'รถสไลด์ / ปลดล็อกหัวชาร์จ เจ้าสีหมอก',
      phone: '02-078-6666',
      category: 'ev',
      icon: '⚡'
    },
    {
      id: 'sd-mitsu',
      name: 'Mitsubishi Roadside 24 ชม.',
      sub: 'ศูนย์ช่วยเหลือฉุกเฉิน เจ้านิล Triton',
      phone: '02-079-9500',
      category: 'diesel',
      icon: '🛻'
    },
    {
      id: 'sd-pluz',
      name: 'PTT EV Station PluZ',
      sub: 'สั่งรีเซ็ตตู้ชาร์จ DC ปตท. ระยะไกล',
      phone: '1365',
      category: 'ev',
      icon: '🔌'
    },
    {
      id: 'sd-volta',
      name: 'PEA VOLTA Call Center',
      sub: 'ช่วยเหลือตู้ชาร์จการไฟฟ้าฯ 24 ชม.',
      phone: '1129',
      category: 'ev',
      icon: '🔋'
    },
    {
      id: 'sd-js100',
      name: 'จส.100 จราจร & ประสานเหตุ',
      sub: 'ขอความช่วยเหลือบนถนนสายหลัก',
      phone: '1137',
      category: 'emergency',
      icon: '📻'
    },
    {
      id: 'sd-police',
      name: 'เหตุด่วนเหตุร้าย',
      sub: 'ตำรวจพื้นที่ชุมพร / ทั่วประเทศ',
      phone: '191',
      category: 'emergency',
      icon: '🚨'
    }
  ];

  const PLAYBOOKS = [
    {
      id: 'ev-charge-release',
      badge: 'EV สำคัญมาก',
      vehicleScope: 'EV',
      title: 'คู่มือปลดล็อกหัวชาร์จ EV ฉุกเฉิน (Manual Charge Release)',
      subtitle: 'เมื่อหัวชาร์จ CCS2 / Type 2 ค้าง ถอดไม่ออกที่ตู้ DC/AC',
      accent: 'emerald',
      steps: [
        {
          num: '1',
          head: 'หยุดการชาร์จและรีเซ็ตล็อกด้วยระบบไฟฟ้าก่อน',
          detail:
            'กดหยุดชาร์จที่แอปหรือหน้าจอตู้ชาร์จ (หรือกดปุ่ม Emergency Stop สีแดงที่ตู้กรณีค้าง) จากนั้นกดปุ่ม "ปลดล็อกประตู" บนรีโมตซ้ำ 2 ครั้งติดต่อกัน แล้วลองดึงหัวชาร์จภายใน 15 วินาที'
        },
        {
          num: '2',
          head: 'ดึงสายปลดล็อกฉุกเฉิน (Manual Pull-Cord) ด้านท้ายรถ',
          detail:
            'เปิดฝาท้ายรถ เจ้าสีหมอก (Nevo Q05 Ultra) มองหาช่องฝาปิดเซอร์วิสเล็กๆ ด้านผนังข้างเดียวกับช่องชาร์จ เปิดฝาออกแล้วค่อยๆ ดึง "ห่วง/สายสลิงปลดล็อกสีแดงหรือดำ" ออกตรงๆ เบาๆ จะได้ยินเสียงคลิกปลดสลักล็อกหัวชาร์จ'
        },
        {
          num: '3',
          head: 'ถอดหัวชาร์จตรงๆ และแจ้งศูนย์ตู้ชาร์จ',
          detail:
            'ห้ามโยกงัดหัวชาร์จแรงเกินไป หากดึงสายสลิงแล้วยังติดแน่น ให้โทรหา Call Center ตู้ชาร์จ (ปตท. 1365 / PEA 1129) เพื่อสั่งรีบูตตู้ระยะไกล หรือโทร CHANGAN 02-078-6666'
        }
      ]
    },
    {
      id: 'ev-12v-dead',
      badge: 'EV ความปลอดภัยไฟฟ้าแรงสูง',
      vehicleScope: 'EV',
      title: 'แบตเตอรี่ 12V หมด / รถ EV เปิดระบบไม่ติด',
      subtitle: 'ปลดล็อกเข้าห้องโดยสารและจั๊มป์แบต 12V อย่างปลอดภัย',
      accent: 'sky',
      steps: [
        {
          num: '1',
          head: 'ไขเปิดประตูด้วยดอกกุญแจสำรองในรีโมต',
          detail:
            'เลื่อนสลักหลังรีโมตดึงดอกกุญแจเหล็กออกมา ไขรูกุญแจที่มือจับประตูฝั่งคนขับ จากนั้นดึงคันโยกเปิดฝากระโปรงหน้า'
        },
        {
          num: '2',
          head: 'จั๊มป์เฉพาะขั้วแบต 12V เท่านั้น — ห้ามแตะสายสีส้มเด็ดขาด',
          detail:
            'ใช้ Jump Starter แบบพกพาหรือสายพ่วงคีบขั้วบวก (+) สีแดงก่อน ตามด้วยขั้วลบ (-) ที่จุดกราวด์ตัวถัง ห้ามยุ่งกับสายไฟสีส้ม (High Voltage 400V) โดยเด็ดขาด'
        },
        {
          num: '3',
          head: 'เปิดโหมด Ready เพื่อชาร์จกลับเข้า 12V',
          detail:
            'เมื่อหน้าจอติด ให้เหยียบเบรกเข้าสถานะ READY ค้างไว้ 15–20 นาทีเพื่อให้ระบบ DC-DC แปลงไฟจากแบต LFP 51.9 kWh มาชาร์จเลี้ยงแบต 12V และบันทึกค่าโวลต์ในแท็บสมุดประจำรถ'
        }
      ]
    },
    {
      id: 'triton-overheat-4wd',
      badge: 'เจ้านิล 4WD (21 ปี)',
      vehicleScope: 'DIESEL',
      title: 'เจ้านิล ความร้อนขึ้น / ลุยทางลื่นติดหล่ม 4L',
      subtitle: 'แผนรับมือเฉพาะ Mitsubishi Triton 2.5 4D 4WD',
      accent: 'amber',
      steps: [
        {
          num: '1',
          head: 'เข็มความร้อนขึ้นเกินครึ่ง — จอดทันที ห้ามเปิดฝาหม้อน้ำ',
          detail:
            'ชิดไหล่ทางที่ปลอดภัย ปิดแอร์ เปิดฝากระโปรงระบายความร้อน ห้ามดับเครื่องทันทีหากพัดลมยังหมุนและหม้อน้ำไม่แห้ง (ปล่อยเดินเบา 1–2 นาที) และห้ามเปิดฝาหม้อน้ำขณะร้อนเด็ดขาด!'
        },
        {
          num: '2',
          head: 'ตรวจสายพานหน้าเครื่อง ท่อยาง และหม้อพักน้ำ',
          detail:
            'รอเครื่องเย็นลงอย่างน้อย 30 นาทีจึงค่อยเช็กระดับน้ำหล่อเย็น ดูคราบน้ำรั่วใต้ท้องรถและตรวจสายพานปั๊มน้ำ/ไดชาร์จ หากขาดห้ามฝืนขับ ให้เรียกรถสไลด์'
        },
        {
          num: '3',
          head: 'การใช้เกียร์ 4H / 4L เมื่อติดหล่มหรือขึ้นเขาชัน',
          detail:
            'เข้า 4H ได้ขณะรถวิ่งช้าไม่เกิน 80 กม./ชม. แต่การเข้า 4L ต้อง "หยุดรถสนิทและเข้าเกียร์ว่าง (N)" เสมอ ห้ามใช้ 4H/4L วิ่งบนถนนลาดยางแห้งเพื่อป้องกันเพลาและเกียร์ทรานสเฟอร์เสียหาย'
        }
      ]
    },
    {
      id: 'highway-protocol',
      badge: 'ทุกคัน — ทางหลวงสายใต้',
      vehicleScope: 'ALL',
      title: 'แนวทางรับมืออุบัติเหตุ / ยางแตกบน ทล.4 & ทล.41',
      subtitle: 'ขั้นตอนปฏิบัติเพื่อความปลอดภัยบนทางหลวงสายใต้',
      accent: 'red',
      steps: [
        {
          num: '1',
          head: 'ตั้งสติ เปิดไฟฉุกเฉิน และวางป้ายสามเหลี่ยม 50 เมตร',
          detail:
            'นำรถชิดไหล่ทางซ้ายให้พ้นช่องจราจร สวมเสื้อสะท้อนแสง/วางป้ายสามเหลี่ยมท้ายรถห่างอย่างน้อย 50–100 เมตร พาผู้โดยสารออกมายืนนอกแนวการ์ดเรล'
        },
        {
          num: '2',
          head: 'เช็กยาง & ถ่ายภาพหลักฐานรอบทิศทาง',
          detail:
            'เจ้าสีหมอก (225/55 R18) ใช้ชุดปะยาง+ปั๊มลมไฟฟ้าฉุกเฉินขับไม่เกิน 80 กม./ชม. ส่วนเจ้านิล (245/70 R16) มียางอะไหล่ใต้กระบะ หากเป็นอุบัติเหตุถ่ายภาพตำแหน่งรถก่อนเคลื่อนย้าย'
        },
        {
          num: '3',
          head: 'กดโทรด่วนพร้อมแจ้งพิกัด GPS ปัจจุบัน',
          detail:
            'กดปุ่ม "คัดลอกพิกัด GPS ปัจจุบัน" ด้านบนแล้วโทร 1193 (ตำรวจทางหลวง) หรือ 1669 (กู้ชีพ) พร้อมแจ้งบริษัทประกันภัยตามข้อมูลในเก๊ะหน้ารถดิจิทัล'
        }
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
      case 'red':
      default:
        return 'border-red-400/40 bg-red-500/10 text-red-300';
    }
  }

  function renderPlaybooksHtml(vehicleType = 'EV') {
    // Prioritize playbooks matching the active vehicle first
    const sorted = PLAYBOOKS.slice().sort((a, b) => {
      const aMatch = a.vehicleScope === vehicleType ? 0 : a.vehicleScope === 'ALL' ? 1 : 2;
      const bMatch = b.vehicleScope === vehicleType ? 0 : b.vehicleScope === 'ALL' ? 1 : 2;
      return aMatch - bMatch;
    });

    return sorted
      .map(
        (pb, idx) => `
      <details class="cockpit-subcard overflow-hidden" ${idx === 0 ? 'open' : ''}>
        <summary class="flex items-center justify-between gap-3 p-4 cursor-pointer list-none min-h-[56px]">
          <div class="min-w-0">
            <span class="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border mb-1.5 ${getAccentClasses(pb.accent)}">
              ${pb.badge}
            </span>
            <h4 class="font-bold text-sm text-slate-100 leading-snug">${pb.title}</h4>
            <p class="text-xs text-slate-400 mt-0.5">${pb.subtitle}</p>
          </div>
          <span class="text-slate-400 text-lg shrink-0">▾</span>
        </summary>
        <div class="px-4 pb-4 space-y-3 border-t border-white/10 pt-3">
          ${pb.steps
            .map(
              (st) => `
            <div class="flex items-start gap-3">
              <div class="w-7 h-7 rounded-full flex items-center justify-center font-extrabold text-xs shrink-0 ${getAccentClasses(pb.accent)}">
                ${st.num}
              </div>
              <div class="text-xs leading-relaxed">
                <div class="font-bold text-slate-100">${st.head}</div>
                <p class="text-slate-300 mt-0.5">${st.detail}</p>
              </div>
            </div>
          `
            )
            .join('')}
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
          name: `ช่วยเหลือฉุกเฉิน (${activeVehicle.name})`,
          sub: activeVehicle.glovebox.serviceCenter || 'เบอร์จากเก๊ะหน้ารถดิจิทัล',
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
        sub: c.note || 'เบอร์ด่วนส่วนตัว',
        phone: c.phone,
        category: 'custom',
        icon: '📞'
      });
    });

    return `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        ${list
          .map(
            (item) => `
          <a href="tel:${encodeURIComponent(item.phone)}"
             class="touch-btn cockpit-subcard flex items-center justify-between gap-3 px-3.5 py-2.5 hover:border-emerald-400/50 transition no-underline">
            <div class="flex items-center gap-3 min-w-0">
              <span class="text-xl shrink-0">${item.icon}</span>
              <div class="min-w-0">
                <div class="font-bold text-sm text-slate-100 truncate">${item.name}</div>
                <div class="text-[11px] text-slate-400 truncate">${item.sub}</div>
              </div>
            </div>
            <span class="mono-nums text-xs font-bold px-2.5 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 shrink-0">
              ${item.phone}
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
      if (onStatus) onStatus('อุปกรณ์ไม่รองรับการดึงพิกัด GPS', 'error');
      return;
    }
    if (onStatus) onStatus('กำลังดึงพิกัด GPS ปัจจุบัน...', 'info');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        const text = `พิกัดฉุกเฉิน K Smart Fleet: ${lat}, ${lng} https://maps.google.com/?q=${lat},${lng}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard
            .writeText(text)
            .then(() => {
              if (onStatus) onStatus(`คัดลอกพิกัดแล้ว: ${lat}, ${lng}`, 'success');
            })
            .catch(() => {
              if (onStatus) onStatus(`พิกัดปัจจุบัน: ${lat}, ${lng}`, 'success');
            });
        } else {
          if (onStatus) onStatus(`พิกัดปัจจุบัน: ${lat}, ${lng}`, 'success');
        }
      },
      () => {
        if (onStatus) onStatus('ไม่สามารถดึง GPS ได้ กรุณาเปิดสิทธิ์ตำแหน่ง (Location)', 'error');
      },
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
