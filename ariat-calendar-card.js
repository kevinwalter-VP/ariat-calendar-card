/**
 * Ariat International - Interactive LMS Training Calendar Card (v1.1)
 * Target: SAP SuccessFactors Learning Custom Card -> JavaScript URL (SAP KBA 3033503)
 * Pure JavaScript file - Do not wrap in <script> tags
 */
(function () {
  "use strict";

  // Clean up injected <script> tag immediately so repeat card clicks always fire
  if (document.currentScript && document.currentScript.parentNode) {
    document.currentScript.parentNode.removeChild(document.currentScript);
  }

  const MODAL_ID = "ariat-lms-calendar-modal-backdrop";

  // =========================================================================
  // 1. ARIAT ENVIRONMENT & ROUTING CONFIGURATION
  // =========================================================================
  const CONFIG = {
    stageLmsOrigin: "https://ariatint-stage.plateau.com",
    // Update prodLmsOrigin once confirmed in Ariat Prod on 1 Jan 2027:
    prodLmsOrigin: "https://ariatint.plateau.com",
    stageCompanyId: "ariatintT1",
    prodCompanyId: "ariatint", // Confirm Prod company ID during Prod cutover
    brandPrimary: "#0070F2",
    brandHover: "#0058C0"
  };

  function buildAriatSearchUrl(fromIso, toIso) {
    const filterPayload = {
      classStartDate: {
        from: fromIso,
        to: toIso,
        selectType: "none"
      }
    };

    const doubleEncodedFilters = encodeURIComponent(
      encodeURIComponent(JSON.stringify(filterPayload))
    );

    const host = window.location.hostname.toLowerCase();
    const isStage =
      host.indexOf("preview") !== -1 ||
      host.indexOf("stage") !== -1 ||
      host.indexOf("test") !== -1;

    // Case A: Script executes directly inside the LMS frame (*.plateau.com / *.cloud.sap)
    if (host.indexOf("plateau.com") !== -1 || host.indexOf("lms.hr.cloud.sap") !== -1) {
      const portalPath =
        window.location.pathname.indexOf("landOnPortalHome.do") !== -1
          ? window.location.pathname
          : "/learning/user/personal/landOnPortalHome.do";
      return `${window.location.origin}${portalPath}?filters=${doubleEncodedFilters}#/searchresults`;
    }

    // Case B: Script executes in the outer BizX shell (e.g., hcm4preview.sapsf.com)
    const lmsOrigin = isStage ? CONFIG.stageLmsOrigin : CONFIG.prodLmsOrigin;
    const plateauSearchUrl = `${lmsOrigin}/learning/user/personal/landOnPortalHome.do?filters=${doubleEncodedFilters}#/searchresults`;

    // Preserve company parameter if present in current BizX URL
    const urlParams = new URLSearchParams(window.location.search);
    const companyId =
      urlParams.get("company") || (isStage ? CONFIG.stageCompanyId : CONFIG.prodCompanyId);

    return `${window.location.origin}/sf/learning?company=${encodeURIComponent(
      companyId
    )}&destUrl=${encodeURIComponent(plateauSearchUrl)}`;
  }

  // Re-open cleanly if modal already exists in the current page session
  const existingModal = document.getElementById(MODAL_ID);
  if (existingModal) {
    existingModal.style.display = "flex";
    return;
  }

  // =========================================================================
  // 2. CALENDAR STATE & DATE HELPERS
  // =========================================================================
  const today = new Date();
  let viewYear = today.getFullYear();
  let viewMonth = today.getMonth();
  let startDate = null;
  let endDate = null;

  function toIsoDate(year, month, day) {
    const m = String(month + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    return `${year}-${m}-${d}`;
  }

    const shortMonthNames = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];

  function formatDisplayDate(isoStr) {
    if (!isoStr) return "Select date";
    const parts = String(isoStr).split("-");
    if (parts.length !== 3) return isoStr;
    const year = parseInt(parts[0], 10);
    const monthIndex = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    if (isNaN(year) || isNaN(monthIndex) || isNaN(day) || !shortMonthNames[monthIndex]) {
      return isoStr;
    }
    return `${shortMonthNames[monthIndex]} ${day}, ${year}`;
  }


  // =========================================================================
  // 3. SCOPED SAP FIORI HORIZON STYLES
  // =========================================================================
  const styleEl = document.createElement("style");
  styleEl.id = "ariat-lms-calendar-styles";
  styleEl.textContent = `
    #${MODAL_ID} {
      position: fixed; inset: 0; z-index: 99999;
      background: rgba(19, 30, 41, 0.55);
      backdrop-filter: blur(2px);
      display: flex; align-items: center; justify-content: center;
      font-family: "72", "72full", Arial, Helvetica, sans-serif;
      color: #1D2D3E;
    }
    .ariat-cal-dialog {
      background: #FFFFFF; border-radius: 12px; width: 460px; max-width: 94vw;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.22); overflow: hidden;
      animation: ariatCalFadeIn 0.16s ease-out;
    }
    @keyframes ariatCalFadeIn {
      from { opacity: 0; transform: translateY(8px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .ariat-cal-header {
      padding: 18px 22px; border-bottom: 1px solid #E5E9EE;
      display: flex; align-items: center; justify-content: space-between;
    }
    .ariat-cal-title { font-size: 18px; font-weight: 700; margin: 0; color: #1D2D3E; }
    .ariat-cal-close {
      background: transparent; border: none; font-size: 20px; cursor: pointer;
      color: #556B82; width: 32px; height: 32px; border-radius: 6px;
    }
    .ariat-cal-close:hover { background: #F5F6F7; color: #1D2D3E; }
    .ariat-cal-body { padding: 18px 22px; }
    .ariat-cal-presets {
      display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 14px;
    }
    .ariat-cal-chip {
      background: #F5F6F7; border: 1px solid #D9E0E6; border-radius: 16px;
      padding: 5px 12px; font-size: 12px; font-weight: 600; color: #1D2D3E;
      cursor: pointer; transition: all 0.12s;
    }
    .ariat-cal-chip:hover {
      border-color: ${CONFIG.brandPrimary}; color: ${CONFIG.brandPrimary}; background: #EBF5FF;
    }
    .ariat-cal-nav {
      display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px;
    }
    .ariat-cal-month-label { font-size: 15px; font-weight: 700; }
    .ariat-cal-nav-btn {
      background: #FFFFFF; border: 1px solid #D9E0E6; border-radius: 6px;
      width: 32px; height: 32px; cursor: pointer; font-weight: 700; color: #1D2D3E;
    }
    .ariat-cal-nav-btn:hover { background: #F5F6F7; }
    .ariat-cal-grid {
      display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; text-align: center;
    }
    .ariat-cal-dow { font-size: 11px; font-weight: 700; color: #556B82; padding: 6px 0; }
    .ariat-cal-day {
      height: 36px; border-radius: 6px; border: none; background: transparent;
      font-size: 13px; cursor: pointer; color: #1D2D3E; font-weight: 500;
    }
    .ariat-cal-day:hover:not(:disabled) { background: #EBF5FF; color: ${CONFIG.brandPrimary}; }
    .ariat-cal-day:disabled { color: #B8C2CC; cursor: not-allowed; }
    .ariat-cal-day.is-selected {
      background: ${CONFIG.brandPrimary} !important; color: #FFFFFF !important; font-weight: 700;
    }
    .ariat-cal-day.is-in-range {
      background: #EBF5FF; color: #0058C0; font-weight: 600;
    }
    .ariat-cal-summary {
      margin-top: 14px; padding: 10px 12px; background: #F5F6F7;
      border-radius: 8px; font-size: 13px; display: flex;
      justify-content: space-between; align-items: center; gap: 8px;
    }
    .ariat-cal-footer {
      padding: 14px 22px; border-top: 1px solid #E5E9EE;
      display: flex; justify-content: flex-end; gap: 10px; background: #FAFBFD;
    }
    .ariat-btn-secondary {
      background: #FFFFFF; border: 1px solid #D9E0E6; border-radius: 8px;
      padding: 8px 14px; font-size: 13px; font-weight: 600; cursor: pointer; color: #1D2D3E;
    }
    .ariat-btn-primary {
      background: ${CONFIG.brandPrimary}; border: none; border-radius: 8px;
      padding: 8px 18px; font-size: 13px; font-weight: 700; cursor: pointer; color: #FFFFFF;
    }
    .ariat-btn-primary:hover:not(:disabled) { background: ${CONFIG.brandHover}; }
    .ariat-btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
  `;
  document.head.appendChild(styleEl);

  // =========================================================================
  // 4. MODAL DOM
  // =========================================================================
  const backdrop = document.createElement("div");
  backdrop.id = MODAL_ID;
  backdrop.innerHTML = `
    <div class="ariat-cal-dialog" role="dialog" aria-modal="true" aria-labelledby="ariat-cal-heading">
      <div class="ariat-cal-header">
        <h2 class="ariat-cal-title" id="ariat-cal-heading">Find Classes by Date Range</h2>
        <button class="ariat-cal-close" id="ariat-cal-close-btn" aria-label="Close">&times;</button>
      </div>
      <div class="ariat-cal-body">
        <div class="ariat-cal-presets">
          <button class="ariat-cal-chip" data-preset="7">Next 7 Days</button>
          <button class="ariat-cal-chip" data-preset="30">Next 30 Days</button>
          <button class="ariat-cal-chip" data-preset="month">This Month</button>
          <button class="ariat-cal-chip" data-preset="nextmonth">Next Month</button>
        </div>
        <div class="ariat-cal-nav">
          <button class="ariat-cal-nav-btn" id="ariat-prev-month" aria-label="Previous month">&#8249;</button>
          <div class="ariat-cal-month-label" id="ariat-month-label"></div>
          <button class="ariat-cal-nav-btn" id="ariat-next-month" aria-label="Next month">&#8250;</button>
        </div>
        <div class="ariat-cal-grid" id="ariat-cal-grid"></div>
        <div class="ariat-cal-summary">
          <div>
            <strong>Dates:</strong>
            <span id="ariat-range-text">Select a start and end date</span>
          </div>
          <button class="ariat-btn-secondary" id="ariat-clear-dates" style="padding:4px 8px;font-size:11px;">Reset</button>
        </div>
      </div>
      <div class="ariat-cal-footer">
        <button class="ariat-btn-secondary" id="ariat-cancel-btn">Cancel</button>
        <button class="ariat-btn-primary" id="ariat-apply-btn" disabled>Browse Offerings in Library</button>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  // =========================================================================
  // 5. INTERACTIVE CALENDAR LOGIC
  // =========================================================================
  const gridEl = document.getElementById("ariat-cal-grid");
  const monthLabelEl = document.getElementById("ariat-month-label");
  const rangeTextEl = document.getElementById("ariat-range-text");
  const applyBtn = document.getElementById("ariat-apply-btn");

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const dowNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  function renderCalendar() {
    monthLabelEl.textContent = `${monthNames[viewMonth]} ${viewYear}`;
    gridEl.innerHTML = "";

    dowNames.forEach((d) => {
      const el = document.createElement("div");
      el.className = "ariat-cal-dow";
      el.textContent = d;
      gridEl.appendChild(el);
    });

    const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const todayIso = toIsoDate(today.getFullYear(), today.getMonth(), today.getDate());

    for (let i = 0; i < firstDayIndex; i++) {
      gridEl.appendChild(document.createElement("div"));
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = toIsoDate(viewYear, viewMonth, day);
      const btn = document.createElement("button");
      btn.className = "ariat-cal-day";
      btn.textContent = String(day);

      if (iso < todayIso) {
        btn.disabled = true;
      } else {
        if (iso === startDate || iso === endDate) {
          btn.classList.add("is-selected");
        } else if (startDate && endDate && iso > startDate && iso < endDate) {
          btn.classList.add("is-in-range");
        }
        btn.addEventListener("click", () => onDayClick(iso));
      }
      gridEl.appendChild(btn);
    }

    if (startDate && endDate) {
      rangeTextEl.textContent = `${formatDisplayDate(startDate)} – ${formatDisplayDate(endDate)}`;
      applyBtn.disabled = false;
    } else if (startDate) {
      rangeTextEl.textContent = `${formatDisplayDate(startDate)} (single day or pick end date)`;
      applyBtn.disabled = false;
    } else {
      rangeTextEl.textContent = "Select a start and end date";
      applyBtn.disabled = true;
    }
  }

  function onDayClick(iso) {
    if (!startDate || (startDate && endDate)) {
      startDate = iso;
      endDate = null;
    } else if (iso < startDate) {
      endDate = startDate;
      startDate = iso;
    } else {
      endDate = iso;
    }
    renderCalendar();
  }

  backdrop.querySelectorAll(".ariat-cal-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const p = chip.getAttribute("data-preset");
      const s = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      let e = new Date(s);

      if (p === "7") e.setDate(s.getDate() + 7);
      else if (p === "30") e.setDate(s.getDate() + 30);
      else if (p === "month") e = new Date(s.getFullYear(), s.getMonth() + 1, 0);
      else if (p === "nextmonth") {
        s.setMonth(s.getMonth() + 1, 1);
        e = new Date(s.getFullYear(), s.getMonth() + 1, 0);
        viewYear = s.getFullYear();
        viewMonth = s.getMonth();
      }
      startDate = toIsoDate(s.getFullYear(), s.getMonth(), s.getDate());
      endDate = toIsoDate(e.getFullYear(), e.getMonth(), e.getDate());
      renderCalendar();
    });
  });

  document.getElementById("ariat-prev-month").addEventListener("click", () => {
    viewMonth--;
    if (viewMonth < 0) { viewMonth = 11; viewYear--; }
    renderCalendar();
  });

  document.getElementById("ariat-next-month").addEventListener("click", () => {
    viewMonth++;
    if (viewMonth > 11) { viewMonth = 0; viewYear++; }
    renderCalendar();
  });

  document.getElementById("ariat-clear-dates").addEventListener("click", () => {
    startDate = null;
    endDate = null;
    renderCalendar();
  });

  function closeModal() {
    backdrop.style.display = "none";
  }

  document.getElementById("ariat-cal-close-btn").addEventListener("click", closeModal);
  document.getElementById("ariat-cancel-btn").addEventListener("click", closeModal);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal();
  });

  // =========================================================================
  // 6. NAVIGATE TO ENHANCED SEARCH WITH DOUBLE-ENCODED DATE FILTER
  // =========================================================================
  applyBtn.addEventListener("click", () => {
    const finalStart = startDate;
    const finalEnd = endDate || startDate;
    const targetUrl = buildAriatSearchUrl(finalStart, finalEnd);
    closeModal();
    window.location.assign(targetUrl);
  });

  renderCalendar();
})();
