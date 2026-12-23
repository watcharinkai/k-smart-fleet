/**
 * K Smart Fleet Hub — Multi-Tier Analytics Engine
 * Includes:
 *  - Full-to-full consumption calculation (missed-log resilient)
 *  - Battery warranty quota tracker for 50,000 km annual cycle
 *  - CO2 emission offset calculator (0.15 kgCO2e/km)
 *  - Government reimbursement rate calculator (4 THB/km)
 *  - Interactive Chart.js TCO & Efficiency renderers
 */

window.SmartFleetAnalytics = (() => {
  'use strict';

  const chartRegistry = {
    tco: null,
    efficiency: null
  };

  /**
   * Fuelio-Compatible Consumption Calculation:
   * Delta Distance / Delta Fuel (or Delta kWh) between consecutive full fills.
   * Cleanly skips missed logs (`isMissed === true`) without corrupting averages.
   * Outbound V2L logs (`mode === 'V2L'`) are accounted for separately.
   */
  function computeFuelioMetrics(allLogs, vehicle) {
    const vehicleLogs = (allLogs || [])
      .filter((l) => l.vehicleId === vehicle.id)
      .slice()
      .sort((a, b) => {
        if (a.odometer !== b.odometer) return a.odometer - b.odometer;
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      });

    const v2lLogs = vehicleLogs.filter((l) => l.mode === 'V2L');
    const driveLogs = vehicleLogs.filter((l) => l.mode !== 'V2L');

    const totalV2lKwh = v2lLogs.reduce((sum, l) => sum + (Number(l.energy) || 0), 0);
    const totalEnergyAll = driveLogs.reduce((sum, l) => sum + (Number(l.energy) || 0), 0);
    const totalCostAll = driveLogs.reduce((sum, l) => sum + (Number(l.cost) || 0), 0);

    let prevFullOdo = null;
    let pendingEnergy = 0;
    let pendingCost = 0;

    let validDistSum = 0;
    let validEnergySum = 0;
    let validCostSum = 0;

    const segments = [];

    for (const log of driveLogs) {
      const odo = Number(log.odometer) || 0;
      const energy = Number(log.energy) || 0;
      const cost = Number(log.cost) || 0;

      // If user flagged that a prior log was missed, break the previous chain cleanly
      if (log.isMissed) {
        pendingEnergy = 0;
        pendingCost = 0;
        prevFullOdo = log.isFull ? odo : null;
        continue;
      }

      if (prevFullOdo === null) {
        // Need a full-fill anchor to start a Fuelio full-to-full segment
        if (log.isFull) {
          prevFullOdo = odo;
        }
        pendingEnergy = 0;
        pendingCost = 0;
        continue;
      }

      // Accumulate partial fills until the next full fill
      if (!log.isFull) {
        pendingEnergy += energy;
        pendingCost += cost;
        continue;
      }

      // Valid full fill closing a segment
      const deltaDist = odo - prevFullOdo;
      const segEnergy = pendingEnergy + energy;
      const segCost = pendingCost + cost;

      if (deltaDist > 0 && segEnergy > 0) {
        const eff = deltaDist / segEnergy;
        const cpk = segCost / deltaDist;
        validDistSum += deltaDist;
        validEnergySum += segEnergy;
        validCostSum += segCost;

        segments.push({
          logId: log.id,
          date: log.date,
          odometer: odo,
          deltaDist,
          energy: segEnergy,
          cost: segCost,
          efficiency: eff,
          costPerKm: cpk,
          station: log.station || 'ไม่ระบุสถานี'
        });
      }

      prevFullOdo = odo;
      pendingEnergy = 0;
      pendingCost = 0;
    }

    const avgEfficiency = validEnergySum > 0 ? validDistSum / validEnergySum : null;
    const costPerKm = validDistSum > 0 ? validCostSum / validDistSum : null;
    const latestSegment = segments.length > 0 ? segments[segments.length - 1] : null;

    // Track total odometer span covered by logs or vehicle current odometer
    let trackedSpanKm = validDistSum;
    if (trackedSpanKm === 0 && driveLogs.length >= 2) {
      trackedSpanKm = Math.max(0, driveLogs[driveLogs.length - 1].odometer - driveLogs[0].odometer);
    }

    return {
      isEV: vehicle.type === 'EV',
      unitLabel: vehicle.type === 'EV' ? 'km/kWh' : 'km/L',
      energyUnit: vehicle.type === 'EV' ? 'kWh' : 'ลิตร',
      logCount: vehicleLogs.length,
      driveLogCount: driveLogs.length,
      v2lCount: v2lLogs.length,
      totalV2lKwh,
      totalEnergyAll,
      totalCostAll,
      validDistSum,
      trackedSpanKm,
      avgEfficiency,
      latestEfficiency: latestSegment ? latestSegment.efficiency : null,
      costPerKm,
      latestCostPerKm: latestSegment ? latestSegment.costPerKm : null,
      segments
    };
  }

  /**
   * Pace Guard Algorithm:
   * Daily Odometer Allowance = (50,000 - current_odometer) / (365 - days_elapsed)
   * Evaluates whether active EV is on track within its 50,000 km annual warranty cycle.
   * Returns Green (safe), Amber (caution), or Red (exceeding pace -> switch to "เจ้านิล").
   */
  function computePaceGuard(vehicle, referenceDate = new Date()) {
    const warranty = vehicle.warranty || {};
    const annualLimit = Number(warranty.annualLimitKm) || 50000;
    const cycleDays = Number(warranty.cycleDays) || 365;
    const startOdo = Number(warranty.cycleStartOdo) || 0;
    const currentOdo = Math.max(0, (Number(vehicle.odometer) || 0) - startOdo);

    const delivery = vehicle.deliveryDate ? new Date(vehicle.deliveryDate) : new Date(referenceDate);
    const msPerDay = 1000 * 60 * 60 * 24;
    const rawDaysElapsed = Math.floor((referenceDate.getTime() - delivery.getTime()) / msPerDay);
    const daysElapsed = Math.max(0, Math.min(cycleDays - 1, rawDaysElapsed));
    const daysRemaining = Math.max(1, cycleDays - daysElapsed);

    const remainingKm = Math.max(0, annualLimit - currentOdo);
    // Exact specification formula:
    const dailyAllowance = remainingKm / daysRemaining;
    const standardDailyPace = annualLimit / cycleDays; // ~136.99 km/day
    const effectiveDays = Math.max(1, daysElapsed);
    const actualDailyAvg = currentOdo > 0 ? currentOdo / effectiveDays : 0;
    const projectedAnnualKm = currentOdo > 0 ? actualDailyAvg * cycleDays : 0;
    const progressPct = Math.min(100, (currentOdo / annualLimit) * 100);

    let status = 'green';
    let badgeText = 'สถานะปกติ (ปลอดภัย)';
    let recommendation =
      currentOdo === 0
        ? `สถานะปกติ: วิ่งได้เฉลี่ยไม่เกิน ${dailyAllowance.toFixed(1)} กม./วัน เพื่อคงสิทธิ์รับประกันแบตเตอรี่`
        : `สถานะปกติ: วิ่งได้เฉลี่ยไม่เกิน ${dailyAllowance.toFixed(1)} กม./วัน เพื่อคงสิทธิ์รับประกันแบตเตอรี่ (คงเหลือ ${remainingKm.toLocaleString('th-TH')} กม.)`;
    let switchToTriton = false;

    if (currentOdo >= annualLimit) {
      status = 'red';
      badgeText = 'ครบโควตา 50,000 กม.!';
      recommendation =
        'ครบเพดานรับประกันแบตเตอรี่ 50,000 กม./ปีแล้ว กรุณาสลับไปใช้ "เจ้านิล" (Triton 4WD) จนกว่าจะครบรอบปีรับรถ';
      switchToTriton = true;
    } else if (
      (daysElapsed >= 1 && projectedAnnualKm > annualLimit) ||
      dailyAllowance < standardDailyPace * 0.78
    ) {
      status = 'red';
      badgeText = 'วิ่งเกินโควตา — สลับใช้เจ้านิล!';
      recommendation = `อัตราวิ่งเฉลี่ย ${actualDailyAvg.toFixed(1)} กม./วัน (คาดการณ์ทั้งปี ${Math.round(projectedAnnualKm).toLocaleString('th-TH')} กม.) เกินเกณฑ์ 50,000 กม. แนะนำสลับใช้ "เจ้านิล" แบ่งเบาไมล์`;
      switchToTriton = true;
    } else if (
      (daysElapsed >= 1 && projectedAnnualKm > annualLimit * 0.88) ||
      dailyAllowance < standardDailyPace * 0.92
    ) {
      status = 'amber';
      badgeText = 'ใกล้เต็มโควตา — เฝ้าระวัง';
      recommendation = `โควตาคงเหลือลดลงมาที่ ${dailyAllowance.toFixed(1)} กม./วัน แนะนำแบ่งทริปทางไกลหรือทางลุยให้ "เจ้านิล" ช่วยวิ่งเพื่อรักษาสิทธิ์ประกันแบตเตอรี่`;
      switchToTriton = true;
    }

    return {
      enabled: Boolean(warranty.enabled),
      annualLimit,
      cycleDays,
      currentOdo,
      remainingKm,
      daysElapsed,
      daysRemaining,
      dailyAllowance,
      standardDailyPace,
      actualDailyAvg,
      projectedAnnualKm,
      progressPct,
      status,
      badgeText,
      recommendation,
      switchToTriton
    };
  }

  /**
   * CO2 Reduction Formula:
   * CO2 Saved = Distance * 0.15 kgCO2e/km (compared to diesel baseline)
   */
  function computeCO2Offset(evDistanceKm, factor = 0.15) {
    const dist = Math.max(0, Number(evDistanceKm) || 0);
    const kgCO2e = dist * factor;
    const treesEquivalent = kgCO2e / 21; // ~21 kgCO2e absorbed per mature tree/year
    return {
      distanceKm: dist,
      kgCO2e,
      tonsCO2e: kgCO2e / 1000,
      treesEquivalent
    };
  }

  /**
   * Government Reimbursement Rate Calculator (Default 4 THB/km)
   */
  function computeReimbursement({
    distanceKm = 5000,
    ratePerKm = 4.0,
    evCostPerKm = 0.82,
    dieselCostPerKm = 3.05
  }) {
    const dist = Math.max(0, Number(distanceKm) || 0);
    const rate = Math.max(0, Number(ratePerKm) || 0);
    const grossReimbursement = dist * rate;
    const evEnergyCost = dist * evCostPerKm;
    const dieselEnergyCost = dist * dieselCostPerKm;

    return {
      distanceKm: dist,
      ratePerKm: rate,
      grossReimbursement,
      evEnergyCost,
      dieselEnergyCost,
      evNetSurplus: grossReimbursement - evEnergyCost,
      dieselNetSurplus: grossReimbursement - dieselEnergyCost,
      evVsDieselSavings: dieselEnergyCost - evEnergyCost
    };
  }

  /**
   * Helper: derive practical EV & Diesel cost/km using real logged averages or realistic defaults
   */
  function getFleetComparisonBenchmarks(state) {
    const nevo = state.vehicles.find((v) => v.type === 'EV') || state.vehicles[0];
    const triton = state.vehicles.find((v) => v.type !== 'EV') || state.vehicles[1];

    const nevoMetrics = nevo ? computeFuelioMetrics(state.logs, nevo) : null;
    const tritonMetrics = triton ? computeFuelioMetrics(state.logs, triton) : null;

    // Realistic fallback benchmarks when Day 1 EV has 0 logs yet:
    // Nevo Q05 Ultra ~6.8 km/kWh * ~5.6 THB/kWh mixed home/DC ≈ 0.82 THB/km
    // Triton 2.5 4WD ~10.8 km/L @ 32.94 THB/L ≈ 3.05 THB/km
    const evCostPerKm =
      nevoMetrics && nevoMetrics.costPerKm ? nevoMetrics.costPerKm : 0.82;
    const dieselCostPerKm =
      tritonMetrics && tritonMetrics.costPerKm ? tritonMetrics.costPerKm : 3.05;

    const evEfficiency =
      nevoMetrics && nevoMetrics.avgEfficiency ? nevoMetrics.avgEfficiency : 6.8;
    const dieselEfficiency =
      tritonMetrics && tritonMetrics.avgEfficiency ? tritonMetrics.avgEfficiency : 10.8;

    return {
      evName: nevo ? nevo.name : 'Nevo Q05 Ultra',
      dieselName: triton ? triton.name : 'เจ้านิล (Triton)',
      evCostPerKm,
      dieselCostPerKm,
      evEfficiency,
      dieselEfficiency,
      evIsEstimated: !(nevoMetrics && nevoMetrics.costPerKm),
      dieselIsEstimated: !(tritonMetrics && tritonMetrics.costPerKm)
    };
  }

  /**
   * Render Interactive TCO Comparison Chart (Nevo Q05 Ultra EV vs เจ้านิล Diesel 4WD)
   */
  function renderTcoChart(canvasId, state, distanceKm = 5000) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    if (typeof window.Chart === 'undefined') {
      const parent = canvas.parentElement;
      if (parent && !parent.querySelector('.offline-chart-note')) {
        const note = document.createElement('p');
        note.className = 'offline-chart-note text-xs text-slate-400 text-center py-4';
        note.textContent = 'โหมดออฟไลน์: กราฟ Chart.js จะแสดงเมื่อเคยโหลดไลบรารีลงแคชแล้ว';
        parent.appendChild(note);
      }
      return;
    }

    if (chartRegistry.tco) {
      chartRegistry.tco.destroy();
      chartRegistry.tco = null;
    }

    const bench = getFleetComparisonBenchmarks(state);
    const rate = Number(state.settings?.reimbursementRate) || 4.0;
    const dist = Math.max(500, Number(distanceKm) || 5000);

    const evTripCost = Math.round(dist * bench.evCostPerKm);
    const dieselTripCost = Math.round(dist * bench.dieselCostPerKm);
    const govtAllowance = Math.round(dist * rate);

    // Annual 25,000 km TCO estimate (Energy + Routine Maintenance)
    const evAnnualTco = Math.round(25000 * bench.evCostPerKm + 4500);
    const dieselAnnualTco = Math.round(25000 * bench.dieselCostPerKm + 14000);

    chartRegistry.tco = new window.Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: [
          `ค่าพลังงานทริป ${dist.toLocaleString('th-TH')} กม.`,
          'TCO รายปี (25,000 กม.+ซ่อมบำรุง)'
        ],
        datasets: [
          {
            label: `${bench.evName} (EV)`,
            data: [evTripCost, evAnnualTco],
            backgroundColor: 'rgba(16, 185, 129, 0.82)',
            borderColor: '#10B981',
            borderWidth: 1.5,
            borderRadius: 8
          },
          {
            label: `${bench.dieselName} (Diesel)`,
            data: [dieselTripCost, dieselAnnualTco],
            backgroundColor: 'rgba(245, 158, 11, 0.82)',
            borderColor: '#F59E0B',
            borderWidth: 1.5,
            borderRadius: 8
          },
          {
            label: `สิทธิ์เบิกราชการ (${rate} ฿/กม.)`,
            data: [govtAllowance, Math.round(25000 * rate)],
            backgroundColor: 'rgba(56, 189, 248, 0.45)',
            borderColor: '#38BDF8',
            borderWidth: 1.5,
            borderRadius: 8
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#CBD5E1',
              font: { family: "'Prompt', sans-serif", size: 11 },
              boxWidth: 12,
              padding: 12
            }
          },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ฿${Number(ctx.raw).toLocaleString('th-TH')}`
            }
          }
        },
        scales: {
          x: {
            ticks: { color: '#CBD5E1', font: { family: "'Prompt', sans-serif", size: 11 } },
            grid: { color: 'rgba(148, 163, 184, 0.1)' }
          },
          y: {
            ticks: {
              color: '#94A3B8',
              callback: (val) => `฿${Number(val).toLocaleString('th-TH')}`
            },
            grid: { color: 'rgba(148, 163, 184, 0.12)' }
          }
        }
      }
    });
  }

  /**
   * Render Active Vehicle Fuelio Consumption Trend Chart
   */
  function renderEfficiencyChart(canvasId, metrics) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || typeof window.Chart === 'undefined') return;

    if (chartRegistry.efficiency) {
      chartRegistry.efficiency.destroy();
      chartRegistry.efficiency = null;
    }

    const segs = metrics.segments || [];
    const labels =
      segs.length > 0
        ? segs.map((s) => {
            const d = new Date(s.date);
            return `${d.getDate()}/${d.getMonth() + 1}`;
          })
        : ['เริ่มต้น'];
    const dataEff = segs.length > 0 ? segs.map((s) => Number(s.efficiency.toFixed(2))) : [0];
    const dataCpk = segs.length > 0 ? segs.map((s) => Number(s.costPerKm.toFixed(2))) : [0];

    const primaryColor = metrics.isEV ? '#10B981' : '#F59E0B';
    const secondaryColor = metrics.isEV ? '#38BDF8' : '#EF4444';

    chartRegistry.efficiency = new window.Chart(canvas.getContext('2d'), {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: `อัตราสิ้นเปลือง (${metrics.unitLabel})`,
            data: dataEff,
            borderColor: primaryColor,
            backgroundColor: metrics.isEV ? 'rgba(16, 185, 129, 0.18)' : 'rgba(245, 158, 11, 0.18)',
            fill: true,
            tension: 0.35,
            pointRadius: 5,
            yAxisID: 'y'
          },
          {
            label: 'ต้นทุน (บาท/กม.)',
            data: dataCpk,
            borderColor: secondaryColor,
            backgroundColor: 'transparent',
            borderDash: [5, 4],
            tension: 0.3,
            pointRadius: 4,
            yAxisID: 'y1'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#CBD5E1',
              font: { family: "'Prompt', sans-serif", size: 11 },
              boxWidth: 12
            }
          }
        },
        scales: {
          x: {
            ticks: { color: '#94A3B8' },
            grid: { color: 'rgba(148, 163, 184, 0.08)' }
          },
          y: {
            position: 'left',
            ticks: { color: primaryColor },
            grid: { color: 'rgba(148, 163, 184, 0.1)' }
          },
          y1: {
            position: 'right',
            ticks: { color: secondaryColor, callback: (v) => `฿${v}` },
            grid: { drawOnChartArea: false }
          }
        }
      }
    });
  }

  return {
    computeFuelioMetrics,
    computePaceGuard,
    computeCO2Offset,
    computeReimbursement,
    getFleetComparisonBenchmarks,
    renderTcoChart,
    renderEfficiencyChart
  };
})();
