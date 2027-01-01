/**
 * K Smart Fleet Hub — Main Application Controller
 * Offline-First PWA with Multi-Vehicle Architecture, Dynamic Dual-Theme Switching,
 * Southern Highway Radar Map (Leaflet), Quick Log Modal, Trips/CO2/TCO, and Garage.
 */

(() => {
  'use strict';

  const STORAGE_KEY = 'k_smart_fleet_state_v1';
  const Analytics = window.SmartFleetAnalytics;
  const Emergency = window.SmartFleetEmergency;
  const Stations77 = window.SmartFleetStations77 || { STATIONS: [], PROVINCE_INDEX: [] };

  // =========================================================================
  // 1. NATIONWIDE 77-PROVINCE EV CHARGING NETWORK (Loaded from js/stations77.js)
  // =========================================================================
  const RADAR_CENTER = [13.2, 100.5];
  const REGION_VIEWS = {
    all: { center: [13.2, 100.5], zoom: 6, label: 'ทั้ง 77 จังหวัด (6 ภูมิภาค)' },
    south: { center: [9.5, 99.4], zoom: 7, label: '🌴 สายใต้ (ทล.4 / ทล.41)' },
    north: { center: [17.6, 99.6], zoom: 7, label: '🏔️ สายเหนือ (ทล.1 / ทล.11)' },
    isan: { center: [16.3, 103.2], zoom: 7, label: '🌾 สายอีสาน (ทล.2 มิตรภาพ)' },
    east: { center: [13.1, 101.7], zoom: 8, label: '🌊 สายตะวันออก (ทล.3 / ทล.344)' },
    'west-central': { center: [14.0, 100.1], zoom: 8, label: '⛰️ สายตะวันตก & ภาคกลาง' }
  };

  const RADAR_POINTS = Stations77.STATIONS;
  const PROVINCE_INDEX = Stations77.PROVINCE_INDEX;
  // =========================================================================
  // 2. OWNER PRESET SEED (Kru Kai Personal Fleet — ONLY loaded via Master Admin 8855)
  //    Public default vehicles stay strictly empty ([]) until user completes onboarding.
  // =========================================================================
  const OWNER_MODE_KEY = 'k_owner_mode';
  const ONBOARDED_KEY = 'k_onboarded';
  const DEFAULT_VEHICLES = [];

  const OWNER_PRESET_SEED = {
    schemaVersion: '2.3.1',
    appTitle: 'K Smart Fleet Hub',
    owner: 'ครูไก่',
    activeVehicleId: 'nevo-q05-ultra',
    settings: {
      reimbursementRate: 4.0,
      evHomeTariff: 4.2,
      evDcAvgTariff: 7.5,
      dieselRefPrice: 32.94,
      co2FactorKgPerKm: 0.15
    },
    vehicles: [
      {
        id: 'nevo-q05-ultra',
        name: 'เจ้าสีหมอก',
        nickname: '',
        fullModel: 'CHANGAN NEVO Q05 ULTRA',
        color: 'Starlight Grey',
        plate: 'Nevo Q05',
        type: 'EV',
        theme: 'nevo',
        status: 'พร้อมออกเดินทาง',
        statusNote: 'ไฟฟ้า 100%',
        year: 2026,
        odometer: 0,
        deliveryDate: new Date().toISOString().slice(0, 10),
        warranty: { enabled: true, annualLimitKm: 50000, cycleDays: 365, cycleStartOdo: 0 },
        specs: {
          batteryKwh: 51.9,
          batteryChemistry: 'CATL LFP',
          acChargeKw: 6.6,
          dcChargeKw: 162,
          dcChargeTime: '30–80% ใน 15 นาที',
          tires: '225/55 R18',
          tirePsiFront: 36,
          tirePsiRear: 36,
          drivetrain: 'FWD Electric'
        },
        glovebox: {
          insuranceCompany: 'ประกันภัยชั้น 1',
          insurancePolicy: 'รอระบุเลขกรมธรรม์',
          insuranceExpiry: '2027-12-23',
          taxExpiry: '2027-12-23',
          roadsidePhone: '02-078-6666',
          serviceCenter: 'CHANGAN สุราษฎร์ธานี / ชุมพร'
        },
        batteryHealth: [
          {
            id: 'bh-nevo-1',
            date: new Date().toISOString().slice(0, 10),
            odometer: 0,
            soh: 100.0,
            volt12v: 12.8,
            note: 'ค่ามาตรฐานวันรับรถ'
          }
        ],
        maintenanceAlerts: [
          {
            id: 'ma-nevo-1',
            title: 'ตรวจเช็กระยะครั้งแรก 10,000 กม. / 6 เดือน',
            dueOdo: 10000,
            dueDate: '2027-06-21',
            severity: 'info',
            done: false,
            note: 'ตรวจระบบเบรก น้ำมันเกียร์รีดิวเซอร์ และอัปเดตซอฟต์แวร์ BMS'
          },
          {
            id: 'ma-nevo-2',
            title: 'สลับยางและตั้งศูนย์ 225/55 R18',
            dueOdo: 10000,
            dueDate: '2027-06-21',
            severity: 'info',
            done: false,
            note: 'แรงดันลมยางแนะนำ 36 PSI ทั้ง 4 ล้อ'
          },
          {
            id: 'ma-nevo-3',
            title: 'ตรวจสุขภาพแบตเตอรี่ 12V และกรองแอร์ PM2.5',
            dueOdo: 20000,
            dueDate: '2027-12-21',
            severity: 'info',
            done: false,
            note: 'รักษาระดับโวลต์ 12V ให้ไม่ต่ำกว่า 12.5V'
          }
        ]
      },
      {
        id: 'triton-jaonin',
        name: 'เจ้านิล',
        nickname: 'ขุนศึก 4WD',
        fullModel: 'Mitsubishi Triton 2.5 4D 4WD',
        color: 'Obsidian Black',
        plate: 'กข 8855 ชุมพร',
        type: 'DIESEL',
        theme: 'triton',
        status: 'พร้อมลุย 4WD',
        statusNote: 'คู่ใจ 21 ปีแห่งสมรภูมิ (จดทะเบียน 2549)',
        year: 2006,
        odometer: 384620,
        deliveryDate: '2006-05-15',
        warranty: { enabled: false, annualLimitKm: 0, cycleDays: 365, cycleStartOdo: 384620 },
        specs: {
          tankLiters: 75,
          fuelType: 'Diesel B7',
          drivetrain: 'Easy Select 4WD (2H / 4H / 4L)',
          tires: '245/70 R16',
          tirePsiFront: 32,
          tirePsiRear: 35,
          engine: '2.5L DI-D Hyper Common Rail Turbo'
        },
        glovebox: {
          insuranceCompany: 'ประกันภัยชั้น 2+ / พ.ร.บ.',
          insurancePolicy: 'TR-8855-CPN',
          insuranceExpiry: '2027-05-15',
          taxExpiry: '2027-05-15',
          roadsidePhone: '02-079-9500',
          serviceCenter: 'อู่ประจำชุมพร / มิตซูบิชิ ชุมพร'
        },
        batteryHealth: [
          {
            id: 'bh-triton-1',
            date: '2026-11-28',
            odometer: 384100,
            soh: null,
            volt12v: 12.6,
            note: 'เช็กไดชาร์จ 14.1V แบตน้ำกลั่นปกติ'
          }
        ],
        maintenanceAlerts: [
          {
            id: 'ma-triton-1',
            title: 'เปลี่ยนน้ำมันเครื่องดีเซล 10W-30 + กรองน้ำมันเครื่อง',
            dueOdo: 385000,
            dueDate: '2027-01-15',
            severity: 'warning',
            done: false,
            note: 'ใกล้ถึงระยะ 385,000 กม. เหลืออีก 380 กม.'
          },
          {
            id: 'ma-triton-2',
            title: 'ตรวจน้ำมันเกียร์ทรานสเฟอร์ 4WD & เฟืองท้ายหน้า-หลัง',
            dueOdo: 390000,
            dueDate: '2027-04-01',
            severity: 'info',
            done: false,
            note: 'สลับเข้า 4H วิ่งเดือนละครั้งเพื่อหล่อลื่นระบบขับเคลื่อน 4 ล้อ'
          },
          {
            id: 'ma-triton-3',
            title: 'ตรวจสายพานไทม์มิ่ง + ปั๊มน้ำ + ท่อยางหม้อน้ำ (รถ 21 ปี)',
            dueOdo: 400000,
            dueDate: '2027-06-30',
            severity: 'warning',
            done: false,
            note: 'รอบใหญ่ทุก 100,000 กม. เฝ้าระวังความร้อนขึ้นเขา'
          }
        ]
      }
    ],
    logs: [
      {
        id: 'log-triton-1',
        vehicleId: 'triton-jaonin',
        date: '2026-11-12T08:15:00',
        odometer: 383420,
        mode: 'FUEL',
        fuelType: 'Diesel B7',
        energy: 58.2,
        unitPrice: 32.94,
        cost: 1917.11,
        isFull: true,
        isMissed: false,
        station: 'ปตท. ท่าแซะ ชุมพร',
        lat: 10.6652,
        lng: 99.1721,
        tripId: null,
        note: 'เติมเต็มถังรอบเริ่มต้น'
      },
      {
        id: 'log-triton-2',
        vehicleId: 'triton-jaonin',
        date: '2026-11-26T17:40:00',
        odometer: 384040,
        mode: 'FUEL',
        fuelType: 'Diesel B7',
        energy: 56.4,
        unitPrice: 32.94,
        cost: 1857.82,
        isFull: true,
        isMissed: false,
        station: 'PT สวี ชุมพร (ขาล่อง)',
        lat: 10.2354,
        lng: 99.0864,
        tripId: null,
        note: 'วิ่งตรวจงานชุมชน + ขึ้นเนิน 4H ช่วงฝนตก'
      },
      {
        id: 'log-triton-3',
        vehicleId: 'triton-jaonin',
        date: '2026-12-10T09:20:00',
        odometer: 384620,
        mode: 'FUEL',
        fuelType: 'Diesel B7',
        energy: 51.8,
        unitPrice: 32.94,
        cost: 1706.29,
        isFull: true,
        isMissed: false,
        station: 'บางจาก หลังสวน ชุมพร',
        lat: 9.9458,
        lng: 99.0785,
        tripId: null,
        note: 'วิ่งทางเรียบ ทล.41 อัตราประหยัดดีมาก'
      }
    ],
    trips: [
      {
        id: 'trip-chumphon-field',
        name: 'ภารกิจพื้นที่สูง & ลุยสวนชุมพร',
        subtitle: 'เส้นทางลูกรัง–ขึ้นเขาใช้เจ้านิล 4WD',
        vehicleId: 'triton-jaonin',
        targetKm: 1200,
        completedKm: 580,
        reimbursementRate: 4.0,
        status: 'active',
        regions: [
          { name: 'พะโต๊ะ – หลังสวน', targetKm: 600, doneKm: 340 },
          { name: 'ท่าแซะ – สวี', targetKm: 600, doneKm: 240 }
        ],
        note: 'ช่วยแบ่งเบาเลขไมล์ของ เจ้าสีหมอก ในทางขรุขระ'
      }
    ],
    day1Checklist: [
      { id: 1, cat: 'ภายนอกและสีตัวถัง', text: 'ตรวจสี Starlight Grey รอบคันใต้แสงธรรมชาติ ไม่มีรอยขนแมวหรือรอยบุบ', checked: false },
      { id: 2, cat: 'ภายนอกและสีตัวถัง', text: 'เช็กร่องประกบฝากระโปรง ประตู 4 บาน และฝาท้ายไฟฟ้าเสมอกัน', checked: false },
      { id: 3, cat: 'ภายนอกและสีตัวถัง', text: 'ตรวจกระจกหน้า หลังคา Panoramic/Sunroof และฟิล์มกรองแสงไม่มีฟองอากาศ', checked: false },
      { id: 4, cat: 'ภายนอกและสีตัวถัง', text: 'เช็กไฟหน้า LED ไฟเลี้ยว ไฟเบรก ไฟตัดหมอก และไฟส่องป้ายทะเบียนครบทุกดวง', checked: false },
      { id: 5, cat: 'ภายนอกและสีตัวถัง', text: 'ตรวจกระจกมองข้างพับไฟฟ้า กล้อง 360 องศา และเซนเซอร์รอบคัน', checked: false },
      { id: 6, cat: 'ภายนอกและสีตัวถัง', text: 'ตรวจใบปัดน้ำฝนหน้า-หลัง และฉีดน้ำล้างกระจกทำงานปกติ', checked: false },
      { id: 7, cat: 'ห้องโดยสารและระบบหน้าจอ', text: 'เช็กเลขไมล์วันรับรถ (ควรไม่เกิน 30–50 กม.) และบันทึกในแอป K Smart Fleet', checked: false },
      { id: 8, cat: 'ห้องโดยสารและระบบหน้าจอ', text: 'ทดสอบหน้าจอกลาง ทัชสกรีน แผนที่ ภาษาไทย และการเชื่อมต่อ Bluetooth/CarPlay', checked: false },
      { id: 9, cat: 'ห้องโดยสารและระบบหน้าจอ', text: 'ทดสอบระบบแอร์เย็นเร็ว ช่องแอร์หลัง และโหมดกรองฝุ่น PM2.5', checked: false },
      { id: 10, cat: 'ห้องโดยสารและระบบหน้าจอ', text: 'ทดสอบเบาะไฟฟ้าทุกทิศทาง เข็มขัดนิรภัย และกระจกไฟฟ้า One-Touch ทั้ง 4 บาน', checked: false },
      { id: 11, cat: 'ห้องโดยสารและระบบหน้าจอ', text: 'เช็กระบบเสียง ลำโพงทุกจุด พอร์ต USB-C แท่นชาร์จไร้สาย และไฟส่องสว่างห้องโดยสาร', checked: false },
      { id: 12, cat: 'ห้องโดยสารและระบบหน้าจอ', text: 'เช็กกลิ่นผิดปกติ คราบกาว และความเรียบร้อยของพรม/คอนโซล', checked: false },
      { id: 13, cat: 'แบตเตอรี่ ชาร์จไฟ และ V2L', text: 'ตรวจระดับแบตเตอรี่ CATL LFP 51.9 kWh วันรับรถ (ควรชาร์จไว้ 80–100%)', checked: false },
      { id: 14, cat: 'แบตเตอรี่ ชาร์จไฟ และ V2L', text: 'ทดสอบเปิด-ปิดฝาช่องชาร์จ CCS2 / Type 2 และไฟสถานะหัวชาร์จ', checked: false },
      { id: 15, cat: 'แบตเตอรี่ ชาร์จไฟ และ V2L', text: 'ทดสอบเสียบสาย Portable Charger (AC) และสายปลั๊ก V2L จ่ายไฟออกได้จริง', checked: false },
      { id: 16, cat: 'แบตเตอรี่ ชาร์จไฟ และ V2L', text: 'ให้ช่างชี้ตำแหน่งสายดึงปลดล็อกหัวชาร์จฉุกเฉิน (Manual Charge Release) ด้านท้ายรถ', checked: false },
      { id: 17, cat: 'แบตเตอรี่ ชาร์จไฟ และ V2L', text: 'เช็กโวลต์แบตเตอรี่ 12V เสริม และตำแหน่งจุดจั๊มป์แบตใต้ฝากระโปรงหน้า', checked: false },
      { id: 18, cat: 'แบตเตอรี่ ชาร์จไฟ และ V2L', text: 'ยืนยันแอป CHANGAN / Digital Key ผูกบัญชีเจ้าของรถเรียบร้อย', checked: false },
      { id: 19, cat: 'ยาง ช่วงล่าง และความปลอดภัย', text: 'ตรวจขนาดยาง 225/55 R18 ทั้ง 4 เส้น ปีผลิต (DOT) ตรงกันและไม่เก่าเกิน 1 ปี', checked: false },
      { id: 20, cat: 'ยาง ช่วงล่าง และความปลอดภัย', text: 'เช็กแรงดันลมยางผ่านหน้าจอ TPMS (ปรับให้ได้มาตรฐาน 36 PSI ไม่แข็งเกินไป)', checked: false },
      { id: 21, cat: 'ยาง ช่วงล่าง และความปลอดภัย', text: 'ตรวจแม็กซ์ทั้ง 4 ล้อ น็อตล้อครบ ไม่มีรอยครูดขอบฟุตบาท', checked: false },
      { id: 22, cat: 'ยาง ช่วงล่าง และความปลอดภัย', text: 'ทดสอบเปลี่ยนเกียร์ P-R-N-D เบรกมือไฟฟ้า Auto Hold และโหมดขับขี่', checked: false },
      { id: 23, cat: 'ยาง ช่วงล่าง และความปลอดภัย', text: 'เช็กชุดปะยางฉุกเฉิน ปั๊มลมไฟฟ้า ห่วงลากจูง และป้ายสามเหลี่ยมสะท้อนแสง', checked: false },
      { id: 24, cat: 'ยาง ช่วงล่าง และความปลอดภัย', text: 'ทดสอบสัญญาณแตร และระบบ ADAS เบื้องต้น (เตือนจุดอับสายตา / กล้องถอย)', checked: false },
      { id: 25, cat: 'เอกสาร กุญแจ และของแถม', text: 'ตรวจเลขตัวถัง (VIN) และเลขมอเตอร์ให้ตรงกับเอกสารจองและใบรับประกัน', checked: false },
      { id: 26, cat: 'เอกสาร กุญแจ และของแถม', text: 'รับกุญแจรีโมตครบ 2 ดอก (หรือ Key Card) และทดสอบล็อก-ปลดล็อกทั้งคู่', checked: false },
      { id: 27, cat: 'เอกสาร กุญแจ และของแถม', text: 'รับสมุดคู่มือผู้ใช้ สมุดรับประกัน (เงื่อนไข 50,000 กม./ปี) และเอกสารการส่งมอบ', checked: false },
      { id: 28, cat: 'เอกสาร กุญแจ และของแถม', text: 'รับกรมธรรม์ประกันภัยชั้น 1 พ.ร.บ. และคูปองติดตั้ง Wallbox Home Charger', checked: false },
      { id: 29, cat: 'เอกสาร กุญแจ และของแถม', text: 'ตรวจเอกสารจดทะเบียนและตราประทับศูนย์ถูกต้อง พร้อมเซ็นใบรับรถ', checked: false },
      { id: 30, cat: 'เอกสาร กุญแจ และของแถม', text: 'ถ่ายรูปรอบคัน + เลขไมล์ + VIN เก็บเป็นหลักฐานและสำรองข้อมูลลงแอป K Smart Fleet', checked: false }
    ],
    customContacts: []
  };

  // =========================================================================
  // 3. STATE & RUNTIME VARIABLES
  // =========================================================================
  let state = null;
  let currentTab = 'home';
  let currentGarageSubtab = 'checklist';
  let currentMapFilter = 'all';
  let currentMapOperator = 'all';
  let currentMapRegion = 'all';
  let currentProvinceFilter = '';

  // Leaflet Runtime + Tap-to-Find Radius Search + v2.0.0 Co-Pilot HUD State
  let leafletMap = null;
  let markersLayer = null;
  let userLocationMarker = null;
  let tapSearchLayer = null;
  let rangeRingLayer = null;
  let activeTapSearch = null; // { lat, lng, radiusKm, overpassStations: [] }
  let currentSearchRadiusKm = 10;

  // v2.0.0 Co-Pilot Road-Safety Radar, GPS Watch, Speed HUD & Wake Lock
  const RADAR_DISTANCE_KEY = 'k_radar_distance';
  const CUSTOM_CAMERAS_KEY = 'k_custom_cameras';
  let copilotRadarEnabled = false;
  let copilotFollowEnabled = false;
  let copilotAlertDistanceM = 500;
  let copilotRangeSocPct = 0;
  let copilotWatchId = null;
  let lastGpsFix = null; // { lat, lng, headingDeg, speedKmh, ts }
  let cameraAlertCooldowns = new Map(); // camId -> lastAlertTimestampMs
  let wakeLockSentinel = null;

  // 15-Min DC Charge Timer Runtime
  let timerTotalSec = 15 * 60;
  let timerRemainingSec = 15 * 60;
  let timerIntervalId = null;

  // =========================================================================
  // 4. OFFLINE-RESILIENT LOCALSTORAGE ENGINE (with try/catch fallbacks)
  // =========================================================================
  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('LocalStorage write warning:', err);
      showToast('พื้นที่จัดเก็บเบราว์เซอร์จำกัด — แนะนำกดส่งออกไฟล์ JSON สำรองไว้', 'warning');
    }
  }

  // v2.3.1 Hard Delete Filter for Deprecated Tour Trip (never archived or left in LocalStorage)
  function isPurgedDeprecatedTrip(trip) {
    if (!trip || typeof trip !== 'object') return false;
    const name = String(trip.name || '').trim();
    return /^CBT\s*6-Region\s*5,000\s*km\s*Tour$/i.test(name) || trip.id === 'trip-cbt-6region';
  }

  function purgeDeprecatedTripsInPlace(data) {
    if (!data || !Array.isArray(data.trips)) return false;
    const before = data.trips.length;
    data.trips = data.trips.filter((t) => !isPurgedDeprecatedTrip(t));
    if (Array.isArray(data.logs)) {
      data.logs.forEach((l) => {
        if (l && l.tripId === 'trip-cbt-6region') l.tripId = null;
      });
    }
    return data.trips.length !== before;
  }

  function sanitizeLegacyState(data) {
    if (!data || !Array.isArray(data.vehicles)) return data;
    data.appTitle = 'K Smart Fleet Hub';
    data.schemaVersion = '2.3.1';
    data.vehicles.forEach((v) => {
      if (v.id === 'nevo-q05-ultra' && v.name === 'Nevo Q05 Ultra') v.name = 'เจ้าสีหมอก';
      if (v.id === 'nevo-q05-ultra' && v.nickname) v.nickname = '';
      if (v.plate && (/0969|0906/i.test(v.plate) || v.plate === 'CHANGAN Q05')) v.plate = 'Nevo Q05';
      if (v.status === 'Day 1 Ready') v.status = 'พร้อมออกเดินทาง';
      if (v.statusNote === 'เตรียมรับรถวันแรก') v.statusNote = 'ไฟฟ้า 100%';
    });
    if (Array.isArray(data.day1Checklist)) {
      data.day1Checklist.forEach((item) => {
        if (typeof item.text === 'string') {
          item.text = item.text.replace(/0969-K/g, 'K Smart Fleet');
        }
      });
    }
    purgeDeprecatedTripsInPlace(data);
    return data;
  }

  let isFirstRunNeedsOnboarding = false;

  const OWNER_PRESET_VEHICLES = OWNER_PRESET_SEED.vehicles;

  function createEmptyCommunityState() {
    return {
      schemaVersion: '2.3.1',
      appTitle: 'K Smart Fleet Hub',
      owner: 'เจ้าของรถ',
      activeVehicleId: null,
      settings: {
        reimbursementRate: 4.0,
        evHomeTariff: 4.2,
        evDcAvgTariff: 7.5,
        dieselRefPrice: 32.94,
        co2FactorKgPerKm: 0.15
      },
      vehicles: deepClone(DEFAULT_VEHICLES),
      logs: [],
      trips: [],
      day1Checklist: deepClone(OWNER_PRESET_SEED.day1Checklist),
      customContacts: []
    };
  }

  function hasGenuineSavedUserData(parsed) {
    if (!parsed || !Array.isArray(parsed.vehicles) || parsed.vehicles.length === 0) return false;
    try {
      if (window.localStorage.getItem(OWNER_MODE_KEY) === 'true') return true;
      if (window.localStorage.getItem(ONBOARDED_KEY) === 'true') return true;
    } catch (_) {}
    if (Array.isArray(parsed.logs) && parsed.logs.length > 0) return true;
    if (Array.isArray(parsed.day1Checklist) && parsed.day1Checklist.some((c) => c && c.checked === true)) return true;
    if (Array.isArray(parsed.trips) && parsed.trips.some((t) => t && (Number(t.completedKm) || 0) > 0 && !['trip-cbt-6regions', 'trip-chumphon-daily'].includes(t.id))) {
      return true;
    }
    const isUnmodifiedLegacySeed = parsed.vehicles.every((v) => {
      if (v.id === 'nevo-q05-ultra') {
        const defaultOdo = (Number(v.odometer) || 0) === 0;
        const defaultPlate = !v.plate || v.plate === 'Nevo Q05' || v.plate === 'CHANGAN Q05' || /0969|0906/i.test(v.plate);
        return defaultOdo && defaultPlate;
      }
      if (v.id === 'triton-jaonin') {
        const defaultOdo = (Number(v.odometer) || 0) === 384620;
        const defaultPlate = v.plate === 'กข 8855 ชุมพร';
        return defaultOdo && defaultPlate;
      }
      return false;
    });
    return !isUnmodifiedLegacySeed;
  }

  async function loadInitialState() {
    const keysToCheck = [STORAGE_KEY, '0969k_smart_fleet_state_v1'];
    try {
      for (const k of keysToCheck) {
        const raw = window.localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.vehicles) && parsed.vehicles.length > 0) {
            if (hasGenuineSavedUserData(parsed)) {
              const hadDeprecatedTrip = Array.isArray(parsed.trips) && parsed.trips.some(isPurgedDeprecatedTrip);
              const needsSchemaBump = parsed.schemaVersion !== '2.3.1';
              state = sanitizeLegacyState(parsed);
              if (k !== STORAGE_KEY || hadDeprecatedTrip || needsSchemaBump) {
                saveState();
              }
              isFirstRunNeedsOnboarding = false;
              return;
            }
            // Clear unlogged legacy default seed so public peer gets clean mandatory onboarding
            window.localStorage.removeItem(k);
          }
        }
      }
    } catch (err) {
      console.warn('LocalStorage read fallback:', err);
    }

    // First-time user (no genuine profile/logs): start completely clean & require onboarding
    state = createEmptyCommunityState();
    isFirstRunNeedsOnboarding = true;
  }

  function getActiveVehicle() {
    if (!state || !Array.isArray(state.vehicles) || state.vehicles.length === 0) return null;
    return state.vehicles.find((v) => v.id === state.activeVehicleId) || state.vehicles[0];
  }

  // =========================================================================
  // 5. UI HELPERS & DYNAMIC THEME ENGINE
  // =========================================================================
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatNum(n, digits = 0) {
    if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
    return Number(n).toLocaleString('th-TH', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    });
  }

  function formatThaiDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('th-TH', {
      day: '2-digit',
      month: 'short',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const icon = type === 'error' ? '⚠️' : type === 'warning' ? '🔔' : type === 'info' ? 'ℹ️' : '✅';
    const toast = document.createElement('div');
    toast.className = 'toast-item';
    toast.innerHTML = `<span>${icon}</span><span class="flex-1">${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 3200);
  }

  function applyVehicleTheme(vehicle) {
    const theme = vehicle?.theme || (vehicle?.type === 'EV' ? 'nevo' : 'triton');
    document.body.setAttribute('data-theme', theme);
    const metaTheme = document.getElementById('meta-theme-color');
    if (metaTheme) {
      const themeHex =
        theme === 'triton'
          ? '#09090B'
          : theme === 'emerald'
          ? '#062019'
          : theme === 'custom'
          ? '#0F172A'
          : '#0B132B';
      metaTheme.setAttribute('content', themeHex);
    }
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('open');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  }

  function switchTab(tabName) {
    currentTab = tabName;
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    const target = document.getElementById(`tab-${tabName}`);
    if (target) target.classList.add('active');

    document.querySelectorAll('.nav-tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    if (tabName !== 'map') {
      closeStationBottomSheet();
      if (!copilotRadarEnabled) releaseMapWakeLock();
    }

    if (tabName === 'map') {
      initOrRefreshMap();
      requestMapWakeLock();
      const regChips = document.getElementById('map-region-chips');
      const fltChips = document.getElementById('map-filter-chips');
      const opChips = document.getElementById('map-operator-chips');
      if (regChips) regChips.scrollLeft = 0;
      if (fltChips) fltChips.scrollLeft = 0;
      if (opChips) opChips.scrollLeft = 0;
    } else if (tabName === 'trips') {
      renderTripsTab();
    } else if (tabName === 'garage') {
      renderGarageTab();
    } else {
      renderHomeTab();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // =========================================================================
  // 6. TAB 1: HOME COCKPIT RENDERING & TRUE VEHICLE SVG ICONS (4 BODY TYPES)
  // =========================================================================
  function getVehicleSvgIcon(vehicle, size = 'sm') {
    const isEv = vehicle?.type === 'EV';
    const style = vehicle?.iconStyle || (isEv ? 'suv' : 'pickup');
    const w = size === 'lg' ? 52 : 30;
    const h = size === 'lg' ? 30 : 18;
    const accent =
      vehicle?.theme === 'triton'
        ? '#F59E0B'
        : vehicle?.theme === 'emerald'
        ? '#34D399'
        : vehicle?.theme === 'custom'
        ? '#A78BFA'
        : '#38BDF8';

    if (style === 'sedan') {
      return `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 36" width="${w}" height="${h}" aria-hidden="true">
          <path d="M6 23 L9 18 L18 17 L24 10 C27 8.5 34 8 40 9.5 L47 15 L57 17 C59.5 18 60 21 59 23.5 L56 25 L8 25 Z"
                fill="#CBD5E1" stroke="${accent}" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M21 16 L26 11 L39 11 L45 16 Z" fill="#0F172A" stroke="${accent}" stroke-width="0.9"/>
          <path d="M52 19 L58.5 19.5" stroke="${accent}" stroke-width="2.2" stroke-linecap="round"/>
          <circle cx="18" cy="25.5" r="5" fill="#0F172A" stroke="#CBD5E1" stroke-width="1.5"/>
          <circle cx="18" cy="25.5" r="1.8" fill="${accent}"/>
          <circle cx="47" cy="25.5" r="5" fill="#0F172A" stroke="#CBD5E1" stroke-width="1.5"/>
          <circle cx="47" cy="25.5" r="1.8" fill="${accent}"/>
        </svg>
      `;
    }

    if (style === 'van') {
      return `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 36" width="${w}" height="${h}" aria-hidden="true">
          <path d="M7 24 L7 10 C7 8 9 7 12 7 L44 7 C48 7 52 10 55 15 L58 17 C59.5 18 60 20 60 23 L57 25 L8 25 Z"
                fill="#CBD5E1" stroke="${accent}" stroke-width="1.6" stroke-linejoin="round"/>
          <rect x="12" y="10" width="11" height="6" rx="1.2" fill="#0F172A" stroke="${accent}" stroke-width="0.8"/>
          <rect x="26" y="10" width="11" height="6" rx="1.2" fill="#0F172A" stroke="${accent}" stroke-width="0.8"/>
          <path d="M40 10 L47 10 L51 16 L40 16 Z" fill="#0F172A" stroke="${accent}" stroke-width="0.8"/>
          <rect x="54.5" y="18" width="4.5" height="2.4" rx="1" fill="${accent}"/>
          <circle cx="17" cy="25.5" r="5.2" fill="#0F172A" stroke="#CBD5E1" stroke-width="1.5"/>
          <circle cx="17" cy="25.5" r="1.8" fill="${accent}"/>
          <circle cx="48" cy="25.5" r="5.2" fill="#0F172A" stroke="#CBD5E1" stroke-width="1.5"/>
          <circle cx="48" cy="25.5" r="1.8" fill="${accent}"/>
        </svg>
      `;
    }

    if (style === 'suv') {
      // เจ้าสีหมอก / EV SUV — Metallic Starlight Grey (#94A3B8 / #CBD5E1) + Theme Accent (#38BDF8)
      return `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 36" width="${w}" height="${h}" aria-hidden="true">
          <defs>
            <linearGradient id="evBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#E2E8F0"/>
              <stop offset="50%" stop-color="#CBD5E1"/>
              <stop offset="100%" stop-color="#94A3B8"/>
            </linearGradient>
          </defs>
          <path d="M8 24 L10 17 L19 10 C22 8 27 7 35 7 L44 8 C48 9 51 12 54 15 L58 18 C60 19 60 22 59 24 L56 26 L8 26 Z"
                fill="url(#evBodyGrad)" stroke="${accent}" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M18 15 L23 10.5 L39 10.5 L47 15 Z" fill="#0F172A" stroke="${accent}" stroke-width="0.9" opacity="0.92"/>
          <path d="M51 18.5 L58.5 19.2" stroke="${accent}" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M9.5 18.5 L14 18.5" stroke="${accent}" stroke-width="1.8" stroke-linecap="round"/>
          <circle cx="19" cy="26" r="5.5" fill="#0F172A" stroke="#CBD5E1" stroke-width="1.6"/>
          <circle cx="19" cy="26" r="2" fill="${accent}"/>
          <circle cx="47" cy="26" r="5.5" fill="#0F172A" stroke="#CBD5E1" stroke-width="1.6"/>
          <circle cx="47" cy="26" r="2" fill="${accent}"/>
        </svg>
      `;
    }

    // pickup — เจ้านิล / Rugged 4WD Pickup in glossy Obsidian Black (#0F172A / #1E293B) + Accent (#F59E0B)
    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 36" width="${w}" height="${h}" aria-hidden="true">
        <defs>
          <linearGradient id="tritonBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#1E293B"/>
            <stop offset="100%" stop-color="#0F172A"/>
          </linearGradient>
        </defs>
        <path d="M5 16 L24 16 L26 9 C27 7.5 29 7 32 7 L43 7 C46 7 48 9 50 13 L58 15 C60 15.8 60.5 18 60.5 21 L59 25 L5 25 Z"
              fill="url(#tritonBodyGrad)" stroke="${accent}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M27.5 14 L29 9.5 L42.5 9.5 L46.5 14 Z" fill="#09090B" stroke="${accent}" stroke-width="0.9"/>
        <line x1="36" y1="9.5" x2="36" y2="14" stroke="${accent}" stroke-width="0.9"/>
        <line x1="6" y1="19.5" x2="54" y2="19.5" stroke="${accent}" stroke-width="1" opacity="0.65"/>
        <rect x="55" y="16.5" width="4.5" height="2.6" rx="1" fill="${accent}"/>
        <circle cx="17" cy="26" r="6" fill="#09090B" stroke="${accent}" stroke-width="1.8"/>
        <circle cx="17" cy="26" r="2.2" fill="${accent}"/>
        <circle cx="48" cy="26" r="6" fill="#09090B" stroke="${accent}" stroke-width="1.8"/>
        <circle cx="48" cy="26" r="2.2" fill="${accent}"/>
      </svg>
    `;
  }

  function renderVehicleSwitcher() {
    const container = document.getElementById('vehicle-switcher');
    if (!container) return;
    if (!Array.isArray(state?.vehicles) || state.vehicles.length === 0) {
      container.innerHTML = '';
      return;
    }

    const vehicleCardsHtml = state.vehicles
      .map((v) => {
        const isActive = v.id === state.activeVehicleId;
        return `
          <button type="button" class="vehicle-pill w-full ${isActive ? 'active' : ''}" data-switch-vehicle="${escapeHtml(v.id)}">
            <span class="vehicle-svg-badge">${getVehicleSvgIcon(v, 'sm')}</span>
            <div class="min-w-0 flex-1 text-left leading-tight">
              <div class="text-[13px] sm:text-sm font-extrabold leading-tight whitespace-nowrap">${escapeHtml(v.name)}</div>
              <div class="text-[10.5px] sm:text-[11px] opacity-85 leading-tight whitespace-nowrap">${escapeHtml(v.plate)}</div>
            </div>
          </button>
        `;
      })
      .join('');

    const addSlotHtml =
      state.vehicles.length === 1
        ? `
          <button type="button" id="btn-switcher-add-vehicle" class="vehicle-pill w-full justify-center border-dashed border-sky-400/45 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20">
            <span class="text-xs sm:text-sm font-extrabold whitespace-nowrap">+ เพิ่มรถคันใหม่</span>
          </button>
        `
        : '';

    container.innerHTML = vehicleCardsHtml + addSlotHtml;

    container.querySelectorAll('[data-switch-vehicle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeVehicleId = btn.dataset.switchVehicle;
        saveState();
        renderAll();
        const active = getActiveVehicle();
        showToast(`สลับรถเป็น ${active.name} (${active.plate})`, 'info');
      });
    });

    document.getElementById('btn-switcher-add-vehicle')?.addEventListener('click', () => {
      openModal('modal-add-vehicle');
    });
  }

  function renderHomeTab() {
    const vehicle = getActiveVehicle();
    if (!vehicle) {
      applyVehicleTheme({ theme: 'nevo', type: 'EV' });
      const sw = document.getElementById('vehicle-switcher');
      if (sw) sw.innerHTML = '';
      const heroEl = document.getElementById('home-vehicle-hero');
      if (heroEl) {
        heroEl.innerHTML = `
          <div class="text-center py-6 space-y-3">
            <div class="text-3xl">🚗</div>
            <h2 class="text-lg font-extrabold">ยินดีต้อนรับสู่ K Smart Fleet</h2>
            <p class="text-xs text-slate-300">เริ่มต้นตั้งค่ารถคันแรกของคุณเพื่อเปิดใช้งานสมุดพกดูแลรถ</p>
            <button type="button" id="btn-reopen-onboarding" class="btn-primary text-sm px-5">🚀 ตั้งค่ารถคันแรก</button>
          </div>
        `;
        document.getElementById('btn-reopen-onboarding')?.addEventListener('click', () => openModal('modal-onboarding'));
      }
      return;
    }
    applyVehicleTheme(vehicle);
    renderVehicleSwitcher();

    const metrics = Analytics.computeFuelioMetrics(state.logs, vehicle);
    const pace = Analytics.computePaceGuard(vehicle);
    const co2 = Analytics.computeCO2Offset(vehicle.type === 'EV' ? vehicle.odometer : 0);

    // 1. Hero Banner
    const heroEl = document.getElementById('home-vehicle-hero');
    const isEv = vehicle.type === 'EV';
    const specsLine = isEv
      ? `${vehicle.specs.batteryChemistry || 'LFP'} ${vehicle.specs.batteryKwh} kWh • DC ${vehicle.specs.dcChargeKw} kW • ยาง ${vehicle.specs.tires}`
      : `${vehicle.specs.fuelType || 'Diesel B7'} • ${vehicle.specs.drivetrain || '4WD'} • ยาง ${vehicle.specs.tires}`;

    heroEl.innerHTML = `
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="space-y-1 min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-extrabold px-2.5 py-1 rounded-full theme-bg-primary-soft theme-text-primary border theme-border-accent">
              ${escapeHtml(vehicle.status || (isEv ? 'พร้อมออกเดินทาง' : 'พร้อมลุย 4WD'))}
            </span>
            <button id="btn-inline-plate" type="button" title="แตะเพื่อแก้ไขทะเบียนรถ"
              class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 bg-white/5 hover:bg-white/10 px-3 min-h-[48px] sm:min-h-[34px] rounded-full border border-white/15 transition">
              <span>${escapeHtml(vehicle.plate)}</span>
              <span class="text-[10px] opacity-70">✎</span>
            </button>
          </div>
          <div class="flex items-center gap-2.5 pt-1">
            <span class="shrink-0">${getVehicleSvgIcon(vehicle, 'lg')}</span>
            <h2 class="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight min-w-0">
              ${escapeHtml(vehicle.name)}
              ${vehicle.nickname ? `<span class="text-sm font-medium text-slate-400">(${escapeHtml(vehicle.nickname)})</span>` : ''}
            </h2>
          </div>
          <p class="text-xs text-slate-300">${escapeHtml(vehicle.fullModel)} • ${escapeHtml(vehicle.statusNote || '')}</p>
          <p class="text-[11px] text-slate-400 pt-0.5">${escapeHtml(specsLine)}</p>
        </div>

        <div class="text-left sm:text-right shrink-0">
          <div class="text-[11px] uppercase tracking-wider text-slate-400">เลขไมล์สะสม (ODOMETER)</div>
          <div class="mono-nums text-3xl sm:text-4xl font-extrabold theme-text-primary leading-tight">
            ${formatNum(vehicle.odometer)}
            <span class="text-sm font-semibold text-slate-400">กม.</span>
          </div>
          <button id="btn-edit-odo" type="button" class="mt-2 btn-secondary text-xs px-3 min-h-[48px]">
            ✏️ ปรับเลขไมล์ / ทะเบียนรถ
          </button>
        </div>
      </div>
    `;

    document.getElementById('btn-edit-odo')?.addEventListener('click', openEditOdoModal);
    document.getElementById('btn-inline-plate')?.addEventListener('click', () => {
      const updated = window.prompt(`แก้ไขทะเบียนรถสำหรับ ${vehicle.name}:`, vehicle.plate || '');
      if (updated !== null && updated.trim()) {
        vehicle.plate = updated.trim();
        saveState();
        renderAll();
        showToast(`อัปเดตทะเบียนรถเป็น "${vehicle.plate}" เรียบร้อยแล้ว`);
      }
    });

    // 2. KPI Grid (v2.0.1 Glanceable 1.45rem values)
    const kpiGrid = document.getElementById('home-kpi-grid');
    const cpkText = metrics.costPerKm !== null ? `฿${metrics.costPerKm.toFixed(2)}` : isEv ? '~฿0.82' : '—';
    const effText = metrics.avgEfficiency !== null ? metrics.avgEfficiency.toFixed(2) : '—';
    const effSub = metrics.avgEfficiency !== null ? metrics.unitLabel : 'รอชาร์จเต็มรอบ';

    kpiGrid.innerHTML = `
      <div class="cockpit-card p-3.5">
        <div class="text-[11px] text-slate-400 font-semibold">💰 บาท/กม.</div>
        <div class="mono-nums text-[1.5rem] sm:text-2xl font-extrabold theme-text-primary mt-1">${cpkText}</div>
        <div class="text-[11px] text-slate-400 mt-0.5">${metrics.costPerKm !== null ? 'จริง' : 'ประมาณ'}</div>
      </div>

      <div class="cockpit-card p-3.5">
        <div class="text-[11px] text-slate-400 font-semibold">⚡ อัตราสิ้นเปลือง</div>
        <div class="mono-nums text-[1.5rem] sm:text-2xl font-extrabold theme-text-secondary mt-1">${effText}</div>
        <div class="text-[11px] text-slate-400 mt-0.5">${effSub}</div>
      </div>

      <div class="cockpit-card p-3.5">
        <div class="text-[11px] text-slate-400 font-semibold">${isEv ? '🔌 จ่ายไฟออก' : '🛡️ อายุรถ'}</div>
        <div class="mono-nums text-[1.5rem] sm:text-2xl font-extrabold text-slate-100 mt-1">
          ${isEv ? `${metrics.totalV2lKwh.toFixed(1)}` : `${Math.max(1, new Date().getFullYear() - (vehicle.year || 2006) + 1)} ปี`}
        </div>
        <div class="text-[11px] text-slate-400 mt-0.5">${isEv ? `kWh (${metrics.v2lCount} ครั้ง)` : '4WD'}</div>
      </div>

      <div class="cockpit-card p-3.5">
        <div class="text-[11px] text-slate-400 font-semibold">${isEv ? '🌱 ลดคาร์บอน' : '⛽ ค่าน้ำมัน'}</div>
        <div class="mono-nums text-[1.5rem] sm:text-2xl font-extrabold text-emerald-300 mt-1">
          ${isEv ? `${formatNum(co2.kgCO2e, 1)}` : `฿${formatNum(metrics.totalCostAll, 0)}`}
        </div>
        <div class="text-[11px] text-slate-400 mt-0.5">${isEv ? 'kgCO₂e' : `${metrics.driveLogCount} บิล`}</div>
      </div>
    `;

    // 3. Pace Guard & 50,000 km Warranty Progress Card
    const paceCard = document.getElementById('home-pace-guard-card');
    if (pace.enabled) {
      const badgeClass =
        pace.status === 'red'
          ? 'pace-badge-red'
          : pace.status === 'amber'
          ? 'pace-badge-amber'
          : 'pace-badge-green';
      const fillColor =
        pace.status === 'red'
          ? 'linear-gradient(90deg, #EF4444, #F87171)'
          : pace.status === 'amber'
          ? 'linear-gradient(90deg, #F59E0B, #FBBF24)'
          : 'linear-gradient(90deg, #10B981, #38BDF8)';

      const tritonExists = state.vehicles.some((v) => v.id === 'triton-jaonin');

      paceCard.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-sm font-extrabold">🛡️ โควตาประกัน ${formatNum(pace.annualLimit)} กม.</h2>
          <span class="text-xs font-bold px-3 py-1 rounded-full ${badgeClass}">
            ${pace.badgeText}
          </span>
        </div>

        <div class="space-y-1.5">
          <div class="flex justify-between text-xs font-semibold tabular-nums">
            <span>วิ่งแล้ว ${formatNum(pace.currentOdo)} กม. (${pace.progressPct.toFixed(1)}%)</span>
            <span class="text-slate-300">คงเหลือ ${formatNum(pace.remainingKm)} กม.</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width: ${Math.max(2, pace.progressPct)}%; background: ${fillColor};"></div>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-2 text-center">
          <div class="cockpit-subcard p-2.5">
            <div class="text-[10px] text-slate-400">โควตาคงเหลือ/วัน</div>
            <div class="mono-nums text-base sm:text-lg font-extrabold theme-text-primary">${pace.dailyAllowance.toFixed(1)}</div>
            <div class="text-[10px] text-slate-400">กม./วัน</div>
          </div>
          <div class="cockpit-subcard p-2.5">
            <div class="text-[10px] text-slate-400">วิ่งเฉลี่ยจริง</div>
            <div class="mono-nums text-base sm:text-lg font-extrabold text-slate-100">${pace.actualDailyAvg.toFixed(1)}</div>
            <div class="text-[10px] text-slate-400">กม./วัน</div>
          </div>
          <div class="cockpit-subcard p-2.5">
            <div class="text-[10px] text-slate-400">เวลาเหลือในรอบปี</div>
            <div class="mono-nums text-base sm:text-lg font-extrabold theme-text-secondary">${pace.daysRemaining}</div>
            <div class="text-[10px] text-slate-400">วัน</div>
          </div>
        </div>

        <div class="rounded-xl p-3 text-xs leading-relaxed border ${badgeClass} flex flex-wrap items-center justify-between gap-2">
          <p class="flex-1 min-w-[200px]">${escapeHtml(pace.recommendation)}</p>
          ${
            pace.switchToTriton && tritonExists
              ? `<button id="btn-pace-switch-triton" type="button" class="btn-primary text-xs px-3.5 shrink-0">🛻 สลับไปใช้ "เจ้านิล"</button>`
              : ''
          }
        </div>
      `;

      document.getElementById('btn-pace-switch-triton')?.addEventListener('click', () => {
        state.activeVehicleId = 'triton-jaonin';
        saveState();
        renderAll();
        showToast('สลับไปใช้ "เจ้านิล" เพื่อถนอมโควตาประกันของ เจ้าสีหมอก แล้วครับ');
      });
    } else {
      // Vehicle without annual warranty limit (e.g. เจ้านิล Triton 4WD)
      const nevo = state.vehicles.find((v) => v.warranty?.enabled);
      const nevoPace = nevo ? Analytics.computePaceGuard(nevo) : null;
      paceCard.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-sm font-extrabold text-amber-300">🛡️ โหมดขุนศึกสำรองไมล์ — ${escapeHtml(vehicle.name)}</h2>
            <p class="text-xs text-slate-300 mt-1">
              ไม่มีข้อจำกัดโควตาเลขไมล์รายปี เหมาะสำหรับลุยสวน ขึ้นเขา 4WD และช่วยแบ่งเบาเลขไมล์ของ เจ้าสีหมอก
            </p>
            ${
              nevoPace
                ? `<p class="text-[11px] text-slate-400 mt-1 tabular-nums">สถานะ เจ้าสีหมอก ปัจจุบัน: ${formatNum(nevoPace.currentOdo)} / ${formatNum(nevoPace.annualLimit)} กม. (โควตา ${nevoPace.dailyAllowance.toFixed(1)} กม./วัน)</p>`
                : ''
            }
          </div>
          ${
            nevo
              ? `<button id="btn-switch-back-nevo" type="button" class="btn-secondary text-xs px-3.5">⚡ ดูสถานะ เจ้าสีหมอก</button>`
              : ''
          }
        </div>
      `;
      document.getElementById('btn-switch-back-nevo')?.addEventListener('click', () => {
        state.activeVehicleId = nevo.id;
        saveState();
        renderAll();
      });
    }

    // 4. Maintenance Alerts List
    renderMaintenanceAlerts(vehicle);

    // 5. Efficiency Chart
    const unitBadge = document.getElementById('home-chart-unit-badge');
    if (unitBadge) unitBadge.textContent = metrics.unitLabel;
    Analytics.renderEfficiencyChart('home-efficiency-chart', metrics);

    // 6. Recent Logs
    renderRecentLogs(vehicle);
  }

  function renderMaintenanceAlerts(vehicle) {
    const listEl = document.getElementById('home-alerts-list');
    if (!listEl) return;
    const alerts = vehicle.maintenanceAlerts || [];
    if (alerts.length === 0) {
      listEl.innerHTML = `<p class="text-xs text-slate-400 text-center py-4">ยังไม่มีรายการแจ้งเตือน กด "+ เพิ่มแจ้งเตือน" ด้านบน</p>`;
      return;
    }

    listEl.innerHTML = alerts
      .map((al) => {
        const kmLeft = al.dueOdo ? al.dueOdo - vehicle.odometer : null;
        const isUrgent = !al.done && kmLeft !== null && kmLeft <= 1000;
        const badge = al.done
          ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">เสร็จแล้ว</span>`
          : isUrgent
          ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/20 text-red-300">ใกล้ถึงกำหนด!</span>`
          : `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300">รอดำเนินการ</span>`;

        return `
          <div class="cockpit-subcard p-3 flex items-start justify-between gap-2 ${al.done ? 'opacity-60' : ''}">
            <div class="min-w-0 space-y-0.5">
              <div class="flex flex-wrap items-center gap-1.5">
                ${badge}
                <span class="text-xs font-bold ${al.done ? 'line-through text-slate-400' : 'text-slate-100'}">${escapeHtml(al.title)}</span>
              </div>
              <div class="text-[11px] text-slate-400 tabular-nums">
                ${al.dueOdo ? `ครบที่ ${formatNum(al.dueOdo)} กม. (${kmLeft > 0 ? `เหลือ ${formatNum(kmLeft)} กม.` : 'ถึงกำหนดแล้ว'})` : ''}
                ${al.dueDate ? ` • วันที่ ${escapeHtml(al.dueDate)}` : ''}
              </div>
              ${al.note ? `<div class="text-[11px] text-slate-300">${escapeHtml(al.note)}</div>` : ''}
            </div>
            <button type="button" class="btn-secondary text-xs px-2.5 shrink-0" data-toggle-alert="${escapeHtml(al.id)}" title="สลับสถานะเสร็จสิ้น">
              ${al.done ? '↺' : '✓'}
            </button>
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-toggle-alert]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const alertItem = vehicle.maintenanceAlerts.find((a) => a.id === btn.dataset.toggleAlert);
        if (alertItem) {
          alertItem.done = !alertItem.done;
          saveState();
          renderMaintenanceAlerts(vehicle);
          showToast(alertItem.done ? 'บันทึกบำรุงรักษาเสร็จสิ้นแล้ว' : 'เปิดการแจ้งเตือนอีกครั้ง');
        }
      });
    });
  }

  function renderRecentLogs(vehicle) {
    const el = document.getElementById('home-recent-logs');
    if (!el) return;
    const logs = state.logs
      .filter((l) => l.vehicleId === vehicle.id)
      .slice()
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    if (logs.length === 0) {
      el.innerHTML = `
        <div class="cockpit-subcard p-5 text-center space-y-2">
          <div class="text-2xl">✨</div>
          <div class="text-sm font-bold">${escapeHtml(vehicle.name)} พร้อมออกเดินทาง</div>
          <p class="text-xs text-slate-400">กดปุ่ม <strong>"+ จดไว"</strong> ด้านล่างเมื่อชาร์จไฟ เติมน้ำมัน หรือจ่ายไฟออก</p>
        </div>
      `;
      return;
    }

    el.innerHTML = logs
      .slice(0, 12)
      .map((l) => {
        const isV2l = l.mode === 'V2L';
        const isEv = vehicle.type === 'EV';
        const badge = isV2l
          ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-400/30">🔌 จ่ายไฟออก</span>`
          : l.isMissed
          ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300">⚠️ ลืมจดรอบที่แล้ว</span>`
          : l.isFull
          ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">✓ เต็มถัง / เต็ม 100%</span>`
          : `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-500/20 text-slate-300">เติมบางส่วน</span>`;

        const socInfo =
          l.socBefore !== undefined && l.socAfter !== undefined && l.socBefore !== '' && l.socAfter !== ''
            ? ` • แบต ${l.socBefore}% → ${l.socAfter}%`
            : '';

        return `
          <div class="cockpit-subcard p-3.5 flex items-start justify-between gap-3">
            <div class="min-w-0 space-y-1">
              <div class="flex flex-wrap items-center gap-1.5">
                ${badge}
                <span class="text-xs font-bold text-slate-100 truncate">${escapeHtml(l.station || 'ไม่ระบุสถานี')}</span>
              </div>
              <div class="text-xs text-slate-300 tabular-nums">
                ไมล์ <strong>${formatNum(l.odometer)}</strong> กม. •
                <strong>${formatNum(l.energy, 2)}</strong> ${isEv ? 'kWh' : 'ลิตร'}${socInfo}
                ${!isV2l ? ` • <strong>฿${formatNum(l.cost, 2)}</strong>` : ''}
              </div>
              <div class="text-[11px] text-slate-400">
                ${formatThaiDateTime(l.date)}${l.note ? ` • ${escapeHtml(l.note)}` : ''}
              </div>
            </div>
            <button type="button" class="btn-secondary text-xs px-2.5 text-red-300 shrink-0" data-delete-log="${escapeHtml(l.id)}" aria-label="ลบบันทึกนี้">
              🗑️
            </button>
          </div>
        `;
      })
      .join('');

    el.querySelectorAll('[data-delete-log]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!window.confirm('ต้องการลบบันทึกรายการนี้ใช่หรือไม่?')) return;
        state.logs = state.logs.filter((l) => l.id !== btn.dataset.deleteLog);
        saveState();
        renderAll();
        showToast('ลบบันทึกเรียบร้อยแล้ว', 'info');
      });
    });
  }

  // =========================================================================
  // 7. TAB 2: NATIONWIDE 77-PROVINCE MAP, LIVE PROMO/MEGA-HUB SYNC & CUSTOM PINS
  // =========================================================================
  const LIVE_STATIONS_CACHE_KEY = 'k_live_stations_cache';
  const LIVE_STATIONS_SYNCED_AT_KEY = 'k_live_stations_synced_at';
  const LIVE_STATIONS_SCHEMA_KEY = 'k_live_stations_schema';
  const LIVE_STATIONS_SCHEMA_VERSION = '2.1.1';
  const NATIONWIDE_DATA_URL = './data/thailand-stations.json';
  const CUSTOM_STATIONS_KEY = 'k_custom_stations';
  let hasAutoSyncedLiveStations = false;
  let nationwidePointsCache = null;
  let nationwideLoadPromise = null;
  let stationListLimit = 30;
  let currentStationSort = 'nearest'; // 'nearest' | 'fastest'
  let viewportSyncTimer = null;
  let lastFilteredRadarPoints = [];
  let selectedStationId = null;
  let stationMarkerMap = new Map();
  let lastMarkerClickAt = 0;

  const LIVE_OPERATOR_COLORS = {
    'PTT EV Station PluZ': '#0EA5E9',
    'PTT PluZ': '#0EA5E9',
    'EV Station PluZ': '#0EA5E9',
    'PEA VOLTA': '#A855F7',
    'EleXA EGAT': '#F59E0B',
    'EleX by EGAT': '#F59E0B',
    'Altervim Super Charge': '#22C55E',
    'Altervim': '#22C55E',
    'Spark EV': '#F97316',
    'Huawei / Spark EV': '#F97316',
    'MEA EV': '#FB923C',
    'EA Anywhere': '#14B8A6',
    'Shell Recharge / Charge+': '#FACC15',
    'Charge+': '#FACC15',
    'Evolt': '#10B981',
    'RÊVERSharger': '#38BDF8',
    'อื่นๆ': '#F59E0B'
  };

  // =========================================================================
  // 7A. v2.0.1 GLANCEABLE ICON-FIRST OFFICIAL EV TARIFFS (Zero Verbose Boilerplate)
  // =========================================================================
  const OFFICIAL_TARIFFS = {
    peaVolta: (kw) => {
      if (kw < 50) return { label: '🌙 4.90฿ | ☀️ 5.90฿', warning: '' };
      if (kw < 300) return { label: '🌙 5.90฿ | ☀️ 6.90฿', warning: '' };
      return { label: '🌙 6.90฿ | ☀️ 7.90฿', warning: '' };
    },
    pttPluz: (kw) => ({
      label: kw <= 180 ? '🌙 6.10฿ | ☀️ 7.40฿' : '🌙 6.60฿ | ☀️ 7.90฿',
      warning: '⏱️ จอดแช่ 10฿/น.'
    }),
    elexEgat: () => ({ label: '💰 6.50–7.50฿', warning: '' }),
    altervim: () => ({ label: '💰 7.50฿', warning: '' }),
    meaEv: () => ({ label: '💰 7.50฿', warning: '' }),
    eaAnywhere: () => ({ label: '💰 7.08฿+', warning: '' }),
    sparkEv: () => ({ label: '💰 5.92–7.90฿', warning: '' }),
    fallback: () => ({ label: '', warning: '' })
  };

  function getOfficialTariffInfo(station) {
    const op = String(station?.operator || station?.provider || '').toLowerCase();
    const maxDc = getMaxDcPowerKw(station);
    const kw = maxDc !== null ? maxDc : Number.isFinite(Number(station?.powerKw)) && Number(station?.powerKw) > 0 ? Number(station.powerKw) : 120;
    if (/pea|volta/.test(op)) return OFFICIAL_TARIFFS.peaVolta(kw);
    if (/ptt|pluz/.test(op)) return OFFICIAL_TARIFFS.pttPluz(kw);
    if (/elex|egat/.test(op)) return OFFICIAL_TARIFFS.elexEgat(station);
    if (/altervim/.test(op)) return OFFICIAL_TARIFFS.altervim();
    if (/mea/.test(op)) return OFFICIAL_TARIFFS.meaEv();
    if (/ea\s*anywhere/.test(op)) return OFFICIAL_TARIFFS.eaAnywhere();
    if (/spark/.test(op)) return OFFICIAL_TARIFFS.sparkEv();
    return OFFICIAL_TARIFFS.fallback();
  }

  function normalizeDirection(dir) {
    if (dir === 'upbound' || dir === 'inbound') return 'inbound';
    if (dir === 'downbound' || dir === 'outbound') return 'outbound';
    return 'both';
  }

  function getOperatorStyleMeta(operator) {
    const op = String(operator || '').toLowerCase();
    if (/pluz|ptt|ปตท/.test(op)) return { fill: '#1e3a8a', badgeBg: '#0EA5E9', micro: 'PluZ', key: 'pluz' };
    if (/pea|volta/.test(op)) return { fill: '#581c87', badgeBg: '#A855F7', micro: 'PEA', key: 'pea' };
    if (/elex|egat|กฟผ/.test(op)) return { fill: '#9a3412', badgeBg: '#F59E0B', micro: 'EleX', key: 'elex' };
    if (/altervim|lotus|โลตัส/.test(op)) return { fill: '#065f46', badgeBg: '#22C55E', micro: 'ALT', key: 'altervim' };
    return { fill: '#1e293b', badgeBg: '#38BDF8', micro: 'EV', key: 'other' };
  }

  function getStationGoogleMapsUrl(p) {
    if (!p) return 'https://www.google.com/maps';
    // v2.0.0: Verified exact OSM/GPS coordinates route directly via Google Maps Driving Directions
    if (p.coordVerified === true || p.source === 'osm' || p.isCustom === true || p.isOverpass === true || p.kind === 'camera') {
      return `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=driving`;
    }
    const rawName = String(p.name || '').trim();
    const rawProv = String(p.province || '').trim();
    const query = rawProv && !rawName.includes(rawProv) ? `${rawName} ${rawProv}` : rawName || `${p.lat},${p.lng}`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }

  function loadCustomCameras() {
    try {
      const raw = window.localStorage.getItem(CUSTOM_CAMERAS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return [];
  }

  function saveCustomCameras(list) {
    try {
      window.localStorage.setItem(CUSTOM_CAMERAS_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function normalizeCustomCamera(raw) {
    const dir = normalizeDirection(raw.direction);
    const speedLimit = Number(raw.speedLimit) || 90;
    const hVal = raw.headingDeg !== '' && raw.headingDeg !== null && raw.headingDeg !== undefined ? Number(raw.headingDeg) : null;
    const headingDeg = Number.isFinite(hVal) ? ((Math.round(hVal) % 360) + 360) % 360 : null;
    return {
      id: String(raw.id || `custom-cam-${Date.now()}`),
      type: 'camera',
      kind: 'camera',
      source: 'custom',
      isCustom: true,
      isCustomCamera: true,
      coordVerified: true,
      region: 'custom',
      corridors: ['south', 'north', 'isan', 'east', 'west', 'central', 'custom'],
      regionLabel: '📸 ปักเอง',
      province: raw.province || '',
      district: '',
      name: raw.name || `กล้อง ${speedLimit}`,
      direction: dir,
      directionLabel: dir === 'inbound' ? '▲ ขาขึ้น' : dir === 'outbound' ? '▼ ขาล่อง' : '⇅ สองฝั่ง',
      speedLimit,
      headingDeg,
      highway: `${Number(raw.lat).toFixed(5)}, ${Number(raw.lng).toFixed(5)}`,
      lat: Number(Number(raw.lat).toFixed(6)),
      lng: Number(Number(raw.lng).toFixed(6)),
      note: ''
    };
  }

  function deleteCustomCameraById(id) {
    const list = loadCustomCameras();
    const target = list.find((c) => c.id === id);
    if (!target) return;
    if (!window.confirm(`ต้องการลบจุดเตือนความเร็ว "${target.name}" ใช่หรือไม่?`)) return;
    saveCustomCameras(list.filter((c) => c.id !== id));
    renderRadarPoints();
    showToast(`ลบจุดเตือน "${target.name}" เรียบร้อยแล้ว`, 'info');
  }

  function parseVerifiedStallsCount(val) {
    if (val === null || val === undefined || val === '') return null;
    if (typeof val === 'number') {
      return Number.isInteger(val) && val > 0 && val <= 100 ? val : null;
    }
    const s = String(val).trim();
    if (!/^\d+$/.test(s)) return null;
    const n = parseInt(s, 10);
    return n > 0 && n <= 100 ? n : null;
  }

  function parseVerifiedPowerKw(val) {
    if (val === null || val === undefined || val === '') return null;
    if (typeof val === 'number') {
      return Number.isFinite(val) && val >= 2 && val <= 1000 ? Math.round(val) : null;
    }
    const s = String(val).trim();
    const kwMatch = s.match(/(\d+(?:\.\d+)?)\s*(kw|kilowatt)/i);
    if (kwMatch) {
      const v = Math.round(parseFloat(kwMatch[1]));
      return v >= 2 && v <= 1000 ? v : null;
    }
    const wMatch = s.match(/(\d+(?:\.\d+)?)\s*w\b/i);
    if (wMatch) {
      const v = Math.round(parseFloat(wMatch[1]) / 1000);
      return v >= 2 && v <= 1000 ? v : null;
    }
    if (/^\d+(?:\.\d+)?$/.test(s)) {
      let n = parseFloat(s);
      if (n >= 2000 && n <= 1000000) n = n / 1000;
      const v = Math.round(n);
      return v >= 2 && v <= 1000 ? v : null;
    }
    return null;
  }

  // v2.1.0 4-Tier Strategic Lightning System (Targeting 150-180 kW Sweet Spot)
  function getPowerTierMeta(powerKw) {
    const kw = parseVerifiedPowerKw(powerKw);
    if (kw === null || kw < 60) {
      return { tier: 1, bolts: '⚡', color: '#7dd3fc', boltCls: 'pin-bolt-t1', pillCls: 'conn-pill-t1' };
    }
    if (kw < 150) {
      return { tier: 2, bolts: '⚡', color: '#ffffff', boltCls: 'pin-bolt-t2', pillCls: 'conn-pill-t2' };
    }
    if (kw <= 180) {
      return { tier: 3, bolts: '⚡⚡', color: '#facc15', boltCls: 'pin-bolt-t3', pillCls: 'conn-pill-t3' };
    }
    return { tier: 4, bolts: '⚡⚡⚡', color: '#fb923c', boltCls: 'pin-bolt-t4', pillCls: 'conn-pill-t4' };
  }

  function normalizeConnectorsList(station) {
    const raw = Array.isArray(station?.connectors) ? station.connectors : [];
    const list = [];
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const current = String(item.current || 'DC').toUpperCase() === 'AC' ? 'AC' : 'DC';
      const powerKw = parseVerifiedPowerKw(item.powerKw);
      const count = parseVerifiedStallsCount(item.count);
      if (powerKw === null && count === null) continue;
      const existing = list.find((x) => x.current === current && x.powerKw === powerKw);
      if (existing) {
        if (count !== null) existing.count = (existing.count || 0) + count;
      } else {
        list.push({ current, powerKw, count });
      }
    }
    list.sort((a, b) => {
      if (a.current !== b.current) return a.current === 'DC' ? -1 : 1;
      return (b.powerKw || 0) - (a.powerKw || 0);
    });
    return list;
  }

  function getMaxDcPowerKw(station) {
    const conns = normalizeConnectorsList(station);
    const dcKws = conns.filter((c) => c.current === 'DC' && c.powerKw !== null).map((c) => c.powerKw);
    if (dcKws.length > 0) return Math.max(...dcKws);
    const direct = parseVerifiedPowerKw(station?.powerKw);
    if (direct !== null) {
      if (conns.length > 0 && conns.every((c) => c.current === 'AC')) return null;
      return direct;
    }
    return null;
  }

  function extractOsmConnectorCount(tags) {
    if (!tags || typeof tags !== 'object') return null;
    const parseSocketInt = (v) => {
      const n = parseVerifiedStallsCount(v);
      return n !== null && n <= 40 ? n : null;
    };
    const dcKeys = [
      'socket:type2_combo',
      'socket:ccs2',
      'socket:chademo',
      'socket:tesla_supercharger_ccs',
      'socket:tesla_supercharger'
    ];
    let dcSum = 0;
    let hasDc = false;
    for (const k of dcKeys) {
      const n = parseSocketInt(tags[k]);
      if (n !== null) {
        dcSum += n;
        hasDc = true;
      }
    }
    const acType2 = parseSocketInt(tags['socket:type2']);
    if (hasDc) return dcSum + (acType2 || 0);
    const cap = parseVerifiedStallsCount(tags.capacity);
    if (cap !== null) return cap;
    if (acType2 !== null) return acType2;
    return null;
  }

  function buildStallCountBadgeHtml(station, size = 'sheet') {
    const count = parseVerifiedStallsCount(station?.stallsCount);
    if (!count) return '';
    const sizeCls = size === 'card' ? 'text-[10px] px-2 py-0.5' : 'text-[11px] px-2.5 py-0.5';
    const multiCls = count >= 4 ? ' stall-badge-multi' : '';
    return `<span class="stall-badge${multiCls} ${sizeCls} tabular-nums">🔌 ${count} หัว</span>`;
  }

  // v2.1.1 Glanceable Multi-Speed Connector Breakdown (`kW × Stalls`, transparent `~kW` for standard operator class)
  function buildConnectorPillsHtml(station, size = 'sheet') {
    const sizeCls = size === 'card' ? 'text-[10px] px-2 py-0.5' : 'text-[11px] px-2.5 py-0.5';
    const conns = normalizeConnectorsList(station);
    const estPrefix = station?.kwEstimated === true ? '~' : '';

    // Case A: Multi-speed or mixed DC/AC tiers -> render each tier as its own compact pill
    if (conns.length >= 2) {
      return conns
        .map((c) => {
          const isAc = c.current === 'AC';
          const tier = isAc ? { bolts: '🔌', pillCls: 'conn-pill-ac' } : getPowerTierMeta(c.powerKw);
          const multiCls = c.count && c.count >= 4 ? ' conn-pill-multi stall-badge-multi' : '';
          const parts = [isAc ? '🔌 AC' : `${tier.bolts} DC`];
          if (c.powerKw !== null) parts.push(`${estPrefix}${c.powerKw}kW`);
          if (c.count !== null) parts.push(`× ${c.count}`);
          return `<span class="conn-pill ${tier.pillCls}${multiCls} ${sizeCls} tabular-nums">${escapeHtml(parts.join(' '))}</span>`;
        })
        .join('');
    }

    // Case B: Single speed tier -> combine power & verified count into ONE crisp pill (zero duplication!)
    const single = conns[0] || {
      current: parseVerifiedPowerKw(station?.powerKw) !== null && parseVerifiedPowerKw(station?.powerKw) < 40 ? 'AC' : 'DC',
      powerKw: parseVerifiedPowerKw(station?.powerKw),
      count: parseVerifiedStallsCount(station?.stallsCount)
    };
    const count = single.count || parseVerifiedStallsCount(station?.stallsCount);
    const isAc = single.current === 'AC';
    const multiCls = count && count >= 4 ? ' conn-pill-multi stall-badge-multi' : '';

    if (single.powerKw !== null) {
      const tier = isAc ? { bolts: '🔌', pillCls: 'conn-pill-ac' } : getPowerTierMeta(single.powerKw);
      const kwText = `${estPrefix}${single.powerKw}kW`;
      const label = count
        ? `${isAc ? '🔌 AC' : `${tier.bolts} DC`} ${kwText} × ${count} หัว`
        : `${isAc ? '🔌 AC' : `${tier.bolts} DC`} ${kwText}`;
      return `<span class="conn-pill ${tier.pillCls}${multiCls} ${sizeCls} tabular-nums">${escapeHtml(label)}</span>`;
    }

    if (count) {
      const cls = isAc ? 'conn-pill-ac' : 'conn-pill-t1';
      const prefix = isAc ? '🔌 AC' : conns.length === 1 ? '⚡ DC' : '⚡ จุดชาร์จ EV';
      return `<span class="conn-pill ${cls}${multiCls} ${sizeCls} tabular-nums">${escapeHtml(`${prefix} × ${count} หัว`)}</span>`;
    }

    return `<span class="conn-pill conn-pill-t1 ${sizeCls}">⚡ จุดชาร์จ EV</span>`;
  }

  function formatDistanceBadgeText(distKm) {
    if (!Number.isFinite(distKm) || distKm < 0) return '';
    if (distKm < 1.0) return `📍 ${Math.round(distKm * 1000)} ม.`;
    return `📍 ${distKm.toFixed(1)} กม.`;
  }

  function getDistanceReferencePoint() {
    if (lastGpsFix && Number.isFinite(lastGpsFix.lat) && Number.isFinite(lastGpsFix.lng)) {
      return {
        lat: lastGpsFix.lat,
        lng: lastGpsFix.lng,
        headingDeg: Number.isFinite(lastGpsFix.headingDeg) ? lastGpsFix.headingDeg : null,
        speedKmh: Number(lastGpsFix.speedKmh) || 0,
        isGps: true
      };
    }
    if (leafletMap) {
      const c = leafletMap.getCenter();
      return { lat: c.lat, lng: c.lng, headingDeg: null, speedKmh: 0, isGps: false };
    }
    return { lat: 10.493, lng: 99.18, headingDeg: null, speedKmh: 0, isGps: false };
  }

  function buildOrbitalPointerHtml(station, dir) {
    const rawBearing =
      Number.isFinite(station?.bearingDeg)
        ? station.bearingDeg
        : Number.isFinite(station?.headingDeg)
        ? station.headingDeg
        : null;
    if (dir === 'both' && rawBearing === null) return '';
    const bearing = rawBearing !== null ? ((Math.round(rawBearing) % 360) + 360) % 360 : dir === 'inbound' ? 0 : 180;
    return `<span class="pin-orbit-ring" data-bearing="${bearing}" style="transform:rotate(${bearing}deg);"><span class="pin-orbit-arrow"></span></span>`;
  }

  function decodeNationwidePayload(payload) {
    if (!payload || !Array.isArray(payload.stations)) return [];
    const ops = Array.isArray(payload.operators) ? payload.operators : [];
    const provs = Array.isArray(payload.provinces) ? payload.provinces : [];
    const regs = Array.isArray(payload.regions) ? payload.regions : ['south', 'north', 'isan', 'east', 'west', 'central'];
    const dirMap = { i: 'inbound', o: 'outbound', b: 'both' };

    const out = [];
    for (const row of payload.stations) {
      if (!Array.isArray(row) || row.length < 14) continue;
      const [id, name, opIdx, provIdx, regIdx, extraRegs, dirCode, highway, lat, lng, powerKwRaw, stallsRaw, rawConns, roamingFlag, bearingRaw, kwEstRaw] = row;
      const operator = ops[opIdx] || 'EV Station';
      const opMeta = getOperatorStyleMeta(operator);
      const province = provs[provIdx] || '';
      const region = regs[regIdx] || 'central';
      const extraList = Array.isArray(extraRegs) ? extraRegs.map((i) => regs[i]).filter(Boolean) : [];
      const direction = dirMap[dirCode] || 'both';
      const powerKw = parseVerifiedPowerKw(powerKwRaw);
      const stallsCount = parseVerifiedStallsCount(stallsRaw);
      const bearingDeg = bearingRaw !== null && bearingRaw !== undefined && Number.isFinite(Number(bearingRaw)) ? ((Math.round(Number(bearingRaw)) % 360) + 360) % 360 : null;
      const kwEstimated = kwEstRaw === 1;
      const connectors = Array.isArray(rawConns)
        ? rawConns
            .map((c) => ({
              current: c[0] === 'A' ? 'AC' : 'DC',
              powerKw: parseVerifiedPowerKw(c[1]),
              count: parseVerifiedStallsCount(c[2])
            }))
            .filter((c) => c.powerKw !== null || c.count !== null)
        : [];

      out.push({
        id: String(id),
        type: 'charger',
        kind: 'charger',
        source: 'nationwide',
        coordVerified: true,
        isCustom: false,
        name: String(name || operator),
        operator,
        provider: operator,
        operatorKey: opMeta.key,
        operatorMicro: opMeta.micro,
        operatorFill: opMeta.fill,
        providerBadgeBg: LIVE_OPERATOR_COLORS[operator] || opMeta.badgeBg,
        province,
        district: '',
        region,
        corridors: [region, ...extraList],
        regionLabel: REGION_BADGE_LABELS[region] || '🇹🇭 ทั่วไทย',
        direction,
        directionLabel: DIRECTION_LABELS[direction] || '⇅ สองฝั่ง',
        bearingDeg,
        highway: String(highway || (province ? `จ.${province}` : '')),
        lat: Number(lat),
        lng: Number(lng),
        powerKw,
        kwEstimated,
        stallsCount,
        connectors,
        isRoaming: roamingFlag !== 0,
        roamingTag: '🌐 Roaming',
        note: ''
      });
    }

    if (Array.isArray(payload.cameras)) {
      for (const crow of payload.cameras) {
        if (!Array.isArray(crow) || crow.length < 10) continue;
        const [id, name, provIdx, regIdx, dirCode, speedLimit, headingDeg, highway, lat, lng] = crow;
        const province = provs[provIdx] || '';
        const region = regs[regIdx] || 'central';
        const direction = dirMap[dirCode] || 'both';
        out.push({
          id: String(id),
          type: 'camera',
          kind: 'camera',
          source: 'osm',
          coordVerified: true,
          name: String(name || 'กล้องตรวจจับความเร็ว'),
          province,
          district: '',
          region,
          corridors: [region],
          regionLabel: REGION_BADGE_LABELS[region] || '📸 กล้อง',
          direction,
          directionLabel: DIRECTION_LABELS[direction] || '⇅ สองฝั่ง',
          speedLimit: Number(speedLimit) || 90,
          headingDeg: Number.isFinite(Number(headingDeg)) ? Number(headingDeg) : null,
          highway: String(highway || ''),
          lat: Number(lat),
          lng: Number(lng),
          note: ''
        });
      }
    }

    return out;
  }

  async function loadNationwideStationsData() {
    if (nationwidePointsCache) return nationwidePointsCache;
    if (nationwideLoadPromise) return nationwideLoadPromise;
    nationwideLoadPromise = (async () => {
      try {
        const res = await fetch(NATIONWIDE_DATA_URL);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const payload = await res.json();
        const decoded = decodeNationwidePayload(payload);
        if (decoded.length > 0) {
          nationwidePointsCache = decoded;
          if (currentTab === 'map' || leafletMap) {
            renderRadarPoints();
          }
          return decoded;
        }
      } catch (_) {}
      return null;
    })();
    return nationwideLoadPromise;
  }

  function loadLiveStationsCache() {
    try {
      const schemaVer = window.localStorage.getItem(LIVE_STATIONS_SCHEMA_KEY);
      if (schemaVer !== LIVE_STATIONS_SCHEMA_VERSION) {
        // v2.0.2: Purge stale pre-v2.0.2 cached live feed so verified stallsCount from stations77.js/live-stations.json takes effect cleanly
        window.localStorage.removeItem(LIVE_STATIONS_CACHE_KEY);
        return [];
      }
      const raw = window.localStorage.getItem(LIVE_STATIONS_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          // v2.0.0+: Keep ONLY coordVerified OSM entries
          const cleaned = parsed.filter((s) => s && s.coordVerified === true && !/PEA VOLTA\s*สวี/i.test(String(s.name || '')));
          if (cleaned.length !== parsed.length) {
            window.localStorage.setItem(LIVE_STATIONS_CACHE_KEY, JSON.stringify(cleaned));
          }
          return cleaned;
        }
      }
    } catch (_) {}
    return [];
  }

  function saveLiveStationsCache(list, syncedAtIso) {
    try {
      window.localStorage.setItem(LIVE_STATIONS_CACHE_KEY, JSON.stringify(list));
      window.localStorage.setItem(LIVE_STATIONS_SCHEMA_KEY, LIVE_STATIONS_SCHEMA_VERSION);
      if (syncedAtIso) {
        window.localStorage.setItem(LIVE_STATIONS_SYNCED_AT_KEY, syncedAtIso);
      }
    } catch (_) {}
  }

  function loadCustomStations() {
    try {
      const raw = window.localStorage.getItem(CUSTOM_STATIONS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return [];
  }

  function saveCustomStations(list) {
    try {
      window.localStorage.setItem(CUSTOM_STATIONS_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  const DIRECTION_LABELS = {
    both: '⇅ สองฝั่ง',
    inbound: '▲ ขาขึ้น',
    outbound: '▼ ขาล่อง',
    upbound: '▲ ขาขึ้น',
    downbound: '▼ ขาล่อง'
  };

  const REGION_BADGE_LABELS = {
    south: '🌴 ใต้',
    north: '🏔️ เหนือ',
    isan: '🌾 อีสาน',
    east: '🌊 ตะวันออก',
    west: '⛰️ ตะวันตก',
    central: '🏙️ กลาง/กทม.'
  };

  function normalizeLiveStation(raw) {
    const op = raw.operator || raw.provider || 'DC Fast Charge';
    const opMeta = getOperatorStyleMeta(op);
    const powerKw = parseVerifiedPowerKw(raw.powerKw);
    // v2.1.0 Strict Data Integrity: NEVER invent, guess, or multiply stallsCount or powerKw
    const stallsCount = parseVerifiedStallsCount(raw.stallsCount);
    const direction = normalizeDirection(raw.direction);
    const region = raw.region || 'central';
    const connectors = normalizeConnectorsList(raw);
    return {
      id: String(raw.id || `live-${Date.now()}`),
      type: 'charger',
      kind: 'charger',
      source: raw.source || 'osm',
      coordVerified: raw.coordVerified === true,
      isLiveFeed: true,
      isCustom: false,
      isEgatSite: raw.isEgatSite === true,
      name: raw.name || 'สถานีชาร์จ EV',
      province: raw.province || '',
      district: raw.district || '',
      region,
      corridors: Array.isArray(raw.corridors) && raw.corridors.length ? raw.corridors : [region],
      regionLabel: REGION_BADGE_LABELS[region] || '🌐 สถานีชาร์จ',
      direction,
      directionLabel: raw.directionLabel || DIRECTION_LABELS[direction] || '⇅ สองฝั่ง',
      highway: raw.highway || `${raw.province ? `จ.${raw.province}` : ''} (${Number(raw.lat).toFixed(6)}, ${Number(raw.lng).toFixed(6)})`,
      lat: Number(Number(raw.lat).toFixed(6)),
      lng: Number(Number(raw.lng).toFixed(6)),
      operator: op,
      provider: op,
      operatorKey: opMeta.key,
      operatorMicro: opMeta.micro,
      operatorFill: opMeta.fill,
      providerBadgeBg: LIVE_OPERATOR_COLORS[op] || opMeta.badgeBg,
      powerKw,
      stallsCount,
      connectors,
      chargerCount: stallsCount ? `${stallsCount} หัว` : '',
      isRoaming: raw.roaming !== false,
      roamingTag: '🌐 Roaming',
      note: '',
      updatedAt: raw.updatedAt || new Date().toISOString()
    };
  }

  function normalizeCustomStation(raw) {
    const op = raw.operator || raw.provider || 'อื่นๆ';
    const opMeta = getOperatorStyleMeta(op);
    const connectors = normalizeConnectorsList(raw);
    const powerKw =
      connectors.length > 0
        ? (connectors.find((c) => c.current === 'DC' && c.powerKw !== null)?.powerKw ?? connectors[0].powerKw)
        : parseVerifiedPowerKw(raw.powerKw);
    const sumConns = connectors.reduce((sum, c) => sum + (c.count || 0), 0);
    const stallsCount = sumConns > 0 ? sumConns : parseVerifiedStallsCount(raw.stallsCount);
    const direction = normalizeDirection(raw.direction);
    const observedNote = (raw.promoRateText || raw.note || '').trim();
    return {
      id: String(raw.id || `custom-${Date.now()}`),
      type: 'charger',
      kind: 'charger',
      source: 'custom',
      coordVerified: true,
      isCustom: true,
      isLiveFeed: false,
      name: raw.name || 'หมุดปักเอง',
      province: raw.province || '',
      district: raw.district || '',
      region: raw.region || 'custom',
      corridors: ['south', 'north', 'isan', 'east', 'west', 'central', 'custom'],
      regionLabel: '⭐ ปักเอง',
      direction,
      directionLabel: DIRECTION_LABELS[direction] || '⇅ สองฝั่ง',
      bearingDeg: raw.bearingDeg !== '' && raw.bearingDeg !== null && raw.bearingDeg !== undefined && Number.isFinite(Number(raw.bearingDeg)) ? ((Math.round(Number(raw.bearingDeg)) % 360) + 360) % 360 : null,
      highway: raw.highway || `${Number(raw.lat).toFixed(5)}, ${Number(raw.lng).toFixed(5)}`,
      lat: Number(Number(raw.lat).toFixed(6)),
      lng: Number(Number(raw.lng).toFixed(6)),
      operator: op,
      provider: op,
      operatorKey: opMeta.key,
      operatorMicro: opMeta.micro,
      operatorFill: opMeta.fill,
      providerBadgeBg: LIVE_OPERATOR_COLORS[op] || '#F59E0B',
      powerKw,
      stallsCount,
      connectors,
      chargerCount: stallsCount ? `${stallsCount} หัว` : '',
      promoRateText: observedNote,
      isRoaming: false,
      roamingTag: '',
      note: observedNote,
      updatedAt: raw.updatedAt || new Date().toISOString()
    };
  }

  function getAllRadarPoints() {
    const mergedMap = new Map();
    const basePoints = Array.isArray(nationwidePointsCache) && nationwidePointsCache.length > 0 ? nationwidePointsCache : RADAR_POINTS;
    basePoints.forEach((p) => {
      mergedMap.set(p.id, p);
    });

    if (basePoints !== RADAR_POINTS) {
      RADAR_POINTS.forEach((p) => {
        if (!mergedMap.has(p.id)) mergedMap.set(p.id, p);
      });
    }

    // Merge verified live feed by id (preserve richer multi-speed connectors if existing had extra tiers)
    loadLiveStationsCache().forEach((raw) => {
      if (!raw || !Number.isFinite(Number(raw.lat)) || !Number.isFinite(Number(raw.lng))) return;
      const norm = normalizeLiveStation(raw);
      const existing = mergedMap.get(norm.id);
      if (existing) {
        const mergedConnectors =
          norm.connectors.length > 0
            ? norm.connectors
            : Array.isArray(existing.connectors) && existing.connectors.length > 0
            ? existing.connectors
            : [];
        mergedMap.set(norm.id, {
          ...existing,
          ...norm,
          connectors: mergedConnectors,
          corridors: Array.from(new Set([...(existing.corridors || [existing.region]), ...(norm.corridors || [norm.region])]))
        });
      } else {
        mergedMap.set(norm.id, norm);
      }
    });

    // Append user-pinned custom stations
    loadCustomStations().forEach((raw) => {
      if (!raw || !Number.isFinite(Number(raw.lat)) || !Number.isFinite(Number(raw.lng))) return;
      const norm = normalizeCustomStation(raw);
      mergedMap.set(norm.id, norm);
    });

    // Append user-pinned custom speed-limit safety cameras (v2.0.0)
    loadCustomCameras().forEach((raw) => {
      if (!raw || !Number.isFinite(Number(raw.lat)) || !Number.isFinite(Number(raw.lng))) return;
      const norm = normalizeCustomCamera(raw);
      mergedMap.set(norm.id, norm);
    });

    return Array.from(mergedMap.values());
  }

  function formatSyncRelativeLabel(isoStr) {
    if (!isoStr) return 'ยังไม่ได้ซิงก์';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return 'อัปเดตแล้ว';
    const now = new Date();
    const isToday =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    const timeStr = d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    if (isToday) return `วันนี้ ${timeStr} น.`;
    return `${d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })} ${timeStr} น.`;
  }

  function updateLiveSyncStatusUi(extraNote = '') {
    const statusEl = document.getElementById('live-sync-status');
    const customBadge = document.getElementById('custom-station-count-badge');
    const liveList = loadLiveStationsCache();
    const customList = loadCustomStations();
    let syncedAt = null;
    try {
      syncedAt = window.localStorage.getItem(LIVE_STATIONS_SYNCED_AT_KEY);
    } catch (_) {}

    if (statusEl) {
      if (extraNote) {
        statusEl.textContent = extraNote;
        statusEl.classList.remove('hidden');
      } else if (syncedAt && liveList.length > 0) {
        statusEl.textContent = '✓ ล่าสุด';
        statusEl.classList.remove('hidden');
      } else {
        statusEl.classList.add('hidden');
      }
    }

    if (customBadge) {
      if (customList.length > 0) {
        customBadge.textContent = `⭐ ${customList.length}`;
        customBadge.classList.remove('hidden');
      } else {
        customBadge.classList.add('hidden');
      }
    }
  }

  async function syncLiveStationsFeed({ silent = false } = {}) {
    const btn = document.getElementById('btn-sync-live-stations');
    const origText = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ ซิงก์...';
    }

    try {
      const res = await fetch(`./data/live-stations.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json();
      const stations = Array.isArray(payload?.stations) ? payload.stations : Array.isArray(payload) ? payload : [];
      if (stations.length === 0) throw new Error('EMPTY');

      const nowIso = new Date().toISOString();
      saveLiveStationsCache(stations, nowIso);
      hasAutoSyncedLiveStations = true;
      updateLiveSyncStatusUi('✓ ล่าสุด');
      renderRadarPoints();
      if (!silent) {
        showToast(`✓ ซิงก์สถานีแล้ว (${stations.length})`, 'success');
      }
      return { ok: true, count: stations.length };
    } catch (_) {
      const cached = loadLiveStationsCache();
      updateLiveSyncStatusUi(cached.length > 0 ? '✓ แคช' : '');
      if (!silent) showToast('โหมดออฟไลน์', 'warning');
      return { ok: false, count: cached.length };
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = origText || '🔄 ซิงก์';
      }
    }
  }

  function openCustomStationModal(prefill = {}) {
    const editIdEl = document.getElementById('cs-edit-id');
    const titleEl = document.getElementById('custom-station-title');
    const submitBtn = document.getElementById('btn-cs-submit');
    const nameEl = document.getElementById('cs-name');
    const opEl = document.getElementById('cs-operator');
    const dirEl = document.getElementById('cs-direction');
    const latEl = document.getElementById('cs-lat');
    const lngEl = document.getElementById('cs-lng');
    const bearingEl = document.getElementById('cs-bearing');
    const primCurEl = document.getElementById('cs-primary-current');
    const stallsEl = document.getElementById('cs-stalls');
    const powerEl = document.getElementById('cs-power');
    const secCurEl = document.getElementById('cs-sec-current');
    const secPowerEl = document.getElementById('cs-sec-power');
    const secStallsEl = document.getElementById('cs-sec-stalls');
    const promoEl = document.getElementById('cs-promo');

    const isEdit = Boolean(prefill.id);
    if (editIdEl) editIdEl.value = prefill.id || '';
    if (titleEl) titleEl.textContent = isEdit ? '✏️ แก้ไขจุดชาร์จ' : '📌 ปักจุดชาร์จ';
    if (submitBtn) submitBtn.textContent = isEdit ? '💾 อัปเดตหมุด' : '💾 บันทึกหมุด';

    const conns = normalizeConnectorsList(prefill);
    const prim = conns[0] || {
      current: parseVerifiedPowerKw(prefill.powerKw) !== null && parseVerifiedPowerKw(prefill.powerKw) < 40 ? 'AC' : 'DC',
      powerKw: parseVerifiedPowerKw(prefill.powerKw),
      count: parseVerifiedStallsCount(prefill.stallsCount)
    };
    const sec = conns[1] || null;

    if (nameEl) nameEl.value = prefill.name || '';
    if (opEl) opEl.value = prefill.operator || prefill.provider || 'PTT EV Station PluZ';
    if (dirEl) dirEl.value = prefill.direction || 'both';
    if (latEl) latEl.value = Number.isFinite(Number(prefill.lat)) ? Number(prefill.lat).toFixed(5) : '';
    if (lngEl) lngEl.value = Number.isFinite(Number(prefill.lng)) ? Number(prefill.lng).toFixed(5) : '';
    if (bearingEl) bearingEl.value = Number.isFinite(Number(prefill.bearingDeg)) ? Math.round(Number(prefill.bearingDeg)) : '';
    if (primCurEl) primCurEl.value = prim.current || 'DC';
    if (stallsEl) stallsEl.value = prim.count || '';
    if (powerEl) powerEl.value = prim.powerKw || (isEdit ? '' : 180);
    if (secCurEl) secCurEl.value = sec ? sec.current : 'AC';
    if (secPowerEl) secPowerEl.value = sec && sec.powerKw ? sec.powerKw : '';
    if (secStallsEl) secStallsEl.value = sec && sec.count ? sec.count : '';
    if (promoEl) promoEl.value = prefill.promoRateText || prefill.note || '';

    openModal('modal-custom-station');
    setTimeout(() => nameEl?.focus(), 120);
  }

  function deleteCustomStationById(id) {
    const list = loadCustomStations();
    const target = list.find((s) => s.id === id);
    if (!target) return;
    if (!window.confirm(`ต้องการลบหมุด "${target.name}" ใช่หรือไม่?`)) return;
    const next = list.filter((s) => s.id !== id);
    saveCustomStations(next);
    updateLiveSyncStatusUi();
    renderRadarPoints();
    showToast(`ลบหมุด "${target.name}" เรียบร้อยแล้ว`, 'info');
  }

  function handleCustomStationSubmit(e) {
    e.preventDefault();
    const editId = document.getElementById('cs-edit-id')?.value.trim() || '';
    const name = document.getElementById('cs-name')?.value.trim() || '';
    const operator = document.getElementById('cs-operator')?.value || 'อื่นๆ';
    const direction = document.getElementById('cs-direction')?.value || 'both';
    const lat = parseFloat(document.getElementById('cs-lat')?.value);
    const lng = parseFloat(document.getElementById('cs-lng')?.value);
    const bearingRaw = document.getElementById('cs-bearing')?.value.trim();
    const bearingDeg = bearingRaw !== '' && bearingRaw !== undefined && Number.isFinite(Number(bearingRaw)) ? ((Math.round(Number(bearingRaw)) % 360) + 360) % 360 : null;
    const primCurrent = document.getElementById('cs-primary-current')?.value === 'AC' ? 'AC' : 'DC';
    const primPower = parseVerifiedPowerKw(document.getElementById('cs-power')?.value);
    const primStalls = parseVerifiedStallsCount(document.getElementById('cs-stalls')?.value);
    const secCurrent = document.getElementById('cs-sec-current')?.value === 'AC' ? 'AC' : 'DC';
    const secPower = parseVerifiedPowerKw(document.getElementById('cs-sec-power')?.value);
    const secStalls = parseVerifiedStallsCount(document.getElementById('cs-sec-stalls')?.value);
    const promoRateText = document.getElementById('cs-promo')?.value.trim() || '';

    if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      showToast('กรุณากรอกชื่อสถานีและพิกัด Lat / Lng ให้ถูกต้องครับ', 'error');
      return;
    }

    const connectors = [];
    if (primPower !== null || primStalls !== null) {
      connectors.push({ current: primCurrent, powerKw: primPower, count: primStalls });
    }
    if (secPower !== null || secStalls !== null) {
      connectors.push({ current: secCurrent, powerKw: secPower, count: secStalls });
    }
    const normalizedConns = normalizeConnectorsList({ connectors });
    const totalStalls = normalizedConns.reduce((s, c) => s + (c.count || 0), 0) || primStalls || null;
    const maxPower =
      normalizedConns.find((c) => c.current === 'DC' && c.powerKw !== null)?.powerKw ??
      normalizedConns[0]?.powerKw ??
      primPower;

    const list = loadCustomStations();
    const entry = {
      id: editId || `custom-${Date.now()}`,
      name,
      operator,
      direction,
      bearingDeg,
      lat: Number(lat.toFixed(5)),
      lng: Number(lng.toFixed(5)),
      stallsCount: totalStalls,
      powerKw: maxPower,
      connectors: normalizedConns,
      promoRateText,
      updatedAt: new Date().toISOString()
    };

    const idx = list.findIndex((s) => s.id === entry.id);
    if (idx >= 0) {
      list[idx] = entry;
    } else {
      list.unshift(entry);
    }

    saveCustomStations(list);
    closeModal('modal-custom-station');
    clearTapRadiusSearch(true);
    updateLiveSyncStatusUi();
    renderRadarPoints();

    if (leafletMap) {
      leafletMap.flyTo([entry.lat, entry.lng], 13, { duration: 0.55 });
    }
    showToast(
      idx >= 0 ? `อัปเดตหมุด "${entry.name}" เรียบร้อยแล้ว ⭐` : `ปักหมุด "${entry.name}" ลงแผนที่เรียบร้อยแล้ว ⭐`,
      'success'
    );
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function getFilteredRadarPoints() {
    const allPoints = getAllRadarPoints();

    // When Tap-to-Find Radius Search is active, filter & sort by distance around tapped point
    if (activeTapSearch) {
      const { lat, lng, radiusKm, overpassStations } = activeTapSearch;
      const combined = [...allPoints.filter((p) => p.kind === 'charger'), ...(overpassStations || [])];
      const withDist = combined
        .map((p) => ({ ...p, distanceKm: haversineKm(lat, lng, p.lat, p.lng) }))
        .sort((a, b) => a.distanceKm - b.distanceKm);
      const within = withDist.filter((p) => p.distanceKm <= radiusKm);
      return within.length > 0 ? within : withDist.slice(0, 3);
    }

    return allPoints.filter((p) => {
      // 0. Province quick-search filter
      if (currentProvinceFilter) {
        const q = currentProvinceFilter.toLowerCase();
        const hay = `${p.province || ''} ${p.district || ''} ${p.name || ''} ${p.highway || ''} ${p.provider || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      // 1. Region filter (supports corridors array so Phetchaburi/Prachuap appear in both South & West)
      if (currentMapRegion !== 'all') {
        const corridors = Array.isArray(p.corridors) ? p.corridors : [p.region];
        if (currentMapRegion === 'west-central') {
          if (!corridors.includes('west') && !corridors.includes('central')) return false;
        } else if (!corridors.includes(currentMapRegion)) {
          return false;
        }
      }
      // 2. Category / Direction / Sweet-Spot (150kW+) / Fast-Hub (120kW+) / Multi-Stall (4+) filter
      const normDir = normalizeDirection(p.direction);
      if (currentMapFilter === 'sweet-spot') {
        const maxDc = getMaxDcPowerKw(p);
        if (!(p.kind === 'charger' && maxDc !== null && maxDc >= 150)) return false;
      } else if (currentMapFilter === 'fast-hub' || currentMapFilter === 'promo-mega' || currentMapFilter === 'dc-high') {
        const maxDc = getMaxDcPowerKw(p);
        if (!(p.kind === 'charger' && ((maxDc !== null && maxDc >= 120) || p.isCustom === true))) return false;
      } else if (currentMapFilter === 'multi-stall') {
        if (!(p.kind === 'charger' && Number(p.stallsCount) >= 4)) return false;
      } else if (currentMapFilter === 'inbound' || currentMapFilter === 'upbound') {
        if (!(normDir === 'inbound' || normDir === 'both')) return false;
      } else if (currentMapFilter === 'outbound' || currentMapFilter === 'downbound') {
        if (!(normDir === 'outbound' || normDir === 'both')) return false;
      } else if (currentMapFilter === 'camera') {
        if (p.kind !== 'camera') return false;
      }

      // 3. Operator quick-filter (PluZ, PEA, EleX, Altervim)
      if (currentMapOperator !== 'all') {
        if (p.kind !== 'charger') return false;
        const opKey = p.operatorKey || getOperatorStyleMeta(p.operator || p.provider).key;
        if (opKey !== currentMapOperator) return false;
      }
      return true;
    });
  }

  function clearTapRadiusSearch(silent = false) {
    activeTapSearch = null;
    if (tapSearchLayer) tapSearchLayer.clearLayers();
    document.getElementById('map-radius-bar')?.classList.add('hidden');
    if (!silent) renderRadarPoints();
  }

  function updateRadiusChoiceButtons() {
    document.querySelectorAll('.radius-choice-btn').forEach((btn) => {
      const km = Number(btn.dataset.radiusKm);
      const isActive = km === currentSearchRadiusKm;
      btn.classList.toggle('btn-primary', isActive);
      btn.classList.toggle('btn-secondary', !isActive);
    });
  }

  async function queryOverpassChargers(lat, lng, radiusKm) {
    if (!navigator.onLine) return { ok: false, items: [] };
    const radiusMeters = Math.round(radiusKm * 1000);
    const query = `[out:json][timeout:6];node["amenity"="charging_station"](around:${radiusMeters},${lat.toFixed(5)},${lng.toFixed(5)});out body 20;`;
    const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);

    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return { ok: false, items: [] };
      const data = await res.json();
      const elements = Array.isArray(data?.elements) ? data.elements : [];
      const items = elements
        .filter((el) => typeof el.lat === 'number' && typeof el.lon === 'number')
        .map((el) => {
          const tags = el.tags || {};
          const op = tags.operator || tags.brand || 'OSM EV Charger';
          const name = tags.name || `${op} (จุดชาร์จใกล้เคียง)`;
          const verifiedStalls = extractOsmConnectorCount(tags);
          const parsedDcKw = parseVerifiedPowerKw(
            tags['socket:type2_combo:output'] || tags['socket:ccs2:output'] || tags['charging_station:output'] || tags.maxpower
          );
          const parsedAcKw = parseVerifiedPowerKw(tags['socket:type2:output'] || tags['socket:type2_cable:output']);
          const dcCnt = parseVerifiedStallsCount(tags['socket:type2_combo'] || tags['socket:ccs2']);
          const acCnt = parseVerifiedStallsCount(tags['socket:type2'] || tags['socket:type2_cable']);
          const conns = [];
          if (parsedDcKw !== null || dcCnt !== null) conns.push({ current: 'DC', powerKw: parsedDcKw, count: dcCnt });
          if (parsedAcKw !== null || acCnt !== null) conns.push({ current: 'AC', powerKw: parsedAcKw, count: acCnt });
          const primaryKw = parsedDcKw ?? parsedAcKw ?? null;
          return {
            id: `osm-${el.id}`,
            region: 'osm',
            regionLabel: '🌐 OSM สด',
            province: tags['addr:province'] || '',
            district: tags['addr:district'] || '',
            kind: 'charger',
            source: 'osm',
            coordVerified: true,
            isOverpass: true,
            name,
            operator: op,
            provider: op,
            providerBadgeBg: '#10B981',
            direction: 'both',
            directionLabel: '⇅ สองฝั่ง',
            powerKw: primaryKw,
            stallsCount: verifiedStalls,
            connectors: normalizeConnectorsList({ connectors: conns }),
            chargerCount: verifiedStalls ? `${verifiedStalls} หัว` : '',
            highway: tags['addr:street'] || `${el.lat.toFixed(5)}, ${el.lon.toFixed(5)}`,
            lat: el.lat,
            lng: el.lon,
            note: ''
          };
        });
      return { ok: true, items };
    } catch (_) {
      return { ok: false, items: [] };
    } finally {
      clearTimeout(timer);
    }
  }

  function isStationBottomSheetOpen() {
    const sheet = document.getElementById('station-bottom-sheet');
    return Boolean(sheet && !sheet.classList.contains('hidden'));
  }

  function highlightSelectedMarker(stationId) {
    document.querySelectorAll('#radar-map .custom-map-pin-selected').forEach((el) => {
      el.classList.remove('custom-map-pin-selected');
    });
    selectedStationId = stationId || null;
    if (!selectedStationId) return;
    const marker = stationMarkerMap.get(selectedStationId);
    const pinEl = marker?.getElement?.()?.querySelector('.tactical-ev-pin, .tactical-cam-pin, .custom-map-pin');
    if (pinEl) pinEl.classList.add('custom-map-pin-selected');
  }

  function closeStationBottomSheet() {
    const sheet = document.getElementById('station-bottom-sheet');
    if (sheet) sheet.classList.add('hidden');
    highlightSelectedMarker(null);
  }

  function openStationBottomSheet(p, { pan = true } = {}) {
    if (!p) return;
    const sheet = document.getElementById('station-bottom-sheet');
    const body = document.getElementById('station-bottom-sheet-body');
    if (!sheet || !body) return;

    const isCam = p.kind === 'camera';
    const isCustom = p.isCustom === true;
    const gmapsUrl = getStationGoogleMapsUrl(p);
    const refPt = getDistanceReferencePoint();
    const distKm = Number.isFinite(p.lat) && Number.isFinite(p.lng) ? haversineKm(refPt.lat, refPt.lng, p.lat, p.lng) : null;
    const distBadgeHtml =
      distKm !== null
        ? `<span class="dist-pill-badge text-[11px] px-2.5 py-0.5 tabular-nums">${escapeHtml(formatDistanceBadgeText(distKm))}</span>`
        : '';

    if (isCam) {
      const deleteCamHtml = p.isCustomCamera
        ? `<button type="button" data-delete-custom-camera="${escapeHtml(p.id)}" class="btn-danger w-full text-xs">🗑️ ลบ</button>`
        : '';
      body.innerHTML = `
        <div class="space-y-1.5 pr-10">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-red-900/90 text-red-200 border border-red-500">
              📸 จำกัด ${p.speedLimit || 90}
            </span>
            <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-100 border border-slate-600">
              ${escapeHtml(DIRECTION_LABELS[normalizeDirection(p.direction)] || '⇅ สองฝั่ง')}
            </span>
            ${distBadgeHtml}
          </div>
          <h3 class="text-base font-extrabold text-white leading-snug">${escapeHtml(p.name)}</h3>
          <p class="text-xs text-slate-400">📍 ${escapeHtml(p.highway)}</p>
        </div>
        <a href="${gmapsUrl}" target="_blank" rel="noopener noreferrer"
           class="btn-primary sheet-nav-cta w-full no-underline">
          🧭 นำทาง
        </a>
        ${deleteCamHtml}
      `;
    } else {
      const tariff = getOfficialTariffInfo(p);
      const userCustomRate = isCustom ? (p.promoRateText || '').trim() : '';
      const displayTariffText = userCustomRate || tariff.label;
      const tariffWarning = !userCustomRate && tariff.warning ? tariff.warning : '';
      const dirText = DIRECTION_LABELS[normalizeDirection(p.direction)] || '⇅ สองฝั่ง';
      const connectorPillsHtml = buildConnectorPillsHtml(p, 'sheet');

      const customBadge = isCustom
        ? `<span class="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950">⭐ ปักเอง</span>`
        : '';
      const providerBadge = `<span class="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full text-slate-950" style="background:${p.providerBadgeBg || '#0EA5E9'};">${escapeHtml(p.provider || 'EV')}</span>`;
      const dirBadge = `<span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-100 border border-slate-600">${escapeHtml(dirText)}</span>`;
      const roamingBadge =
        !isCustom && p.isRoaming === true
          ? `<span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-950/90 text-indigo-200 border border-indigo-400/60">🌐 Roaming</span>`
          : '';
      const customActionsHtml = isCustom
        ? `<div class="grid grid-cols-2 gap-2.5 pt-1">
             <button type="button" data-edit-custom-station="${escapeHtml(p.id)}" class="btn-secondary text-xs border-amber-400/50 text-amber-200">
               ✏️ แก้ไข
             </button>
             <button type="button" data-delete-custom-station="${escapeHtml(p.id)}" class="btn-danger text-xs">
               🗑️ ลบ
             </button>
           </div>`
        : '';

      body.innerHTML = `
        <div class="space-y-1.5 pr-10">
          <div class="flex flex-wrap items-center gap-1.5">
            ${customBadge}
            ${providerBadge}
            ${distBadgeHtml}
            ${dirBadge}
            ${roamingBadge}
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            ${connectorPillsHtml}
          </div>
          <h3 class="text-base font-extrabold text-white leading-snug">${escapeHtml(p.name)}</h3>
          <p class="text-xs text-slate-400">📍 ${escapeHtml(p.highway)}</p>
        </div>

        ${
          displayTariffText || tariffWarning
            ? `<div class="flex flex-wrap items-center gap-2">
                 ${
                   displayTariffText
                     ? `<span class="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-extrabold bg-emerald-950/90 text-emerald-200 border border-emerald-500/70">${escapeHtml(displayTariffText)}</span>`
                     : ''
                 }
                 ${
                   tariffWarning
                     ? `<span class="inline-flex items-center px-2.5 py-1.5 rounded-xl text-xs font-extrabold bg-amber-950/90 text-amber-300 border border-amber-500/70">${escapeHtml(tariffWarning)}</span>`
                     : ''
                 }
               </div>`
            : ''
        }

        <a href="${gmapsUrl}" target="_blank" rel="noopener noreferrer"
           class="btn-primary sheet-nav-cta w-full no-underline">
          🧭 นำทาง
        </a>
        ${customActionsHtml}
      `;
    }

    sheet.classList.remove('hidden');
    highlightSelectedMarker(p.id);

    if (pan && leafletMap) {
      leafletMap.panTo([p.lat, p.lng], { animate: true, duration: 0.45 });
    }
  }

  function openRadiusBottomSheet(lat, lng, radiusKm, totalFound, statusNote = '') {
    const sheet = document.getElementById('station-bottom-sheet');
    const body = document.getElementById('station-bottom-sheet-body');
    if (!sheet || !body) return;

    const gmapsNearbyUrl = `https://www.google.com/maps/search/EV+charging+station/@${lat.toFixed(5)},${lng.toFixed(5)},13z`;
    highlightSelectedMarker(null);

    body.innerHTML = `
      <div class="space-y-1 pr-10">
        <h3 class="text-base font-extrabold text-white leading-snug">🔍 รัศมี ${radiusKm} กม. (${totalFound} จุด)</h3>
        <p class="text-xs text-slate-400 mono-nums">${lat.toFixed(5)}, ${lng.toFixed(5)}</p>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <button type="button" class="sheet-radius-btn ${radiusKm === 5 ? 'btn-primary' : 'btn-secondary'} text-xs" data-sheet-radius-km="5">
          🔍 รัศมี 5 กม.
        </button>
        <button type="button" class="sheet-radius-btn ${radiusKm === 10 ? 'btn-primary' : 'btn-secondary'} text-xs" data-sheet-radius-km="10">
          🔍 10 กม.
        </button>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <button type="button" data-pin-custom-lat="${lat.toFixed(6)}" data-pin-custom-lng="${lng.toFixed(6)}"
                class="min-h-[48px] rounded-2xl font-extrabold text-xs text-slate-950 flex items-center justify-center gap-1.5 border-none cursor-pointer"
                style="background: linear-gradient(135deg, #F59E0B, #FBBF24);">
          📌 +ปักจุดนี้
        </button>
        <a href="${gmapsNearbyUrl}" target="_blank" rel="noopener noreferrer"
           class="btn-primary text-xs no-underline">
          🗺️ Google Maps
        </a>
      </div>
    `;

    sheet.classList.remove('hidden');
  }

  function renderTapSearchOverlay(statusNote = '') {
    if (!activeTapSearch || !leafletMap || !tapSearchLayer || typeof window.L === 'undefined') return;
    tapSearchLayer.clearLayers();

    const { lat, lng, radiusKm, overpassStations } = activeTapSearch;

    // Glowing radius circle
    window.L.circle([lat, lng], {
      radius: radiusKm * 1000,
      color: '#38BDF8',
      fillColor: '#38BDF8',
      fillOpacity: 0.14,
      weight: 2,
      dashArray: '6 5'
    }).addTo(tapSearchLayer);

    // Count chargers inside radius (including Live Mega Hubs & Custom Pins)
    const allBuiltIn = getAllRadarPoints().filter((p) => p.kind === 'charger');
    const inRadiusBuiltIn = allBuiltIn.filter((p) => haversineKm(lat, lng, p.lat, p.lng) <= radiusKm).length;
    const osmCount = (overpassStations || []).length;
    const totalFound = inRadiusBuiltIn + osmCount;

    const pinIcon = window.L.divIcon({
      className: '',
      html: `<div class="custom-map-pin" style="width:36px;height:36px;background:linear-gradient(135deg,#F59E0B,#EF4444);color:#FFF;font-size:18px;">📍</div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 18]
    });

    const pin = window.L.marker([lat, lng], { icon: pinIcon }).addTo(tapSearchLayer);
    pin.on('click', () => {
      lastMarkerClickAt = Date.now();
      openRadiusBottomSheet(lat, lng, radiusKm, totalFound, statusNote);
    });

    // Open clean Google Maps-style Bottom Sheet instead of overflowing Leaflet popup
    openRadiusBottomSheet(lat, lng, radiusKm, totalFound, statusNote);

    // Update status bar
    const bar = document.getElementById('map-radius-bar');
    const titleEl = document.getElementById('map-radius-title');
    const subEl = document.getElementById('map-radius-subtitle');
    if (bar) bar.classList.remove('hidden');
    if (titleEl) titleEl.textContent = `📍 ค้นหารอบพิกัด ${lat.toFixed(3)}, ${lng.toFixed(3)} (รัศมี ${radiusKm} กม.)`;
    if (subEl) {
      subEl.textContent =
        totalFound > 0
          ? `พบ ${totalFound} จุดชาร์จในรัศมี ${radiusKm} กม. ${statusNote}`
          : `ไม่พบในรัศมี ${radiusKm} กม. — แสดง 3 สถานีหลักใกล้ที่สุดจากฐานข้อมูล 77 จังหวัด`;
    }
    updateRadiusChoiceButtons();
  }

  async function handleMapTapSearch(lat, lng, radiusKm = currentSearchRadiusKm) {
    currentSearchRadiusKm = radiusKm;
    activeTapSearch = { lat, lng, radiusKm, overpassStations: [] };
    renderTapSearchOverlay('กำลังค้นหาจุดชาร์จเพิ่มเติมจาก OpenStreetMap...');
    renderRadarPoints();

    if (leafletMap) {
      leafletMap.flyTo([lat, lng], radiusKm <= 5 ? 12 : 11, { duration: 0.5 });
    }

    const live = await queryOverpassChargers(lat, lng, radiusKm);
    // Ensure user hasn't cleared or tapped elsewhere while awaiting
    if (!activeTapSearch || activeTapSearch.lat !== lat || activeTapSearch.lng !== lng) return;

    if (live.ok && live.items.length > 0) {
      activeTapSearch.overpassStations = live.items;
      renderTapSearchOverlay(`(รวมข้อมูลสด OSM +${live.items.length} จุด)`);
    } else {
      renderTapSearchOverlay('(ใช้ฐานข้อมูล 77 จังหวัดในเครื่อง)');
    }
    renderRadarPoints();
  }

  function initOrRefreshMap() {
    const mapContainer = document.getElementById('radar-map');
    const offlineBanner = document.getElementById('map-offline-banner');
    if (offlineBanner) offlineBanner.classList.toggle('hidden', navigator.onLine);

    if (typeof window.L !== 'undefined' && mapContainer) {
      if (!leafletMap) {
        const view = REGION_VIEWS[currentMapRegion] || REGION_VIEWS.all;
        leafletMap = window.L.map('radar-map', {
          center: view.center,
          zoom: view.zoom,
          zoomControl: false
        });
        // v1.9.2 Top-right zoom control so labels & pins stay unobstructed
        window.L.control.zoom({ position: 'topright' }).addTo(leafletMap);
        window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 18,
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(leafletMap);
        // v2.1.0 60fps Chunked Leaflet MarkerCluster for 4,400+ nationwide stations
        let lastClusterClickAt = 0;
        if (typeof window.L.markerClusterGroup === 'function') {
          markersLayer = window.L.markerClusterGroup({
            chunkedLoading: true,
            chunkInterval: 100,
            chunkDelay: 20,
            maxClusterRadius: 48,
            disableClusteringAtZoom: 15,
            spiderfyOnMaxZoom: true,
            showCoverageOnHover: false
          });
          markersLayer.on('clusterclick', () => {
            lastClusterClickAt = Date.now();
          });
          leafletMap.addLayer(markersLayer);
        } else {
          markersLayer = window.L.layerGroup().addTo(leafletMap);
        }
        tapSearchLayer = window.L.layerGroup().addTo(leafletMap);
        rangeRingLayer = window.L.layerGroup().addTo(leafletMap);

        // v2.1.1 Debounced (120ms) Viewport-Synced Station List on map pan & zoom
        const scheduleViewportListSync = () => {
          if (viewportSyncTimer) clearTimeout(viewportSyncTimer);
          viewportSyncTimer = setTimeout(() => {
            stationListLimit = 30;
            renderViewportStationList();
          }, 120);
        };
        leafletMap.on('moveend zoomend', scheduleViewportListSync);

        // v1.9.2 Tap empty map: close Bottom Sheet if open; otherwise open Radius Search in Bottom Sheet
        leafletMap.on('click', (e) => {
          if (Date.now() - lastClusterClickAt < 450 || Date.now() - lastMarkerClickAt < 350) return;
          const target = e.originalEvent && e.originalEvent.target;
          if (target && typeof target.closest === 'function' && target.closest('.marker-cluster, .leaflet-marker-icon, .leaflet-control')) {
            return;
          }
          if (isStationBottomSheetOpen()) {
            closeStationBottomSheet();
            return;
          }
          handleMapTapSearch(e.latlng.lat, e.latlng.lng, currentSearchRadiusKm);
        });
      }
      setTimeout(() => {
        leafletMap.invalidateSize();
      }, 160);
    }

    updateLiveSyncStatusUi();
    loadNationwideStationsData();
    renderRadarPoints();

    // v1.9.1 Auto-sync Live Promo & Mega-Hub feed on first map load when online
    if (!hasAutoSyncedLiveStations && navigator.onLine) {
      hasAutoSyncedLiveStations = true;
      syncLiveStationsFeed({ silent: true });
    }
  }

  function renderRadarPoints() {
    const points = getFilteredRadarPoints();
    lastFilteredRadarPoints = points;
    const countBadge = document.getElementById('radar-count-badge');
    if (countBadge) countBadge.textContent = `${points.length.toLocaleString('th-TH')} จุด`;
    updateMapControlsActivePill();

    // Update Leaflet Markers (v2.1.1 360° Orbital Highway Pointers + 4-Tier Tactical EV Pins + Bulk Chunked Add)
    if (leafletMap && markersLayer && typeof window.L !== 'undefined') {
      markersLayer.clearLayers();
      stationMarkerMap = new Map();
      const batchMarkers = [];
      points.forEach((p) => {
        const isCam = p.kind === 'camera';
        const isCustom = p.isCustom === true && !isCam;
        const dir = normalizeDirection(p.direction);
        const selectedCls = p.id === selectedStationId ? ' custom-map-pin-selected' : '';
        const orbitHtml = buildOrbitalPointerHtml(p, dir);

        let icon;
        if (isCam) {
          const arrowChar = dir === 'inbound' ? '▲' : dir === 'outbound' ? '▼' : '⇅';
          const arrowColor = dir === 'inbound' ? '#00e5ff' : dir === 'outbound' ? '#10b981' : '#f87171';
          icon = window.L.divIcon({
            className: '',
            html: `<div class="tactical-cam-pin dir-${dir}${selectedCls}" data-station-pin-id="${escapeHtml(p.id)}">
                     ${orbitHtml}
                     <span class="cam-arrow" style="color:${arrowColor};">${arrowChar}</span>
                     <span class="cam-speed">${p.speedLimit || 90}</span>
                   </div>`,
            iconSize: [38, 38],
            iconAnchor: [19, 19]
          });
        } else if (isCustom) {
          icon = window.L.divIcon({
            className: '',
            html: `<div class="tactical-ev-pin dir-${dir} custom-map-pin-custom${selectedCls}" data-station-pin-id="${escapeHtml(p.id)}" style="background:linear-gradient(135deg,#F59E0B,#FACC15);color:#06101F;">
                     ${orbitHtml}
                     <span class="pin-bolt" style="font-size:15px;">⭐</span>
                     <span class="pin-micro" style="color:#06101F;">MY</span>
                   </div>`,
            iconSize: [40, 40],
            iconAnchor: [20, 20]
          });
        } else {
          const opMeta = getOperatorStyleMeta(p.operator || p.provider);
          const maxDcKw = getMaxDcPowerKw(p);
          const tier = getPowerTierMeta(maxDcKw);
          icon = window.L.divIcon({
            className: '',
            html: `<div class="tactical-ev-pin dir-${dir}${selectedCls}" data-station-pin-id="${escapeHtml(p.id)}" data-power-tier="${tier.tier}" style="background:${opMeta.fill};">
                     ${orbitHtml}
                     <span class="pin-bolt ${tier.boltCls}" style="color:${tier.color};">${tier.bolts}</span>
                     <span class="pin-micro">${escapeHtml(opMeta.micro)}</span>
                   </div>`,
            iconSize: [40, 40],
            iconAnchor: [20, 20]
          });
        }

        const marker = window.L.marker([p.lat, p.lng], { icon })
          .bindTooltip(escapeHtml(p.name), { direction: 'top', offset: [0, -22], opacity: 1 });

        marker.on('click', () => {
          lastMarkerClickAt = Date.now();
          openStationBottomSheet(p, { pan: true });
        });

        batchMarkers.push(marker);
        stationMarkerMap.set(p.id, marker);
      });

      if (typeof markersLayer.addLayers === 'function') {
        markersLayer.addLayers(batchMarkers);
      } else {
        batchMarkers.forEach((m) => m.addTo(markersLayer));
      }
    }

    renderViewportStationList();
  }

  // v2.1.1 Viewport-Synced Station List (`map.getBounds()`) + Empty Fallback (10 nearest within 30 km) + Smart Sort
  function renderViewportStationList() {
    const listEl = document.getElementById('radar-station-list');
    const moreWrap = document.getElementById('radar-station-more-wrap');
    const titleEl = document.getElementById('radar-list-title');
    if (!listEl) return;

    const points = Array.isArray(lastFilteredRadarPoints) && lastFilteredRadarPoints.length > 0 ? lastFilteredRadarPoints : getFilteredRadarPoints();
    const ref = getDistanceReferencePoint();
    const useHeadingBoost = ref.isGps && ref.speedKmh >= 15 && Number.isFinite(ref.headingDeg);

    const decorate = (p) => {
      const distKm = typeof p.distanceKm === 'number' ? p.distanceKm : haversineKm(ref.lat, ref.lng, p.lat, p.lng);
      let isAhead = false;
      if (useHeadingBoost) {
        const bToPin = calculateBearingDeg(ref.lat, ref.lng, p.lat, p.lng);
        isAhead = angleDiffDeg(ref.headingDeg, bToPin) <= 60;
      }
      return { ...p, _distKm: distKm, _isAhead: isAhead };
    };

    let listSource = [];
    let headerText = '';

    if (activeTapSearch) {
      listSource = points.map(decorate);
      headerText = `🔍 รอบจุดที่แตะ (${listSource.length.toLocaleString('th-TH')} จุด)`;
    } else if (leafletMap && typeof leafletMap.getBounds === 'function') {
      const bounds = leafletMap.getBounds();
      const inBounds = points.filter((p) => bounds.contains([p.lat, p.lng]));
      if (inBounds.length > 0) {
        listSource = inBounds.map(decorate);
        headerText = `⚡ ในหน้าจอนี้ (${inBounds.length.toLocaleString('th-TH')} จุด)`;
      } else {
        // Empty-Viewport Fallback: 10 nearest matching stations within 30 km of reference point
        const nearby30 = points
          .map(decorate)
          .filter((p) => p._distKm <= 30)
          .sort((a, b) => a._distKm - b._distKm)
          .slice(0, 10);
        listSource = nearby30;
        headerText = `⚡ ใกล้บริเวณนี้ (${nearby30.length} จุด)`;
      }
    } else {
      listSource = points.map(decorate);
      headerText = `⚡ ในหน้าจอนี้ (${listSource.length.toLocaleString('th-TH')} จุด)`;
    }

    if (titleEl) titleEl.textContent = headerText;

    // Sort according to active pill: 'nearest' (default) vs 'fastest'
    const sortedList = [...listSource].sort((a, b) => {
      if (currentStationSort === 'fastest') {
        const aKw = getMaxDcPowerKw(a) || parseVerifiedPowerKw(a.powerKw) || 0;
        const bKw = getMaxDcPowerKw(b) || parseVerifiedPowerKw(b.powerKw) || 0;
        if (aKw !== bKw) return bKw - aKw;
        const aVer = a.kwEstimated ? 0 : 1;
        const bVer = b.kwEstimated ? 0 : 1;
        if (aVer !== bVer) return bVer - aVer;
        const aStalls = Number(a.stallsCount) || 0;
        const bStalls = Number(b.stallsCount) || 0;
        if (aStalls !== bStalls) return bStalls - aStalls;
        return a._distKm - b._distKm;
      }
      // 'nearest' with forward-heading priority when moving
      const aScore = useHeadingBoost ? (a._isAhead ? a._distKm : a._distKm + 2.5) : a._distKm;
      const bScore = useHeadingBoost ? (b._isAhead ? b._distKm : b._distKm + 2.5) : b._distKm;
      return aScore - bScore;
    });

    const visiblePoints = sortedList.slice(0, stationListLimit);

    if (visiblePoints.length === 0) {
      listEl.innerHTML = `<div class="col-span-full cockpit-subcard p-4 text-center text-xs text-slate-400">ไม่พบสถานีในรัศมี 30 กม. ลองซูมออกหรือเปลี่ยนตัวกรองครับ</div>`;
      if (moreWrap) {
        moreWrap.classList.add('hidden');
        moreWrap.innerHTML = '';
      }
      return;
    }

    listEl.innerHTML = visiblePoints
      .map((p) => {
        const isCam = p.kind === 'camera';
        const isCustom = p.isCustom === true && !isCam;
        const gmapsUrl = getStationGoogleMapsUrl(p);
        const tariff = !isCam ? getOfficialTariffInfo(p) : null;
        const userCustomRate = isCustom ? (p.promoRateText || '').trim() : '';
        const displayTariffText = userCustomRate || (tariff ? tariff.label : '');
        const tariffWarning = !userCustomRate && tariff && tariff.warning ? tariff.warning : '';
        const dirText = DIRECTION_LABELS[normalizeDirection(p.direction)] || '⇅ สองฝั่ง';
        const connectorPillsHtml = !isCam ? buildConnectorPillsHtml(p, 'card') : '';
        const distPill = `<span class="dist-pill-badge text-[10px] px-2 py-0.5 tabular-nums">${escapeHtml(formatDistanceBadgeText(p._distKm))}</span>`;
        const aheadPill = p._isAhead
          ? `<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/45">↗ ข้างหน้า</span>`
          : '';
        const badgeHtml = isCam
          ? `${distPill}${aheadPill}<span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-400/40">📸 จำกัด ${p.speedLimit || 90}</span>
             <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-200">${escapeHtml(dirText)}</span>`
          : `${isCustom ? `<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">⭐ ปักเอง</span>` : ''}${distPill}${aheadPill}<span class="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full text-slate-950" style="background:${p.providerBadgeBg || '#38BDF8'};">${escapeHtml(p.provider || 'EV')}</span>
             ${connectorPillsHtml}
             <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-200">${escapeHtml(dirText)}</span>
             ${!isCustom && p.isRoaming === true ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/40">🌐 Roaming</span>` : ''}`;

        return `
          <div class="cockpit-subcard p-3 flex flex-col justify-between gap-2.5 ${isCustom ? 'border-amber-400/45' : ''}">
            <div class="space-y-1.5">
              <div class="flex flex-wrap items-center gap-1.5">
                ${badgeHtml}
              </div>
              <h4 class="text-sm font-bold text-slate-100 leading-snug">${escapeHtml(p.name)}</h4>
              ${
                !isCam && (displayTariffText || tariffWarning)
                  ? `<div class="flex flex-wrap items-center gap-1.5 text-[11px]">
                       ${displayTariffText ? `<span class="px-2 py-0.5 rounded-lg bg-emerald-950/90 text-emerald-300 border border-emerald-500/40 font-bold">${escapeHtml(displayTariffText)}</span>` : ''}
                       ${tariffWarning ? `<span class="px-2 py-0.5 rounded-lg bg-amber-950/90 text-amber-300 border border-amber-500/40 font-bold">${escapeHtml(tariffWarning)}</span>` : ''}
                     </div>`
                  : ''
              }
            </div>
            <div class="space-y-2">
              <div class="flex gap-2">
                <button type="button" class="btn-secondary text-xs px-3 shrink-0" data-focus-pin="${p.lat},${p.lng}" data-focus-id="${escapeHtml(p.id)}">
                  🎯 แผนที่
                </button>
                <a href="${gmapsUrl}" target="_blank" rel="noopener noreferrer" class="touch-btn btn-primary text-xs flex-1 no-underline">
                  🧭 นำทาง
                </a>
              </div>
              ${
                isCustom
                  ? `<div class="grid grid-cols-2 gap-2">
                       <button type="button" class="btn-secondary text-xs px-2.5 border-amber-400/40 text-amber-200" data-edit-custom-station="${escapeHtml(p.id)}">
                         ✏️ แก้ไข
                       </button>
                       <button type="button" class="btn-danger text-xs px-2.5" data-delete-custom-station="${escapeHtml(p.id)}">
                         🗑️ ลบ
                       </button>
                     </div>`
                  : ''
              }
            </div>
          </div>
        `;
      })
      .join('');

    if (moreWrap) {
      const remaining = sortedList.length - visiblePoints.length;
      if (remaining > 0) {
        moreWrap.classList.remove('hidden');
        moreWrap.innerHTML = `<button id="btn-load-more-stations" type="button" class="btn-secondary w-full text-xs">ดูเพิ่มอีก ${Math.min(30, remaining)} สถานี (เหลืออีก ${remaining.toLocaleString('th-TH')} จุด)</button>`;
        document.getElementById('btn-load-more-stations')?.addEventListener('click', () => {
          stationListLimit += 30;
          renderViewportStationList();
        });
      } else {
        moreWrap.classList.add('hidden');
        moreWrap.innerHTML = '';
      }
    }

    listEl.querySelectorAll('[data-focus-pin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [lat, lng] = btn.dataset.focusPin.split(',').map(Number);
        const focusId = btn.dataset.focusId;
        const found = sortedList.find((item) => item.id === focusId);
        if (leafletMap) {
          leafletMap.setView([lat, lng], 15, { animate: true });
          document.getElementById('radar-map')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        if (found) {
          openStationBottomSheet(found, { pan: false });
        }
      });
    });

    listEl.querySelectorAll('[data-edit-custom-station]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = loadCustomStations().find((s) => s.id === btn.dataset.editCustomStation);
        if (found) openCustomStationModal(found);
      });
    });

    listEl.querySelectorAll('[data-delete-custom-station]').forEach((btn) => {
      btn.addEventListener('click', () => {
        deleteCustomStationById(btn.dataset.deleteCustomStation);
      });
    });
  }

  // =========================================================================
  // 7C. v2.0.0 DIRECTIONAL SPEED-LIMIT VOICE ADVISORY, CO-PILOT HUD, RANGE RING & WAKE LOCK
  // =========================================================================
  function calculateBearingDeg(lat1, lng1, lat2, lng2) {
    const toRad = (d) => (d * Math.PI) / 180;
    const y = Math.sin(toRad(lng2 - lng1)) * Math.cos(toRad(lat2));
    const x =
      Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
      Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lng2 - lng1));
    return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  }

  function angleDiffDeg(a, b) {
    return Math.abs(((a - b + 540) % 360) - 180);
  }

  function evaluateDirectionalCameraAlert({
    carLat,
    carLng,
    carHeadingDeg,
    cameras = [],
    maxDistanceM = 500,
    nowMs = Date.now(),
    cooldownMap = cameraAlertCooldowns,
    cooldownMs = 120000
  }) {
    if (!Number.isFinite(carLat) || !Number.isFinite(carLng) || !Number.isFinite(carHeadingDeg)) {
      return { matchedCamera: null, distanceM: null, shouldSpeak: false, passedIds: [] };
    }
    let best = null;
    let bestDistM = Infinity;
    const passedIds = [];

    for (const cam of cameras) {
      if (!cam || cam.kind !== 'camera' || !Number.isFinite(cam.lat) || !Number.isFinite(cam.lng)) continue;
      const distM = haversineKm(carLat, carLng, cam.lat, cam.lng) * 1000;
      const bearingToCam = calculateBearingDeg(carLat, carLng, cam.lat, cam.lng);
      const forwardDiff = angleDiffDeg(carHeadingDeg, bearingToCam);

      if (forwardDiff > 90) {
        passedIds.push(cam.id);
        continue;
      }
      if (distM > maxDistanceM) continue;
      // 1. Forward Cone Check (strictly <= 45° ahead of vehicle)
      if (forwardDiff > 45) continue;

      // 2. Same-Lane Direction Check (NEVER alert for opposite-lane cameras!)
      const dir = normalizeDirection(cam.direction);
      if (dir !== 'both') {
        const expectedLaneHeading = Number.isFinite(cam.headingDeg)
          ? cam.headingDeg
          : dir === 'inbound'
          ? 10
          : 190;
        if (angleDiffDeg(carHeadingDeg, expectedLaneHeading) > 55) continue;
      }

      if (distM < bestDistM) {
        bestDistM = distM;
        best = cam;
      }
    }

    if (!best) {
      return { matchedCamera: null, distanceM: null, shouldSpeak: false, passedIds };
    }

    const lastSpoken = cooldownMap && typeof cooldownMap.get === 'function' ? cooldownMap.get(best.id) : null;
    const shouldSpeak = !lastSpoken || nowMs - lastSpoken >= cooldownMs;
    if (shouldSpeak && cooldownMap && typeof cooldownMap.set === 'function') {
      cooldownMap.set(best.id, nowMs);
    }

    return {
      matchedCamera: best,
      distanceM: Math.round(bestDistM),
      shouldSpeak,
      passedIds
    };
  }

  function playSpeedAlertChime() {
    try {
      if (navigator.vibrate) navigator.vibrate([180, 90, 180]);
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      [1046.5, 1318.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.22, ctx.currentTime + i * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.14 + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.14);
        osc.stop(ctx.currentTime + i * 0.14 + 0.25);
      });
    } catch (_) {}
  }

  function formatThaiSpeedAlertText(distanceM, speedLimit) {
    const dist = Math.max(50, Math.round(Number(distanceM) || copilotAlertDistanceM || 500));
    const limit = Number(speedLimit) || 90;
    return `ข้างหน้า ${dist} เมตร จำกัดความเร็ว ${limit}`;
  }

  function speakThaiSpeedAlert(distanceM, speedLimit) {
    try {
      if (!('speechSynthesis' in window)) return;
      const text = formatThaiSpeedAlertText(distanceM, speedLimit);
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'th-TH';
      utter.rate = 1.05;
      window.speechSynthesis.speak(utter);
    } catch (_) {}
  }

  function updateCoPilotSpeedHud(speedKmh) {
    const valEl = document.getElementById('copilot-speed-value');
    const pillEl = document.getElementById('copilot-speed-hud');
    const rounded = Math.max(0, Math.round(Number(speedKmh) || 0));
    if (valEl) valEl.textContent = String(rounded);
    if (pillEl) {
      pillEl.classList.remove('speed-safe', 'speed-warn', 'speed-danger');
      if (rounded > 110) pillEl.classList.add('speed-danger');
      else if (rounded > 90) pillEl.classList.add('speed-warn');
      else pillEl.classList.add('speed-safe');
    }
  }

  function renderCoPilotBanner(camera, distanceM) {
    const banner = document.getElementById('copilot-alert-banner');
    const titleEl = document.getElementById('copilot-alert-title');
    const limitEl = document.getElementById('copilot-alert-limit');
    if (!banner) return;
    if (!camera) {
      banner.classList.add('hidden');
      return;
    }
    if (titleEl) titleEl.textContent = `⚠️ ${distanceM}ม. • จำกัด ${camera.speedLimit || 90}`;
    if (limitEl) limitEl.textContent = String(camera.speedLimit || 90);
    banner.classList.remove('hidden');
  }

  function handleCoPilotGpsUpdate(pos) {
    const lat = pos.coords.latitude;
    const lng = pos.coords.longitude;
    const speedMps = Number.isFinite(pos.coords.speed) && pos.coords.speed >= 0 ? pos.coords.speed : 0;
    const speedKmh = speedMps * 3.6;

    let headingDeg = Number.isFinite(pos.coords.heading) && pos.coords.heading >= 0 ? pos.coords.heading : null;
    if (headingDeg === null && lastGpsFix && speedMps > 1.5) {
      const movedM = haversineKm(lastGpsFix.lat, lastGpsFix.lng, lat, lng) * 1000;
      if (movedM >= 4) {
        headingDeg = calculateBearingDeg(lastGpsFix.lat, lastGpsFix.lng, lat, lng);
      }
    }
    if (headingDeg === null && lastGpsFix && Number.isFinite(lastGpsFix.headingDeg)) {
      headingDeg = lastGpsFix.headingDeg;
    }

    lastGpsFix = { lat, lng, headingDeg, speedKmh, ts: Date.now() };
    updateCoPilotSpeedHud(speedKmh);

    if (leafletMap && typeof window.L !== 'undefined') {
      if (userLocationMarker) leafletMap.removeLayer(userLocationMarker);
      userLocationMarker = window.L.circleMarker([lat, lng], {
        radius: 9,
        color: '#00e5ff',
        fillColor: '#10B981',
        fillOpacity: 0.95,
        weight: 3
      }).addTo(leafletMap);

      if (copilotFollowEnabled) {
        leafletMap.panTo([lat, lng], { animate: true, duration: 0.4 });
      }
      if (copilotRangeSocPct > 0) {
        updateBatteryRangeRing(false);
      }
    }

    if (copilotRadarEnabled && Number.isFinite(headingDeg)) {
      const cameras = getAllRadarPoints().filter((p) => p.kind === 'camera');
      const res = evaluateDirectionalCameraAlert({
        carLat: lat,
        carLng: lng,
        carHeadingDeg: headingDeg,
        cameras,
        maxDistanceM: copilotAlertDistanceM
      });
      if (res.matchedCamera) {
        renderCoPilotBanner(res.matchedCamera, res.distanceM);
        if (res.shouldSpeak) {
          playSpeedAlertChime();
          speakThaiSpeedAlert(copilotAlertDistanceM, res.matchedCamera.speedLimit || 90);
        }
      } else {
        renderCoPilotBanner(null, null);
      }
    }
  }

  function syncCoPilotGpsWatch() {
    const needWatch = copilotRadarEnabled || copilotFollowEnabled;
    if (!needWatch) {
      if (copilotWatchId !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(copilotWatchId);
        copilotWatchId = null;
      }
      renderCoPilotBanner(null, null);
      return;
    }
    if (!navigator.geolocation) {
      showToast('อุปกรณ์ไม่รองรับ GPS สำหรับโหมด Co-Pilot', 'error');
      return;
    }
    if (copilotWatchId === null) {
      copilotWatchId = navigator.geolocation.watchPosition(
        handleCoPilotGpsUpdate,
        () => {},
        { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
      );
    }
  }

  function loadRadarDistancePref() {
    try {
      const v = Number(window.localStorage.getItem(RADAR_DISTANCE_KEY));
      if ([300, 500, 1000].includes(v)) copilotAlertDistanceM = v;
    } catch (_) {}
    document.querySelectorAll('.radar-dist-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.radarDist) === copilotAlertDistanceM);
    });
  }

  function updateBatteryRangeRing(showFeedback = true) {
    if (!rangeRingLayer || !leafletMap || typeof window.L === 'undefined') return;
    rangeRingLayer.clearLayers();
    if (!copilotRangeSocPct || copilotRangeSocPct <= 0) return;

    const vehicle = getActiveVehicle();
    const batteryKwh = Number(vehicle?.specs?.batteryKwh) || 51.9;
    let kmPerKwh = 6.5;
    if (vehicle && vehicle.type === 'EV' && typeof Analytics?.computeFuelioMetrics === 'function') {
      const m = Analytics.computeFuelioMetrics(state.logs, vehicle);
      if (m?.avgEfficiency && m.avgEfficiency > 2 && m.avgEfficiency < 14) {
        kmPerKwh = m.avgEfficiency;
      }
    }
    const safeRangeKm = Math.round(batteryKwh * kmPerKwh * (copilotRangeSocPct / 100) * 0.85);
    const center = lastGpsFix ? [lastGpsFix.lat, lastGpsFix.lng] : [leafletMap.getCenter().lat, leafletMap.getCenter().lng];

    window.L.circle(center, {
      radius: safeRangeKm * 1000,
      color: '#10b981',
      fillColor: '#10b981',
      fillOpacity: 0.1,
      weight: 2,
      dashArray: '8 6'
    }).addTo(rangeRingLayer);

    if (showFeedback) {
      showToast(`🔋 แสดงรัศมีแบต ${copilotRangeSocPct}%: วิ่งปลอดภัยประมาณ ${safeRangeKm} กม. (เผื่อสำรอง 15%)`, 'info');
    }
  }

  async function requestMapWakeLock() {
    try {
      if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
      if (wakeLockSentinel && !wakeLockSentinel.released) return;
      wakeLockSentinel = await navigator.wakeLock.request('screen');
    } catch (_) {}
  }

  async function releaseMapWakeLock() {
    try {
      if (wakeLockSentinel && !wakeLockSentinel.released) {
        await wakeLockSentinel.release();
      }
      wakeLockSentinel = null;
    } catch (_) {}
  }

  // DC Fast Charge 15-Minute Countdown Timer
  function updateTimerDisplay() {
    const mins = Math.floor(timerRemainingSec / 60);
    const secs = timerRemainingSec % 60;
    const disp = document.getElementById('dc-timer-display');
    const prog = document.getElementById('dc-timer-progress');
    if (disp) disp.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    if (prog) {
      const pct = timerTotalSec > 0 ? (timerRemainingSec / timerTotalSec) * 100 : 0;
      prog.style.width = `${pct}%`;
    }
  }

  function playTimerChime() {
    try {
      if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 500]);
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      [880, 1174.66, 1318.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.18, ctx.currentTime + i * 0.18);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.18 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.18);
        osc.stop(ctx.currentTime + i * 0.18 + 0.36);
      });
    } catch (_) {}
  }

  function toggleDcTimer() {
    const startBtn = document.getElementById('btn-timer-start');
    if (timerIntervalId) {
      clearInterval(timerIntervalId);
      timerIntervalId = null;
      if (startBtn) startBtn.textContent = '▶ ดำเนินการต่อ';
      return;
    }

    if (timerRemainingSec <= 0) timerRemainingSec = timerTotalSec;
    if (startBtn) startBtn.textContent = '⏸ พักชั่วคราว';
    timerIntervalId = setInterval(() => {
      timerRemainingSec -= 1;
      updateTimerDisplay();
      if (timerRemainingSec <= 0) {
        clearInterval(timerIntervalId);
        timerIntervalId = null;
        if (startBtn) startBtn.textContent = '▶ เริ่มนับถอยหลัง';
        playTimerChime();
        showToast('⚡ ครบเวลาชาร์จ DC แล้ว! ตรวจสอบระดับแบต 80% และถอดหัวชาร์จได้เลยครับ', 'success');
      }
    }, 1000);
  }

  function setDcTimerMinutes(mins) {
    if (timerIntervalId) {
      clearInterval(timerIntervalId);
      timerIntervalId = null;
      const startBtn = document.getElementById('btn-timer-start');
      if (startBtn) startBtn.textContent = '▶ เริ่มนับถอยหลัง';
    }
    timerTotalSec = mins * 60;
    timerRemainingSec = mins * 60;
    updateTimerDisplay();
  }

  // =========================================================================
  // 8. TAB 3: + จดไว (QUICK LOG MODAL WITH EXPENSE/INCOME TABS, AUTO-KWH, GPS, V2L & OCR)
  // =========================================================================
  const INCOME_STORAGE_PREFIX = 'app_logs_income_';
  const INCOME_CATEGORIES = ['ค่าวิทยากร', 'ค่าพาหนะ', 'ค่าขนส่ง', 'อื่นๆ'];
  const incomeLogsCache = new Map();
  let currentFinancialMonth = '';

  function getTodayLocalDateStr() {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }

  function getCurrentLocalYearMonth() {
    return getTodayLocalDateStr().slice(0, 7);
  }

  function getIncomeStorageKey(carId) {
    return `${INCOME_STORAGE_PREFIX}${carId}`;
  }

  function normalizeIncomeRecord(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const amount = Number(raw.amount);
    if (!Number.isFinite(amount) || amount <= 0) return null;
    const dateStr = typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw.date)
      ? raw.date.slice(0, 10)
      : getTodayLocalDateStr();
    const category = INCOME_CATEGORIES.includes(raw.category) ? raw.category : 'อื่นๆ';
    return {
      id: String(raw.id || `inc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`),
      date: dateStr,
      type: 'income',
      amount: Math.round(amount * 100) / 100,
      category,
      description: String(raw.description || '').trim(),
      ocr_image_ref: raw.ocr_image_ref ? String(raw.ocr_image_ref) : null
    };
  }

  function deduplicateIncomeRecords(list) {
    const map = new Map();
    for (const raw of Array.isArray(list) ? list : []) {
      const clean = normalizeIncomeRecord(raw);
      if (clean) map.set(clean.id, clean);
    }
    return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
  }

  function loadIncomeLogs(carId) {
    if (!carId) return [];
    if (incomeLogsCache.has(carId)) {
      return incomeLogsCache.get(carId).map((x) => ({ ...x }));
    }
    try {
      const raw = window.localStorage.getItem(getIncomeStorageKey(carId));
      if (!raw) {
        incomeLogsCache.set(carId, []);
        return [];
      }
      const parsed = JSON.parse(raw);
      const clean = deduplicateIncomeRecords(parsed);
      incomeLogsCache.set(carId, clean);
      return clean.map((x) => ({ ...x }));
    } catch (_) {
      return [];
    }
  }

  function saveIncomeLogs(carId, list) {
    if (!carId) return false;
    const clean = deduplicateIncomeRecords(list);
    try {
      window.localStorage.setItem(getIncomeStorageKey(carId), JSON.stringify(clean));
      incomeLogsCache.set(carId, clean);
      return true;
    } catch (err) {
      console.warn('Income LocalStorage write warning:', err);
      showToast('พื้นที่จัดเก็บเบราว์เซอร์จำกัด — แนะนำกดส่งออกไฟล์สำรอง JSON ไว้ครับ', 'warning');
      return false;
    }
  }

  function addIncomeLog(carId, entry) {
    const clean = normalizeIncomeRecord(entry);
    if (!carId || !clean) return null;
    const list = loadIncomeLogs(carId);
    const next = deduplicateIncomeRecords([clean, ...list]);
    return saveIncomeLogs(carId, next) ? clean : null;
  }

  function deleteIncomeLog(carId, incomeId) {
    if (!carId || !incomeId) return;
    const list = loadIncomeLogs(carId).filter((item) => item.id !== incomeId);
    saveIncomeLogs(carId, list);
  }

  function collectAllIncomeLogsForExport() {
    const bundle = {};
    const carIds = new Set((state?.vehicles || []).map((v) => v.id).filter(Boolean));
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith(INCOME_STORAGE_PREFIX)) {
          carIds.add(key.slice(INCOME_STORAGE_PREFIX.length));
        }
      }
    } catch (_) {}
    carIds.forEach((carId) => {
      bundle[getIncomeStorageKey(carId)] = loadIncomeLogs(carId);
    });
    return bundle;
  }

  function computeMonthlyFinancialSummary(carId, yearMonth) {
    const ym = /^\d{4}-\d{2}$/.test(yearMonth || '') ? yearMonth : getCurrentLocalYearMonth();
    const expenseLogs = (state?.logs || []).filter(
      (l) => l && l.vehicleId === carId && typeof l.date === 'string' && l.date.slice(0, 7) === ym
    );
    const totalExpense = expenseLogs.reduce((sum, l) => sum + (Number(l.cost) || 0), 0);
    const incomeLogs = loadIncomeLogs(carId).filter((inc) => inc.date.slice(0, 7) === ym);
    const totalIncome = incomeLogs.reduce((sum, inc) => sum + (Number(inc.amount) || 0), 0);
    const netReturn = Math.round((totalIncome - totalExpense) * 100) / 100;
    return {
      month: ym,
      totalExpense: Math.round(totalExpense * 100) / 100,
      totalIncome: Math.round(totalIncome * 100) / 100,
      netReturn,
      incomeEntries: incomeLogs.sort((a, b) => b.date.localeCompare(a.date))
    };
  }

  function setQuickLogEntryTab(tab = 'expense') {
    const isIncome = tab === 'income';
    const expForm = document.getElementById('form-quicklog');
    const incForm = document.getElementById('form-quicklog-income');
    const expBtn = document.getElementById('btn-ql-tab-expense');
    const incBtn = document.getElementById('btn-ql-tab-income');

    expForm?.classList.toggle('hidden', isIncome);
    incForm?.classList.toggle('hidden', !isIncome);
    if (expBtn) {
      expBtn.classList.toggle('active', !isIncome);
      expBtn.setAttribute('aria-selected', String(!isIncome));
    }
    if (incBtn) {
      incBtn.classList.toggle('active', isIncome);
      incBtn.setAttribute('aria-selected', String(isIncome));
    }
  }

  function resetIncomeOcrStatusUi() {
    const box = document.getElementById('inc-ocr-status');
    const preview = document.getElementById('inc-ocr-preview');
    const spinner = document.getElementById('inc-ocr-spinner');
    const msg = document.getElementById('inc-ocr-message');
    const detail = document.getElementById('inc-ocr-detail');
    if (box) box.classList.add('hidden');
    if (preview) {
      preview.src = '';
      preview.classList.add('hidden');
    }
    if (spinner) spinner.classList.remove('hidden');
    if (msg) {
      msg.className = 'text-xs font-bold text-emerald-300 leading-snug';
      msg.textContent = 'กำลังอ่านยอดเงินและวันที่จากสลิป...';
    }
    if (detail) detail.textContent = '';
    document.querySelectorAll('#form-quicklog-income .ocr-autofilled').forEach((el) => {
      el.classList.remove('ocr-autofilled');
    });
  }

  function resetIncomeForm() {
    const dateEl = document.getElementById('inc-date');
    const amountEl = document.getElementById('inc-amount');
    const catEl = document.getElementById('inc-category');
    const descEl = document.getElementById('inc-description');
    const refEl = document.getElementById('inc-ocr-image-ref');
    if (dateEl) dateEl.value = getTodayLocalDateStr();
    if (amountEl) amountEl.value = '';
    if (catEl) catEl.value = 'ค่าวิทยากร';
    if (descEl) descEl.value = '';
    if (refEl) refEl.value = '';
    resetIncomeOcrStatusUi();
  }

  function parseIncomeSlipOcrText(rawText) {
    const text = normalizeThaiDigits(rawText || '').replace(/\r/g, '\n');
    const result = { amount: null, dateStr: null };

    // 1. Parse transfer / receipt amount in THB
    const amountPatterns = [
      /(?:จำนวนเงิน|ยอดโอน|ยอดเงิน|จำนวน|amount|total|net\s*amount)[^\d\n]{0,14}(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})|\d+(?:\.\d{1,2})?)/i,
      /(?:฿|THB)\s*(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)/i,
      /(\d{1,3}(?:,\d{3})*(?:\.\d{2}))\s*(?:บาท|บ\.|THB|฿)/i,
      /(\d+(?:\.\d{1,2})?)\s*(?:บาท|THB)/i
    ];
    for (const re of amountPatterns) {
      const m = text.match(re);
      if (m) {
        const val = parseNumericToken(m[1]);
        if (val !== null && val > 0 && val <= 10000000) {
          result.amount = val;
          break;
        }
      }
    }

    // 2. Parse date (Thai short/full month names, DD/MM/YYYY, or YYYY-MM-DD, supporting Buddhist Era)
    const thaiMonths = {
      'ม.ค.': 1, 'มกราคม': 1,
      'ก.พ.': 2, 'กุมภาพันธ์': 2,
      'มี.ค.': 3, 'มีนาคม': 3,
      'เม.ย.': 4, 'เมษายน': 4,
      'พ.ค.': 5, 'พฤษภาคม': 5,
      'มิ.ย.': 6, 'มิถุนายน': 6,
      'ก.ค.': 7, 'กรกฎาคม': 7,
      'ส.ค.': 8, 'สิงหาคม': 8,
      'ก.ย.': 9, 'กันยายน': 9,
      'ต.ค.': 10, 'ตุลาคม': 10,
      'พ.ย.': 11, 'พฤศจิกายน': 11,
      'ธ.ค.': 12, 'ธันวาคม': 12,
      jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
      jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12
    };

    const normalizeYear = (rawYr) => {
      let yr = parseInt(rawYr, 10);
      if (!Number.isFinite(yr)) return null;
      if (yr < 100) {
        // Thai 2-digit BE year (e.g. 68, 69, 70 => 2568..2570 => 2025..2027) vs AD (25..35)
        yr = yr >= 60 ? 2500 + yr - 543 : 2000 + yr;
      } else if (yr > 2400) {
        yr -= 543;
      }
      return yr >= 2020 && yr <= 2035 ? yr : null;
    };

    const thDateRe = /(\d{1,2})\s*(ม\.ค\.|ก\.พ\.|มี\.ค\.|เม\.ย\.|พ\.ค\.|มิ\.ย\.|ก\.ค\.|ส\.ค\.|ก\.ย\.|ต\.ค\.|พ\.ย\.|ธ\.ค\.|มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\.?\s*(\d{2,4})/i;
    const mThai = text.match(thDateRe);
    if (mThai) {
      const dy = parseInt(mThai[1], 10);
      const moKey = mThai[2].toLowerCase();
      const mo = thaiMonths[mThai[2]] || thaiMonths[moKey] || thaiMonths[moKey.replace(/\.$/, '')];
      const yr = normalizeYear(mThai[3]);
      if (yr && mo && dy >= 1 && dy <= 31) {
        result.dateStr = `${yr}-${String(mo).padStart(2, '0')}-${String(dy).padStart(2, '0')}`;
      }
    }

    if (!result.dateStr) {
      const fallback = parseOcrReceiptText(text, true);
      if (fallback.dateIso) {
        result.dateStr = fallback.dateIso.slice(0, 10);
      }
    }

    return result;
  }

  async function handleIncomeReceiptPhotoSelected(file) {
    if (!file) return;
    const box = document.getElementById('inc-ocr-status');
    const preview = document.getElementById('inc-ocr-preview');
    const spinner = document.getElementById('inc-ocr-spinner');
    const msg = document.getElementById('inc-ocr-message');
    const detail = document.getElementById('inc-ocr-detail');
    const scanBtn = document.getElementById('btn-inc-scan-receipt');
    const refEl = document.getElementById('inc-ocr-image-ref');

    resetIncomeOcrStatusUi();
    if (box) box.classList.remove('hidden');
    if (scanBtn) scanBtn.disabled = true;

    try {
      const { canvas, previewDataUrl } = await preprocessImageForOcr(file);
      if (preview && previewDataUrl) {
        preview.src = previewDataUrl;
        preview.classList.remove('hidden');
      }
      if (refEl) {
        // Store compact reference tag (filename + timestamp) so LocalStorage never bloats
        refEl.value = `ocr:${file.name || 'slip.jpg'}@${Date.now()}`;
      }
      if (detail) detail.textContent = 'กำลังวิเคราะห์ยอดเงินและวันที่จากสลิป...';
      await yieldFrame();

      const rawText = await runOptimizedOcr(canvas, (pct, statusText) => {
        if (!detail) return;
        detail.textContent = pct !== null ? `กำลังอ่านสลิป ${pct}%` : statusText;
      });
      const parsed = parseIncomeSlipOcrText(rawText);
      const tags = [];

      if (parsed.amount !== null) {
        const el = document.getElementById('inc-amount');
        if (el) {
          el.value = parsed.amount.toFixed(2);
          highlightOcrField(el);
        }
        tags.push(`฿${parsed.amount.toFixed(2)}`);
      }
      if (parsed.dateStr) {
        const el = document.getElementById('inc-date');
        if (el) {
          el.value = parsed.dateStr;
          highlightOcrField(el);
        }
        tags.push(parsed.dateStr);
      }

      if (spinner) spinner.classList.add('hidden');
      if (tags.length > 0) {
        if (navigator.vibrate) navigator.vibrate([40, 30, 60]);
        if (msg) {
          msg.className = 'text-xs font-bold text-emerald-300 leading-snug';
          msg.textContent = '✅ อ่านสลิปสำเร็จ! ตรวจสอบความถูกต้องก่อนบันทึก';
        }
        if (detail) detail.textContent = `พบข้อมูล: ${tags.join(' • ')}`;
        showToast('อ่านยอดเงินจากสลิปสำเร็จ! ตรวจสอบก่อนกดบันทึกครับ', 'success');
      } else {
        if (msg) {
          msg.className = 'text-xs font-bold text-amber-300 leading-snug';
          msg.textContent = '⚠️ ยังไม่พบยอดเงินชัดเจนจากภาพ';
        }
        if (detail) detail.textContent = 'สามารถกรอกจำนวนเงินและวันที่ด้านล่างได้ทันทีครับ';
      }
    } catch (err) {
      if (spinner) spinner.classList.add('hidden');
      if (msg) {
        msg.className = 'text-xs font-bold text-amber-300 leading-snug';
        msg.textContent = '⚠️ โหมดสแกน OCR ไม่พร้อมใช้งานชั่วคราว';
      }
      if (detail) detail.textContent = `${err?.message || 'ไม่สามารถอ่านภาพได้'} — กรอกข้อมูลด้วยตนเองได้เลยครับ`;
    } finally {
      if (scanBtn) scanBtn.disabled = false;
    }
  }

  function handleQuickLogIncomeSubmit(e) {
    e.preventDefault();
    const vehicle = getActiveVehicle();
    if (!vehicle) return;

    const dateVal = document.getElementById('inc-date')?.value || getTodayLocalDateStr();
    const amountVal = parseFloat(document.getElementById('inc-amount')?.value);
    const categoryVal = document.getElementById('inc-category')?.value || 'อื่นๆ';
    const descriptionVal = document.getElementById('inc-description')?.value.trim() || '';
    const ocrRefVal = document.getElementById('inc-ocr-image-ref')?.value.trim() || null;

    if (!Number.isFinite(amountVal) || amountVal <= 0) {
      showToast('กรุณากรอกจำนวนเงิน (บาท) ให้ถูกต้องครับ', 'error');
      return;
    }

    const saved = addIncomeLog(vehicle.id, {
      date: dateVal,
      type: 'income',
      amount: amountVal,
      category: categoryVal,
      description: descriptionVal,
      ocr_image_ref: ocrRefVal
    });

    if (!saved) {
      showToast('ไม่สามารถบันทึกรายรับได้ กรุณาตรวจสอบข้อมูล', 'error');
      return;
    }

    // Sync monthly summary picker to the logged income's month so user sees it immediately
    currentFinancialMonth = saved.date.slice(0, 7);
    closeModal('modal-quicklog');
    renderAll();
    showToast(`💰 บันทึกรายรับ ${saved.category} +฿${formatNum(saved.amount, 2)} เรียบร้อยแล้ว!`, 'success');
  }

  function openQuickLogModal(defaultTab = 'expense') {
    const vehicle = getActiveVehicle();
    if (!vehicle) {
      openModal('modal-onboarding');
      return;
    }
    const isEv = vehicle.type === 'EV';

    document.getElementById('ql-vehicle-subtitle').textContent = `กำลังบันทึกให้: ${vehicle.name} (${vehicle.plate})`;
    document.getElementById('ql-prev-odo-hint').textContent = `(ล่าสุด ${formatNum(vehicle.odometer)} กม.)`;
    document.getElementById('ql-odometer').value = vehicle.odometer || '';

    // Set local datetime
    const now = new Date();
    const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    document.getElementById('ql-date').value = localIso;

    // Toggle EV vs Fuel fields
    document.getElementById('ql-ev-mode-row').classList.toggle('hidden', !isEv);
    document.getElementById('ql-ev-fields').classList.toggle('hidden', !isEv);
    document.getElementById('ql-fuel-fields').classList.toggle('hidden', isEv);
    document.getElementById('ql-charging-preset-row')?.classList.toggle('hidden', !isEv);

    if (isEv) {
      syncPresetRatesUi();
      const presetSel = document.getElementById('log-charging-source-preset');
      if (presetSel) presetSel.value = 'public-station';
      document.getElementById('ql-preset-hint')?.classList.add('hidden');
      setQuickLogMode('CHARGE');
      document.getElementById('ql-soc-before').value = '';
      document.getElementById('ql-soc-after').value = '';
      document.getElementById('ql-kwh').value = '';
      document.getElementById('ql-ev-unitprice').value = state.settings?.evDcAvgTariff || 7.5;
      document.getElementById('ql-ev-cost').value = '';
    } else {
      document.getElementById('ql-mode').value = 'FUEL';
      document.getElementById('ql-liters').value = '';
      document.getElementById('ql-fuel-price').value = state.settings?.dieselRefPrice || 32.94;
      document.getElementById('ql-fuel-cost').value = '';
      document.getElementById('ql-checkboxes-row').classList.remove('hidden');
    }

    document.getElementById('ql-station').value = '';
    document.getElementById('ql-lat').value = '';
    document.getElementById('ql-lng').value = '';
    document.getElementById('ql-isfull').checked = true;
    document.getElementById('ql-ismissed').checked = false;
    document.getElementById('ql-note').value = '';

    // Reset OCR banners & v2.2.0 Income form
    resetOcrStatusUi();
    resetIncomeForm();
    setQuickLogEntryTab(defaultTab === 'income' ? 'income' : 'expense');

    const modalSheet = document.querySelector('#modal-quicklog .modal-sheet');
    if (modalSheet) modalSheet.scrollTop = 0;

    // Populate Trip Dropdown
    const tripSel = document.getElementById('ql-trip');
    tripSel.innerHTML =
      `<option value="">— ไม่ผูกกับทริป —</option>` +
      state.trips.map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}</option>`).join('');

    openModal('modal-quicklog');
  }

  function setQuickLogMode(mode) {
    document.getElementById('ql-mode').value = mode;
    const isV2l = mode === 'V2L';
    document.getElementById('btn-ql-mode-charge').classList.toggle('active', !isV2l);
    document.getElementById('btn-ql-mode-v2l').classList.toggle('active', isV2l);
    document.getElementById('ql-checkboxes-row').classList.toggle('hidden', isV2l);
    document.getElementById('ql-charging-preset-row')?.classList.toggle('hidden', isV2l);

    const hint = document.getElementById('ql-ev-calc-hint');
    const vehicle = getActiveVehicle();
    const cap = Number(vehicle.specs?.batteryKwh) || 51.9;
    if (hint) {
      hint.textContent = isV2l
        ? `โหมดจ่ายไฟออก: ใส่ % แบตก่อน-หลัง (เช่น 80% → 65%) ระบบจะคำนวณ kWh ที่จ่ายออกให้จากแบต ${cap} kWh โดยไม่กระทบค่าเฉลี่ยขับขี่`
        : `คำนวณอัตโนมัติจากแบต ${vehicle.specs?.batteryChemistry || 'LFP'} ${cap} kWh (สามารถแก้ตัวเลขหน้าตู้ชาร์จจริงได้)`;
    }
  }

  // =========================================================================
  // 8A-2. v1.8.7 HOMESTAY DUAL-METER & EMERGENCY ROADSIDE PRESETS
  // =========================================================================
  const PRESET_RATES_KEY = 'k_preset_rates';
  const DEFAULT_PRESET_RATES = {
    normal: 4.70,
    touOffPeak: 2.65,
    touOnPeak: 5.80,
    emergency: 5.00
  };

  function loadPresetRates() {
    try {
      const raw = window.localStorage.getItem(PRESET_RATES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          normal: Number(parsed.normal) > 0 ? Number(parsed.normal) : DEFAULT_PRESET_RATES.normal,
          touOffPeak: Number(parsed.touOffPeak) > 0 ? Number(parsed.touOffPeak) : DEFAULT_PRESET_RATES.touOffPeak,
          touOnPeak: Number(parsed.touOnPeak) > 0 ? Number(parsed.touOnPeak) : DEFAULT_PRESET_RATES.touOnPeak,
          emergency: Number(parsed.emergency) > 0 ? Number(parsed.emergency) : DEFAULT_PRESET_RATES.emergency
        };
      }
    } catch (_) {}
    return { ...DEFAULT_PRESET_RATES };
  }

  function savePresetRates(rates) {
    try {
      window.localStorage.setItem(PRESET_RATES_KEY, JSON.stringify(rates));
    } catch (_) {}
  }

  function syncPresetRatesUi() {
    const rates = loadPresetRates();

    // 1. Update Settings tab inputs
    const inNormal = document.getElementById('setting-rate-normal');
    const inOff = document.getElementById('setting-rate-tou-offpeak');
    const inOn = document.getElementById('setting-rate-tou-onpeak');
    if (inNormal) inNormal.value = rates.normal.toFixed(2);
    if (inOff) inOff.value = rates.touOffPeak.toFixed(2);
    if (inOn) inOn.value = rates.touOnPeak.toFixed(2);

    // 2. Sync Quick Log dropdown options & data-rate attributes
    const sel = document.getElementById('log-charging-source-preset');
    if (!sel) return;
    const optNormal = sel.querySelector('option[value="homestay-normal"]');
    const optOff = sel.querySelector('option[value="homestay-tou-offpeak"]');
    const optOn = sel.querySelector('option[value="homestay-tou-onpeak"]');
    const optEmerg = sel.querySelector('option[value="emergency-roadside"]');

    if (optNormal) {
      optNormal.dataset.rate = rates.normal.toFixed(2);
      optNormal.textContent = `🏠 โฮมสเตย์ท้องตมใหญ่ - มิเตอร์ธรรมดา (${rates.normal.toFixed(2)} ฿/หน่วย)`;
    }
    if (optOff) {
      optOff.dataset.rate = rates.touOffPeak.toFixed(2);
      optOff.textContent = `🌙 โฮมสเตย์ท้องตมใหญ่ - TOU Off-Peak (${rates.touOffPeak.toFixed(2)} ฿/หน่วย)`;
    }
    if (optOn) {
      optOn.dataset.rate = rates.touOnPeak.toFixed(2);
      optOn.textContent = `☀️ โฮมสเตย์ท้องตมใหญ่ - TOU On-Peak (${rates.touOnPeak.toFixed(2)} ฿/หน่วย)`;
    }
    if (optEmerg) {
      optEmerg.dataset.rate = rates.emergency.toFixed(2);
    }
  }

  function applyChargingSourcePreset(presetVal) {
    const sel = document.getElementById('log-charging-source-preset');
    const opt = sel?.querySelector(`option[value="${presetVal}"]`);
    const stationEl = document.getElementById('ql-station');
    const rateEl = document.getElementById('ql-ev-unitprice');
    const kwhEl = document.getElementById('ql-kwh');
    const costEl = document.getElementById('ql-ev-cost');
    const presetHint = document.getElementById('ql-preset-hint');

    const isEmergency = presetVal === 'emergency-roadside';
    presetHint?.classList.toggle('hidden', !isEmergency);

    if (
      presetVal === 'homestay-normal' ||
      presetVal === 'homestay-tou-offpeak' ||
      presetVal === 'homestay-tou-onpeak'
    ) {
      const rate = parseFloat(opt?.dataset?.rate || '4.70');
      const loc = opt?.dataset?.location || 'โฮมสเตย์ท้องตมใหญ่';
      if (stationEl) stationEl.value = loc;
      if (rateEl) rateEl.value = rate.toFixed(2);
      const kwh = parseFloat(kwhEl?.value);
      if (!Number.isNaN(kwh) && kwh > 0 && costEl) {
        costEl.value = (kwh * rate).toFixed(2);
      }
      return;
    }

    if (isEmergency) {
      const rate = parseFloat(opt?.dataset?.rate || '5.00');
      if (stationEl) stationEl.value = 'ชาร์จฉุกเฉินริมทาง';
      if (rateEl) rateEl.value = rate.toFixed(2);
      const kwh = parseFloat(kwhEl?.value);
      const cost = parseFloat(costEl?.value);
      if (!Number.isNaN(cost) && cost > 0 && !Number.isNaN(kwh) && kwh > 0 && rateEl) {
        rateEl.value = (cost / kwh).toFixed(2);
      } else if (!Number.isNaN(cost) && cost > 0 && rate > 0 && kwhEl) {
        kwhEl.value = (cost / rate).toFixed(2);
      } else if (!Number.isNaN(kwh) && kwh > 0 && costEl) {
        costEl.value = (kwh * rate).toFixed(2);
      }
      return;
    }

    if (presetVal === 'public-station') {
      if (rateEl) rateEl.value = (state.settings?.evDcAvgTariff || 7.5).toFixed(2);
      const curSt = stationEl?.value || '';
      if (curSt.startsWith('โฮมสเตย์ท้องตมใหญ่') || curSt === 'ชาร์จฉุกเฉินริมทาง') {
        stationEl.value = '';
      }
      autoComputeEvCost('rate');
    }
  }

  function hasSocPairEntered() {
    const b = parseFloat(document.getElementById('ql-soc-before')?.value);
    const a = parseFloat(document.getElementById('ql-soc-after')?.value);
    return !Number.isNaN(b) && !Number.isNaN(a) && a > b;
  }

  function autoComputeEvKwh() {
    const vehicle = getActiveVehicle();
    const cap = Number(vehicle.specs?.batteryKwh) || 51.9;
    const mode = document.getElementById('ql-mode').value;
    const before = parseFloat(document.getElementById('ql-soc-before').value);
    const after = parseFloat(document.getElementById('ql-soc-after').value);

    if (!Number.isNaN(before) && !Number.isNaN(after)) {
      const deltaPct = mode === 'V2L' ? Math.max(0, before - after) : Math.max(0, after - before);
      const computedKwh = (cap * deltaPct) / 100;
      document.getElementById('ql-kwh').value = computedKwh.toFixed(2);

      const preset = document.getElementById('log-charging-source-preset')?.value || 'public-station';
      const existingCost = parseFloat(document.getElementById('ql-ev-cost')?.value);
      if (mode !== 'V2L' && preset === 'emergency-roadside' && !Number.isNaN(existingCost) && existingCost > 0 && computedKwh > 0) {
        // Emergency roadside with flat fee + battery % gained -> derive effective rate (฿/kWh)
        document.getElementById('ql-ev-unitprice').value = (existingCost / computedKwh).toFixed(2);
      } else {
        autoComputeEvCost('kwh');
      }
    }
  }

  function autoComputeEvCost(source = 'kwh') {
    const mode = document.getElementById('ql-mode').value;
    if (mode === 'V2L') {
      document.getElementById('ql-ev-cost').value = '0';
      return;
    }
    const preset = document.getElementById('log-charging-source-preset')?.value || 'public-station';
    const kwhEl = document.getElementById('ql-kwh');
    const rateEl = document.getElementById('ql-ev-unitprice');
    const costEl = document.getElementById('ql-ev-cost');

    const kwh = parseFloat(kwhEl.value);
    const rate = parseFloat(rateEl.value);
    const cost = parseFloat(costEl.value);

    if (source === 'cost') {
      if (Number.isNaN(cost) || cost <= 0) return;
      if (hasSocPairEntered() && !Number.isNaN(kwh) && kwh > 0) {
        // Battery % gained is known -> derive effective rate (฿/kWh)
        rateEl.value = (cost / kwh).toFixed(2);
      } else if (preset === 'emergency-roadside' && !Number.isNaN(rate) && rate > 0) {
        // Emergency flat-fee + rate -> derive kWh (e.g. 200 ฿ / 5 ฿ = 40.00 kWh)
        kwhEl.value = (cost / rate).toFixed(2);
      } else if (!Number.isNaN(kwh) && kwh > 0) {
        // Standard reverse rate calculation when kWh is already entered
        rateEl.value = (cost / kwh).toFixed(2);
      } else if (!Number.isNaN(rate) && rate > 0) {
        kwhEl.value = (cost / rate).toFixed(2);
      }
      return;
    }

    if (source === 'rate') {
      if (!Number.isNaN(kwh) && kwh > 0 && !Number.isNaN(rate)) {
        costEl.value = (kwh * rate).toFixed(2);
      } else if (preset === 'emergency-roadside' && !Number.isNaN(cost) && cost > 0 && !Number.isNaN(rate) && rate > 0) {
        kwhEl.value = (cost / rate).toFixed(2);
      }
      return;
    }

    // source === 'kwh'
    if (!Number.isNaN(kwh) && kwh > 0 && !Number.isNaN(rate)) {
      costEl.value = (kwh * rate).toFixed(2);
    }
  }

  function autoComputeFuelCost(source) {
    const litersEl = document.getElementById('ql-liters');
    const priceEl = document.getElementById('ql-fuel-price');
    const costEl = document.getElementById('ql-fuel-cost');

    const liters = parseFloat(litersEl.value);
    const price = parseFloat(priceEl.value);
    const cost = parseFloat(costEl.value);

    if (source === 'cost' && !Number.isNaN(cost) && !Number.isNaN(price) && price > 0) {
      litersEl.value = (cost / price).toFixed(2);
    } else if (!Number.isNaN(liters) && !Number.isNaN(price)) {
      costEl.value = (liters * price).toFixed(2);
    }
  }

  function detectGpsForStation() {
    if (!navigator.geolocation) {
      showToast('อุปกรณ์นี้ไม่รองรับ GPS', 'error');
      return;
    }
    showToast('กำลังค้นหาพิกัด GPS และสถานีใกล้เคียง...', 'info');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        document.getElementById('ql-lat').value = latitude.toFixed(6);
        document.getElementById('ql-lng').value = longitude.toFixed(6);

        // Find nearest station in our Southern Highway radar within ~15 km
        let nearest = null;
        let minDist = Infinity;
        RADAR_POINTS.filter((p) => p.kind === 'charger').forEach((st) => {
          const d = Math.hypot(st.lat - latitude, st.lng - longitude) * 111; // rough km
          if (d < minDist) {
            minDist = d;
            nearest = st;
          }
        });

        const stationInput = document.getElementById('ql-station');
        if (nearest && minDist <= 15) {
          stationInput.value = nearest.name;
          showToast(`พบสถานีใกล้คุณ (~${minDist.toFixed(1)} กม.): ${nearest.name}`, 'success');
        } else {
          stationInput.value = `GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`;
          showToast('บันทึกพิกัด GPS ปัจจุบันเรียบร้อยแล้ว', 'success');
        }
      },
      () => {
        showToast('ไม่สามารถดึง GPS ได้ โปรดอนุญาตสิทธิ์ตำแหน่งหรือพิมพ์ชื่อสถานีเอง', 'warning');
      },
      { enableHighAccuracy: true, timeout: 9000 }
    );
  }

  // =========================================================================
  // 8B. v1.5.0 ONE-TAP PHOTO OCR (CHARGER DISPLAY, BANK SLIP & ODOMETER)
  // =========================================================================
  function resetOcrStatusUi() {
    const box = document.getElementById('ql-ocr-status');
    const preview = document.getElementById('ql-ocr-preview');
    const spinner = document.getElementById('ql-ocr-spinner');
    const msg = document.getElementById('ql-ocr-message');
    const detail = document.getElementById('ql-ocr-detail');
    if (box) box.classList.add('hidden');
    if (preview) {
      preview.src = '';
      preview.classList.add('hidden');
    }
    if (spinner) spinner.classList.remove('hidden');
    if (msg) {
      msg.className = 'text-xs font-bold text-sky-300 leading-snug';
      msg.textContent = 'กำลังอ่านตัวเลขจากภาพถ่าย...';
    }
    if (detail) detail.textContent = '';
    document.querySelectorAll('#form-quicklog .ocr-autofilled').forEach((el) => {
      el.classList.remove('ocr-autofilled');
    });
  }

  function highlightOcrField(el) {
    if (!el) return;
    el.classList.remove('ocr-autofilled');
    void el.offsetWidth;
    el.classList.add('ocr-autofilled');
    setTimeout(() => el.classList.remove('ocr-autofilled'), 4500);
  }

  function ensureTesseractLoaded() {
    if (window.Tesseract && typeof window.Tesseract.recognize === 'function') {
      return Promise.resolve(window.Tesseract);
    }
    return new Promise((resolve, reject) => {
      const existing = document.querySelector('script[src*="tesseract.min.js"]');
      const onReady = () => {
        if (window.Tesseract && typeof window.Tesseract.recognize === 'function') {
          resolve(window.Tesseract);
        } else {
          reject(new Error('ไม่สามารถโหลดตัวอ่านภาพได้'));
        }
      };
      if (existing) {
        const started = Date.now();
        const timer = setInterval(() => {
          if (window.Tesseract && typeof window.Tesseract.recognize === 'function') {
            clearInterval(timer);
            resolve(window.Tesseract);
          } else if (Date.now() - started > 10000) {
            clearInterval(timer);
            reject(new Error('โหลดตัวอ่านภาพช้าเกินกำหนด (อาจอยู่ในโหมดออฟไลน์)'));
          }
        }, 200);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
      script.crossOrigin = 'anonymous';
      script.onload = onReady;
      script.onerror = () => reject(new Error('ไม่สามารถเชื่อมต่ออินเทอร์เน็ตเพื่อโหลดตัวอ่านภาพ'));
      document.head.appendChild(script);
    });
  }

  // v2.3.0 Non-Blocking Optimized OCR Pipeline (Off-Main-Thread Decode + Tiny Preview + Singleton Worker + Throttled Progress)
  let sharedOcrWorkerPromise = null;
  let sharedOcrWorkerLang = null;

  function yieldFrame() {
    return new Promise((resolve) => {
      if (typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(() => setTimeout(resolve, 0));
      } else {
        setTimeout(resolve, 0);
      }
    });
  }

  async function preprocessImageForOcr(file) {
    const drawToCanvases = (source, srcW, srcH) => {
      const maxDim = 1080;
      let width = srcW;
      let height = srcH;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { alpha: false });
      ctx.drawImage(source, 0, 0, width, height);

      // Tiny 120px thumbnail avoids main-thread lag from encoding a full-res base64 dataURL
      const thumbMax = 120;
      const tRatio = Math.min(1, thumbMax / Math.max(width, height));
      const thumb = document.createElement('canvas');
      thumb.width = Math.max(1, Math.round(width * tRatio));
      thumb.height = Math.max(1, Math.round(height * tRatio));
      thumb.getContext('2d')?.drawImage(canvas, 0, 0, thumb.width, thumb.height);
      const previewDataUrl = thumb.toDataURL('image/jpeg', 0.65);
      return { canvas, previewDataUrl };
    };

    // Prefer hardware-accelerated off-main-thread createImageBitmap when available
    if (typeof window.createImageBitmap === 'function') {
      try {
        const bitmap = await window.createImageBitmap(file);
        const out = drawToCanvases(bitmap, bitmap.width, bitmap.height);
        if (typeof bitmap.close === 'function') bitmap.close();
        return out;
      } catch (_) {}
    }

    return new Promise((resolve) => {
      const objUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          resolve(drawToCanvases(img, img.naturalWidth || img.width, img.naturalHeight || img.height));
        } catch (_) {
          resolve({ canvas: file, previewDataUrl: '' });
        } finally {
          URL.revokeObjectURL(objUrl);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve({ canvas: file, previewDataUrl: '' });
      };
      img.src = objUrl;
    });
  }

  async function runOptimizedOcr(canvasOrFile, onProgress) {
    const TesseractLib = await ensureTesseractLoaded();
    let lastEmitAt = 0;
    const throttledLogger = (m) => {
      const now = Date.now();
      if (now - lastEmitAt < 150) return;
      lastEmitAt = now;
      if (typeof onProgress !== 'function') return;
      if (m.status === 'recognizing text' && typeof m.progress === 'number') {
        onProgress(Math.round(m.progress * 100), '');
      } else if (m.status && m.status.includes('loading')) {
        onProgress(null, 'กำลังโหลดชุดข้อมูลภาษา OCR...');
      }
    };

    // Reuse cached Tesseract v5 worker when createWorker is available to avoid repeated WASM cold-starts
    if (typeof TesseractLib.createWorker === 'function') {
      const ensureWorker = async (lang) => {
        if (!sharedOcrWorkerPromise || sharedOcrWorkerLang !== lang) {
          sharedOcrWorkerLang = lang;
          sharedOcrWorkerPromise = TesseractLib.createWorker(lang, 1, { logger: throttledLogger }).catch((err) => {
            sharedOcrWorkerPromise = null;
            sharedOcrWorkerLang = null;
            throw err;
          });
        }
        return sharedOcrWorkerPromise;
      };
      try {
        const worker = await ensureWorker('tha+eng');
        const out = await worker.recognize(canvasOrFile);
        return out?.data?.text || '';
      } catch (_) {
        sharedOcrWorkerPromise = null;
        sharedOcrWorkerLang = null;
        const worker = await ensureWorker('eng');
        const out = await worker.recognize(canvasOrFile);
        return out?.data?.text || '';
      }
    }

    try {
      const out = await TesseractLib.recognize(canvasOrFile, 'tha+eng', { logger: throttledLogger });
      return out?.data?.text || '';
    } catch (_) {
      const out = await TesseractLib.recognize(canvasOrFile, 'eng', { logger: throttledLogger });
      return out?.data?.text || '';
    }
  }

  function normalizeThaiDigits(str) {
    const map = { '๐': '0', '๑': '1', '๒': '2', '๓': '3', '๔': '4', '๕': '5', '๖': '6', '๗': '7', '๘': '8', '๙': '9' };
    return String(str || '').replace(/[๐-๙]/g, (ch) => map[ch] || ch);
  }

  function parseNumericToken(raw) {
    if (!raw) return null;
    const cleaned = String(raw).replace(/,/g, '').replace(/\s+/g, '');
    const num = parseFloat(cleaned);
    return Number.isFinite(num) ? num : null;
  }

  /**
   * Client-side OCR parser for:
   *  - EV DC/AC charger displays (kWh, SOC%, THB, time)
   *  - Thai mobile banking slips & charging receipts (THB, kWh/หน่วย, date/time, operator)
   *  - Fuel receipts (Liters, THB, Baht/L)
   *  - Vehicle instrument clusters (Odometer km)
   */
  function parseOcrReceiptText(rawText, isEv = true) {
    const text = normalizeThaiDigits(rawText).replace(/\r/g, '\n');
    const result = {
      energy: null,
      cost: null,
      unitPrice: null,
      odometer: null,
      socBefore: null,
      socAfter: null,
      dateIso: null,
      station: null
    };

    // 1. Energy (kWh for EV, Liters for Fuel)
    if (isEv) {
      const kwhPatterns = [
        /(\d{1,3}(?:,\d{3})*(?:\.\d{1,3})?)\s*(?:k\s*w\s*h|kw\.?h|หน่วย)/i,
        /(?:energy|charging\s*energy|delivered|ปริมาณไฟ|พลังงาน|จำนวนหน่วย)[^\d\n]{0,18}(\d{1,3}(?:\.\d{1,3})?)/i
      ];
      for (const pat of kwhPatterns) {
        const m = text.match(pat);
        if (m) {
          const val = parseNumericToken(m[1]);
          if (val !== null && val > 0 && val <= 250) {
            result.energy = val;
            break;
          }
        }
      }
    } else {
      const literPatterns = [
        /(\d{1,3}(?:\.\d{1,3})?)\s*(?:liters?|litres?|ltr|ลิตร|\bL\b)/i,
        /(?:volume|qty|ปริมาณ)[^\d\n]{0,16}(\d{1,3}(?:\.\d{1,3})?)/i
      ];
      for (const pat of literPatterns) {
        const m = text.match(pat);
        if (m) {
          const val = parseNumericToken(m[1]);
          if (val !== null && val > 0 && val <= 150) {
            result.energy = val;
            break;
          }
        }
      }
    }

    // 2. Total Cost / THB
    const costPatterns = [
      /(?:รวมทั้งสิ้น|ยอดชำระ|จำนวนเงิน|ยอดโอน|ยอดสุทธิ|ราคาสุทธิ|net\s*total|grand\s*total|total\s*amount|total|amount)[^\d\n]{0,20}(?:฿|thb|บาท)?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)/i,
      /(?:฿|thb)\s*(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)/i,
      /(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)\s*(?:บาท|thb|฿)/i
    ];
    for (const pat of costPatterns) {
      const m = text.match(pat);
      if (m) {
        const val = parseNumericToken(m[1]);
        if (val !== null && val > 0 && val <= 50000) {
          result.cost = val;
          break;
        }
      }
    }

    // 3. Unit Price (auto-compute Cost / Energy when both exist, else look for explicit rate)
    if (result.cost !== null && result.energy !== null && result.energy > 0) {
      result.unitPrice = Number((result.cost / result.energy).toFixed(2));
    } else {
      const rateMatch = text.match(/(\d{1,2}(?:\.\d{1,2})?)\s*(?:฿|บาท|thb)\s*\/\s*(?:kwh|หน่วย|l|ลิตร)/i);
      if (rateMatch) {
        const r = parseNumericToken(rateMatch[1]);
        if (r !== null && r > 0 && r < 100) result.unitPrice = r;
      }
    }

    // 4. SOC % Before/After (EV Charger Display)
    if (isEv) {
      const socRange = text.match(/(\d{1,3})\s*%\s*(?:->|→|–|-|to)\s*(\d{1,3})\s*%/i);
      if (socRange) {
        const b = parseInt(socRange[1], 10);
        const a = parseInt(socRange[2], 10);
        if (b >= 0 && b <= 100 && a >= 0 && a <= 100) {
          result.socBefore = b;
          result.socAfter = a;
        }
      } else {
        const socSingle = text.match(/(?:soc|battery|แบต)[^\d\n]{0,12}(\d{1,3})\s*%/i);
        if (socSingle) {
          const s = parseInt(socSingle[1], 10);
          if (s >= 0 && s <= 100) result.socAfter = s;
        }
      }
    }

    // 5. Odometer Reading (Instrument Cluster or Service Slip)
    const odoPatterns = [
      /(?:odo|odometer|เลขไมล์|ระยะทางรวม)[^\d\n]{0,14}(\d{1,3}(?:,\d{3})+|\d{1,6})/i,
      /\b(\d{3,6})\s*(?:km|กม\.?)\b/i
    ];
    for (const pat of odoPatterns) {
      const m = text.match(pat);
      if (m) {
        const val = parseNumericToken(m[1]);
        if (val !== null && val >= 0 && val <= 999999) {
          result.odometer = Math.round(val);
          break;
        }
      }
    }

    // 6. Date & Time (Supports DD/MM/YYYY, YYYY-MM-DD, and Thai BE years like 2569 -> 2026)
    const dtSlash = text.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})(?:[^\d\n]{1,6}(\d{1,2}):(\d{2}))?/);
    const dtIso = text.match(/(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})(?:[T\s]+(\d{1,2}):(\d{2}))?/);
    if (dtIso) {
      let yr = parseInt(dtIso[1], 10);
      if (yr > 2400) yr -= 543;
      const mo = parseInt(dtIso[2], 10);
      const dy = parseInt(dtIso[3], 10);
      const hr = dtIso[4] !== undefined ? parseInt(dtIso[4], 10) : new Date().getHours();
      const mn = dtIso[5] !== undefined ? parseInt(dtIso[5], 10) : new Date().getMinutes();
      if (yr >= 2020 && yr <= 2035 && mo >= 1 && mo <= 12 && dy >= 1 && dy <= 31) {
        result.dateIso = `${yr}-${String(mo).padStart(2, '0')}-${String(dy).padStart(2, '0')}T${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')}`;
      }
    } else if (dtSlash) {
      const dy = parseInt(dtSlash[1], 10);
      const mo = parseInt(dtSlash[2], 10);
      let yr = parseInt(dtSlash[3], 10);
      if (yr < 100) yr += 2000;
      if (yr > 2400) yr -= 543;
      const hr = dtSlash[4] !== undefined ? parseInt(dtSlash[4], 10) : new Date().getHours();
      const mn = dtSlash[5] !== undefined ? parseInt(dtSlash[5], 10) : new Date().getMinutes();
      if (yr >= 2020 && yr <= 2035 && mo >= 1 && mo <= 12 && dy >= 1 && dy <= 31) {
        result.dateIso = `${yr}-${String(mo).padStart(2, '0')}-${String(dy).padStart(2, '0')}T${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')}`;
      }
    }

    // 7. Operator / Station Detection (v1.9.0 EVAT Consortium Networks)
    const stationRules = [
      { re: /altervim|อัลเทอร์วิม|lotus.*super\s*charge/i, name: 'Altervim Super Charge' },
      { re: /charge\+|charge\s*plus|shell\s*recharge/i, name: 'Shell Recharge / Charge+' },
      { re: /elexa|egat|กฟผ/i, name: 'EleXA EGAT' },
      { re: /pea\s*volta|volta|การไฟฟ้าส่วนภูมิภาค/i, name: 'PEA VOLTA' },
      { re: /pluz|ev\s*station|ปตท\.?\s*ev|ptt\s*pluz/i, name: 'PTT EV Station PluZ' },
      { re: /evolt/i, name: 'Evolt' },
      { re: /r[eê]ver|sharger/i, name: 'RÊVERSharger' },
      { re: /bluport/i, name: 'Bluport EV Station' },
      { re: /bangchak|บางจาก/i, name: 'บางจาก' },
      { re: /\bptt\b|ปตท/i, name: 'ปตท.' },
      { re: /\bshell\b|เชลล์/i, name: 'Shell' },
      { re: /\bpt\b|พีที/i, name: 'PT Station' }
    ];
    for (const rule of stationRules) {
      if (rule.re.test(text)) {
        result.station = rule.name;
        break;
      }
    }

    return result;
  }

  async function handleReceiptPhotoSelected(file) {
    if (!file) return;

    const vehicle = getActiveVehicle();
    const isEv = vehicle.type === 'EV';
    const box = document.getElementById('ql-ocr-status');
    const preview = document.getElementById('ql-ocr-preview');
    const spinner = document.getElementById('ql-ocr-spinner');
    const msg = document.getElementById('ql-ocr-message');
    const detail = document.getElementById('ql-ocr-detail');
    const scanBtn = document.getElementById('btn-scan-receipt');

    resetOcrStatusUi();
    if (box) box.classList.remove('hidden');
    if (scanBtn) scanBtn.disabled = true;

    try {
      const { canvas, previewDataUrl } = await preprocessImageForOcr(file);
      if (preview && previewDataUrl) {
        preview.src = previewDataUrl;
        preview.classList.remove('hidden');
      }
      if (detail) detail.textContent = 'กำลังเตรียมตัวอ่านภาษาไทยและตัวเลข...';
      await yieldFrame();

      const rawText = await runOptimizedOcr(canvas, (pct, statusText) => {
        if (!detail) return;
        detail.textContent = pct !== null ? `กำลังวิเคราะห์ภาพถ่าย ${pct}%` : statusText;
      });
      const parsed = parseOcrReceiptText(rawText, isEv);
      const filledTags = [];

      if (isEv) {
        if (parsed.socBefore !== null) {
          const el = document.getElementById('ql-soc-before');
          el.value = parsed.socBefore;
          highlightOcrField(el);
        }
        if (parsed.socAfter !== null) {
          const el = document.getElementById('ql-soc-after');
          el.value = parsed.socAfter;
          highlightOcrField(el);
          filledTags.push(`แบต ${parsed.socAfter}%`);
        }
        if (parsed.energy !== null) {
          const el = document.getElementById('ql-kwh');
          el.value = parsed.energy.toFixed(2);
          highlightOcrField(el);
          filledTags.push(`${parsed.energy.toFixed(2)} kWh`);
        }
        if (parsed.cost !== null) {
          const el = document.getElementById('ql-ev-cost');
          el.value = parsed.cost.toFixed(2);
          highlightOcrField(el);
          filledTags.push(`฿${parsed.cost.toFixed(2)}`);
        }
        if (parsed.unitPrice !== null) {
          const el = document.getElementById('ql-ev-unitprice');
          el.value = parsed.unitPrice.toFixed(2);
          highlightOcrField(el);
          filledTags.push(`฿${parsed.unitPrice.toFixed(2)}/หน่วย`);
        } else if (parsed.energy !== null && parsed.cost === null) {
          autoComputeEvCost();
        }
      } else {
        if (parsed.energy !== null) {
          const el = document.getElementById('ql-liters');
          el.value = parsed.energy.toFixed(2);
          highlightOcrField(el);
          filledTags.push(`${parsed.energy.toFixed(2)} ลิตร`);
        }
        if (parsed.cost !== null) {
          const el = document.getElementById('ql-fuel-cost');
          el.value = parsed.cost.toFixed(2);
          highlightOcrField(el);
          filledTags.push(`฿${parsed.cost.toFixed(2)}`);
        }
        if (parsed.unitPrice !== null) {
          const el = document.getElementById('ql-fuel-price');
          el.value = parsed.unitPrice.toFixed(2);
          highlightOcrField(el);
          filledTags.push(`฿${parsed.unitPrice.toFixed(2)}/ลิตร`);
        } else if (parsed.energy !== null && parsed.cost === null) {
          autoComputeFuelCost('liters');
        }
      }

      if (parsed.odometer !== null) {
        const el = document.getElementById('ql-odometer');
        el.value = parsed.odometer;
        highlightOcrField(el);
        filledTags.push(`ไมล์ ${formatNum(parsed.odometer)} กม.`);
      }
      if (parsed.dateIso) {
        const el = document.getElementById('ql-date');
        el.value = parsed.dateIso;
        highlightOcrField(el);
      }
      if (parsed.station) {
        const el = document.getElementById('ql-station');
        if (!el.value.trim()) {
          el.value = parsed.station;
          highlightOcrField(el);
          filledTags.push(parsed.station);
        }
      }

      if (spinner) spinner.classList.add('hidden');

      if (filledTags.length > 0) {
        if (navigator.vibrate) navigator.vibrate([40, 30, 60]);
        if (msg) {
          msg.className = 'text-xs font-bold text-emerald-300 leading-snug';
          msg.textContent = '✅ อ่านค่าสำเร็จ! ตรวจสอบความถูกต้องก่อนกดบันทึก';
        }
        if (detail) detail.textContent = `พบข้อมูล: ${filledTags.join(' • ')}`;
        showToast('อ่านค่าสำเร็จ! ตรวจสอบความถูกต้องก่อนกดบันทึก', 'success');
      } else {
        if (msg) {
          msg.className = 'text-xs font-bold text-amber-300 leading-snug';
          msg.textContent = '⚠️ ยังไม่พบตัวเลขชัดเจนจากภาพถ่าย';
        }
        if (detail) detail.textContent = 'สามารถถ่ายใหม่ให้ใกล้และชัดขึ้น หรือกรอกตัวเลขด้วยตนเองด้านล่างได้ทันทีครับ';
        showToast('ไม่พบตัวเลขชัดเจน สามารถกรอกด้วยตนเองได้ตามปกติครับ', 'warning');
      }
    } catch (err) {
      if (spinner) spinner.classList.add('hidden');
      if (msg) {
        msg.className = 'text-xs font-bold text-amber-300 leading-snug';
        msg.textContent = '⚠️ โหมดสแกนอัตโนมัติไม่พร้อมใช้งานชั่วคราว';
      }
      if (detail) {
        detail.textContent = `${err?.message || 'ไม่สามารถอ่านภาพได้'} — กรอกข้อมูลด้วยตนเองด้านล่างได้เลยครับ`;
      }
      showToast('ไม่สามารถสแกนภาพได้ขณะนี้ กรุณากรอกข้อมูลด้วยตนเองครับ', 'warning');
    } finally {
      if (scanBtn) scanBtn.disabled = false;
    }
  }

  window.SmartFleetOcr = { parseOcrReceiptText };

  function handleQuickLogSubmit(e) {
    e.preventDefault();
    const vehicle = getActiveVehicle();
    const isEv = vehicle.type === 'EV';
    const mode = isEv ? document.getElementById('ql-mode').value : 'FUEL';
    const odo = parseFloat(document.getElementById('ql-odometer').value);
    const dateVal = document.getElementById('ql-date').value || new Date().toISOString();

    if (Number.isNaN(odo) || odo < 0) {
      showToast('กรุณากรอกเลขไมล์ให้ถูกต้อง', 'error');
      return;
    }

    let energy = 0;
    let unitPrice = 0;
    let cost = 0;
    let socBefore = '';
    let socAfter = '';

    if (isEv) {
      socBefore = document.getElementById('ql-soc-before').value;
      socAfter = document.getElementById('ql-soc-after').value;
      energy = parseFloat(document.getElementById('ql-kwh').value) || 0;
      unitPrice = parseFloat(document.getElementById('ql-ev-unitprice').value) || 0;
      cost = mode === 'V2L' ? 0 : parseFloat(document.getElementById('ql-ev-cost').value) || 0;
    } else {
      energy = parseFloat(document.getElementById('ql-liters').value) || 0;
      unitPrice = parseFloat(document.getElementById('ql-fuel-price').value) || 0;
      cost = parseFloat(document.getElementById('ql-fuel-cost').value) || 0;
    }

    if (energy <= 0) {
      showToast(isEv ? 'กรุณาระบุ % แบต หรือจำนวน kWh' : 'กรุณาระบุปริมาณน้ำมัน (ลิตร)', 'error');
      return;
    }

    const tripId = document.getElementById('ql-trip').value || null;
    const prevOdo = vehicle.odometer || 0;

    const newLog = {
      id: `log-${Date.now()}`,
      vehicleId: vehicle.id,
      date: dateVal,
      odometer: odo,
      mode,
      energy,
      unitPrice,
      cost,
      socBefore,
      socAfter,
      isFull: mode === 'V2L' ? false : document.getElementById('ql-isfull').checked,
      isMissed: mode === 'V2L' ? false : document.getElementById('ql-ismissed').checked,
      station: document.getElementById('ql-station').value.trim() || (mode === 'V2L' ? 'จุดจ่ายไฟ V2L' : 'ไม่ระบุสถานี'),
      lat: document.getElementById('ql-lat').value || null,
      lng: document.getElementById('ql-lng').value || null,
      tripId,
      note: document.getElementById('ql-note').value.trim()
    };

    state.logs.push(newLog);

    // Update vehicle odometer if higher
    if (odo > prevOdo) {
      const deltaKm = odo - prevOdo;
      vehicle.odometer = odo;
      if (vehicle.status === 'พร้อมออกเดินทาง' && odo > 0) {
        vehicle.status = 'กำลังใช้งาน';
      }
      // Also credit linked trip if any
      if (tripId) {
        const trip = state.trips.find((t) => t.id === tripId);
        if (trip) {
          trip.completedKm = (Number(trip.completedKm) || 0) + deltaKm;
          trip.status = trip.completedKm >= trip.targetKm ? 'completed' : 'active';
        }
      }
    }

    saveState();
    closeModal('modal-quicklog');
    renderAll();
    showToast(mode === 'V2L' ? `บันทึกจ่ายไฟ V2L ${energy.toFixed(2)} kWh สำเร็จ!` : 'บันทึกข้อมูลลงสมุดพกเรียบร้อยแล้ว!');
  }

  // =========================================================================
  // 9. TAB 4: TRIPS, CO2 OFFSET, REIMBURSEMENT & TCO CHART
  // =========================================================================
  function renderTripsTab() {
    // Compute total EV distance across EV vehicles
    const totalEvDistance = state.vehicles
      .filter((v) => v.type === 'EV')
      .reduce((sum, v) => sum + (Number(v.odometer) || 0), 0);
    const co2 = Analytics.computeCO2Offset(totalEvDistance, state.settings?.co2FactorKgPerKm || 0.15);

    // Also show projected 5,000 km CBT tour offset
    const cbtCo2 = Analytics.computeCO2Offset(5000, 0.15);

    const co2Hero = document.getElementById('trips-co2-hero');
    co2Hero.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="space-y-1">
          <span class="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">
            🌿 Carbon Offset Counter (0.15 kgCO₂e/กม.)
          </span>
          <h2 class="text-xl sm:text-2xl font-extrabold pt-1">ลดการปล่อยก๊าซเรือนกระจกสะสม</h2>
          <p class="text-xs text-slate-300">
            เทียบกับฐานรถดีเซล • ระยะทาง EV จริงรวม ${formatNum(totalEvDistance)} กม.
            (เป้าหมายทริป CBT 5,000 กม. จะลดได้ ${formatNum(cbtCo2.kgCO2e, 0)} kgCO₂e!)
          </p>
        </div>
        <div class="flex gap-3">
          <div class="cockpit-subcard px-4 py-3 text-center">
            <div class="text-[10px] text-slate-400">CO₂ ที่ลดได้จริง</div>
            <div class="mono-nums text-2xl sm:text-3xl font-extrabold text-emerald-300">${formatNum(co2.kgCO2e, 1)}</div>
            <div class="text-[10px] text-slate-400">kgCO₂e</div>
          </div>
          <div class="cockpit-subcard px-4 py-3 text-center">
            <div class="text-[10px] text-slate-400">เทียบเท่าปลูกต้นไม้</div>
            <div class="mono-nums text-2xl sm:text-3xl font-extrabold text-sky-300">${formatNum(co2.treesEquivalent, 1)}</div>
            <div class="text-[10px] text-slate-400">ต้น/ปี</div>
          </div>
        </div>
      </div>
    `;

    updateReimbursementCalculator();
    renderTripCampaigns();
  }

  function updateReimbursementCalculator() {
    const dist = parseFloat(document.getElementById('calc-distance')?.value) || 0;
    const rate = parseFloat(document.getElementById('calc-rate')?.value) || 4.0;
    const bench = Analytics.getFleetComparisonBenchmarks(state);

    const calc = Analytics.computeReimbursement({
      distanceKm: dist,
      ratePerKm: rate,
      evCostPerKm: bench.evCostPerKm,
      dieselCostPerKm: bench.dieselCostPerKm
    });

    const resultEl = document.getElementById('reimbursement-result');
    if (resultEl) {
      resultEl.innerHTML = `
        <div class="cockpit-subcard p-3.5">
          <div class="text-[11px] text-slate-400">ยอดเบิกราชการรวม (${rate} ฿/กม.)</div>
          <div class="mono-nums text-2xl font-extrabold text-sky-300 mt-1">฿${formatNum(calc.grossReimbursement, 0)}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">ระยะทาง ${formatNum(dist)} กม.</div>
        </div>

        <div class="cockpit-subcard p-3.5 border-emerald-400/35">
          <div class="text-[11px] text-emerald-300 font-semibold">⚡ ใช้ ${escapeHtml(bench.evName)} (฿${bench.evCostPerKm.toFixed(2)}/กม.)</div>
          <div class="mono-nums text-2xl font-extrabold text-emerald-300 mt-1">+฿${formatNum(calc.evNetSurplus, 0)}</div>
          <div class="text-[11px] text-slate-300 mt-0.5">ค่าไฟ ~฿${formatNum(calc.evEnergyCost, 0)} • เหลือสุทธิ</div>
        </div>

        <div class="cockpit-subcard p-3.5 border-amber-400/35">
          <div class="text-[11px] text-amber-300 font-semibold">🛻 ใช้ ${escapeHtml(bench.dieselName)} (฿${bench.dieselCostPerKm.toFixed(2)}/กม.)</div>
          <div class="mono-nums text-2xl font-extrabold text-amber-300 mt-1">+฿${formatNum(calc.dieselNetSurplus, 0)}</div>
          <div class="text-[11px] text-slate-300 mt-0.5">ค่าน้ำมัน ~฿${formatNum(calc.dieselEnergyCost, 0)} • EV ประหยัดกว่า ฿${formatNum(calc.evVsDieselSavings, 0)}</div>
        </div>
      `;
    }

    Analytics.renderTcoChart('tco-comparison-chart', state, dist || 5000);
  }

  function updateArchivedTripsBadge() {
    const count = (state?.trips || []).filter((t) => t && t.archived === true).length;
    const badge = document.getElementById('archived-trips-badge');
    if (badge) badge.textContent = String(count);
  }

  function archiveTripById(tripId) {
    const trip = state.trips.find((t) => t.id === tripId);
    if (!trip) return;
    trip.archived = true;
    trip.archivedAt = new Date().toISOString();
    saveState();
    renderTripsTab();
    updateArchivedTripsBadge();
    showToast(`📦 เก็บทริป "${trip.name}" เข้าคลังถาวรแล้ว (ดูย้อนหลังได้ในแท็บข้อมูลรถ)`, 'info');
  }

  function unarchiveTripById(tripId) {
    const trip = state.trips.find((t) => t.id === tripId);
    if (!trip) return;
    trip.archived = false;
    delete trip.archivedAt;
    saveState();
    renderTripsTab();
    renderArchivedTripsModal();
    updateArchivedTripsBadge();
    showToast(`↩️ กู้คืนทริป "${trip.name}" กลับสู่หน้าแผนทริปแล้ว`, 'success');
  }

  function renderArchivedTripsModal() {
    const listEl = document.getElementById('archived-trips-list');
    if (purgeDeprecatedTripsInPlace(state)) saveState();
    updateArchivedTripsBadge();
    if (!listEl) return;

    const archived = (state?.trips || []).filter((t) => t && t.archived === true);
    if (archived.length === 0) {
      listEl.innerHTML = `<p class="text-xs text-slate-400 text-center py-6">ยังไม่มีทริปที่เก็บเข้าคลังถาวร</p>`;
      return;
    }

    listEl.innerHTML = archived
      .map((trip) => {
        const veh = state.vehicles.find((v) => v.id === trip.vehicleId);
        const wpCount = Array.isArray(trip.regions) ? trip.regions.length : 0;
        return `
          <div class="cockpit-subcard p-3.5 space-y-2.5 border-amber-400/25">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/35">📦 เก็บถาวร</span>
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-slate-300">${veh ? escapeHtml(veh.name) : 'ไม่ระบุรถ'}</span>
                  ${wpCount > 0 ? `<span class="text-[10px] text-slate-400">${wpCount} จุดแวะ</span>` : ''}
                </div>
                <h4 class="text-sm font-extrabold text-slate-100 mt-1">${escapeHtml(trip.name)}</h4>
                ${trip.subtitle ? `<p class="text-xs text-slate-400">${escapeHtml(trip.subtitle)}</p>` : ''}
              </div>
              <div class="text-right tabular-nums shrink-0">
                <div class="text-xs font-extrabold text-amber-300">${formatNum(trip.completedKm)} / ${formatNum(trip.targetKm)} กม.</div>
              </div>
            </div>
            <div class="grid grid-cols-3 gap-2">
              <button type="button" class="btn-primary text-xs px-2" data-unarchive-trip="${escapeHtml(trip.id)}">↩️ กู้คืน</button>
              <button type="button" class="btn-secondary text-xs px-2 border-sky-400/40 text-sky-200" data-duplicate-archived-trip="${escapeHtml(trip.id)}">📋 คัดลอก</button>
              <button type="button" class="btn-danger text-xs px-2" data-delete-archived-trip="${escapeHtml(trip.id)}">🗑️ ลบ</button>
            </div>
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-unarchive-trip]').forEach((btn) => {
      btn.addEventListener('click', () => unarchiveTripById(btn.dataset.unarchiveTrip));
    });
    listEl.querySelectorAll('[data-duplicate-archived-trip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = state.trips.find((t) => t.id === btn.dataset.duplicateArchivedTrip);
        if (found) {
          closeModal('modal-archived-trips');
          openAddTripModal(found);
        }
      });
    });
    listEl.querySelectorAll('[data-delete-archived-trip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!window.confirm('ต้องการลบทริปนี้ออกจากคลังถาวรใช่หรือไม่?')) return;
        state.trips = state.trips.filter((t) => t.id !== btn.dataset.deleteArchivedTrip);
        saveState();
        renderArchivedTripsModal();
        renderTripsTab();
        showToast('ลบทริปออกจากคลังแล้ว', 'info');
      });
    });
  }

  function renderTripCampaigns() {
    const container = document.getElementById('trips-campaign-list');
    if (purgeDeprecatedTripsInPlace(state)) saveState();
    updateArchivedTripsBadge();
    if (!container) return;

    const activeTrips = (state.trips || []).filter((t) => t && t.archived !== true);
    if (activeTrips.length === 0) {
      container.innerHTML = `<p class="text-xs text-slate-400 text-center py-4">ยังไม่มีทริปที่กำลังใช้งาน กด "+ เพิ่มทริป" หรือดูทริปเก่าในคลังถาวร (แท็บข้อมูลรถ)</p>`;
      return;
    }

    container.innerHTML = activeTrips
      .map((trip) => {
        const veh = state.vehicles.find((v) => v.id === trip.vehicleId);
        const completedKm = Number(trip.completedKm) || 0;
        const targetKm = Number(trip.targetKm) || 0;
        const pct = targetKm > 0 ? Math.min(100, (completedKm / targetKm) * 100) : 0;
        const tripCo2 = veh?.type === 'EV' ? Analytics.computeCO2Offset(completedKm) : null;
        const regionsHtml = (trip.regions || []).length
          ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
              ${trip.regions
                .map((r, idx) => {
                  const rPct = r.targetKm > 0 ? Math.min(100, (r.doneKm / r.targetKm) * 100) : 0;
                  return `
                    <div class="bg-black/25 rounded-xl p-2.5 border border-white/5 space-y-1.5">
                      <div class="flex items-center justify-between gap-2 text-xs">
                        <span class="font-semibold text-slate-200 truncate">${escapeHtml(r.name)}</span>
                        <span class="mono-nums text-[11px] text-slate-400 shrink-0">${formatNum(r.doneKm)}/${formatNum(r.targetKm)} กม.</span>
                      </div>
                      <div class="progress-track" style="height:6px;">
                        <div class="progress-fill" style="width:${rPct}%;background:var(--fab-gradient);"></div>
                      </div>
                      <button type="button" class="btn-secondary w-full text-[11px] min-h-[44px]" data-add-region-km="${escapeHtml(trip.id)}::${idx}">
                        + บันทึกระยะทางช่วงนี้
                      </button>
                    </div>
                  `;
                })
                .join('')}
            </div>`
          : '';

        return `
          <div class="cockpit-subcard p-4 space-y-3" data-trip-card="${escapeHtml(trip.id)}">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full theme-bg-primary-soft theme-text-primary">
                    ${veh ? escapeHtml(veh.name) : 'ไม่ระบุรถ'}
                  </span>
                  <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/10 text-slate-300 tabular-nums">
                    เบิกได้ ~฿${formatNum(trip.targetKm * (trip.reimbursementRate || 4))}
                  </span>
                </div>
                <h3 class="text-sm sm:text-base font-extrabold mt-1">${escapeHtml(trip.name)}</h3>
                ${trip.subtitle ? `<p class="text-xs text-slate-400">${escapeHtml(trip.subtitle)}</p>` : ''}
              </div>
              <div class="text-right tabular-nums">
                <div class="text-sm font-extrabold theme-text-primary">${formatNum(completedKm)} / ${formatNum(targetKm)} กม.</div>
                <div class="text-[11px] text-slate-400">${pct.toFixed(1)}% สำเร็จ${tripCo2 ? ` • ลด ${tripCo2.kgCO2e.toFixed(1)} kgCO₂e` : ''}</div>
              </div>
            </div>

            <div class="progress-track">
              <div class="progress-fill" style="width:${pct}%;background:var(--fab-gradient);"></div>
            </div>

            ${regionsHtml}

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              <button type="button" class="btn-secondary text-xs px-2.5" data-quick-add-trip-km="${escapeHtml(trip.id)}">
                + เพิ่มระยะ
              </button>
              <button type="button" class="btn-secondary text-xs px-2.5 border-sky-400/40 text-sky-200" data-duplicate-trip="${escapeHtml(trip.id)}">
                📋 คัดลอกทริป
              </button>
              <button type="button" class="btn-secondary text-xs px-2.5 border-amber-400/40 text-amber-200" data-archive-trip="${escapeHtml(trip.id)}">
                📦 เก็บเข้าคลัง
              </button>
              <button type="button" class="btn-secondary text-xs px-2.5 text-red-300" data-delete-trip="${escapeHtml(trip.id)}">
                🗑️ ลบ
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    container.querySelectorAll('[data-add-region-km]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [tripId, rIdxStr] = btn.dataset.addRegionKm.split('::');
        const trip = state.trips.find((t) => t.id === tripId);
        const region = trip?.regions?.[Number(rIdxStr)];
        if (!region) return;
        const val = window.prompt(`เพิ่มระยะทางที่วิ่งแล้วสำหรับ "${region.name}" (กม.):`, '100');
        const km = parseFloat(val);
        if (!Number.isNaN(km) && km > 0) {
          region.doneKm = (Number(region.doneKm) || 0) + km;
          trip.completedKm = trip.regions.reduce((s, r) => s + (Number(r.doneKm) || 0), 0);
          trip.status = trip.completedKm >= trip.targetKm ? 'completed' : 'active';
          saveState();
          renderTripsTab();
          showToast(`อัปเดตระยะทริป +${km} กม. เรียบร้อยแล้ว`);
        }
      });
    });

    container.querySelectorAll('[data-quick-add-trip-km]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const trip = state.trips.find((t) => t.id === btn.dataset.quickAddTripKm);
        if (!trip) return;
        const val = window.prompt(`เพิ่มระยะทางให้ทริป "${trip.name}" (กม.):`, '150');
        const km = parseFloat(val);
        if (!Number.isNaN(km) && km > 0) {
          trip.completedKm = (Number(trip.completedKm) || 0) + km;
          saveState();
          renderTripsTab();
          showToast(`เพิ่มระยะทริป +${km} กม. แล้ว`);
        }
      });
    });

    container.querySelectorAll('[data-duplicate-trip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = state.trips.find((t) => t.id === btn.dataset.duplicateTrip);
        if (found) openAddTripModal(found);
      });
    });

    container.querySelectorAll('[data-archive-trip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        archiveTripById(btn.dataset.archiveTrip);
      });
    });

    container.querySelectorAll('[data-delete-trip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!window.confirm('ต้องการลบทริปนี้ใช่หรือไม่?')) return;
        state.trips = state.trips.filter((t) => t.id !== btn.dataset.deleteTrip);
        saveState();
        renderTripsTab();
        showToast('ลบทริปแล้ว', 'info');
      });
    });
  }

  // =========================================================================
  // 10. TAB 5: GARAGE (DAY-1 30-PT CHECKLIST, SOH/12V, GLOVEBOX, BACKUP)
  // =========================================================================
  function switchGarageSubtab(sub) {
    currentGarageSubtab = sub;
    document.querySelectorAll('#garage-subtabs .subtab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.subtab === sub);
    });
    document.querySelectorAll('.garage-subpanel').forEach((p) => p.classList.add('hidden'));
    const target = document.getElementById(`garage-panel-${sub}`);
    if (target) target.classList.remove('hidden');
  }

  function renderMonthlyFinancialSummary(vehicle) {
    if (!vehicle) return;
    const monthInput = document.getElementById('financial-month-picker');
    if (!currentFinancialMonth) currentFinancialMonth = getCurrentLocalYearMonth();
    if (monthInput && monthInput.value !== currentFinancialMonth) {
      monthInput.value = currentFinancialMonth;
    }

    const summary = computeMonthlyFinancialSummary(vehicle.id, currentFinancialMonth);
    const expEl = document.getElementById('fin-total-expense');
    const incEl = document.getElementById('fin-total-income');
    const netEl = document.getElementById('fin-net-return');
    const netCard = document.getElementById('fin-net-card');
    const listEl = document.getElementById('fin-income-list');

    if (expEl) expEl.textContent = `฿${formatNum(summary.totalExpense, 2)}`;
    if (incEl) incEl.textContent = `฿${formatNum(summary.totalIncome, 2)}`;
    if (netEl) {
      const sign = summary.netReturn > 0 ? '+' : summary.netReturn < 0 ? '-' : '';
      netEl.textContent = `${sign}฿${formatNum(Math.abs(summary.netReturn), 2)}`;
      netEl.classList.remove('text-emerald-400', 'text-rose-400', 'text-slate-200');
      netEl.classList.add(summary.netReturn < 0 ? 'text-rose-400' : 'text-emerald-400');
    }
    if (netCard) {
      netCard.classList.toggle('border-rose-400/50', summary.netReturn < 0);
      netCard.classList.toggle('border-emerald-400/40', summary.netReturn >= 0);
    }

    if (!listEl) return;
    if (summary.incomeEntries.length === 0) {
      listEl.innerHTML = `<div class="text-xs text-slate-400 text-center py-2">ยังไม่มีรายการรายรับในเดือนนี้ — กด "+ รายรับ" หรือ "+ จดไว" เพื่อบันทึก</div>`;
      return;
    }

    listEl.innerHTML = summary.incomeEntries
      .slice(0, 8)
      .map(
        (inc) => `
          <div class="cockpit-subcard p-2.5 flex items-center justify-between gap-2 border-emerald-500/20">
            <div class="min-w-0 flex-1 space-y-0.5">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">${escapeHtml(inc.category)}</span>
                <span class="text-[11px] text-slate-400 tabular-nums">${escapeHtml(inc.date)}</span>
                ${inc.ocr_image_ref ? '<span class="text-[10px] text-sky-300">📷 OCR</span>' : ''}
              </div>
              ${inc.description ? `<div class="text-xs text-slate-200 truncate">${escapeHtml(inc.description)}</div>` : ''}
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <span class="text-sm font-extrabold text-emerald-400 tabular-nums">+฿${formatNum(inc.amount, 2)}</span>
              <button type="button" class="btn-secondary text-xs px-2 min-h-[38px] text-rose-300" data-delete-income="${escapeHtml(inc.id)}" aria-label="ลบรายรับนี้">🗑️</button>
            </div>
          </div>
        `
      )
      .join('');

    listEl.querySelectorAll('[data-delete-income]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!window.confirm('ต้องการลบรายการรายรับนี้ใช่หรือไม่?')) return;
        deleteIncomeLog(vehicle.id, btn.dataset.deleteIncome);
        renderMonthlyFinancialSummary(vehicle);
        showToast('ลบรายการรายรับเรียบร้อยแล้ว', 'info');
      });
    });
  }

  function renderGarageTab() {
    const vehicle = getActiveVehicle();
    if (!vehicle) return;
    const labelEl = document.getElementById('garage-active-label');
    if (labelEl) {
      labelEl.textContent = `กำลังดูข้อมูล: ${vehicle.name} (${vehicle.plate}) • ${vehicle.fullModel}`;
    }

    renderMonthlyFinancialSummary(vehicle);
    updateArchivedTripsBadge();
    renderDay1Checklist();
    renderBatteryTracker(vehicle);
    renderDigitalGlovebox(vehicle);
    switchGarageSubtab(currentGarageSubtab);
  }

  function renderDay1Checklist() {
    const panel = document.getElementById('garage-panel-checklist');
    if (!panel) return;
    const list = state.day1Checklist || [];
    const checkedCount = list.filter((i) => i.checked).length;
    const pct = list.length > 0 ? (checkedCount / list.length) * 100 : 0;

    // Group by category
    const categories = [];
    list.forEach((item) => {
      if (!categories.includes(item.cat)) categories.push(item.cat);
    });

    panel.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="text-base font-extrabold">✅ เช็กลิสต์ตรวจรับรถ 30 จุด (เจ้าสีหมอก)</h3>
          <p class="text-xs text-slate-400">ติ๊กตรวจทีละจุดในวันรับรถ บันทึกอัตโนมัติแบบออฟไลน์</p>
        </div>
        <span class="mono-nums text-sm font-extrabold px-3 py-1.5 rounded-xl theme-bg-primary-soft theme-text-primary">
          ${checkedCount} / ${list.length} จุด (${pct.toFixed(0)}%)
        </span>
      </div>

      <div class="progress-track">
        <div class="progress-fill" style="width:${pct}%;background:var(--fab-gradient);"></div>
      </div>

      <div class="space-y-4">
        ${categories
          .map((cat) => {
            const items = list.filter((i) => i.cat === cat);
            const catDone = items.filter((i) => i.checked).length;
            return `
              <div class="cockpit-subcard p-3.5 space-y-1.5">
                <div class="flex items-center justify-between border-b border-white/10 pb-2 mb-1">
                  <h4 class="text-xs font-extrabold theme-text-secondary">${escapeHtml(cat)}</h4>
                  <span class="mono-nums text-[11px] text-slate-400">${catDone}/${items.length}</span>
                </div>
                ${items
                  .map(
                    (it) => `
                  <label class="check-row-label py-1 border-b border-white/5 last:border-0">
                    <input type="checkbox" class="custom-check" data-day1-check="${it.id}" ${it.checked ? 'checked' : ''} />
                    <span class="text-xs leading-relaxed ${it.checked ? 'line-through text-slate-500' : 'text-slate-200'}">
                      <strong class="mono-nums text-slate-400 mr-1">${String(it.id).padStart(2, '0')}.</strong>
                      ${escapeHtml(it.text)}
                    </span>
                  </label>
                `
                  )
                  .join('')}
              </div>
            `;
          })
          .join('')}
      </div>

      <div class="flex gap-2">
        <button id="btn-check-all-day1" type="button" class="btn-secondary text-xs flex-1">✓ ติ๊กครบทั้งหมด</button>
        <button id="btn-reset-day1" type="button" class="btn-secondary text-xs flex-1">↺ ล้างเช็กลิสต์</button>
      </div>
    `;

    panel.querySelectorAll('[data-day1-check]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const id = Number(cb.dataset.day1Check);
        const item = state.day1Checklist.find((i) => i.id === id);
        if (item) {
          item.checked = cb.checked;
          saveState();
          renderDay1Checklist();
        }
      });
    });

    document.getElementById('btn-check-all-day1')?.addEventListener('click', () => {
      state.day1Checklist.forEach((i) => (i.checked = true));
      saveState();
      renderDay1Checklist();
      showToast('ติ๊กตรวจรับรถครบทั้ง 30 จุดแล้ว! ยินดีกับรถใหม่ครับ 🎉');
    });

    document.getElementById('btn-reset-day1')?.addEventListener('click', () => {
      if (!window.confirm('ล้างเครื่องหมายเช็กลิสต์ตรวจรับรถทั้งหมดใช่หรือไม่?')) return;
      state.day1Checklist.forEach((i) => (i.checked = false));
      saveState();
      renderDay1Checklist();
    });
  }

  function renderBatteryTracker(vehicle) {
    const panel = document.getElementById('garage-panel-battery');
    if (!panel) return;
    const isEv = vehicle.type === 'EV';
    const history = (vehicle.batteryHealth || []).slice().reverse();
    const latest = history[0];

    const v12 = latest?.volt12v ?? 12.6;
    const v12Status =
      v12 >= 12.5
        ? { text: 'ปกติแข็งแรง', cls: 'pace-badge-green' }
        : v12 >= 12.2
        ? { text: 'ควรตรวจสอบ/ชาร์จกระตุ้น', cls: 'pace-badge-amber' }
        : { text: 'ไฟอ่อนเสี่ยงสตาร์ทไม่ได้!', cls: 'pace-badge-red' };

    panel.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="text-base font-extrabold">🔋 ติดตามสุขภาพแบตเตอรี่ ${isEv ? 'HV (SOH %) & 12V' : '12V & ไดชาร์จ'}</h3>
          <p class="text-xs text-slate-400">${escapeHtml(vehicle.name)} • ${isEv ? 'CATL LFP 51.9 kWh + แบตเสริม 12V' : 'แบตเตอรี่สตาร์ทดีเซล 12V'}</p>
        </div>
        <span class="text-xs font-bold px-3 py-1 rounded-full ${v12Status.cls}">
          12V: ${v12Status.text}
        </span>
      </div>

      <div class="grid grid-cols-2 gap-3">
        ${
          isEv
            ? `<div class="cockpit-subcard p-4 text-center">
                 <div class="text-xs text-slate-400">HV Battery SOH ล่าสุด</div>
                 <div class="mono-nums text-3xl font-extrabold text-emerald-300 mt-1">${latest?.soh != null ? `${Number(latest.soh).toFixed(1)}%` : '100.0%'}</div>
                 <div class="text-[11px] text-slate-400 mt-0.5">LFP ชาร์จ 100% เดือนละ 1–2 ครั้งเพื่อ Calibrate</div>
               </div>`
            : `<div class="cockpit-subcard p-4 text-center">
                 <div class="text-xs text-slate-400">ประเภทระบบไฟ</div>
                 <div class="text-xl font-extrabold text-amber-300 mt-2">12V Diesel</div>
                 <div class="text-[11px] text-slate-400 mt-1">ไดชาร์จปกติขณะติดเครื่อง 13.8–14.4V</div>
               </div>`
        }
        <div class="cockpit-subcard p-4 text-center">
          <div class="text-xs text-slate-400">แรงดันแบต 12V ล่าสุด</div>
          <div class="mono-nums text-3xl font-extrabold theme-text-secondary mt-1">${Number(v12).toFixed(2)}V</div>
          <div class="text-[11px] text-slate-400 mt-0.5">เกณฑ์ดี ≥ 12.5V (ดับเครื่อง)</div>
        </div>
      </div>

      <form id="form-battery-health" class="cockpit-subcard p-4 space-y-3">
        <h4 class="text-sm font-bold">+ บันทึกค่าสุขภาพแบตเตอรี่ใหม่</h4>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          ${
            isEv
              ? `<div>
                   <label for="bh-soh" class="block text-xs text-slate-300 mb-1">HV SOH (%)</label>
                   <input id="bh-soh" type="number" inputmode="decimal" step="0.1" min="50" max="100" value="${latest?.soh ?? 100}" class="cockpit-input tabular-nums" />
                 </div>`
              : ''
          }
          <div>
            <label for="bh-volt" class="block text-xs text-slate-300 mb-1">แบต 12V (โวลต์) *</label>
            <input id="bh-volt" type="number" inputmode="decimal" step="0.01" min="8" max="16" required value="12.7" class="cockpit-input tabular-nums" />
          </div>
          <div class="${isEv ? 'col-span-2 sm:col-span-1' : ''}">
            <label for="bh-note" class="block text-xs text-slate-300 mb-1">หมายเหตุ</label>
            <input id="bh-note" type="text" class="cockpit-input" placeholder="เช่น วัดผ่าน OBD / ศูนย์" />
          </div>
        </div>
        <button type="submit" class="btn-primary w-full text-sm">บันทึกผลตรวจแบตเตอรี่</button>
      </form>

      <div class="space-y-2">
        <h4 class="text-xs font-bold uppercase tracking-wider text-slate-400">ประวัติการตรวจวัด</h4>
        ${history
          .map(
            (h) => `
          <div class="cockpit-subcard p-3 flex items-center justify-between gap-2 text-xs">
            <div>
              <div class="font-bold text-slate-100 tabular-nums">
                ${h.soh != null ? `SOH ${Number(h.soh).toFixed(1)}% • ` : ''}12V: ${Number(h.volt12v).toFixed(2)}V
              </div>
              <div class="text-[11px] text-slate-400">${escapeHtml(h.date)} • ไมล์ ${formatNum(h.odometer)} กม.${h.note ? ` • ${escapeHtml(h.note)}` : ''}</div>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;

    document.getElementById('form-battery-health')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const volt = parseFloat(document.getElementById('bh-volt').value);
      const sohEl = document.getElementById('bh-soh');
      const soh = sohEl ? parseFloat(sohEl.value) : null;
      const note = document.getElementById('bh-note').value.trim();
      if (Number.isNaN(volt)) return;
      vehicle.batteryHealth = vehicle.batteryHealth || [];
      vehicle.batteryHealth.push({
        id: `bh-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        odometer: vehicle.odometer,
        soh: Number.isNaN(soh) ? null : soh,
        volt12v: volt,
        note
      });
      saveState();
      renderBatteryTracker(vehicle);
      showToast('บันทึกสุขภาพแบตเตอรี่เรียบร้อยแล้ว');
    });
  }

  function renderDigitalGlovebox(vehicle) {
    const card = document.getElementById('glovebox-details-card');
    if (card) {
      const gb = vehicle.glovebox || {};
      const sp = vehicle.specs || {};
      card.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-base font-extrabold">📁 เก๊ะหน้ารถดิจิทัล (Digital Glovebox)</h3>
            <p class="text-xs text-slate-400">กรมธรรม์ประกันภัย สเปกลมยาง และศูนย์บริการของ ${escapeHtml(vehicle.name)}</p>
          </div>
        </div>

        <form id="form-glovebox" class="space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="gb-ins-co" class="block text-xs text-slate-300 mb-1">บริษัทประกันภัย</label>
              <input id="gb-ins-co" type="text" class="cockpit-input text-sm" value="${escapeHtml(gb.insuranceCompany || '')}" />
            </div>
            <div>
              <label for="gb-ins-no" class="block text-xs text-slate-300 mb-1">เลขที่กรมธรรม์</label>
              <input id="gb-ins-no" type="text" class="cockpit-input text-sm mono-nums" value="${escapeHtml(gb.insurancePolicy || '')}" />
            </div>
            <div>
              <label for="gb-ins-exp" class="block text-xs text-slate-300 mb-1">วันหมดอายุประกันภัย</label>
              <input id="gb-ins-exp" type="date" class="cockpit-input text-sm tabular-nums" value="${escapeHtml(gb.insuranceExpiry || '')}" />
            </div>
            <div>
              <label for="gb-tax-exp" class="block text-xs text-slate-300 mb-1">วันต่อภาษี / พ.ร.บ.</label>
              <input id="gb-tax-exp" type="date" class="cockpit-input text-sm tabular-nums" value="${escapeHtml(gb.taxExpiry || '')}" />
            </div>
            <div>
              <label for="gb-tires" class="block text-xs text-slate-300 mb-1">ขนาดยาง</label>
              <input id="gb-tires" type="text" class="cockpit-input text-sm mono-nums" value="${escapeHtml(sp.tires || '')}" />
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label for="gb-psi-f" class="block text-xs text-slate-300 mb-1">ลมยางหน้า (PSI)</label>
                <input id="gb-psi-f" type="number" inputmode="decimal" class="cockpit-input text-sm tabular-nums" value="${escapeHtml(sp.tirePsiFront ?? 36)}" />
              </div>
              <div>
                <label for="gb-psi-r" class="block text-xs text-slate-300 mb-1">ลมยางหลัง (PSI)</label>
                <input id="gb-psi-r" type="number" inputmode="decimal" class="cockpit-input text-sm tabular-nums" value="${escapeHtml(sp.tirePsiRear ?? 36)}" />
              </div>
            </div>
            <div>
              <label for="gb-roadside" class="block text-xs text-slate-300 mb-1">เบอร์ฉุกเฉิน / ประกันภัย</label>
              <input id="gb-roadside" type="tel" class="cockpit-input text-sm mono-nums" value="${escapeHtml(gb.roadsidePhone || '')}" />
            </div>
            <div>
              <label for="gb-center" class="block text-xs text-slate-300 mb-1">ศูนย์บริการ / อู่ประจำ</label>
              <input id="gb-center" type="text" class="cockpit-input text-sm" value="${escapeHtml(gb.serviceCenter || '')}" />
            </div>
          </div>
          <button type="submit" class="btn-primary w-full text-sm">💾 บันทึกข้อมูลเก๊ะหน้ารถ</button>
        </form>
      `;

      document.getElementById('form-glovebox')?.addEventListener('submit', (e) => {
        e.preventDefault();
        vehicle.glovebox = {
          insuranceCompany: document.getElementById('gb-ins-co').value.trim(),
          insurancePolicy: document.getElementById('gb-ins-no').value.trim(),
          insuranceExpiry: document.getElementById('gb-ins-exp').value,
          taxExpiry: document.getElementById('gb-tax-exp').value,
          roadsidePhone: document.getElementById('gb-roadside').value.trim(),
          serviceCenter: document.getElementById('gb-center').value.trim()
        };
        vehicle.specs = vehicle.specs || {};
        vehicle.specs.tires = document.getElementById('gb-tires').value.trim();
        vehicle.specs.tirePsiFront = Number(document.getElementById('gb-psi-f').value) || 36;
        vehicle.specs.tirePsiRear = Number(document.getElementById('gb-psi-r').value) || 36;
        saveState();
        renderAll();
        showToast('อัปเดตข้อมูลเก๊ะหน้ารถดิจิทัลแล้ว');
      });
    }

    // Emergency playbooks & speed dial inside Garage
    const pbContainer = document.getElementById('garage-emergency-playbooks');
    if (pbContainer) pbContainer.innerHTML = Emergency.renderPlaybooksHtml(vehicle.type);

    const sdContainer = document.getElementById('garage-speed-dial');
    if (sdContainer) sdContainer.innerHTML = Emergency.renderSpeedDialHtml(state.customContacts, vehicle);
  }

  // =========================================================================
  // 11. EXPORT / IMPORT (JSON & CSV) & DEMO DATA TOOLS
  // =========================================================================
  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 200);
  }

  function buildBackupPayload() {
    purgeDeprecatedTripsInPlace(state);
    return {
      ...state,
      schemaVersion: '2.3.1',
      exportedAt: new Date().toISOString(),
      k_custom_stations: loadCustomStations(),
      k_custom_cameras: loadCustomCameras(),
      k_preset_rates: loadPresetRates(),
      ...collectAllIncomeLogsForExport()
    };
  }

  function applyImportedBackupPayload(parsed) {
    if (!parsed || !Array.isArray(parsed.vehicles) || !Array.isArray(parsed.logs)) {
      throw new Error('โครงสร้างไฟล์ JSON ไม่ถูกต้อง');
    }
    const {
      k_custom_stations: importedCustomStations,
      k_custom_cameras: importedCustomCameras,
      k_preset_rates: importedPresetRates,
      ...rest
    } = parsed;

    // v2.3.0 Atomic snapshot & rollback guard for income logs and core state integrity
    const prevIncomeSnapshot = collectAllIncomeLogsForExport();
    const prevStateSnapshot = deepClone(state);
    const coreState = {};
    const pendingIncomeEntries = [];

    Object.keys(rest).forEach((key) => {
      if (key.startsWith(INCOME_STORAGE_PREFIX) && Array.isArray(rest[key])) {
        const carId = key.slice(INCOME_STORAGE_PREFIX.length);
        if (carId) {
          pendingIncomeEntries.push([carId, deduplicateIncomeRecords(rest[key])]);
        }
      } else {
        coreState[key] = rest[key];
      }
    });

    try {
      for (const [carId, cleanList] of pendingIncomeEntries) {
        if (!saveIncomeLogs(carId, cleanList)) {
          throw new Error(`ไม่สามารถบันทึกข้อมูลรายรับของรถ ${carId} ได้`);
        }
      }

      state = sanitizeLegacyState(coreState);
      if (Array.isArray(importedCustomStations)) {
        saveCustomStations(importedCustomStations);
      }
      if (Array.isArray(importedCustomCameras)) {
        saveCustomCameras(importedCustomCameras);
      }
      if (importedPresetRates && typeof importedPresetRates === 'object') {
        savePresetRates(importedPresetRates);
        syncPresetRatesUi();
      }
      isFirstRunNeedsOnboarding = false;
      try {
        window.localStorage.setItem(ONBOARDED_KEY, 'true');
      } catch (_) {}
      saveState();
      updateLiveSyncStatusUi();
    } catch (err) {
      // Roll back cleanly on failure so no half-imported income logs remain
      state = prevStateSnapshot;
      incomeLogsCache.clear();
      Object.entries(prevIncomeSnapshot).forEach(([k, arr]) => {
        saveIncomeLogs(k.slice(INCOME_STORAGE_PREFIX.length), arr);
      });
      throw err;
    }
  }

  function exportJsonBackup() {
    const payload = buildBackupPayload();
    downloadFile(
      'k-smart-fleet-backup.json',
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
    showToast('ส่งออกไฟล์สำรอง k-smart-fleet-backup.json เรียบร้อยแล้ว');
  }

  function exportLogsCsv() {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const headers = [
      'Date',
      'Vehicle',
      'Plate',
      'Mode',
      'Odometer_km',
      'Energy_kWh_or_L',
      'UnitPrice_THB',
      'TotalCost_THB',
      'SOC_Before',
      'SOC_After',
      'IsFull',
      'IsMissed',
      'Station',
      'Note'
    ];

    const rows = state.logs.map((l) => {
      const v = state.vehicles.find((x) => x.id === l.vehicleId);
      const vals = [
        l.date,
        v?.name || l.vehicleId,
        v?.plate || '',
        l.mode,
        l.odometer,
        l.energy,
        l.unitPrice,
        l.cost,
        l.socBefore ?? '',
        l.socAfter ?? '',
        l.isFull ? 'YES' : 'NO',
        l.isMissed ? 'YES' : 'NO',
        l.station || '',
        l.note || ''
      ];
      return vals.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',');
    });

    // UTF-8 BOM for clean Thai display in Microsoft Excel
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
    downloadFile(`K_SmartFleet_Logs_${dateStamp}.csv`, csvContent, 'text/csv;charset=utf-8');
    showToast('ส่งออกไฟล์ CSV สำหรับ Excel เรียบร้อยแล้ว');
  }

  function handleImportJson(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        applyImportedBackupPayload(parsed);
        closeModal('modal-onboarding');
        renderAll();
        showToast('นำเข้าฐานข้อมูล JSON (รวมหมุดสถานี & ค่าไฟโฮมสเตย์) สำเร็จครบถ้วน!');
      } catch (err) {
        showToast(`ไม่สามารถนำเข้าไฟล์ได้: ${err.message}`, 'error');
      }
    };
    reader.readAsText(file);
  }

  function loadDemoEvData() {
    const nevo = state.vehicles.find((v) => v.id === 'nevo-q05-ultra');
    if (!nevo) return;
    // Set delivery date 20 days ago and add 3 realistic charging logs + 1 V2L log to demonstrate Pace Guard & Fuelio
    const d20 = new Date(Date.now() - 20 * 86400000);
    nevo.deliveryDate = d20.toISOString().slice(0, 10);
    nevo.odometer = 3240;
    nevo.status = 'กำลังใช้งาน';
    nevo.statusNote = 'ไฟฟ้า 100% • ข้อมูลตัวอย่าง';

    // Remove previous demo logs for nevo
    state.logs = state.logs.filter((l) => l.vehicleId !== 'nevo-q05-ultra');
    state.logs.push(
      {
        id: 'demo-ev-1',
        vehicleId: 'nevo-q05-ultra',
        date: new Date(Date.now() - 18 * 86400000).toISOString().slice(0, 16),
        odometer: 120,
        mode: 'CHARGE',
        energy: 41.5,
        unitPrice: 4.2,
        cost: 174.3,
        socBefore: 20,
        socAfter: 100,
        isFull: true,
        isMissed: false,
        station: 'Wallbox บ้านครูไก่ ชุมพร',
        note: 'ชาร์จเต็ม 100% รอบแรก (Baseline)'
      },
      {
        id: 'demo-ev-2',
        vehicleId: 'nevo-q05-ultra',
        date: new Date(Date.now() - 12 * 86400000).toISOString().slice(0, 16),
        odometer: 1120,
        mode: 'CHARGE',
        energy: 142.0,
        unitPrice: 7.5,
        cost: 1065.0,
        socBefore: 25,
        socAfter: 95,
        isFull: true,
        isMissed: false,
        station: 'EleXA แยกปฐมพร ชุมพร (180 kW)',
        note: 'DC Fast Charge 15 นาที'
      },
      {
        id: 'demo-ev-v2l',
        vehicleId: 'nevo-q05-ultra',
        date: new Date(Date.now() - 8 * 86400000).toISOString().slice(0, 16),
        odometer: 1850,
        mode: 'V2L',
        energy: 5.19,
        unitPrice: 0,
        cost: 0,
        socBefore: 80,
        socAfter: 70,
        isFull: false,
        isMissed: false,
        station: 'จุดแคมป์ชุมชนพะโต๊ะ',
        note: 'จ่ายไฟ V2L กาต้มน้ำ + เครื่องเสียงอบรม'
      },
      {
        id: 'demo-ev-3',
        vehicleId: 'nevo-q05-ultra',
        date: new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 16),
        odometer: 3240,
        mode: 'CHARGE',
        energy: 298.5,
        unitPrice: 5.8,
        cost: 1731.3,
        socBefore: 22,
        socAfter: 100,
        isFull: true,
        isMissed: false,
        station: 'PTT EV PluZ สวี (ขาล่อง)',
        note: 'วิ่งทริปยาว ทล.41 อัตราประหยัดเยี่ยม'
      }
    );

    state.activeVehicleId = 'nevo-q05-ultra';
    saveState();
    switchTab('home');
    renderAll();
    showToast('โหลดข้อมูลตัวอย่าง เจ้าสีหมอก เรียบร้อยแล้ว');
  }

  // =========================================================================
  // 12. MODALS: EDIT ODOMETER, ADD VEHICLE, ADD TRIP, ADD ALERT, SOS
  // =========================================================================
  function openEditOdoModal() {
    const v = getActiveVehicle();
    document.getElementById('eo-odo').value = v.odometer || 0;
    document.getElementById('eo-delivery').value = v.deliveryDate || new Date().toISOString().slice(0, 10);
    document.getElementById('eo-plate').value = v.plate || '';
    openModal('modal-edit-odo');
  }

  function openSosModal() {
    const v = getActiveVehicle() || { type: 'EV', name: 'รถของคุณ', glovebox: {} };
    document.getElementById('sos-playbooks-container').innerHTML = Emergency.renderPlaybooksHtml(v.type);
    document.getElementById('sos-speeddial-container').innerHTML = Emergency.renderSpeedDialHtml(
      state.customContacts,
      v
    );
    openModal('modal-sos');
  }

  // =========================================================================
  // 12B. v1.6.0 FIRST-TIME USER ONBOARDING LOGIC
  // =========================================================================
  function setOnboardingType(type) {
    const isEv = type === 'EV';
    document.getElementById('ob-type').value = isEv ? 'EV' : 'ICE';
    document.getElementById('btn-ob-type-ev')?.classList.toggle('active', isEv);
    document.getElementById('btn-ob-type-ice')?.classList.toggle('active', !isEv);
    document.getElementById('ob-ev-specs')?.classList.toggle('hidden', !isEv);
    document.getElementById('ob-ice-specs')?.classList.toggle('hidden', isEv);
  }

  function handleOnboardingSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('ob-name').value.trim();
    const plate = document.getElementById('ob-plate').value.trim();
    if (!name || !plate) {
      showToast('กรุณากรอกชื่อรถคู่ใจและทะเบียนรถ', 'error');
      return;
    }

    const rawType = document.getElementById('ob-type').value;
    const isEv = rawType === 'EV';
    const iconStyle = document.getElementById('ob-icon').value || (isEv ? 'suv' : 'pickup');
    const theme = document.getElementById('ob-theme').value || (isEv ? 'nevo' : 'triton');
    const today = new Date().toISOString().slice(0, 10);

    let odo = 0;
    let specs = {};
    let vehicleType = 'EV';
    let statusNote = 'ไฟฟ้า 100%';

    if (isEv) {
      const batteryKwh = parseFloat(document.getElementById('ob-battery-kwh').value) || 51.9;
      const dcChargeKw = parseFloat(document.getElementById('ob-dc-kw').value) || 120;
      odo = parseFloat(document.getElementById('ob-odo-ev').value) || 0;
      specs = {
        batteryKwh,
        batteryChemistry: 'EV Battery',
        acChargeKw: 6.6,
        dcChargeKw,
        dcChargeTime: '30–80% ชาร์จเร็ว',
        tires: 'มาตรฐานโรงงาน',
        tirePsiFront: 36,
        tirePsiRear: 36,
        drivetrain: 'Electric'
      };
    } else {
      const fuelChoice = document.getElementById('ob-fuel-type').value || 'ดีเซล B7';
      const tankLiters = parseFloat(document.getElementById('ob-tank-liters').value) || 60;
      odo = parseFloat(document.getElementById('ob-odo-ice').value) || 0;
      vehicleType = fuelChoice.includes('ดีเซล') ? 'DIESEL' : 'BENZINE';
      statusNote = fuelChoice;
      specs = {
        tankLiters,
        fuelType: fuelChoice,
        tires: 'มาตรฐานโรงงาน',
        tirePsiFront: 34,
        tirePsiRear: 34,
        drivetrain: fuelChoice
      };
    }

    const firstVehicle = {
      id: 'vehicle-1',
      name,
      nickname: isEv ? 'EV คู่ใจ' : 'รถคู่ใจ',
      fullModel: isEv ? `${name} (EV)` : `${name} (${statusNote})`,
      plate,
      type: vehicleType,
      iconStyle,
      theme,
      status: 'พร้อมออกเดินทาง',
      statusNote,
      year: new Date().getFullYear(),
      odometer: odo,
      deliveryDate: today,
      warranty: isEv
        ? { enabled: true, annualLimitKm: 50000, cycleDays: 365, cycleStartOdo: odo }
        : { enabled: false, annualLimitKm: 0, cycleDays: 365, cycleStartOdo: odo },
      specs,
      glovebox: {
        insuranceCompany: 'ประกันภัยรถยนต์',
        insurancePolicy: 'รอระบุเลขกรมธรรม์',
        insuranceExpiry: '',
        taxExpiry: '',
        roadsidePhone: '1193',
        serviceCenter: ''
      },
      batteryHealth: [
        {
          id: `bh-init-${Date.now()}`,
          date: today,
          odometer: odo,
          soh: isEv ? 100.0 : null,
          volt12v: 12.7,
          note: 'ค่าเริ่มต้นวันเปิดสมุดพก'
        }
      ],
      maintenanceAlerts: [
        {
          id: `ma-init-${Date.now()}`,
          title: isEv ? 'ตรวจเช็กระยะ 10,000 กม. และสลับยาง' : 'เปลี่ยนถ่ายน้ำมันเครื่องและไส้กรอง (ทุกระยะ 10,000 กม.)',
          dueOdo: odo + 10000,
          dueDate: '',
          severity: 'info',
          done: false,
          note: 'รายการแจ้งเตือนเริ่มต้นอัตโนมัติ'
        }
      ]
    };

    state.vehicles = [firstVehicle];
    state.activeVehicleId = firstVehicle.id;
    isFirstRunNeedsOnboarding = false;
    try {
      window.localStorage.setItem(ONBOARDED_KEY, 'true');
    } catch (_) {}
    saveState();
    closeModal('modal-onboarding');
    switchTab('home');
    renderAll();
    // Privacy-first anonymous onboarding telemetry ping (non-blocking, offline-safe)
    syncAnonymousTelemetry('onboarding_complete');
    showToast(`ยินดีต้อนรับ! เริ่มต้นดูแล "${name}" บน K Smart Fleet แล้วครับ 🚀`);
  }

  // =========================================================================
  // 12C. v1.8.0 PRIVACY-FIRST TELEMETRY & SECRET MASTER ADMIN PORTAL
  // =========================================================================
  const TELEMETRY_KEY = 'k_smart_fleet_telemetry_v1';
  const DEVICE_ID_KEY = 'k_smart_fleet_device_id_v1';
  const MASTER_ADMIN_PIN = '8855';
  const DEFAULT_COUNTER_ENDPOINT = 'https://api.counterapi.dev/v1/k-smart-fleet-cbt/installs';

  let logoTapTimestamps = [];

  function getOrCreateAnonDeviceId() {
    try {
      let id = window.localStorage.getItem(DEVICE_ID_KEY);
      if (!id) {
        id = `dev-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
        window.localStorage.setItem(DEVICE_ID_KEY, id);
      }
      return id;
    } catch (_) {
      return 'dev-ephemeral';
    }
  }

  function loadTelemetryStore() {
    try {
      const raw = window.localStorage.getItem(TELEMETRY_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {
      customEndpoint: '',
      remoteInstalls: null,
      remoteMetrics: null,
      lastSyncedAt: null,
      pingSentForDevice: false
    };
  }

  function saveTelemetryStore(t) {
    try {
      window.localStorage.setItem(TELEMETRY_KEY, JSON.stringify(t));
    } catch (_) {}
  }

  function computeLocalFleetTelemetry() {
    const vehicles = Array.isArray(state?.vehicles) ? state.vehicles : [];
    const evVehicles = vehicles.filter((v) => v.type === 'EV');
    const iceVehicles = vehicles.filter((v) => v.type !== 'EV');
    const totalKm = vehicles.reduce((sum, v) => sum + (Number(v.odometer) || 0), 0);
    const evKm = evVehicles.reduce((sum, v) => sum + (Number(v.odometer) || 0), 0);
    const co2 = Analytics.computeCO2Offset(evKm, state?.settings?.co2FactorKgPerKm || 0.15);

    return {
      deviceId: getOrCreateAnonDeviceId(),
      totalVehicles: vehicles.length,
      evCount: evVehicles.length,
      iceCount: iceVehicles.length,
      totalKm,
      evKm,
      co2SavedKg: Number(co2.kgCO2e.toFixed(1)),
      treesEquivalent: Number(co2.treesEquivalent.toFixed(1))
    };
  }

  async function syncAnonymousTelemetry(reason = 'manual') {
    const store = loadTelemetryStore();
    const local = computeLocalFleetTelemetry();

    if (!navigator.onLine) {
      return { ok: false, offline: true, store, local };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    try {
      // Case 1: Custom Cloudflare Worker / Supabase REST endpoint configured by Kru Kai
      if (store.customEndpoint) {
        const res = await fetch(store.customEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            event: reason,
            deviceId: local.deviceId,
            evCount: local.evCount,
            iceCount: local.iceCount,
            totalKm: local.totalKm,
            evKm: local.evKm,
            co2SavedKg: local.co2SavedKg,
            version: '1.7.0',
            ts: new Date().toISOString()
          })
        });
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data && typeof data === 'object') {
            store.remoteMetrics = data;
            if (typeof data.installs === 'number') store.remoteInstalls = data.installs;
          }
          store.pingSentForDevice = true;
          store.lastSyncedAt = new Date().toISOString();
          saveTelemetryStore(store);
          return { ok: true, offline: false, store, local };
        }
      }

      // Case 2: Lightweight free serverless counter (increments once per device on onboarding, reads on admin view)
      const shouldIncrement = reason === 'onboarding_complete' || !store.pingSentForDevice;
      const url = shouldIncrement ? `${DEFAULT_COUNTER_ENDPOINT}/up` : `${DEFAULT_COUNTER_ENDPOINT}/`;
      const res = await fetch(url, { method: 'GET', signal: controller.signal });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data && typeof data.count === 'number') {
          store.remoteInstalls = Math.max(1, data.count);
        }
        if (shouldIncrement) store.pingSentForDevice = true;
        store.lastSyncedAt = new Date().toISOString();
        saveTelemetryStore(store);
        return { ok: true, offline: false, store, local };
      }
      return { ok: false, offline: false, store, local };
    } catch (_) {
      // Graceful offline / blocked network fallback — app remains 100% functional
      return { ok: false, offline: !navigator.onLine, store, local };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  function getAggregatedMasterMetrics() {
    const store = loadTelemetryStore();
    const local = computeLocalFleetTelemetry();
    const rm = store.remoteMetrics || {};

    const totalInstalls = Math.max(1, Number(store.remoteInstalls || rm.installs || 1));
    const evCount = Math.max(local.evCount, Number(rm.evCount || 0));
    const iceCount = Math.max(local.iceCount, Number(rm.iceCount || 0));
    const totalVehicles = Math.max(local.totalVehicles, evCount + iceCount);
    const totalKm = Math.max(local.totalKm, Number(rm.totalKm || 0));
    const co2SavedKg = Math.max(local.co2SavedKg, Number(rm.co2SavedKg || 0));
    const treesEquivalent = Number((co2SavedKg / 21).toFixed(1));

    return {
      totalInstalls,
      totalVehicles,
      evCount,
      iceCount,
      totalKm,
      co2SavedKg,
      treesEquivalent,
      lastSyncedAt: store.lastSyncedAt,
      customEndpoint: store.customEndpoint || '',
      hasRemoteSync: Boolean(store.lastSyncedAt)
    };
  }

  function renderMasterAdminDashboard() {
    const m = getAggregatedMasterMetrics();
    const evPct = m.totalVehicles > 0 ? Math.round((m.evCount / m.totalVehicles) * 100) : 0;
    const icePct = m.totalVehicles > 0 ? 100 - evPct : 0;

    const kpiGrid = document.getElementById('admin-kpi-grid');
    if (kpiGrid) {
      kpiGrid.innerHTML = `
        <div class="cockpit-subcard p-3.5">
          <div class="text-[11px] text-slate-400">👥 ผู้ติดตั้ง / อุปกรณ์ในเครือข่าย</div>
          <div class="mono-nums text-2xl font-extrabold text-sky-300 mt-1">${formatNum(m.totalInstalls)}</div>
          <div class="text-[10px] text-slate-400 mt-0.5">Active Installations</div>
        </div>
        <div class="cockpit-subcard p-3.5">
          <div class="text-[11px] text-slate-400">🚗 รถทั้งหมดในระบบ</div>
          <div class="mono-nums text-2xl font-extrabold text-slate-100 mt-1">${formatNum(m.totalVehicles)}</div>
          <div class="text-[10px] text-emerald-300 mt-0.5">⚡ EV ${m.evCount} • ⛽ ICE ${m.iceCount}</div>
        </div>
        <div class="cockpit-subcard p-3.5">
          <div class="text-[11px] text-slate-400">🛣️ ระยะทางสะสมรวม</div>
          <div class="mono-nums text-2xl font-extrabold text-amber-300 mt-1">${formatNum(m.totalKm)}</div>
          <div class="text-[10px] text-slate-400 mt-0.5">กิโลเมตร (Fleet km)</div>
        </div>
        <div class="cockpit-subcard p-3.5">
          <div class="text-[11px] text-slate-400">🌿 ยอดลดคาร์บอนรวม</div>
          <div class="mono-nums text-2xl font-extrabold text-emerald-300 mt-1">${formatNum(m.co2SavedKg, 1)}</div>
          <div class="text-[10px] text-slate-400 mt-0.5">kgCO₂e (~${formatNum(m.treesEquivalent, 1)} ต้นไม้)</div>
        </div>
      `;
    }

    const ratioCard = document.getElementById('admin-ratio-card');
    if (ratioCard) {
      ratioCard.innerHTML = `
        <div class="flex items-center justify-between text-xs font-bold">
          <span class="text-emerald-300">⚡ EV ${evPct}% (${m.evCount} คัน)</span>
          <span class="text-amber-300">⛽ ICE/Hybrid ${icePct}% (${m.iceCount} คัน)</span>
        </div>
        <div class="progress-track flex">
          <div style="width:${evPct}%;background:linear-gradient(90deg,#10B981,#38BDF8);height:100%;"></div>
          <div style="width:${icePct}%;background:linear-gradient(90deg,#F59E0B,#EF4444);height:100%;"></div>
        </div>
      `;
    }

    const syncEl = document.getElementById('admin-sync-status');
    if (syncEl) {
      syncEl.textContent = m.lastSyncedAt
        ? `ซิงก์ล่าสุด: ${formatThaiDateTime(m.lastSyncedAt)} (ข้อมูลไม่ระบุตัวตน)`
        : 'โหมดออฟไลน์ / ข้อมูลสะสมบนเครื่อง (กดซิงก์เมื่อออนไลน์)';
    }

    const epInput = document.getElementById('admin-endpoint-input');
    if (epInput) epInput.value = m.customEndpoint;
  }

  function exportCbtNetworkReport() {
    const m = getAggregatedMasterMetrics();
    const dateStamp = new Date().toISOString().slice(0, 10);
    const stationCount = RADAR_POINTS.filter((p) => p.kind === 'charger').length;
    const reportLines = [
      '========================================================',
      'รายงานสรุปภาพรวมเครือข่าย K Smart Fleet (CBTAT 6 ภูมิภาค)',
      `วันที่ออกรายงาน: ${new Date().toLocaleString('th-TH')}`,
      '========================================================',
      `1. จำนวนผู้ติดตั้ง / อุปกรณ์ในเครือข่าย: ${formatNum(m.totalInstalls)} อุปกรณ์`,
      `2. จำนวนรถทั้งหมดในระบบ: ${formatNum(m.totalVehicles)} คัน (⚡ EV: ${m.evCount} คัน | ⛽ ICE/Hybrid: ${m.iceCount} คัน)`,
      `3. ระยะทางสะสมรวมของเครือข่าย: ${formatNum(m.totalKm)} กิโลเมตร`,
      `4. ยอดลดการปล่อยคาร์บอนรวม: ${formatNum(m.co2SavedKg, 1)} kgCO2e (เทียบเท่าปลูกต้นไม้ ${formatNum(m.treesEquivalent, 1)} ต้น/ปี)`,
      `5. เครือข่ายสถานีชาร์จ EV ในแอป: ${stationCount} สถานี ครอบคลุมครบ 6 ภูมิภาคทั่วไทย`,
      '========================================================',
      'หมายเหตุ: ข้อมูลรวบรวมแบบ Privacy-First ไม่จัดเก็บข้อมูลส่วนบุคคลหรือทะเบียนรถผู้ใช้'
    ].join('\r\n');

    downloadFile(`K_SmartFleet_CBT_Network_Report_${dateStamp}.txt`, '\uFEFF' + reportLines, 'text/plain;charset=utf-8');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(reportLines).catch(() => {});
    }
    showToast('ส่งออกรายงานสรุปเครือข่าย CBT และคัดลอกข้อความเรียบร้อยแล้วครับ');
  }

  function handleSecretLogoTap() {
    const now = Date.now();
    logoTapTimestamps = logoTapTimestamps.filter((t) => now - t <= 3000);
    logoTapTimestamps.push(now);
    if (logoTapTimestamps.length >= 5) {
      logoTapTimestamps = [];
      const pinInput = document.getElementById('admin-pin-input');
      const pinErr = document.getElementById('admin-pin-error');
      if (pinInput) pinInput.value = '';
      if (pinErr) pinErr.classList.add('hidden');
      openModal('modal-admin-pin');
      setTimeout(() => pinInput?.focus(), 120);
    }
  }

  function restoreKruKaiDefaultFleet(skipConfirm = false) {
    if (!skipConfirm && !window.confirm('โหลดโปรไฟล์รถครูไก่ (เจ้าสีหมอก & เจ้านิล) พร้อมค่าไฟโฮมสเตย์ท้องตมใหญ่ใช่หรือไม่? (ไม่ทับบันทึกเดิมที่มีอยู่)')) {
      return;
    }
    const existingLogs = Array.isArray(state?.logs) ? deepClone(state.logs) : [];
    const existingTrips = Array.isArray(state?.trips) && state.trips.length > 0 ? deepClone(state.trips) : deepClone(OWNER_PRESET_SEED.trips);
    const existingContacts = Array.isArray(state?.customContacts) ? deepClone(state.customContacts) : [];
    const existingChecklist = Array.isArray(state?.day1Checklist) && state.day1Checklist.length > 0 ? deepClone(state.day1Checklist) : deepClone(OWNER_PRESET_SEED.day1Checklist);

    // Preserve any extra user vehicles while restoring เจ้าสีหมอก & เจ้านิล at the front
    const presetIds = new Set(OWNER_PRESET_VEHICLES.map((v) => v.id));
    const otherVehicles = Array.isArray(state?.vehicles)
      ? state.vehicles.filter((v) => v && !presetIds.has(v.id))
      : [];

    state = {
      ...deepClone(OWNER_PRESET_SEED),
      vehicles: [...deepClone(OWNER_PRESET_VEHICLES), ...otherVehicles],
      activeVehicleId: 'nevo-q05-ultra',
      logs: existingLogs,
      trips: existingTrips,
      day1Checklist: existingChecklist,
      customContacts: existingContacts
    };

    try {
      window.localStorage.setItem(OWNER_MODE_KEY, 'true');
      window.localStorage.setItem(ONBOARDED_KEY, 'true');
    } catch (_) {}
    savePresetRates(DEFAULT_PRESET_RATES);
    syncPresetRatesUi();

    isFirstRunNeedsOnboarding = false;
    saveState();
    closeModal('modal-master-admin');
    closeModal('modal-onboarding');
    switchTab('home');
    renderAll();
    showToast('👑 โหลดโปรไฟล์รถครูไก่ (เจ้าสีหมอก & เจ้านิล) พร้อมค่าไฟโฮมสเตย์เรียบร้อยแล้วครับ!');
  }

  function appendTripWaypointRow(wp = { name: '', targetKm: 200 }) {
    const listEl = document.getElementById('at-waypoints-list');
    if (!listEl) return;
    const row = document.createElement('div');
    row.className = 'at-waypoint-row grid grid-cols-12 gap-1.5 items-center';
    row.innerHTML = `
      <input type="text" class="cockpit-input text-xs col-span-7 at-wp-name" placeholder="ชื่อจุดแวะพัก / ภูมิภาค" value="${escapeHtml(wp.name || '')}" />
      <input type="number" inputmode="decimal" min="0" step="10" class="cockpit-input tabular-nums text-xs col-span-3 at-wp-km" placeholder="กม." value="${Number(wp.targetKm) || 0}" />
      <button type="button" class="btn-secondary text-xs px-0 col-span-2 min-h-[44px] text-rose-300 at-wp-remove" aria-label="ลบจุดแวะ">✕</button>
    `;
    row.querySelector('.at-wp-remove')?.addEventListener('click', () => row.remove());
    listEl.appendChild(row);
  }

  function openAddTripModal(sourceTrip = null) {
    const isDuplicate = Boolean(sourceTrip && typeof sourceTrip === 'object' && sourceTrip.name);
    const titleEl = document.getElementById('addtrip-title');
    const submitBtn = document.getElementById('btn-at-submit');
    const nameEl = document.getElementById('at-name');
    const subEl = document.getElementById('at-subtitle');
    const targetEl = document.getElementById('at-target');
    const doneEl = document.getElementById('at-done');
    const sel = document.getElementById('at-vehicle');
    const wpList = document.getElementById('at-waypoints-list');

    if (titleEl) titleEl.textContent = isDuplicate ? '📋 คัดลอกทริป (แก้ไขก่อนบันทึก)' : '🗺️ สร้างแผนทริปใหม่';
    if (submitBtn) submitBtn.textContent = isDuplicate ? '💾 บันทึกทริปที่คัดลอก' : '💾 บันทึกทริป';

    const preferredVehId = isDuplicate && sourceTrip.vehicleId ? sourceTrip.vehicleId : state.activeVehicleId;
    if (sel) {
      sel.innerHTML = state.vehicles
        .map(
          (v) =>
            `<option value="${escapeHtml(v.id)}" ${v.id === preferredVehId ? 'selected' : ''}>${escapeHtml(
              v.name
            )} (${escapeHtml(v.plate)})</option>`
        )
        .join('');
    }

    if (nameEl) nameEl.value = isDuplicate ? `${sourceTrip.name} (สำเนา)` : '';
    if (subEl) subEl.value = isDuplicate ? sourceTrip.subtitle || '' : '';
    if (targetEl) targetEl.value = isDuplicate ? Number(sourceTrip.targetKm) || 1000 : 1000;
    if (doneEl) doneEl.value = 0;

    if (wpList) {
      wpList.innerHTML = '';
      if (isDuplicate && Array.isArray(sourceTrip.regions) && sourceTrip.regions.length > 0) {
        sourceTrip.regions.forEach((r) => appendTripWaypointRow({ name: r.name, targetKm: r.targetKm }));
      }
    }

    openModal('modal-add-trip');
    setTimeout(() => nameEl?.focus(), 120);
  }

  function updateMapControlsActivePill() {
    const pill = document.getElementById('map-controls-active-pill');
    if (!pill) return;
    const hints = [];
    if (copilotRadarEnabled) hints.push('🔊 เรดาร์');
    if (currentMapFilter !== 'all') hints.push('กรองอยู่');
    if (currentMapOperator !== 'all') hints.push(currentMapOperator.toUpperCase());
    if (currentMapRegion !== 'all') hints.push('ภูมิภาค');
    if (hints.length > 0) {
      pill.textContent = hints.slice(0, 2).join(' • ');
      pill.classList.remove('hidden');
    } else {
      pill.classList.add('hidden');
    }
  }

  function renderAll() {
    renderHomeTab();
    if (currentTab === 'map') initOrRefreshMap();
    if (currentTab === 'trips') renderTripsTab();
    if (currentTab === 'garage') renderGarageTab();
  }

  // =========================================================================
  // 13. EVENT BINDINGS & SERVICE WORKER BOOTSTRAP
  // =========================================================================
  function bindEvents() {
    // Bottom Navigation Tabs
    document.querySelectorAll('.nav-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Quick Log Openers & v2.2.0 Expense/Income Segmented Tabs
    document.getElementById('btn-open-quicklog')?.addEventListener('click', () => openQuickLogModal('expense'));
    document.getElementById('btn-home-quicklog')?.addEventListener('click', () => openQuickLogModal('expense'));
    document.getElementById('btn-garage-add-income')?.addEventListener('click', () => openQuickLogModal('income'));
    document.querySelectorAll('#ql-entry-type-tabs [data-ql-entry-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setQuickLogEntryTab(btn.dataset.qlEntryTab));
    });
    document.getElementById('form-quicklog-income')?.addEventListener('submit', handleQuickLogIncomeSubmit);
    document.getElementById('btn-inc-scan-receipt')?.addEventListener('click', () => {
      document.getElementById('input-inc-camera')?.click();
    });
    document.getElementById('btn-inc-scan-gallery')?.addEventListener('click', () => {
      document.getElementById('input-inc-gallery')?.click();
    });
    document.getElementById('input-inc-camera')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) handleIncomeReceiptPhotoSelected(file);
      e.target.value = '';
    });
    document.getElementById('input-inc-gallery')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) handleIncomeReceiptPhotoSelected(file);
      e.target.value = '';
    });
    document.getElementById('financial-month-picker')?.addEventListener('change', (e) => {
      if (e.target.value) {
        currentFinancialMonth = e.target.value;
        renderMonthlyFinancialSummary(getActiveVehicle());
      }
    });

    // Quick Log v1.5.0 AI Photo OCR Triggers (Camera & Gallery)
    document.getElementById('btn-scan-receipt')?.addEventListener('click', () => {
      document.getElementById('input-receipt-camera')?.click();
    });
    document.getElementById('btn-scan-gallery')?.addEventListener('click', () => {
      document.getElementById('input-receipt-gallery')?.click();
    });
    document.getElementById('input-receipt-camera')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) handleReceiptPhotoSelected(file);
      e.target.value = '';
    });
    document.getElementById('input-receipt-gallery')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) handleReceiptPhotoSelected(file);
      e.target.value = '';
    });

    // Quick Log Mode & Live Computations
    document.getElementById('btn-ql-mode-charge')?.addEventListener('click', () => setQuickLogMode('CHARGE'));
    document.getElementById('btn-ql-mode-v2l')?.addEventListener('click', () => setQuickLogMode('V2L'));
    document.getElementById('log-charging-source-preset')?.addEventListener('change', (e) => {
      applyChargingSourcePreset(e.target.value);
    });
    document.getElementById('ql-soc-before')?.addEventListener('input', autoComputeEvKwh);
    document.getElementById('ql-soc-after')?.addEventListener('input', autoComputeEvKwh);
    document.getElementById('ql-kwh')?.addEventListener('input', () => autoComputeEvCost('kwh'));
    document.getElementById('ql-ev-unitprice')?.addEventListener('input', () => autoComputeEvCost('rate'));
    document.getElementById('ql-ev-cost')?.addEventListener('input', () => autoComputeEvCost('cost'));
    document.getElementById('ql-liters')?.addEventListener('input', () => autoComputeFuelCost('liters'));
    document.getElementById('ql-fuel-price')?.addEventListener('input', () => autoComputeFuelCost('price'));
    document.getElementById('ql-fuel-cost')?.addEventListener('input', () => autoComputeFuelCost('cost'));
    document.getElementById('btn-ql-gps')?.addEventListener('click', detectGpsForStation);
    document.getElementById('form-quicklog')?.addEventListener('submit', handleQuickLogSubmit);

    // v1.8.7 Customizable Homestay Electricity Rates Form (k_preset_rates)
    document.getElementById('form-homestay-rates')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const normal = parseFloat(document.getElementById('setting-rate-normal')?.value);
      const touOffPeak = parseFloat(document.getElementById('setting-rate-tou-offpeak')?.value);
      const touOnPeak = parseFloat(document.getElementById('setting-rate-tou-onpeak')?.value);
      if (Number.isNaN(normal) || Number.isNaN(touOffPeak) || Number.isNaN(touOnPeak)) {
        showToast('กรุณากรอกอัตราค่าไฟให้ครบทุกช่อง', 'error');
        return;
      }
      const cur = loadPresetRates();
      savePresetRates({
        normal,
        touOffPeak,
        touOnPeak,
        emergency: cur.emergency || 5.0
      });
      syncPresetRatesUi();
      showToast('บันทึกอัตราค่าไฟโฮมสเตย์ท้องตมใหญ่เรียบร้อยแล้วครับ 🏠⚡');
    });

    // SOS Modal & GPS Copy
    document.getElementById('btn-open-sos')?.addEventListener('click', openSosModal);
    document.getElementById('btn-sos-copy-gps')?.addEventListener('click', () =>
      Emergency.copyGpsLocation((msg, type) => showToast(msg, type))
    );
    document.getElementById('btn-garage-copy-gps')?.addEventListener('click', () =>
      Emergency.copyGpsLocation((msg, type) => showToast(msg, type))
    );

    // Modal Close Buttons & Backdrop Click
    document.querySelectorAll('.modal-close-btn').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.close));
    });
    document.querySelectorAll('.modal-backdrop').forEach((bd) => {
      bd.addEventListener('click', (e) => {
        if (e.target === bd) {
          if (bd.id === 'modal-onboarding' && state.vehicles.length === 0) return;
          bd.classList.remove('open');
        }
      });
    });

    // v1.6.0 Onboarding Modal Events
    document.getElementById('btn-ob-type-ev')?.addEventListener('click', () => setOnboardingType('EV'));
    document.getElementById('btn-ob-type-ice')?.addEventListener('click', () => setOnboardingType('ICE'));
    document.querySelectorAll('#ob-icon-picker [data-ob-icon]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById('ob-icon').value = btn.dataset.obIcon;
        document.querySelectorAll('#ob-icon-picker [data-ob-icon]').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
      });
    });
    document.querySelectorAll('#ob-theme-picker [data-ob-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.obTheme;
        document.getElementById('ob-theme').value = t;
        document.querySelectorAll('#ob-theme-picker [data-ob-theme]').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        applyVehicleTheme({ theme: t });
      });
    });
    document.getElementById('form-onboarding')?.addEventListener('submit', handleOnboardingSubmit);
    document.getElementById('btn-ob-import-backup')?.addEventListener('click', () => {
      document.getElementById('input-import-json')?.click();
    });

    // v1.9.4 Smart Thai Province-First & Station Search Bar (Solid Opaque Dropdown)
    const searchWrapper = document.getElementById('map-search-wrapper');
    const provInput = document.getElementById('map-province-search');
    const provResults = document.getElementById('map-province-results');
    const provClearBtn = document.getElementById('btn-clear-province-search');

    const cleanStationMatchText = (str) =>
      String(str || '')
        .replace(/สถานีชาร์จ|จุดชาร์จ|ตู้ชาร์จ|ไฟฟ้า|charging\s*station/gi, '')
        .trim()
        .toLowerCase();

    const closeSearchDropdown = () => {
      provResults?.classList.add('hidden');
    };

    const PRIORITY_PROVINCES = ['ชุมพร', 'สุราษฎร์ธานี', 'ประจวบคีรีขันธ์', 'เพชรบุรี', 'สมุทรสงคราม', 'สมุทรสาคร', 'กรุงเทพมหานคร', 'นนทบุรี'];

    const renderProvinceSuggestions = (rawQuery) => {
      if (!provResults) return;
      const q = (rawQuery || '').trim().toLowerCase();
      provClearBtn?.classList.toggle('hidden', !q);
      if (!q) {
        closeSearchDropdown();
        provResults.innerHTML = '';
        currentProvinceFilter = '';
        renderRadarPoints();
        return;
      }

      const chargers = getAllRadarPoints().filter((p) => p.kind === 'charger');

      // 1. Build live unique province index & rank Province Matches FIRST (prefix -> includes)
      const provMap = new Map();
      chargers.forEach((s) => {
        const prov = (s.province || '').trim();
        if (!prov) return;
        if (!provMap.has(prov)) {
          provMap.set(prov, {
            province: prov,
            regionLabel: s.regionLabel || '',
            lat: s.lat,
            lng: s.lng,
            count: 1
          });
        } else {
          provMap.get(prov).count += 1;
        }
      });

      const provinceMatches = Array.from(provMap.values())
        .filter((m) => m.province.toLowerCase().includes(q))
        .sort((a, b) => {
          const aStart = a.province.toLowerCase().startsWith(q) ? 0 : 1;
          const bStart = b.province.toLowerCase().startsWith(q) ? 0 : 1;
          if (aStart !== bStart) return aStart - bStart;
          const aPrio = PRIORITY_PROVINCES.indexOf(a.province);
          const bPrio = PRIORITY_PROVINCES.indexOf(b.province);
          if (aPrio !== -1 || bPrio !== -1) {
            if (aPrio === -1) return 1;
            if (bPrio === -1) return -1;
            return aPrio - bPrio;
          }
          if (b.count !== a.count) return b.count - a.count;
          return a.province.localeCompare(b.province, 'th');
        })
        .slice(0, 6);

      // 2. Specific Station / Branch / Operator Matches SECOND (strip boilerplate "สถานีชาร์จ/จุดชาร์จ/ตู้ชาร์จ")
      const remainingSlots = Math.max(3, 10 - provinceMatches.length);
      const stationMatches = chargers
        .map((s) => {
          const cleanedName = cleanStationMatchText(s.name);
          const op = String(s.operator || s.provider || '').toLowerCase();
          const dist = String(s.district || '').toLowerCase();
          const startsName = cleanedName.startsWith(q) || dist.startsWith(q) || op.startsWith(q);
          const includesMatch = cleanedName.includes(q) || dist.includes(q) || op.includes(q);
          if (!includesMatch) return null;
          return { station: s, score: startsName ? 0 : 1 };
        })
        .filter(Boolean)
        .sort((a, b) => {
          if (a.score !== b.score) return a.score - b.score;
          const aPrio = PRIORITY_PROVINCES.indexOf(a.station.province || '');
          const bPrio = PRIORITY_PROVINCES.indexOf(b.station.province || '');
          if (aPrio !== -1 || bPrio !== -1) {
            if (aPrio === -1) return 1;
            if (bPrio === -1) return -1;
            if (aPrio !== bPrio) return aPrio - bPrio;
          }
          return (b.station.powerKw || 0) - (a.station.powerKw || 0);
        })
        .slice(0, remainingSlots)
        .map((x) => x.station);

      if (provinceMatches.length === 0 && stationMatches.length === 0) {
        provResults.innerHTML = `<div class="px-4 py-3.5 text-xs text-slate-300 bg-[#0b1329]">ไม่พบจังหวัดหรือสถานีชาร์จที่ตรงกับ "${escapeHtml(rawQuery)}"</div>`;
      } else {
        const parts = [];
        if (provinceMatches.length > 0) {
          parts.push(`<div class="search-suggestion-section">📍 จังหวัดที่พบ (${provinceMatches.length})</div>`);
          provinceMatches.forEach((m) => {
            parts.push(`
              <button type="button" class="search-suggestion-item" role="option"
                data-pick-province="${escapeHtml(m.province)}" data-pick-lat="${m.lat}" data-pick-lng="${m.lng}">
                <div class="min-w-0 flex-1">
                  <div class="text-xs sm:text-sm font-extrabold text-slate-50 leading-snug">📍 จังหวัด${escapeHtml(m.province)} (${m.count} จุด)</div>
                </div>
                <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/40 shrink-0 whitespace-nowrap">${escapeHtml(m.regionLabel || 'ไทย')}</span>
              </button>
            `);
          });
        }
        if (stationMatches.length > 0) {
          parts.push(`<div class="search-suggestion-section">⚡ สถานี / สาขา / ค่ายชาร์จ (${stationMatches.length})</div>`);
          stationMatches.forEach((s) => {
            parts.push(`
              <button type="button" class="search-suggestion-item" role="option"
                data-pick-station-id="${escapeHtml(s.id)}">
                <div class="min-w-0 flex-1">
                  <div class="text-xs font-bold text-slate-100 leading-snug">⚡ ${escapeHtml(s.name)}</div>
                  <div class="text-[11px] text-slate-400 leading-tight mt-0.5">${escapeHtml(s.operator || s.provider || 'DC Fast Charge')} • ${s.powerKw || 120} kW</div>
                </div>
                ${
                  s.province
                    ? `<span class="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-emerald-300 border border-emerald-400/35 shrink-0 whitespace-nowrap">${escapeHtml(s.province)}</span>`
                    : ''
                }
              </button>
            `);
          });
        }
        provResults.innerHTML = parts.join('');
      }
      provResults.classList.remove('hidden');

      provResults.querySelectorAll('[data-pick-province]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const prov = btn.dataset.pickProvince;
          const lat = Number(btn.dataset.pickLat);
          const lng = Number(btn.dataset.pickLng);
          if (provInput) {
            provInput.value = prov;
            provInput.blur();
          }
          closeSearchDropdown();
          clearTapRadiusSearch(true);
          currentProvinceFilter = prov;
          currentMapRegion = 'all';
          document.querySelectorAll('#map-region-chips .filter-chip').forEach((c) => {
            c.classList.toggle('active', c.dataset.region === 'all');
          });
          renderRadarPoints();
          if (leafletMap) {
            leafletMap.flyTo([lat, lng], 10, { duration: 0.6 });
          }
          showToast(`แสดงจุดชาร์จ EV ในจังหวัด${prov}`, 'info');
        });
      });

      provResults.querySelectorAll('[data-pick-station-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const stId = btn.dataset.pickStationId;
          const found = getAllRadarPoints().find((item) => item.id === stId);
          if (!found) return;
          if (provInput) {
            provInput.value = found.name;
            provInput.blur();
          }
          closeSearchDropdown();
          clearTapRadiusSearch(true);
          currentProvinceFilter = found.province || found.name;
          currentMapRegion = 'all';
          document.querySelectorAll('#map-region-chips .filter-chip').forEach((c) => {
            c.classList.toggle('active', c.dataset.region === 'all');
          });
          renderRadarPoints();
          if (leafletMap) {
            leafletMap.setView([found.lat, found.lng], 13, { animate: true });
          }
          openStationBottomSheet(found, { pan: false });
        });
      });
    };

    provInput?.addEventListener('input', (e) => renderProvinceSuggestions(e.target.value));
    provInput?.addEventListener('focus', () => {
      if (provInput.value && provInput.value.trim()) {
        renderProvinceSuggestions(provInput.value);
      }
    });
    provInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeSearchDropdown();
        provInput.blur();
      }
    });
    document.addEventListener('click', (e) => {
      if (!provResults || provResults.classList.contains('hidden')) return;
      if (searchWrapper && !searchWrapper.contains(e.target)) {
        closeSearchDropdown();
      }
    });
    provClearBtn?.addEventListener('click', () => {
      if (provInput) {
        provInput.value = '';
        provInput.blur();
      }
      currentProvinceFilter = '';
      closeSearchDropdown();
      provClearBtn.classList.add('hidden');
      clearTapRadiusSearch(true);
      renderRadarPoints();
    });

    // Tap-to-Find Radius Toggle Buttons (5 km / 10 km) & Clear
    document.querySelectorAll('.radius-choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const km = Number(btn.dataset.radiusKm) || 10;
        currentSearchRadiusKm = km;
        updateRadiusChoiceButtons();
        if (activeTapSearch) {
          handleMapTapSearch(activeTapSearch.lat, activeTapSearch.lng, km);
        }
      });
    });
    document.getElementById('btn-clear-radius')?.addEventListener('click', () => clearTapRadiusSearch(false));

    // Map Region Pills (6 CBTAT Regions across 77 Provinces)
    document.querySelectorAll('#map-region-chips .filter-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        clearTapRadiusSearch(true);
        currentProvinceFilter = '';
        if (provInput) provInput.value = '';
        provClearBtn?.classList.add('hidden');
        provResults?.classList.add('hidden');
        currentMapRegion = chip.dataset.region || 'all';
        document.querySelectorAll('#map-region-chips .filter-chip').forEach((c) => {
          c.classList.toggle('active', c === chip);
        });
        renderRadarPoints();
        const view = REGION_VIEWS[currentMapRegion] || REGION_VIEWS.all;
        if (leafletMap) {
          leafletMap.flyTo(view.center, view.zoom, { duration: 0.65 });
        }
      });
    });

    // Map Filters, Unified Operator Chips & Center GPS
    document.querySelectorAll('#map-filter-chips .filter-chip[data-filter]').forEach((chip) => {
      chip.addEventListener('click', () => {
        stationListLimit = 30;
        currentMapFilter = chip.dataset.filter;
        if (currentMapFilter === 'all') {
          currentMapRegion = 'all';
          currentMapOperator = 'all';
          currentProvinceFilter = '';
          const pIn = document.getElementById('map-province-search');
          if (pIn) pIn.value = '';
          document.getElementById('btn-clear-province-search')?.classList.add('hidden');
          document.querySelectorAll('#map-region-chips .filter-chip').forEach((c) => {
            c.classList.toggle('active', c.dataset.region === 'all');
          });
          document.querySelectorAll('.op-chip').forEach((c) => {
            c.classList.toggle('active', c.dataset.op === 'all');
          });
        }
        document.querySelectorAll('#map-filter-chips .filter-chip[data-filter]').forEach((c) => {
          c.classList.toggle('active', c === chip);
        });
        renderRadarPoints();
      });
    });

    document.querySelectorAll('.op-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        stationListLimit = 30;
        currentMapOperator = chip.dataset.op || 'all';
        document.querySelectorAll('.op-chip').forEach((c) => {
          c.classList.toggle('active', c === chip);
        });
        renderRadarPoints();
      });
    });

    // v2.1.1 Viewport Station Sort Toggle Pills (📍 ใกล้สุด | ⚡ เร็วสุด)
    document.querySelectorAll('#station-sort-bar [data-station-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentStationSort = btn.dataset.stationSort === 'fastest' ? 'fastest' : 'nearest';
        stationListLimit = 30;
        document.querySelectorAll('#station-sort-bar [data-station-sort]').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        renderViewportStationList();
      });
    });

    // Quick-Log v2.0.1 Preset Pills & Voice Input (🎙️ พูดจด)
    document.querySelectorAll('[data-ql-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.qlPreset;
        const sel = document.getElementById('log-charging-source-preset');
        if (sel) {
          sel.value = key;
          applyChargingSourcePreset(key);
        }
        document.querySelectorAll('[data-ql-preset]').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
      });
    });

    document.getElementById('btn-voice-quicklog')?.addEventListener('click', () => {
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRec) {
        showToast('เบราว์เซอร์นี้ไม่รองรับการพิมพ์ด้วยเสียง', 'warning');
        return;
      }
      try {
        const rec = new SpeechRec();
        rec.lang = 'th-TH';
        rec.interimResults = false;
        showToast('🎙️ กำลังฟัง... พูดยอดเงินหรือหน่วยไฟได้เลย', 'info');
        rec.onresult = (ev) => {
          const transcript = ev.results?.[0]?.[0]?.transcript || '';
          const parsed = parseOcrReceiptText(transcript);
          if (parsed.cost) {
            const costEl = document.getElementById('ql-ev-cost');
            if (costEl) costEl.value = parsed.cost;
          }
          if (parsed.kwh) {
            const kwhEl = document.getElementById('ql-kwh');
            if (kwhEl) kwhEl.value = parsed.kwh;
          }
          if (parsed.station) {
            const stEl = document.getElementById('ql-station');
            if (stEl) stEl.value = parsed.station;
          }
          const noteEl = document.getElementById('ql-note');
          if (noteEl && !noteEl.value) noteEl.value = transcript;
          showToast(`🎙️ "${transcript}"`, 'success');
        };
        rec.onerror = () => showToast('ไม่สามารถรับเสียงได้', 'warning');
        rec.start();
      } catch (_) {
        showToast('ไม่สามารถเปิดไมโครโฟนได้', 'warning');
      }
    });

    // v2.0.1 Co-Pilot Radar Toggle (Glow ON/OFF — strictly "🔊 เรดาร์")
    document.getElementById('btn-toggle-radar')?.addEventListener('click', () => {
      copilotRadarEnabled = !copilotRadarEnabled;
      const btn = document.getElementById('btn-toggle-radar');
      if (btn) {
        btn.setAttribute('aria-pressed', String(copilotRadarEnabled));
        btn.classList.toggle('radar-btn-on', copilotRadarEnabled);
        btn.classList.toggle('radar-btn-off', !copilotRadarEnabled);
      }
      if (copilotRadarEnabled) {
        requestMapWakeLock();
        playSpeedAlertChime();
        showToast(`🔊 เรดาร์เปิด (${copilotAlertDistanceM}ม.)`, 'success');
      } else {
        showToast('ปิดเรดาร์แล้ว', 'info');
      }
      syncCoPilotGpsWatch();
    });

    document.querySelectorAll('.radar-dist-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dist = Number(btn.dataset.radarDist) || 500;
        copilotAlertDistanceM = dist;
        try {
          window.localStorage.setItem(RADAR_DISTANCE_KEY, String(dist));
        } catch (_) {}
        document.querySelectorAll('.radar-dist-btn').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        showToast(`ตั้งระยะเตือนความเร็วล่วงหน้าเป็น ${dist.toLocaleString('th-TH')} เมตร`, 'info');
      });
    });

    document.getElementById('btn-follow-gps')?.addEventListener('click', () => {
      copilotFollowEnabled = !copilotFollowEnabled;
      const btn = document.getElementById('btn-follow-gps');
      if (btn) {
        btn.classList.toggle('active', copilotFollowEnabled);
        btn.setAttribute('aria-pressed', String(copilotFollowEnabled));
      }
      if (copilotFollowEnabled) {
        requestMapWakeLock();
        showToast('🎯 เปิดโหมดเกาะติดตำแหน่งรถอัตโนมัติ', 'success');
      } else {
        showToast('ปิดโหมดเกาะติดรถแล้ว', 'info');
      }
      syncCoPilotGpsWatch();
    });

    document.getElementById('select-range-ring')?.addEventListener('change', (e) => {
      copilotRangeSocPct = Number(e.target.value) || 0;
      updateBatteryRangeRing(true);
    });

    const toggleLegend = (forceHide = false) => {
      const card = document.getElementById('map-legend-card');
      const trig = document.getElementById('btn-map-legend');
      if (!card) return;
      const shouldShow = forceHide ? false : card.classList.contains('hidden');
      card.classList.toggle('hidden', !shouldShow);
      trig?.setAttribute('aria-expanded', String(shouldShow));
    };
    document.getElementById('btn-map-legend')?.addEventListener('click', () => toggleLegend(false));
    document.getElementById('btn-close-legend')?.addEventListener('click', () => toggleLegend(true));

    // Custom Speed-Limit Camera Pinning Modal (#modal-custom-camera)
    document.getElementById('btn-add-custom-camera')?.addEventListener('click', () => {
      if (lastGpsFix) {
        const latEl = document.getElementById('cc-lat');
        const lngEl = document.getElementById('cc-lng');
        const hEl = document.getElementById('cc-heading');
        if (latEl) latEl.value = lastGpsFix.lat.toFixed(6);
        if (lngEl) lngEl.value = lastGpsFix.lng.toFixed(6);
        if (hEl && Number.isFinite(lastGpsFix.headingDeg)) hEl.value = Math.round(lastGpsFix.headingDeg);
      }
      openModal('modal-custom-camera');
    });

    document.getElementById('btn-cc-gps')?.addEventListener('click', () => {
      if (!navigator.geolocation) {
        showToast('อุปกรณ์ไม่รองรับ GPS', 'error');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const latEl = document.getElementById('cc-lat');
          const lngEl = document.getElementById('cc-lng');
          const hEl = document.getElementById('cc-heading');
          if (latEl) latEl.value = pos.coords.latitude.toFixed(6);
          if (lngEl) lngEl.value = pos.coords.longitude.toFixed(6);
          if (hEl && Number.isFinite(pos.coords.heading) && pos.coords.heading >= 0) {
            hEl.value = Math.round(pos.coords.heading);
          }
          showToast('ดึงพิกัด GPS ปัจจุบันสำหรับจุดเตือนความเร็วแล้ว 📍', 'success');
        },
        () => showToast('ไม่สามารถดึงพิกัด GPS ได้ กรุณากรอกพิกัดด้วยตนเองครับ', 'warning'),
        { enableHighAccuracy: true, timeout: 8000 }
      );
    });

    document.getElementById('form-custom-camera')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('cc-name')?.value.trim() || '';
      const lat = parseFloat(document.getElementById('cc-lat')?.value);
      const lng = parseFloat(document.getElementById('cc-lng')?.value);
      const headingRaw = document.getElementById('cc-heading')?.value;
      const direction = document.getElementById('cc-direction')?.value || 'both';
      const speedLimit = parseInt(document.getElementById('cc-speed')?.value, 10) || 90;
      if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) {
        showToast('กรุณากรอกชื่อจุดและพิกัด Lat / Lng ให้ถูกต้องครับ', 'error');
        return;
      }
      const list = loadCustomCameras();
      const cam = {
        id: `custom-cam-${Date.now()}`,
        name,
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
        headingDeg: headingRaw !== '' && Number.isFinite(Number(headingRaw)) ? Math.round(Number(headingRaw)) : null,
        direction,
        speedLimit
      };
      list.unshift(cam);
      saveCustomCameras(list);
      closeModal('modal-custom-camera');
      e.target.reset();
      renderRadarPoints();
      if (leafletMap) leafletMap.flyTo([cam.lat, cam.lng], 13, { duration: 0.55 });
      showToast(`📸 ปักจุดเตือนความเร็ว "${cam.name}" (${cam.speedLimit} กม./ชม.) เรียบร้อยแล้ว`, 'success');
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && (currentTab === 'map' || copilotRadarEnabled)) {
        requestMapWakeLock();
      } else if (document.visibilityState === 'hidden') {
        releaseMapWakeLock();
      }
    });

    // v1.9.1 Live Cloud Promo/Mega-Hub Sync & Custom Station Pinning
    document.getElementById('btn-sync-live-stations')?.addEventListener('click', () => {
      syncLiveStationsFeed({ silent: false });
    });

    document.getElementById('btn-add-custom-station')?.addEventListener('click', () => {
      openCustomStationModal({});
    });

    document.getElementById('form-custom-station')?.addEventListener('submit', handleCustomStationSubmit);

    document.getElementById('btn-cs-gps')?.addEventListener('click', () => {
      if (!navigator.geolocation) {
        showToast('อุปกรณ์ไม่รองรับ GPS', 'error');
        return;
      }
      const btn = document.getElementById('btn-cs-gps');
      const prev = btn ? btn.textContent : '';
      if (btn) {
        btn.disabled = true;
        btn.textContent = '⏳ กำลังหาพิกัด...';
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const latEl = document.getElementById('cs-lat');
          const lngEl = document.getElementById('cs-lng');
          if (latEl) latEl.value = pos.coords.latitude.toFixed(5);
          if (lngEl) lngEl.value = pos.coords.longitude.toFixed(5);
          showToast(`ดึงพิกัด GPS แล้ว (${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)})`, 'success');
          if (btn) {
            btn.disabled = false;
            btn.textContent = prev;
          }
        },
        () => {
          showToast('ไม่สามารถดึงพิกัด GPS ได้ กรุณากรอกพิกัดหรือแตะบนแผนที่แทนครับ', 'warning');
          if (btn) {
            btn.disabled = false;
            btn.textContent = prev;
          }
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    });

    // v1.9.2 Station Bottom Sheet Close & Delegated Actions
    document.getElementById('btn-close-station-sheet')?.addEventListener('click', closeStationBottomSheet);
    document.getElementById('station-bottom-sheet')?.addEventListener('click', (e) => {
      const pinBtn = e.target?.closest?.('[data-pin-custom-lat]');
      if (pinBtn) {
        e.preventDefault();
        closeStationBottomSheet();
        openCustomStationModal({
          lat: parseFloat(pinBtn.dataset.pinCustomLat),
          lng: parseFloat(pinBtn.dataset.pinCustomLng)
        });
        return;
      }
      const editBtn = e.target?.closest?.('[data-edit-custom-station]');
      if (editBtn) {
        e.preventDefault();
        const found = loadCustomStations().find((s) => s.id === editBtn.dataset.editCustomStation);
        if (found) {
          closeStationBottomSheet();
          openCustomStationModal(found);
        }
        return;
      }
      const delBtn = e.target?.closest?.('[data-delete-custom-station]');
      if (delBtn) {
        e.preventDefault();
        closeStationBottomSheet();
        deleteCustomStationById(delBtn.dataset.deleteCustomStation);
        return;
      }
      const delCamBtn = e.target?.closest?.('[data-delete-custom-camera]');
      if (delCamBtn) {
        e.preventDefault();
        closeStationBottomSheet();
        deleteCustomCameraById(delCamBtn.dataset.deleteCustomCamera);
        return;
      }
      const radBtn = e.target?.closest?.('[data-sheet-radius-km]');
      if (radBtn && activeTapSearch) {
        e.preventDefault();
        const km = Number(radBtn.dataset.sheetRadiusKm) || 10;
        handleMapTapSearch(activeTapSearch.lat, activeTapSearch.lng, km);
      }
    });

    document.getElementById('btn-map-center-gps')?.addEventListener('click', () => {
      if (!navigator.geolocation) {
        showToast('อุปกรณ์ไม่รองรับ GPS', 'error');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          if (leafletMap && typeof window.L !== 'undefined') {
            if (userLocationMarker) leafletMap.removeLayer(userLocationMarker);
            userLocationMarker = window.L.circleMarker([latitude, longitude], {
              radius: 9,
              color: '#38BDF8',
              fillColor: '#10B981',
              fillOpacity: 0.9,
              weight: 3
            })
              .bindPopup('ตำแหน่งปัจจุบันของครูไก่')
              .addTo(leafletMap);
            leafletMap.setView([latitude, longitude], 12, { animate: true });
          }
          showToast(`ปักหมุดตำแหน่งปัจจุบันแล้ว (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);
        },
        () => showToast('ไม่สามารถดึงพิกัด GPS ได้', 'warning')
      );
    });

    // 15-Min DC Charge Timer
    document.getElementById('btn-timer-start')?.addEventListener('click', toggleDcTimer);
    document.getElementById('btn-timer-reset')?.addEventListener('click', () => setDcTimerMinutes(15));
    document.querySelectorAll('.timer-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = Number(btn.dataset.mins) || 15;
        setDcTimerMinutes(m);
        showToast(`ตั้งเวลานับถอยหลัง DC ${m} นาทีแล้ว`, 'info');
      });
    });

    // v2.3.0 Smooth Collapsible Drawers (Map Controls & Trip Summary)
    const toggleDrawer = (btnId, drawerId, onExpanded) => {
      const btn = document.getElementById(btnId);
      const drawer = document.getElementById(drawerId);
      if (!btn || !drawer) return;
      const nextOpen = !drawer.classList.contains('expanded');
      drawer.classList.toggle('expanded', nextOpen);
      drawer.setAttribute('aria-hidden', String(!nextOpen));
      btn.setAttribute('aria-expanded', String(nextOpen));
      if (nextOpen && typeof onExpanded === 'function') {
        setTimeout(onExpanded, 290);
      }
    };

    document.getElementById('btn-toggle-map-controls')?.addEventListener('click', () => {
      toggleDrawer('btn-toggle-map-controls', 'map-controls-drawer', () => {
        leafletMap?.invalidateSize?.();
      });
    });

    document.getElementById('btn-toggle-trip-summary')?.addEventListener('click', () => {
      toggleDrawer('btn-toggle-trip-summary', 'trip-summary-drawer', () => {
        updateReimbursementCalculator();
      });
    });

    document.getElementById('btn-open-archived-trips')?.addEventListener('click', () => {
      renderArchivedTripsModal();
      openModal('modal-archived-trips');
    });

    document.getElementById('btn-at-add-waypoint')?.addEventListener('click', () => {
      appendTripWaypointRow({ name: '', targetKm: 200 });
    });

    // Trips & Reimbursement Calculator
    document.getElementById('calc-distance')?.addEventListener('input', updateReimbursementCalculator);
    document.getElementById('calc-rate')?.addEventListener('input', updateReimbursementCalculator);
    document.getElementById('btn-calc-from-cbt')?.addEventListener('click', () => {
      document.getElementById('calc-distance').value = 5000;
      document.getElementById('calc-rate').value = 4;
      updateReimbursementCalculator();
      showToast('ดึงค่าระยะทางทริป CBT 6 ภูมิภาค (5,000 กม.) แล้ว', 'info');
    });
    document.getElementById('btn-open-add-trip')?.addEventListener('click', () => openAddTripModal(null));
    document.getElementById('form-add-trip')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('at-name').value.trim();
      const targetKm = parseFloat(document.getElementById('at-target').value) || 1000;
      const completedKm = parseFloat(document.getElementById('at-done').value) || 0;
      if (!name) return;

      const regions = [];
      document.querySelectorAll('#at-waypoints-list .at-waypoint-row').forEach((row) => {
        const wpName = row.querySelector('.at-wp-name')?.value.trim() || '';
        const wpKm = parseFloat(row.querySelector('.at-wp-km')?.value) || 0;
        if (wpName) {
          regions.push({ name: wpName, targetKm: wpKm > 0 ? wpKm : 100, doneKm: 0 });
        }
      });

      state.trips.unshift({
        id: `trip-${Date.now()}`,
        name,
        subtitle: document.getElementById('at-subtitle').value.trim(),
        vehicleId: document.getElementById('at-vehicle').value,
        targetKm,
        completedKm,
        reimbursementRate: Number(state.settings?.reimbursementRate) || 4.0,
        status: completedKm >= targetKm ? 'completed' : 'active',
        archived: false,
        regions
      });
      saveState();
      closeModal('modal-add-trip');
      renderTripsTab();
      showToast(`สร้างทริป "${name}" เรียบร้อยแล้ว`);
    });

    // Garage Sub-tabs
    document.querySelectorAll('#garage-subtabs .subtab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchGarageSubtab(btn.dataset.subtab));
    });

    // Add Vehicle Modals
    document.getElementById('btn-home-add-vehicle')?.addEventListener('click', () => openModal('modal-add-vehicle'));
    document.getElementById('btn-garage-add-vehicle')?.addEventListener('click', () => openModal('modal-add-vehicle'));
    document.getElementById('form-add-vehicle')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('av-name').value.trim();
      const plate = document.getElementById('av-plate').value.trim();
      const type = document.getElementById('av-type').value;
      const limit = parseFloat(document.getElementById('av-limit').value) || 0;
      const odo = parseFloat(document.getElementById('av-odo').value) || 0;
      const cap = parseFloat(document.getElementById('av-capacity').value) || 50;

      const newVeh = {
        id: `veh-${Date.now()}`,
        name,
        nickname: type === 'EV' ? 'EV เพิ่มเติม' : 'รถคู่ใจเพิ่มเติม',
        fullModel: document.getElementById('av-model').value.trim() || name,
        plate,
        type,
        iconStyle: document.getElementById('av-icon')?.value || (type === 'EV' ? 'suv' : 'pickup'),
        theme: document.getElementById('av-theme').value,
        status: odo === 0 ? 'พร้อมออกเดินทาง' : 'กำลังใช้งาน',
        statusNote: 'เพิ่มเข้าโรงรถผ่านแอป K Smart Fleet',
        year: new Date().getFullYear(),
        odometer: odo,
        deliveryDate: new Date().toISOString().slice(0, 10),
        warranty: { enabled: limit > 0, annualLimitKm: limit, cycleDays: 365, cycleStartOdo: odo },
        specs:
          type === 'EV'
            ? { batteryKwh: cap, batteryChemistry: 'EV Battery', dcChargeKw: 120, tires: document.getElementById('av-tires').value.trim() || 'มาตรฐานโรงงาน', tirePsiFront: 36, tirePsiRear: 36 }
            : { tankLiters: cap, fuelType: type === 'DIESEL' ? 'Diesel B7' : 'Gasohol 95', tires: document.getElementById('av-tires').value.trim() || 'มาตรฐานโรงงาน', tirePsiFront: 34, tirePsiRear: 34 },
        glovebox: { insuranceCompany: '', insurancePolicy: '', insuranceExpiry: '', taxExpiry: '', roadsidePhone: '1193', serviceCenter: '' },
        batteryHealth: [{ id: `bh-${Date.now()}`, date: new Date().toISOString().slice(0, 10), odometer: odo, soh: type === 'EV' ? 100 : null, volt12v: 12.7, note: 'ค่าเริ่มต้น' }],
        maintenanceAlerts: []
      };

      state.vehicles.push(newVeh);
      state.activeVehicleId = newVeh.id;
      saveState();
      closeModal('modal-add-vehicle');
      e.target.reset();
      renderAll();
      showToast(`เพิ่มรถ "${name}" เข้าโรงรถและสลับใช้งานแล้ว!`);
    });

    // Edit Odometer / Delivery Date
    document.getElementById('form-edit-odo')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = getActiveVehicle();
      v.odometer = parseFloat(document.getElementById('eo-odo').value) || 0;
      v.deliveryDate = document.getElementById('eo-delivery').value || v.deliveryDate;
      v.plate = document.getElementById('eo-plate').value.trim() || v.plate;
      saveState();
      closeModal('modal-edit-odo');
      renderAll();
      showToast('อัปเดตเลขไมล์และข้อมูลรอบรับประกันแล้ว');
    });

    // Add Maintenance Alert
    document.getElementById('btn-add-alert')?.addEventListener('click', () => openModal('modal-add-alert'));
    document.getElementById('form-add-alert')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = getActiveVehicle();
      v.maintenanceAlerts = v.maintenanceAlerts || [];
      v.maintenanceAlerts.unshift({
        id: `ma-${Date.now()}`,
        title: document.getElementById('al-title').value.trim(),
        dueOdo: parseFloat(document.getElementById('al-odo').value) || null,
        dueDate: document.getElementById('al-date').value || '',
        note: document.getElementById('al-note').value.trim(),
        done: false
      });
      saveState();
      closeModal('modal-add-alert');
      e.target.reset();
      renderMaintenanceAlerts(v);
      showToast('เพิ่มการแจ้งเตือนบำรุงรักษาเรียบร้อยแล้ว');
    });

    // Backup / Export / Import / Demo / Reset
    document.getElementById('btn-export-json')?.addEventListener('click', exportJsonBackup);
    document.getElementById('btn-export-csv')?.addEventListener('click', exportLogsCsv);
    document.getElementById('btn-import-json')?.addEventListener('click', () => {
      document.getElementById('input-import-json')?.click();
    });
    document.getElementById('input-import-json')?.addEventListener('change', (e) => {
      handleImportJson(e.target.files?.[0]);
      e.target.value = '';
    });
    document.getElementById('btn-reset-factory')?.addEventListener('click', () => {
      if (!window.confirm('ล้างข้อมูลทั้งหมดและเปิดหน้าตั้งค่ารถคันแรกสำหรับผู้ใช้ใหม่ใช่หรือไม่?')) return;
      try {
        window.localStorage.removeItem(STORAGE_KEY);
        window.localStorage.removeItem('0969k_smart_fleet_state_v1');
        window.localStorage.removeItem(ONBOARDED_KEY);
        window.localStorage.removeItem(OWNER_MODE_KEY);
      } catch (_) {}
      state = createEmptyCommunityState();
      isFirstRunNeedsOnboarding = true;
      switchTab('home');
      renderAll();
      openModal('modal-onboarding');
      showToast('ล้างข้อมูลเรียบร้อย เริ่มต้นตั้งค่ารถคันแรกได้เลยครับ', 'info');
    });

    // Secret Master Admin Portal (5 taps on #app-logo within 3 seconds + PIN 8855)
    document.getElementById('app-logo')?.addEventListener('click', handleSecretLogoTap);
    document.getElementById('btn-admin-restore-krukai')?.addEventListener('click', () => {
      restoreKruKaiDefaultFleet(true);
    });
    document.getElementById('form-admin-pin')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pinInput = document.getElementById('admin-pin-input');
      const pinErr = document.getElementById('admin-pin-error');
      const entered = (pinInput?.value || '').trim();
      if (entered !== MASTER_ADMIN_PIN) {
        pinErr?.classList.remove('hidden');
        if (pinInput) {
          pinInput.value = '';
          pinInput.focus();
        }
        return;
      }
      pinErr?.classList.add('hidden');
      closeModal('modal-admin-pin');
      renderMasterAdminDashboard();
      openModal('modal-master-admin');
      await syncAnonymousTelemetry('admin_view');
      renderMasterAdminDashboard();
    });
    document.getElementById('btn-admin-sync-now')?.addEventListener('click', async () => {
      showToast('กำลังซิงก์ข้อมูล Telemetry เครือข่าย...', 'info');
      const res = await syncAnonymousTelemetry('manual_admin_sync');
      renderMasterAdminDashboard();
      showToast(res.ok ? 'ซิงก์ข้อมูลเครือข่ายล่าสุดเรียบร้อยแล้ว' : 'โหมดออฟไลน์: แสดงข้อมูลสะสมล่าสุดบนเครื่อง', res.ok ? 'success' : 'warning');
    });
    document.getElementById('btn-admin-save-endpoint')?.addEventListener('click', () => {
      const store = loadTelemetryStore();
      store.customEndpoint = (document.getElementById('admin-endpoint-input')?.value || '').trim();
      saveTelemetryStore(store);
      showToast(store.customEndpoint ? 'บันทึก Custom Telemetry Endpoint แล้ว' : 'กลับไปใช้ระบบนับอัตโนมัติเริ่มต้นแล้ว');
    });
    document.getElementById('btn-admin-export-cbt')?.addEventListener('click', exportCbtNetworkReport);

    // v1.8.3 In-App Community Share & QR Flyer Modal
    document.getElementById('btn-open-app-share')?.addEventListener('click', () => {
      openModal('modal-app-share-qr');
      renderAppShareQrFlyer();
    });
    document.getElementById('btn-save-share-qr')?.addEventListener('click', saveAppShareQrImage);
    document.getElementById('btn-copy-share-url')?.addEventListener('click', copyAppShareUrl);

    // v1.8.1 Community Support & Dynamic PromptPay QR Modal (081-345-6743)
    document.getElementById('btn-open-donation')?.addEventListener('click', () => {
      openModal('modal-donation');
      renderPromptPayQrCard();
    });
    document.getElementById('btn-copy-promptpay')?.addEventListener('click', copyPromptPayNumber);
    document.getElementById('btn-save-qr-image')?.addEventListener('click', savePromptPayQrImage);

    // v1.8.2 Gentle 90-Day Donation Ribbon Actions
    document.getElementById('btn-ribbon-donate')?.addEventListener('click', () => {
      markDonationPromptTimestamp();
      hideDonationRibbon();
      openModal('modal-donation');
      renderPromptPayQrCard();
    });
    document.getElementById('btn-ribbon-snooze')?.addEventListener('click', () => {
      markDonationPromptTimestamp();
      hideDonationRibbon();
      showToast('รับทราบครับ จะไม่รบกวนและจะแจ้งเตือนอีกครั้งในอีก 90 วัน', 'info');
    });
    document.getElementById('btn-ribbon-optout')?.addEventListener('click', () => {
      try {
        window.localStorage.setItem(DONATION_KEYS.OPT_OUT, 'true');
        window.localStorage.setItem(DONATION_KEYS.LAST_PROMPT, String(Date.now()));
      } catch (_) {}
      hideDonationRibbon();
      showToast('ปิดการแจ้งเตือนแล้ว สามารถเข้าดูได้ตลอดเวลาในหน้า "ข้อมูลรถ" ครับ', 'info');
    });

    // Online / Offline Status Indicator
    const syncNetworkBadge = () => {
      const txt = document.getElementById('network-pill-text');
      const mapBanner = document.getElementById('map-offline-banner');
      if (txt) txt.textContent = navigator.onLine ? 'พร้อมใช้งาน' : 'โหมดออฟไลน์';
      if (mapBanner) mapBanner.classList.toggle('hidden', navigator.onLine);
    };
    window.addEventListener('online', syncNetworkBadge);
    window.addEventListener('offline', syncNetworkBadge);
    syncNetworkBadge();
  }

  // =========================================================================
  // 13B. v1.8.1 EMVCo THAI PROMPTPAY QR GENERATOR (081-345-6743)
  // =========================================================================
  const PROMPTPAY_MOBILE = '0813456743';
  const PROMPTPAY_DISPLAY = '081-345-6743';
  const PROMPTPAY_NAME = 'ว่าที่ พ.ต. วัชรินทร์ แสวงการ (ครูไก่ CBTAT)';

  function crc16CcittFalse(str) {
    let crc = 0xffff;
    for (let i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) {
        if ((crc & 0x8000) !== 0) {
          crc = ((crc << 1) ^ 0x1021) & 0xffff;
        } else {
          crc = (crc << 1) & 0xffff;
        }
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }

  function buildPromptPayPayload(mobileNumber = PROMPTPAY_MOBILE, amount = null) {
    const digits = String(mobileNumber).replace(/\D/g, '');
    const formattedMobile = digits.startsWith('0') ? `0066${digits.slice(1)}` : `0066${digits}`;
    const tlv = (tag, val) => `${tag}${String(val.length).padStart(2, '0')}${val}`;
    const merchantInfo = tlv('00', 'A000000677010111') + tlv('01', formattedMobile);

    let payload =
      tlv('00', '01') +
      tlv('01', amount && Number(amount) > 0 ? '12' : '11') +
      tlv('29', merchantInfo) +
      tlv('58', 'TH') +
      tlv('53', '764');

    if (amount && Number(amount) > 0) {
      payload += tlv('54', Number(amount).toFixed(2));
    }

    payload += '6304';
    return payload + crc16CcittFalse(payload);
  }

  function ensureQrLibLoaded() {
    if (typeof window.qrcode === 'function') return Promise.resolve(window.qrcode);
    return new Promise((resolve, reject) => {
      const existing = document.querySelector('script[src*="qrcode-generator"]');
      if (existing) {
        const started = Date.now();
        const t = setInterval(() => {
          if (typeof window.qrcode === 'function') {
            clearInterval(t);
            resolve(window.qrcode);
          } else if (Date.now() - started > 6000) {
            clearInterval(t);
            reject(new Error('QR library load timeout'));
          }
        }, 120);
        return;
      }
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';
      s.crossOrigin = 'anonymous';
      s.onload = () => (typeof window.qrcode === 'function' ? resolve(window.qrcode) : reject(new Error('QR unavailable')));
      s.onerror = () => reject(new Error('Offline'));
      document.head.appendChild(s);
    });
  }

  async function renderPromptPayQrCard() {
    const canvas = document.getElementById('donation-qr-canvas');
    const fallback = document.getElementById('donation-qr-fallback');
    if (!canvas) return;

    try {
      const qrFactory = await ensureQrLibLoaded();
      const payload = buildPromptPayPayload(PROMPTPAY_MOBILE);
      const qr = qrFactory(0, 'M');
      qr.addData(payload);
      qr.make();

      const ctx = canvas.getContext('2d');
      const W = canvas.width; // 540
      const H = canvas.height; // 660

      // Clean white card base
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);

      // Thai QR Payment Navy Header Banner
      ctx.fillStyle = '#003D6A';
      ctx.fillRect(0, 0, W, 92);

      // Accent emerald stripe under header
      ctx.fillStyle = '#10B981';
      ctx.fillRect(0, 92, W, 6);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 26px Prompt, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('THAI QR PAYMENT • พร้อมเพย์', W / 2, 46);
      ctx.fillStyle = '#BAE6FD';
      ctx.font = '600 17px Prompt, sans-serif';
      ctx.fillText('ร่วมสนับสนุน K Smart Fleet (ตามสมัครใจ)', W / 2, 75);

      // Draw crisp QR matrix with generous 4-module quiet zone
      const count = qr.getModuleCount();
      const qrBoxSize = 372;
      const quietModules = 4;
      const totalModules = count + quietModules * 2;
      const cellSize = Math.floor(qrBoxSize / totalModules);
      const actualQrPx = cellSize * count;
      const startX = Math.floor((W - actualQrPx) / 2);
      const startY = 122 + Math.floor((qrBoxSize - actualQrPx) / 2);

      ctx.fillStyle = '#0F172A';
      for (let r = 0; r < count; r++) {
        for (let c = 0; c < count; c++) {
          if (qr.isDark(r, c)) {
            ctx.fillRect(startX + c * cellSize, startY + r * cellSize, cellSize, cellSize);
          }
        }
      }

      // Subtle divider & account details baked into PNG for gallery saves
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(40, 524);
      ctx.lineTo(W - 40, 524);
      ctx.stroke();

      ctx.fillStyle = '#003D6A';
      ctx.font = 'bold 28px JetBrains Mono, monospace';
      ctx.fillText(PROMPTPAY_DISPLAY, W / 2, 566);

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 20px Prompt, sans-serif';
      ctx.fillText(PROMPTPAY_NAME, W / 2, 604);

      ctx.fillStyle = '#64748B';
      ctx.font = '500 15px Prompt, sans-serif';
      ctx.fillText('สแกนได้ทุกแอปธนาคาร • ไม่มีขั้นต่ำ', W / 2, 636);

      canvas.classList.remove('hidden');
      fallback?.classList.add('hidden');
    } catch (_) {
      canvas.classList.add('hidden');
      fallback?.classList.remove('hidden');
    }
  }

  function copyPromptPayNumber() {
    const done = () => showToast(`คัดลอกเบอร์พร้อมเพย์ ${PROMPTPAY_DISPLAY} เรียบร้อยแล้ว!`, 'success');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(PROMPTPAY_MOBILE).then(done).catch(() => {
        fallbackCopyText(PROMPTPAY_MOBILE);
        done();
      });
    } else {
      fallbackCopyText(PROMPTPAY_MOBILE);
      done();
    }
  }

  function fallbackCopyText(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } catch (_) {}
    document.body.removeChild(ta);
  }

  function savePromptPayQrImage() {
    const canvas = document.getElementById('donation-qr-canvas');
    if (!canvas || canvas.classList.contains('hidden')) {
      showToast('ยังไม่มีภาพ QR ให้บันทึก กรุณาลองใหม่ขณะออนไลน์', 'warning');
      return;
    }
    try {
      const link = document.createElement('a');
      link.download = 'K_SmartFleet_PromptPay_0813456743.png';
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('บันทึกรูป QR พร้อมเพย์ลงเครื่องเรียบร้อยแล้วครับ 💙', 'success');
    } catch (_) {
      showToast('ไม่สามารถบันทึกภาพอัตโนมัติได้ สามารถแคปหน้าจอแทนได้ทันทีครับ', 'warning');
    }
  }

  window.SmartFleetPromptPay = { buildPromptPayPayload, crc16CcittFalse };

  // =========================================================================
  // 13B-2. v1.8.3 IN-APP SHARE QR FLYER CARD (COMMUNITY DISTRIBUTION)
  // =========================================================================
  const APP_SHARE_URL = 'https://watcharinkai.github.io/k-smart-fleet/';

  async function renderAppShareQrFlyer() {
    const canvas = document.getElementById('share-qr-canvas');
    const fallback = document.getElementById('share-qr-fallback');
    if (!canvas) return;

    try {
      const qrFactory = await ensureQrLibLoaded();
      const qr = qrFactory(0, 'M');
      qr.addData(APP_SHARE_URL);
      qr.make();

      const ctx = canvas.getContext('2d');
      const W = canvas.width; // 600
      const H = canvas.height; // 780

      // Background Deep Sea Navy Cockpit Gradient
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, '#0B132B');
      bgGrad.addColorStop(0.55, '#1C2541');
      bgGrad.addColorStop(1, '#0F172A');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Subtle top accent bar
      const barGrad = ctx.createLinearGradient(0, 0, W, 0);
      barGrad.addColorStop(0, '#10B981');
      barGrad.addColorStop(1, '#38BDF8');
      ctx.fillStyle = barGrad;
      ctx.fillRect(0, 0, W, 10);

      const drawRoundedRect = (x, y, w, h, r) => {
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(x, y, w, h, r);
        } else {
          ctx.moveTo(x + r, y);
          ctx.lineTo(x + w - r, y);
          ctx.quadraticCurveTo(x + w, y, x + w, y + r);
          ctx.lineTo(x + w, y + h - r);
          ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
          ctx.lineTo(x + r, y + h);
          ctx.quadraticCurveTo(x, y + h, x, y + h - r);
          ctx.lineTo(x, y + r);
          ctx.quadraticCurveTo(x, y, x + r, y);
          ctx.closePath();
        }
        ctx.fill();
      };

      // Rounded K Logo emblem centered at top
      const badgeSize = 68;
      const badgeX = (W - badgeSize) / 2;
      const badgeY = 34;
      ctx.fillStyle = barGrad;
      drawRoundedRect(badgeX, badgeY, badgeSize, badgeSize, 18);

      ctx.fillStyle = '#06101F';
      ctx.font = '800 38px Prompt, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('K', W / 2, badgeY + 48);

      // App Title & Slogan
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '800 30px Prompt, sans-serif';
      ctx.fillText('K Smart Fleet', W / 2, 140);

      ctx.fillStyle = '#38BDF8';
      ctx.font = '600 20px Prompt, sans-serif';
      ctx.fillText('สมุดพกดูแลรถอัจฉริยะ (ฉบับชุมชน)', W / 2, 174);

      // White QR Card Container
      const cardW = 410;
      const cardH = 410;
      const cardX = (W - cardW) / 2;
      const cardY = 200;
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(cardX, cardY, cardW, cardH, 26);

      // Draw crisp QR matrix inside white card with generous 4-module quiet zone
      const count = qr.getModuleCount();
      const quiet = 4;
      const cellSize = Math.floor((cardW - 36) / (count + quiet * 2));
      const actualPx = cellSize * count;
      const startX = Math.floor(cardX + (cardW - actualPx) / 2);
      const startY = Math.floor(cardY + (cardH - actualPx) / 2);

      ctx.fillStyle = '#0B132B';
      for (let r = 0; r < count; r++) {
        for (let c = 0; c < count; c++) {
          if (qr.isDark(r, c)) {
            ctx.fillRect(startX + c * cellSize, startY + r * cellSize, cellSize, cellSize);
          }
        }
      }

      // Feature Highlights & Install Guide Footer
      ctx.fillStyle = '#34D399';
      ctx.font = '700 18px Prompt, sans-serif';
      ctx.fillText('⚡ รองรับรถ EV & รถน้ำมัน • 🗺️ ชาร์จครบ 77 จังหวัด', W / 2, 650);

      ctx.fillStyle = '#E2E8F0';
      ctx.font = '600 17px Prompt, sans-serif';
      ctx.fillText('สแกนเพื่อเปิดใช้งานฟรี • กด “เพิ่มลงหน้าจอหลัก” เพื่อติดตั้ง', W / 2, 686);

      ctx.fillStyle = '#38BDF8';
      ctx.font = '600 16px JetBrains Mono, monospace';
      ctx.fillText(APP_SHARE_URL, W / 2, 728);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 14px Prompt, sans-serif';
      ctx.fillText('100% ฟรี • เก็บข้อมูลส่วนตัวบนเครื่องของคุณ • ใช้งานออฟไลน์ได้', W / 2, 756);

      canvas.classList.remove('hidden');
      fallback?.classList.add('hidden');
    } catch (_) {
      canvas.classList.add('hidden');
      fallback?.classList.remove('hidden');
    }
  }

  function saveAppShareQrImage() {
    const canvas = document.getElementById('share-qr-canvas');
    if (!canvas || canvas.classList.contains('hidden')) {
      showToast('ยังไม่มีภาพการ์ด QR ให้บันทึก กรุณาลองใหม่ขณะออนไลน์', 'warning');
      return;
    }
    try {
      const link = document.createElement('a');
      link.download = 'K_SmartFleet_Share_QR_Flyer.png';
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('บันทึกรูปการ์ด QR ชวนติดตั้งลงเครื่องแล้ว พร้อมส่งเข้ากลุ่ม LINE ได้เลยครับ! 📲', 'success');
    } catch (_) {
      showToast('ไม่สามารถบันทึกภาพอัตโนมัติได้ สามารถแคปหน้าจอแทนได้เลยครับ', 'warning');
    }
  }

  function copyAppShareUrl() {
    const done = () => showToast('คัดลอกลิงก์ติดตั้งเรียบร้อย พร้อมส่งต่อใน LINE แล้วครับ!', 'success');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(APP_SHARE_URL).then(done).catch(() => {
        fallbackCopyText(APP_SHARE_URL);
        done();
      });
    } else {
      fallbackCopyText(APP_SHARE_URL);
      done();
    }
  }

  // =========================================================================
  // 13C. v1.8.2 GENTLE 90-DAY FREQUENCY & DISMISSAL LOGIC
  // =========================================================================
  const DONATION_KEYS = {
    FIRST_INSTALLED: 'k_first_installed_date',
    LAST_PROMPT: 'k_last_donation_prompt_date',
    OPT_OUT: 'k_donation_opt_out'
  };
  const DONATION_INTERVAL_DAYS = 90;
  const DONATION_MIN_ENTRIES = 5;

  function parseStoredTimestamp(raw) {
    if (!raw) return null;
    const asNum = Number(raw);
    if (Number.isFinite(asNum) && asNum > 1000000000000) return asNum;
    const parsed = Date.parse(raw);
    return Number.isFinite(parsed) ? parsed : null;
  }

  function ensureFirstInstalledTimestamp(nowMs = Date.now()) {
    try {
      const existing = window.localStorage.getItem(DONATION_KEYS.FIRST_INSTALLED);
      if (!existing) {
        window.localStorage.setItem(DONATION_KEYS.FIRST_INSTALLED, String(nowMs));
        return nowMs;
      }
      return parseStoredTimestamp(existing) || nowMs;
    } catch (_) {
      return nowMs;
    }
  }

  function markDonationPromptTimestamp(nowMs = Date.now()) {
    try {
      window.localStorage.setItem(DONATION_KEYS.LAST_PROMPT, String(nowMs));
    } catch (_) {}
  }

  function countGenuineUsageEntries(appState = state) {
    const logCount = Array.isArray(appState?.logs) ? appState.logs.length : 0;
    const activeTrips = Array.isArray(appState?.trips)
      ? appState.trips.filter((t) => (Number(t.completedKm) || 0) > 0).length
      : 0;
    return logCount + activeTrips;
  }

  function shouldShowDonationRibbon(nowMs = Date.now(), appState = state) {
    if (isFirstRunNeedsOnboarding) return false;
    if (!appState || !Array.isArray(appState.vehicles) || appState.vehicles.length === 0) return false;

    try {
      // Condition 4: Opt-out must NOT be true
      const optOut = window.localStorage.getItem(DONATION_KEYS.OPT_OUT);
      if (optOut === 'true' || optOut === '1') return false;

      // Condition 1: >= 90 days since first installation
      const firstTs = ensureFirstInstalledTimestamp(nowMs);
      const msPerDay = 1000 * 60 * 60 * 24;
      const daysInstalled = (nowMs - firstTs) / msPerDay;
      if (daysInstalled < DONATION_INTERVAL_DAYS) return false;

      // Condition 2: At least 5 logged trips or charging/fuel entries
      if (countGenuineUsageEntries(appState) < DONATION_MIN_ENTRIES) return false;

      // Condition 3: >= 90 days since last prompt/dismissal (if ever shown)
      const lastRaw = window.localStorage.getItem(DONATION_KEYS.LAST_PROMPT);
      if (lastRaw) {
        const lastTs = parseStoredTimestamp(lastRaw);
        if (lastTs !== null && (nowMs - lastTs) / msPerDay < DONATION_INTERVAL_DAYS) {
          return false;
        }
      }

      return true;
    } catch (_) {
      return false;
    }
  }

  function hideDonationRibbon() {
    document.getElementById('donation-gentle-ribbon')?.classList.add('hidden');
  }

  function evaluateAndRenderDonationRibbon() {
    const ribbon = document.getElementById('donation-gentle-ribbon');
    if (!ribbon) return;
    if (shouldShowDonationRibbon()) {
      ribbon.classList.remove('hidden');
    } else {
      ribbon.classList.add('hidden');
    }
  }

  window.SmartFleetDonationPrompt = {
    DONATION_KEYS,
    ensureFirstInstalledTimestamp,
    countGenuineUsageEntries,
    shouldShowDonationRibbon,
    evaluateAndRenderDonationRibbon
  };

  window.SmartFleetLiveHubs = {
    LIVE_STATIONS_CACHE_KEY,
    LIVE_STATIONS_SYNCED_AT_KEY,
    CUSTOM_STATIONS_KEY,
    OFFICIAL_TARIFFS,
    getOfficialTariffInfo,
    getStationGoogleMapsUrl,
    parseVerifiedStallsCount,
    parseVerifiedPowerKw,
    getPowerTierMeta,
    getMaxDcPowerKw,
    extractOsmConnectorCount,
    buildStallCountBadgeHtml,
    buildConnectorPillsHtml,
    loadNationwideStationsData,
    loadLiveStationsCache,
    saveLiveStationsCache,
    loadCustomStations,
    saveCustomStations,
    getAllRadarPoints,
    syncLiveStationsFeed,
    buildBackupPayload,
    applyImportedBackupPayload
  };

  window.SmartFleetCoPilot = {
    calculateBearingDeg,
    angleDiffDeg,
    evaluateDirectionalCameraAlert,
    formatThaiSpeedAlertText,
    loadCustomCameras,
    saveCustomCameras,
    updateBatteryRangeRing
  };

  // =========================================================================
  // 13C. v2.1.2 ONE-TAP PWA INSTALL BANNER & LINE / FACEBOOK IN-APP BOUNCER
  // =========================================================================
  const PWA_DISMISS_SESSION_KEY = 'k_pwa_install_dismissed';
  let deferredInstallPrompt = null;
  let pwaInstallDismissed = false;
  try {
    pwaInstallDismissed = window.sessionStorage.getItem(PWA_DISMISS_SESSION_KEY) === 'true';
  } catch (_) {}

  function isStandaloneMode() {
    try {
      if (window.navigator && window.navigator.standalone === true) return true;
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
    } catch (_) {}
    return false;
  }

  function isInAppBrowser(uaStr) {
    const ua = typeof uaStr === 'string' ? uaStr : (window.navigator && window.navigator.userAgent) || '';
    return /Line/i.test(ua) || /FBAN|FBAV/i.test(ua);
  }

  function syncInAppBrowserWarning() {
    const bar = document.getElementById('inapp-browser-warning');
    if (!bar) return;
    if (isInAppBrowser() && !isStandaloneMode()) {
      bar.classList.remove('hidden');
    } else {
      bar.classList.add('hidden');
    }
  }

  function hidePwaInstallBanner(removeEl = false) {
    const banner = document.getElementById('pwa-install-banner');
    if (!banner) return;
    banner.classList.add('hidden');
    if (removeEl && banner.parentNode) {
      banner.parentNode.removeChild(banner);
    }
  }

  function syncPwaInstallBanner() {
    const banner = document.getElementById('pwa-install-banner');
    if (!banner) return;
    if (isStandaloneMode() || pwaInstallDismissed || !deferredInstallPrompt) {
      banner.classList.add('hidden');
    } else {
      banner.classList.remove('hidden');
    }
  }

  // Capture beforeinstallprompt as early as possible so early browser prompts are never missed
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    if (isStandaloneMode()) {
      deferredInstallPrompt = null;
      hidePwaInstallBanner(false);
      return;
    }
    deferredInstallPrompt = e;
    syncPwaInstallBanner();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    hidePwaInstallBanner(true);
    showToast('📲 ติดตั้งแอป K Smart Fleet ลงหน้าจอหลักเรียบร้อยแล้วครับ!', 'success');
  });

  function initPwaInstallAndInAppGuidance() {
    syncInAppBrowserWarning();
    syncPwaInstallBanner();

    try {
      const mql = window.matchMedia && window.matchMedia('(display-mode: standalone)');
      if (mql && typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', () => {
          syncInAppBrowserWarning();
          syncPwaInstallBanner();
        });
      }
    } catch (_) {}

    document.getElementById('btn-pwa-install')?.addEventListener('click', async () => {
      if (!deferredInstallPrompt) {
        hidePwaInstallBanner(false);
        return;
      }
      const promptEvent = deferredInstallPrompt;
      deferredInstallPrompt = null;
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice && choice.outcome === 'accepted') {
          hidePwaInstallBanner(true);
          showToast('📲 กำลังติดตั้งแอป K Smart Fleet ลงหน้าจอหลัก...', 'success');
        } else {
          pwaInstallDismissed = true;
          try {
            window.sessionStorage.setItem(PWA_DISMISS_SESSION_KEY, 'true');
          } catch (_) {}
          hidePwaInstallBanner(false);
        }
      } catch (_) {
        hidePwaInstallBanner(false);
      }
    });

    document.getElementById('btn-pwa-install-close')?.addEventListener('click', () => {
      pwaInstallDismissed = true;
      try {
        window.sessionStorage.setItem(PWA_DISMISS_SESSION_KEY, 'true');
      } catch (_) {}
      hidePwaInstallBanner(false);
    });
  }

  window.SmartFleetPwa = {
    isStandaloneMode,
    isInAppBrowser,
    syncInAppBrowserWarning,
    syncPwaInstallBanner
  };

  window.SmartFleetIncome = {
    INCOME_STORAGE_PREFIX,
    INCOME_CATEGORIES,
    getIncomeStorageKey,
    loadIncomeLogs,
    saveIncomeLogs,
    addIncomeLog,
    deleteIncomeLog,
    parseIncomeSlipOcrText,
    computeMonthlyFinancialSummary
  };

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.protocol === 'http:')) {
      navigator.serviceWorker.register('./service-worker.js', { scope: './' }).catch((err) => {
        console.warn('ServiceWorker registration skipped:', err);
      });
    }
  }

  // =========================================================================
  // 14. APP INIT
  // =========================================================================
  async function boot() {
    ensureFirstInstalledTimestamp();
    await loadInitialState();
    bindEvents();
    initPwaInstallAndInAppGuidance();
    loadRadarDistancePref();
    syncPresetRatesUi();
    updateLiveSyncStatusUi();
    updateTimerDisplay();
    loadNationwideStationsData();
    renderAll();
    if (isFirstRunNeedsOnboarding) {
      openModal('modal-onboarding');
    } else {
      evaluateAndRenderDonationRibbon();
    }
    registerServiceWorker();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
