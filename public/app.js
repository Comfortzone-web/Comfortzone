const $ = selector => document.querySelector(selector);
const canvas = $("#canvas");
const loginRoles = ["Admin", "Staff", "MTS"];

let state = null;
let activeView = "canvas";
const collapsedSidebarGroups = new Set();
let drag = null;
let canvasZoom = 0.72;
let workflowDraftPromise = null;
let workflowOpenSequence = 0;
let workflowListRequest = 0;
const workflowListCache = new Map();
const workflowListLoads = new Map();
const workflowProjectCache = new Map();
const workflowProjectLoads = new Map();
let workflowCacheEpoch = 0;
let workflowRenderRequest = 0;
let preserveTableSizes = false;
const workflowTableScrollState = {};
let projectPersisted = false;
let projectTouched = false;
let workflowSaveChain = Promise.resolve();
let workflowSaveInFlight = 0;
let vrvRefreshPromise = null;
let inventoryState = null;
let inventoryScreen = "dashboard";
let inventoryDashboardSearchQuery = "";
let activeSupplierDnId = "";
let supplierVerificationDismissed = false;
let supplierAllPage = 1;
let supplierSearchQuery = "";
let deliveryDraft = null;
let deliverySavePending = false;
let deliveryDownloadPending = false;
let deliveryListPage = 1;
let deliverySearchQuery = "";
let returnSearchQuery = "";
let deliveryPanelWidth = Number(localStorage.getItem("deliveryPanelWidth") || 430);
let deliveryResize = null;
let purchaseState = null;
let purchaseScreen = "form";
let purchaseDraft = null;
let purchaseProjectNames = null;
let purchaseRevisionPoNoLock = "";
let purchaseSearchQuery = "";
const purchaseExpandedGroups = new Map();
let purchaseSupplierSearchQuery = "";
let purchaseUploadLoading = false;
let purchaseSaveMode = "";
let purchaseDownloadPending = false;
let supplierDnUploadLoading = false;
const supplierDnConfirmPending = new Set();
let workflowUploadLoading = false;
let purchaseLoadedAt = 0;
let purchaseLoadPromise = null;
let areaCalculationState = null;
let areaCalculationActiveId = "";
let areaCalculationMode = "detail";
let areaCalculationUploadLoading = false;
let areaCalculationScanJobId = "";
const areaCalculationPollingJobs = new Set();
let areaCalculationLoadedAt = 0;
let areaCalculationLoadPromise = null;
let areaCalculationSaveTimer = null;
let areaCalculationDraggedRowIndex = null;
let salesDeskScreen = "dashboard";
let salesQuotationMode = "list";
let salesQuotationJustCreated = false;
let salesProjectMode = "list";
let salesProjectFilter = "";
let salesProjectDetailId = "";
let salesSearchQuery = "";
let salesLeadFilter = "";
let salesLeadTab = "all";
let salesLeadViewMode = "table";
let salesQuotationTab = "all";
const salesQuotationExpandedGroups = new Map();
let salesLeadDetailId = "";
let salesLeadDraggedId = "";
let salesLeadFiltersOpen = false;
let salesLeadFilters = {
  salesPerson: "",
  productType: "",
  status: "",
  receivedDate: "",
  finalizingMonth: "",
  minValue: "",
  maxValue: "",
  customer: "",
  flag: ""
};
let salesFollowUpMode = "list";
let salesFollowUpFilter = "";
let salesFollowUpFilterOpen = false;
let salesOrderBookTab = "all";
let orderSummaryYear = "";
const ORDER_BOOK_UNIT_TYPES = ["CHILLER", "CHW FCU", "DX", "FAHU", "PACKAGE", "VRV", "VRV + DX", "PARTS", "OTHERS"];
let orderSummaryMonth = "";
let orderSummaryPerson = "";
let orderSummaryUnitType = "";
let orderSummaryDivision = "";
let orderSummaryStatus = "";
let orderSummaryPage = 1;
let orderSummarySearch = "";
let orderSummarySort = "newest";
let salesOrderBookDetailId = "";
const pendingOrderBookSaves = new Map();
const pendingSalesProjectSaves = new Map();
const orderBookSaveNotices = new Map();
const pendingSalesDeletes = new Set();
let salesOrderBookFiltersOpen = false;
let salesOrderBookFilters = {
  salesPerson: "",
  customer: "",
  dateRange: "",
  startDate: "",
  endDate: "",
  orderStatus: "",
  paymentStatus: "",
  balancePending: ""
};
let salesQuotationDraft = null;
let salesQuotationRevisionNoLock = "";
let salesQuotationSaving = false;
let salesQuotationOpening = false;
let salesCrmState = null;
let salesCrmLoadedAt = 0;
let salesCrmLoadPromise = null;
let costingState = null;
let costingLoadedAt = 0;
let costingLoadPromise = null;
let costingActiveSheetId = "";
let costingMode = "sheet";
let costingSearchQuery = "";
let costingAllSearchQuery = "";
let costingAllSalesPerson = "";
let costingSelectedModel = "";
let costingPriceHistoryItemId = "";
let costingHistoryOpen = false;
let costingProjectSaved = false;
let costingQuotationCreating = false;
let costingSheetSaving = false;
let currentUser = null;
let appSettings = null;
let settingsDraft = null;
let inventoryLoadedAt = 0;
let inventoryLoadPromise = null;
let inventoryWritePending = false;
const viewDataRefreshMs = 30000;
let thermalChatSelection = {
  mode: "regular",
  capacitySource: "Calculated AC Load",
  familyModel: "",
  customInstruction: "",
  requested: false,
  appendResults: false
};
const defaultThermalColumns = [
  "Indoor", "Room", "Mode", "Family or Model", "Cooling DBT", "Cooling WBT", "Heating T",
  "Tot Cool Cap", "Sens Cool Cap", "Heat Cap", "Air Flow Rate"
];
const dxExportColumns = ["Unit Ref", "Type", "Location", "TKw", "SKw", "L/S"];
const dxScheduleColumns = [
  "Ref", "Type", "Location", "TKw", "SKw", "L/S",
  "Model ( Indoor / Outdoor )", "Qty", "NOMINAL TR", "Proposed Type", "Refrigerant",
  "Indoor Temperature", "Outdoor Temperature", "TC", "SC", "AFR L/S",
  "SPEED", "Actual Power Input", "ESMA Power Input", "COP (W/W)", "ESP", "Power Supply",
  "Indoor H (mm)", "Indoor W (mm)", "Indoor D (mm)",
  "Outdoor H (mm)", "Outdoor W (mm)", "Outdoor D (mm)",
  "Indoor Weight (kg)", "Outdoor Weight (kg)"
];
// Mirrors the Daikin-PROPOSED lookup table in the DX Selection Sheet template.
// Keeping it in the browser lets the blue Proposed block fill immediately after extraction.
const dxProposalCatalog = dxWorkbookCatalog;
const dxRemovedNodeIds = new Set(["vrv-upload", "costing-table", "boq-table", "quotation"]);
const dxWorkflowPositions = {
  details: [0, 0],
  "thermal-upload": [760, 20],
  "thermal-table": [620, 300],
  "vrv-schedule": [430, 555]
};
const dxWorkflowDefaultSizes = {
  "thermal-table": [640, 205],
  "vrv-schedule": [1180, 230]
};
const paymentTermOptions = ["CDC", "15 Days PDC", "30 Days PDC", "60 Days PDC", "90 Days PDC"];
const defaultPurchaseNotes = `1. Invoice should be attached with delivery note signed by site supervisor.
2. Attach LPO copy along with invoice.
3. Delivery to be made as per schedule instruction provided to you.`;
const quoteVrvTerms = `Warranty:
Units offered are covered under a standard warranty of 12 months from the date of purchase for the whole units and a total of 60 months on compressor against manufacturing defects. The warranty covers the replacement of defective parts and does not include labor charges. Defects caused due to improper installation will void the warranty.

Custom Duties & Taxes:
Only included if specifically mentioned in the proposal. If included, quoted prices are based on the prevailing rate for Custom duty and Taxes. However, if any variation in custom duty and / or other Taxes are imposed by the Federal Government, such variations will be borne by the purchaser.

Inland Freight:
1. In land Freight is included if units are delivered in one lot.
2. Offloading & Rigging at site is not included.

Cancellation:
25% of the material value will become payable in the event of cancellation, prior to the start of manufacturing. After manufacturing has started cancellation will be determined based on costs incurred by us.

Warehouse Fee:
A warehouse fee of 2% will be charged per month for all non-collected and or / non-delivered goods. This charge will become applicable (3) days from the agreed delivery date.

Exclusions:
Installation of AC units, unloading of units at site & supply of items other than mentioned.`;
const quoteFahuNotes = `Notes for FAHU:
1. All major specifications as per Daikin Standards.
2. Access doors are provided as per Daikin Standards.
3. Light & port hole shall be provided for filter and fan section.
4. Differential pressure switch 50-500 Pa shall be provided for each filter section
5. Drive screen shall be provided for all Fan section

Exclusions for FAHU:
1. Sound attenuators or silencers, sand trap louvers, insect screen, damper actuators, Motorized dampers.
2. We have not considered any control valves, thermostats or any kind of DDC or electric control, starters.
3. Any item which is not mentioned specifically in our offer.
4. We are not considering any spares for the units.
5. Unloading, installation, storage and maintenance of equipment's at site.
6. Starter panel and disconnect switch for AHU's.
7. VFD's for fan motors.
8. Special Warranty if any
9. Testing of AHU's
10. Assembly of modular sections of AHUs at site.
11. Modulating control valve installed on return CHW pipe.
12. External Vibration Isolators.
13. BMS connectivity.
14. Performance testing.
15. Thyristor Modulating controls/Controls for heaters if any
16. Starter & DDC control panel for AHUs.
17. EC Motor for AHU/FAHU
18. Spare filters/belts/bearings/Motors for AHU/FAHU

Exclusions for VRV ODU for FAHU:
1. Home Automation system interface
2. Central controller
3. Installation of any systems quoted
4. Copper pipes, insulation, Electrical wires and accessories
5. Refrigerant gas, supply & topping up.
6. Anything that is not mentioned in the BOQ above.`;
const quoteFahuTerms = `Warranty:
Units offered are covered under a standard warranty of 12 months from the date of purchase for the whole units and an additional 48 months on compressor against manufacturing defects. Warranty covers the replacement of defective parts and does not include labor charges. Defects caused due to improper installation will void the warranty.

Exclusions:
Installation of AC units, unloading of units at site & supply of items other than mentioned.`;
const salesQuoteRefnetModels = [
  "KHRP26A22T6", "KHRP26A33T6", "KHRP26A72T6", "KHRP26A73T6", "KHRP26M73TP6",
  "KHRP26M73TP", "KHRQ22M20T", "KHRQ22M29T9", "KHRQ22M64T", "KHRQ22M75T",
  "BHFP22P1006", "BHFP22P1516", "BHFQ22P1007", "BHFQ22P1517"
];
const salesCrmData = {
  settings: { nextQuotationNo: defaultSalesQuotationNo(), nextEnquiryNo: `EN${String(new Date().getFullYear()).slice(-2)}-1001`, nextProjectNo: `PRJ-${String(new Date().getFullYear()).slice(-2)}-0001` },
  leads: [
    { id: "L-1001", avatar: "AM", customer: "Mr. Ahmed Mansoor", phone: "+971 50 123 4567", requirement: "Daikin AC Supply & Install", projectType: "Villa Project", location: "Jumeirah 1, Dubai", source: "WhatsApp", status: "New Lead", followUp: "22 Jun 2026", priority: "Overdue" },
    { id: "L-1002", avatar: "SL", customer: "Skyline Logistics", phone: "+971 4 445 2190", requirement: "Warehouse VRV Replacement", projectType: "Commercial", location: "Dubai Investment Park", source: "Website", status: "Contacted", followUp: "24 Jun 2026", priority: "Today" },
    { id: "L-1003", avatar: "PN", customer: "Priya Nair", phone: "+971 55 901 2234", requirement: "Apartment ducted AC service", projectType: "Apartment", location: "JLT, Dubai", source: "Referral", status: "Site Visit", followUp: "25 Jun 2026", priority: "Planned" },
    { id: "L-1004", avatar: "TN", customer: "TechNova Solutions", phone: "+971 4 777 1020", requirement: "Office maintenance contract", projectType: "Commercial", location: "Business Bay, Dubai", source: "Website", status: "Quotation Needed", followUp: "26 Jun 2026", priority: "Planned" }
  ],
  customers: [
    { id: "C-1001", icon: "CO", name: "ABC Contracting LLC", type: "Commercial", contact: "Mr. Sameer Ahmad", role: "Procurement Manager", phone: "+971 50 123 4567", email: "sameer@abccontracting.ae", address: "Business Bay, Dubai", detail: "Tower A, Suite 1402", trn: "100234567890003" },
    { id: "C-1002", icon: "EV", name: "Elite Villas Management", type: "Maintenance", contact: "Fatima Al Sayed", role: "Property Supervisor", phone: "+971 4 888 2345", email: "fatima@elitevillas.ae", address: "Palm Jumeirah, Dubai", detail: "Villa Cluster 6", trn: "100987654320003" },
    { id: "C-1003", icon: "TN", name: "TechNova Solutions", type: "Commercial", contact: "Priya Nair", role: "Admin Manager", phone: "+971 55 612 9911", email: "admin@technova.ae", address: "JLT, Dubai", detail: "Cluster X", trn: "100675430000003" }
  ],
  projects: [
    { id: "P-2026-0042", name: "Villa AC Replacement - Jumeirah", customer: "ABC Contracting", location: "Jumeirah 1, Dubai", type: "Residential", requirement: "Supply & Installation", engineer: "Sarah Johnson", status: "Site Visit Done", date: "12 Oct 2026", value: "AED 128,500" },
    { id: "P-2026-0043", name: "Retail Mall Ducting Service", customer: "Majid Al Futtaim", location: "Mirdif, Dubai", type: "Commercial", requirement: "Repair / Service", engineer: "Michael Chen", status: "Quotation Sent", date: "14 Oct 2026", value: "AED 42,600" },
    { id: "P-2026-0044", name: "Office VRV Maintenance", customer: "TechNova Solutions", location: "JLT, Dubai", type: "Commercial", requirement: "AMC / Maintenance", engineer: "Arjun Singh", status: "Negotiation", date: "16 Oct 2026", value: "AED 88,900" }
  ],
  quotations: [
    { id: "Q-1001", no: "CZ-QTN-2026-0001-R2", revision: "2 Revisions", date: "18 May 2026", customer: "Rahul Mehta", project: "Villa AC Replacement", location: "Dubai Marina, UAE", amount: 125800, status: "Revised" },
    { id: "Q-1002", no: "CZ-QTN-2026-0412", revision: "Fresh Quote", date: "19 May 2026", customer: "GreenLeaf Apartments", project: "Ducted AC Supply", location: "Kondapur", amount: 84200, status: "Sent" },
    { id: "Q-1003", no: "CZ-QTN-2026-0413", revision: "Fresh Quote", date: "20 May 2026", customer: "TechNova Solutions", project: "Office Maintenance", location: "JLT, Dubai", amount: 62000, status: "Approved" }
  ],
  followUps: [
    { id: "F-1001", avatar: "RJ", customer: "Robert Jenkins", phone: "+1 555-0123", project: "HVAC Unit Replacement", quotation: "#QUO-8821", date: "Oct 20, 2026", due: "3 Days Overdue", type: "Call", status: "Overdue" },
    { id: "F-1002", avatar: "SL", customer: "Sarah Lopez", phone: "+1 555-0987", project: "Ductless Mini-Split Install", quotation: "#QUO-8854", date: "Oct 23, 2026", due: "Today @ 2:00 PM", type: "Message", status: "Today" },
    { id: "F-1003", avatar: "MA", customer: "Mr. Ahmed Mansoor", phone: "+971 50 123 4567", project: "Daikin AC Supply & Install", quotation: "CZ-QTN-2026-0415", date: "Oct 25, 2026", due: "Upcoming", type: "Site Visit", status: "Scheduled" }
  ]
};
const debounceSaveProject = debounce(() => saveProject({ auto: true }), 600);

const tableKeys = {
  thermalTable: "thermal",
  costingTable: "costing",
  boqTable: "boq",
  vrvSchedule: "vrvSchedule"
};

const tableDownloadFilenames = {
  thermal: "Export File.xlsx",
  costing: "Costing Sheet.xlsx",
  boq: "BOQ.xlsx",
  vrvSchedule: "VRV Schedule.xlsx"
};

const samplePriceItems = [
  { model: "RXYTQ16U5YF", description: "DAIKIN VRV OUTDOOR UNIT", origin: "TURKEY", boqDescription: "RXYTQ16U5YF - DAIKIN VRV OUTDOOR UNIT - TURKEY", listPrice: 54285, multiplier: 0.5, costPrice: 27142.5, tr: 12.8 },
  { model: "RXYTQ8U5YF", description: "DAIKIN VRV OUTDOOR UNIT", origin: "TURKEY", boqDescription: "RXYTQ8U5YF - DAIKIN VRV OUTDOOR UNIT - TURKEY", listPrice: 30360, multiplier: 0.5, costPrice: 15180, tr: 6.4 },
  { model: "RXYTQ14U5YF", description: "DAIKIN VRV OUTDOOR UNIT", origin: "TURKEY", boqDescription: "RXYTQ14U5YF - DAIKIN VRV OUTDOOR UNIT - TURKEY", listPrice: 52544, multiplier: 0.5, costPrice: 26272, tr: 11.2 },
  { model: "RXYTQ12U5YF", description: "DAIKIN VRV OUTDOOR UNIT", origin: "TURKEY", boqDescription: "RXYTQ12U5YF - DAIKIN VRV OUTDOOR UNIT - TURKEY", listPrice: 43196, multiplier: 0.5, costPrice: 21598, tr: 9.6 },
  { model: "FXSQ25A", description: "DAIKIN VRV INDOOR UNIT- Ducted (medium static)", origin: "CZECH REPUBLIC", boqDescription: "FXSQ25A - DAIKIN VRV INDOOR UNIT- Ducted (medium static) - CZECH REPUBLIC", listPrice: 4498, multiplier: 0.55, costPrice: 2473.9, tr: 0 },
  { model: "FXSQ32A", description: "DAIKIN VRV INDOOR UNIT- Ducted (medium static)", origin: "CZECH REPUBLIC", boqDescription: "FXSQ32A - DAIKIN VRV INDOOR UNIT- Ducted (medium static) - CZECH REPUBLIC", listPrice: 4636, multiplier: 0.55, costPrice: 2549.8, tr: 0 },
  { model: "FXSQ63A", description: "DAIKIN VRV INDOOR UNIT- Ducted (medium static)", origin: "CZECH REPUBLIC", boqDescription: "FXSQ63A - DAIKIN VRV INDOOR UNIT- Ducted (medium static) - CZECH REPUBLIC", listPrice: 5955, multiplier: 0.55, costPrice: 3275.25, tr: 0 },
  { model: "FXSQ80A", description: "DAIKIN VRV INDOOR UNIT- Ducted (medium static)", origin: "CZECH REPUBLIC", boqDescription: "FXSQ80A - DAIKIN VRV INDOOR UNIT- Ducted (medium static) - CZECH REPUBLIC", listPrice: 6136, multiplier: 0.55, costPrice: 3374.8, tr: 0 },
  { model: "FXSQ100A", description: "DAIKIN VRV INDOOR UNIT- Ducted (medium static)", origin: "CZECH REPUBLIC", boqDescription: "FXSQ100A - DAIKIN VRV INDOOR UNIT- Ducted (medium static) - CZECH REPUBLIC", listPrice: 6994, multiplier: 0.55, costPrice: 3846.7, tr: 0 },
  { model: "KHRQ22M20T", description: "DAIKIN REFNETS - IDU", origin: "BELGIUM", boqDescription: "KHRQ22M20T - DAIKIN REFNETS - IDU - BELGIUM", listPrice: 726, multiplier: 0.65, costPrice: 471.9, tr: 0 },
  { model: "KHRQ22M29T9", description: "DAIKIN REFNETS - IDU", origin: "BELGIUM", boqDescription: "KHRQ22M29T9 - DAIKIN REFNETS - IDU - BELGIUM", listPrice: 805, multiplier: 0.65, costPrice: 523.25, tr: 0 },
  { model: "KHRQ22M64T", description: "DAIKIN REFNETS - IDU", origin: "BELGIUM", boqDescription: "KHRQ22M64T - DAIKIN REFNETS - IDU - BELGIUM", listPrice: 1061, multiplier: 0.65, costPrice: 689.65, tr: 0 },
  { model: "KHRQ22M75T", description: "DAIKIN REFNETS - IDU", origin: "BELGIUM", boqDescription: "KHRQ22M75T - DAIKIN REFNETS - IDU - BELGIUM", listPrice: 2223, multiplier: 0.65, costPrice: 1444.95, tr: 0 },
  { model: "BHFQ22P1007", description: "DAIKIN REFNETS - ODU", origin: "BELGIUM", boqDescription: "BHFQ22P1007 - DAIKIN REFNETS - ODU - BELGIUM", listPrice: 1124, multiplier: 0.65, costPrice: 730.6, tr: 0 },
  { model: "BHFQ22P1517", description: "DAIKIN REFNETS - ODU", origin: "BELGIUM", boqDescription: "BHFQ22P1517 - DAIKIN REFNETS - ODU - BELGIUM", listPrice: 2184, multiplier: 0.65, costPrice: 1419.6, tr: 0 },
  { model: "BRC1H82W", description: "DAIKIN WIRED THERMOSTAT (WHITE)", origin: "CHINA", boqDescription: "BRC1H82W - DAIKIN WIRED THERMOSTAT (WHITE) - CHINA", listPrice: 493, multiplier: 0.65, costPrice: 320.45, tr: 0 }
];

const fallbackMaterialRows = [
  ["RXYTQ16U5YF", 2], ["RXYTQ8U5YF", 1], ["RXYTQ14U5YF", 1], ["RXYTQ12U5YF", 3],
  ["FXSQ25A", 9], ["FXSQ32A", 1], ["FXSQ63A", 5], ["FXSQ80A", 5], ["FXSQ100A", 11],
  ["KHRQ22M20T", 3], ["KHRQ22M29T9", 6], ["KHRQ22M64T", 14], ["KHRQ22M75T", 5],
  ["BHFQ22P1007", 2], ["BHFQ22P1517", 1], ["BRC1H82W", 31]
];

const fallbackVrvRows = [
  { system: "VRV-BF", name: "FCU-BF-01", fcu: "FXSQ63A", outdoorName: "", outdoorModel: "" },
  { system: "VRV-BF", name: "FCU-BF-02", fcu: "FXSQ80A", outdoorName: "", outdoorModel: "" },
  { system: "VRV-BF", name: "FCU-BF-03", fcu: "FXSQ100A", outdoorName: "VRV-BF", outdoorModel: "RXYTQ36U5YF" },
  { system: "VRV-BF", name: "FCU-BF-04", fcu: "FXSQ25A", outdoorName: "A", outdoorModel: "RXYTQ12U5YF" },
  { system: "VRV-BF", name: "FCU-BF-05", fcu: "FXSQ80A", outdoorName: "B", outdoorModel: "RXYTQ12U5YF" },
  { system: "VRV-BF", name: "FCU-BF-05", fcu: "FXSQ80A", outdoorName: "C", outdoorModel: "RXYTQ12U5YF" },
  { system: "VRV-GF", name: "FCU-GF-01", fcu: "FXSQ100A", outdoorName: "VRV-GF", outdoorModel: "RXYTQ14U5YF" },
  { system: "VRV-GF", name: "FCU-GF-01", fcu: "FXSQ100A", outdoorName: "A", outdoorModel: "RXYTQ16U5YF" },
  { system: "VRV-GF", name: "FCU-GF-02", fcu: "FXSQ63A", outdoorName: "B", outdoorModel: "RXYTQ8U5YF" }
];

const sampleThermalRows = [
  ["FCU-BF-01", "BASEMENT FLOOR", "A", "FXSQ-A", 24.4, 17.2, 20, 5.6, 4.1, "", 253],
  ["FCU-BF-02", "BASEMENT FLOOR", "A", "FXSQ-A", 24.4, 17.2, 20, 7.1, 5.2, "", 350],
  ["FCU-BF-03", "BASEMENT FLOOR", "A", "FXSQ-A", 24.4, 17.2, 20, 9.0, 6.5, "", 812],
  ["FCU-BF-04", "BASEMENT FLOOR", "A", "FXSQ-A", 24.4, 17.2, 20, 2.2, 1.6, "", 318],
  ["FCU-BF-05", "BASEMENT FLOOR", "A", "FXSQ-A", 24.4, 17.2, 20, 7.1, 5.2, "", 350],
  ["FCU-GF-01", "GROUND FLOOR", "A", "FXSQ-A", 24.4, 17.2, 20, 9.0, 6.5, "", 812],
  ["FCU-GF-02", "GROUND FLOOR", "A", "FXSQ-A", 24.4, 17.2, 20, 5.6, 4.1, "", 253]
];

init();

async function init() {
  bindShell();
  const authenticated = await loadAuth();
  if (!authenticated) return;
  applyRoleAccess();
  if (location.pathname.startsWith("/estimation") && canAccessModule("estimation")) { await showEstimation(false); return; }
  if (isPoOnlyUser()) {
    if (location.pathname.match(/^\/projects(?:\/[^/]+)?\/?$/)) await showProjects(location.pathname.split("/")[2] || "");
    else await showProjects();
    warmViewData();
    return;
  }
  const url = new URL(location.href);
  const projectId = url.searchParams.get("project");
  const projectManagementPath = location.pathname.match(/^\/projects(?:\/([^/]+))?\/?$/);
  const maintenancePath = location.pathname.match(/^\/maintenance(?:\/(dashboard|amc|billing|schedule|work-orders|technicians|reports))?(?:\/([^/]+))?\/?$/);
  const administrationPath = location.pathname.match(/^\/administration(?:\/(dashboard|employees|companies|vehicles|agreements|documents))?\/?$/);
  if (administrationPath && canAccessModule("administration")) {
    showAdministration(administrationPath[1] || "dashboard", false);
  } else if (maintenancePath && canAccessModule("maintenance")) {
    await showMaintenance(maintenancePath[1] || "dashboard", maintenancePath[2] || "", false);
  } else if (projectManagementPath && canAccessModule("projects")) {
    await showProjects(projectManagementPath[1] || "");
  } else if (projectId) {
    await loadProject(projectId);
  } else {
    await showSalesDesk("dashboard");
  }
  warmNavigationData();
  warmViewData();
}

function bindShell() {
  let lastInteraction = Date.now();
  for (const eventName of ["pointerdown", "keydown", "wheel", "touchstart"]) {
    document.addEventListener(eventName, () => { lastInteraction = Date.now(); }, { passive: true });
  }
  window.appLiveRefreshIdle = () => {
    const root = document.querySelector({ salesDesk: "#salesDeskRoot", inventory: "#inventoryRoot", purchaseOrders: "#purchaseOrdersRoot", projects: "#projectsRoot", maintenance: "#maintenanceRoot" }[activeView]);
    return Date.now() - lastInteraction >= 15000 &&
      !document.activeElement?.matches?.("input, textarea, select, [contenteditable]") &&
      !document.querySelector(".modal-backdrop, .sales-drawer-backdrop") &&
      !document.body.classList.contains("maint-drawer-open") &&
      !root?.querySelector(".row-menu-list:not(.hidden), .pm-modal-backdrop, .modal-backdrop, .amc-menu-popover, [aria-expanded='true'][data-pm-action]");
  };
  window.appRenderLiveUpdate = (root, render) => {
    const pageX = window.scrollX, pageY = window.scrollY;
    const positions = [...root.querySelectorAll("*")].map((element, index) => [index, element.scrollTop, element.scrollLeft])
      .filter(([, top, left]) => top || left);
    const rootTop = root.scrollTop, rootLeft = root.scrollLeft;
    render();
    const elements = root.querySelectorAll("*");
    positions.forEach(([index, top, left]) => {
      if (elements[index]) { elements[index].scrollTop = top; elements[index].scrollLeft = left; }
    });
    root.scrollTop = rootTop;
    root.scrollLeft = rootLeft;
    window.scrollTo(pageX, pageY);
  };
  let lastRefreshCheck = 0;
  const refreshActiveView = (force = false) => {
    if (document.hidden || !currentUser || !window.appLiveRefreshIdle()) return;
    if (!force && Date.now() - lastRefreshCheck < 30000) return;
    lastRefreshCheck = Date.now();
    if (activeView === "salesDesk") refreshSalesCrmInBackground(force);
    else if (activeView === "inventory") refreshInventoryInBackground(force);
    else if (activeView === "purchaseOrders") refreshPurchaseOrdersInBackground(force);
    else if (activeView === "projects") window.projectManagement?.revalidate?.();
    else if (activeView === "maintenance") window.maintenanceModule?.revalidate?.();
  };
  window.setInterval(() => refreshActiveView(), 10000);
  window.setInterval(() => refreshOpenVrvWorkflow(), 8000);
  window.addEventListener("focus", () => window.setTimeout(() => refreshActiveView(true), 16000));
  window.addEventListener("focus", () => refreshOpenVrvWorkflow());
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) window.setTimeout(() => refreshActiveView(true), 16000);
    if (!document.hidden) refreshOpenVrvWorkflow();
  });
  const setMobileNavOpen = open => {
    document.body.classList.toggle("mobile-nav-open", open);
    $("#mobileNavToggle").setAttribute("aria-expanded", String(open));
  };
  $("#mobileNavToggle").addEventListener("click", () => setMobileNavOpen(!document.body.classList.contains("mobile-nav-open")));
  $("#mobileNavClose").addEventListener("click", () => setMobileNavOpen(false));
  $("#mobileNavBackdrop").addEventListener("click", () => setMobileNavOpen(false));
  $("#appSidebar").addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button && !button.classList.contains("locked-nav") && !["salesDeskBtn", "newProjectBtn", "inventoryBtn", "maintenanceBtn"].includes(button.id)) setMobileNavOpen(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && document.body.classList.contains("mobile-nav-open")) setMobileNavOpen(false);
  });
  window.matchMedia("(min-width: 901px)").addEventListener("change", event => { if (event.matches) setMobileNavOpen(false); });
  $("#newProjectBtn").addEventListener("click", () => {
    if (!canAccessModule("workflow")) return showLockedModuleToast();
    if (toggleActiveSidebarGroup("workflow")) return;
    createProject({ workflowMode: "vrv" });
  });
  $("#inventoryBtn").addEventListener("click", () => {
    if (!canAccessModule("inventory")) return showLockedModuleToast();
    if (toggleActiveSidebarGroup("inventory")) return;
    showInventory("dashboard");
  });
  $("#chequeManagementBtn").addEventListener("click", () => {
    if (!canAccessModule("cheques")) return showLockedModuleToast();
    showChequeManagement();
  });
  $("#projectsBtn").addEventListener("click", () => {
    if (!canAccessModule("projects")) return showLockedModuleToast();
    showProjects();
  });
  $("#projectsBtn").addEventListener("mouseenter", () => { if (canAccessModule("projects")) window.projectManagement?.prefetch?.().catch(() => {}); });
  $("#projectsBtn").addEventListener("focus", () => { if (canAccessModule("projects")) window.projectManagement?.prefetch?.().catch(() => {}); });
  $("#maintenanceBtn").addEventListener("click", () => {
    if (!canAccessModule("maintenance")) return showLockedModuleToast();
    if (toggleActiveSidebarGroup("maintenance")) return;
    showMaintenance("dashboard");
  });
  $("#maintenanceBtn").addEventListener("mouseenter", () => { if (canAccessModule("maintenance")) window.maintenanceModule?.prefetch?.().catch(() => {}); });
  $("#maintenanceBtn").addEventListener("focus", () => { if (canAccessModule("maintenance")) window.maintenanceModule?.prefetch?.().catch(() => {}); });
  document.querySelectorAll("[data-maintenance-view]").forEach(button => {
    button.addEventListener("click", () => {
      if (!canAccessModule("maintenance")) return showLockedModuleToast();
      collapsedSidebarGroups.delete("maintenance");
      showMaintenance(button.dataset.maintenanceView);
    });
  });
  $("#estimationBtn").addEventListener("click", () => showEstimation());
  $("#administrationBtn").addEventListener("click", () => {
    if (!canAccessModule("administration")) return;
    if (toggleActiveSidebarGroup("administration")) return;
    showAdministration("dashboard");
  });
  document.querySelectorAll("[data-administration-view]").forEach(button => button.addEventListener("click", () => {collapsedSidebarGroups.delete("administration"); showAdministration(button.dataset.administrationView);}));
  window.addEventListener("popstate", () => {
    if(location.pathname.startsWith("/estimation") && canAccessModule("estimation"))return showEstimation(false);
    const administration = location.pathname.match(/^\/administration(?:\/(dashboard|employees|companies|vehicles|agreements|documents))?\/?$/);
    if(administration && canAccessModule("administration")) return showAdministration(administration[1]||"dashboard",false);
    const match = location.pathname.match(/^\/maintenance(?:\/(dashboard|amc|billing|schedule|work-orders|technicians|reports))?(?:\/([^/]+))?\/?$/);
    if (match && canAccessModule("maintenance")) showMaintenance(match[1] || "dashboard", match[2] || "", false);
  });
  $("#documentsBtn").addEventListener("click", () => {
    if (!canAccessModule("workflow")) return showLockedModuleToast();
    collapsedSidebarGroups.delete("workflow");
    showDocuments();
  });
  $("#workflowCanvasBtn").addEventListener("click", () => {
    if (!canAccessModule("workflow")) return showLockedModuleToast();
    collapsedSidebarGroups.delete("workflow");
    createProject({ workflowMode: "vrv" });
  });
  $("#dxWorkflowBtn").addEventListener("click", () => {
    if (!canAccessModule("workflow")) return showLockedModuleToast();
    collapsedSidebarGroups.delete("workflow");
    createProject({ workflowMode: "dx" });
  });
  $("#purchaseOrdersBtn").addEventListener("click", () => showPurchaseOrders("list"));
  $("#areaCalculationBtn").addEventListener("click", () => showAreaCalculation("files"));
  $("#salesDeskBtn").addEventListener("click", () => {
    if (!canAccessModule("sales")) return showLockedModuleToast();
    if (toggleActiveSidebarGroup("sales")) return;
    showSalesDesk("dashboard");
  });
  $("#settingsBtn").addEventListener("click", () => {
    if (!canAccessModule("settings")) return showLockedModuleToast();
    showSettings();
  });
  $("#logoutBtn").addEventListener("click", logout);
  $("#loginForm").addEventListener("submit", login);
  $("#saveBtn").addEventListener("click", () => createProject({ fresh: true, workflowMode: workflowMode() }));
  $("#addNodeBtn").addEventListener("click", addFileNode);
  $("#zoomOutBtn").addEventListener("click", () => setZoom(canvasZoom - 0.1));
  $("#zoomInBtn").addEventListener("click", () => setZoom(canvasZoom + 0.1));
  $("#zoomFitBtn").addEventListener("click", zoomToFit);
  $("#searchInput").addEventListener("input", debounce(() => loadProjectList().catch(error => toast(error.message || "Could not refresh workflows")), 150));
  $("#closeChatBtn").addEventListener("click", () => $("#chatPanel").classList.add("hidden"));
  $("#confirmThermalBtn").addEventListener("click", extractThermalFromChat);
  $("#thermalFileInput").addEventListener("change", uploadThermalFromChat);
  $("#thermalChatSendBtn").addEventListener("click", sendThermalChatReply);
  $("#thermalChatReplyInput").addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      sendThermalChatReply();
    }
  });
  document.querySelectorAll("[data-inventory-view]").forEach(button => {
    button.addEventListener("click", () => {
      if (!canAccessModule("inventory")) return showLockedModuleToast();
      collapsedSidebarGroups.delete("inventory");
      showInventory(button.dataset.inventoryView);
    });
  });
  document.querySelectorAll("[data-sales-view]").forEach(button => {
    button.addEventListener("click", () => {
      if (!canAccessModule("sales")) return showLockedModuleToast();
      collapsedSidebarGroups.delete("sales");
      if (button.dataset.salesView === "quotation" && salesQuotationJustCreated) {
        salesQuotationMode = "list";
        salesQuotationDraft = null;
        salesQuotationJustCreated = false;
      }
      if (button.dataset.salesView === "costing") {
        costingMode = "all";
        costingHistoryOpen = false;
      }
      showSalesDesk(button.dataset.salesView);
    });
  });
  $("#inventoryRoot").addEventListener("click", handleInventoryClick);
  $("#inventoryRoot").addEventListener("input", handleInventoryInput);
  $("#inventoryRoot").addEventListener("change", handleInventoryInput);
  $("#purchaseOrdersRoot").addEventListener("click", handlePurchaseClick);
  $("#purchaseOrdersRoot").addEventListener("keydown", handlePurchaseRevisionKeydown);
  $("#purchaseOrdersRoot").addEventListener("input", handlePurchaseInput);
  $("#areaCalculationRoot").addEventListener("click", handleAreaCalculationClick);
  $("#areaCalculationRoot").addEventListener("input", handleAreaCalculationInput);
  $("#areaCalculationRoot").addEventListener("dragstart", handleAreaCalculationDragStart);
  $("#areaCalculationRoot").addEventListener("dragover", handleAreaCalculationDragOver);
  $("#areaCalculationRoot").addEventListener("dragleave", handleAreaCalculationDragLeave);
  $("#areaCalculationRoot").addEventListener("drop", handleAreaCalculationDrop);
  $("#areaCalculationRoot").addEventListener("dragend", clearAreaCalculationDragState);
  $("#areaDrawingInput").addEventListener("change", uploadAreaDrawing);
  $("#salesDeskRoot").addEventListener("click", handleSalesClick);
  $("#salesDeskRoot").addEventListener("keydown", handleSalesQuotationRowKeydown);
  $("#salesDeskRoot").addEventListener("input", handleSalesInput);
  $("#salesDeskRoot").addEventListener("change", handleSalesChange);
  $("#salesDeskRoot").addEventListener("focusin", event => {
    if (event.target.matches("[data-sales-quote-person-input]")) renderSalesQuotePersonOptions();
    if (event.target.matches("[data-sales-quote-enquiry-input]")) renderSalesQuoteEnquiryOptions();
    if (event.target.matches("[data-sales-quote-project-input]")) renderSalesQuoteProjectOptions();
  });
  $("#salesDeskRoot").addEventListener("keydown", handleSalesQuotePersonKeydown);
  $("#salesDeskRoot").addEventListener("focusout", event => {
    if (event.target.matches("[data-sales-quote-person-input]")) {
      setTimeout(() => {
        const picker = document.querySelector("[data-sales-quote-person-picker]");
        if (picker && !picker.contains(document.activeElement)) picker.querySelector("[data-sales-quote-person-options]").hidden = true;
      }, 0);
    }
    if (event.target.matches("[data-sales-quote-enquiry-input]")) {
      setTimeout(() => {
        const picker = document.querySelector("[data-sales-quote-enquiry-picker]");
        if (picker && !picker.contains(document.activeElement)) picker.querySelector("[data-sales-quote-enquiry-options]").hidden = true;
      }, 0);
    }
    if (event.target.matches("[data-sales-quote-project-input]")) {
      setTimeout(() => {
        const picker = document.querySelector("[data-sales-quote-project-picker]");
        if (picker && !picker.contains(document.activeElement)) picker.querySelector("[data-sales-quote-project-options]").hidden = true;
      }, 0);
    }
    if (event.target.dataset.costingField !== "increasedFinalPrice") return;
    const rowEl = event.target.closest("[data-costing-row]");
    if (rowEl) event.target.value = costingMoney(activeCostingOrDraft().rows[Number(rowEl.dataset.costingRow)]?.increasedFinalPrice);
  });
  $("#salesDeskRoot").addEventListener("dragstart", handleSalesLeadBoardDragStart);
  $("#salesDeskRoot").addEventListener("dragover", handleSalesLeadBoardDragOver);
  $("#salesDeskRoot").addEventListener("dragleave", handleSalesLeadBoardDragLeave);
  $("#salesDeskRoot").addEventListener("drop", handleSalesLeadBoardDrop);
  $("#salesDeskRoot").addEventListener("dragend", handleSalesLeadBoardDragEnd);
  $("#settingsRoot").addEventListener("click", handleSettingsClick);
  $("#settingsRoot").addEventListener("input", handleSettingsInput);
  $("#settingsRoot").addEventListener("change", handleSettingsChange);
  window.addEventListener("pointermove", handleDeliveryResizeMove);
  window.addEventListener("pointerup", stopDeliveryResize);
  window.addEventListener("mousemove", handleDeliveryResizeMove);
  window.addEventListener("mouseup", stopDeliveryResize);
}

async function loadAuth() {
  const auth = await api("/api/auth/me").catch(() => ({ user: null, settings: null }));
  currentUser = auth.user;
  appSettings = auth.settings;
  applyAppSettings();
  applyRoleAccess();
  if (!currentUser) {
    showLogin();
    return false;
  }
  hideLogin();
  return true;
}

function showLogin() {
  document.body.classList.remove("auth-pending");
  $("#loginView").classList.remove("hidden");
  document.body.classList.add("login-active");
  applyRoleAccess();
}

function hideLogin() {
  document.body.classList.remove("auth-pending");
  $("#loginView").classList.add("hidden");
  document.body.classList.remove("login-active");
}

async function login(event) {
  event.preventDefault();
  $("#loginMessage").textContent = "";
  try {
    const auth = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: $("#loginEmail").value.trim(), password: $("#loginPassword").value })
    });
    ++workflowCacheEpoch;
    workflowListCache.clear();
    workflowListLoads.clear();
    workflowProjectCache.clear();
    workflowProjectLoads.clear();
    orderBookSaveNotices.forEach(notice => notice.remove());
    orderBookSaveNotices.clear();
    salesCrmState = null;
    costingState = null;
    salesQuotationDraft = null;
    salesQuotationJustCreated = false;
    salesLeadDetailId = "";
    salesCrmLoadedAt = 0;
    costingLoadedAt = 0;
    currentUser = auth.user;
    appSettings = auth.settings;
    applyAppSettings();
    applyRoleAccess();
    hideLogin();
    if (isPoOnlyUser()) {
      await showProjects();
      warmViewData();
      return;
    }
    const url = new URL(location.href);
    const projectId = url.searchParams.get("project");
    if (projectId) await loadProject(projectId);
    else await showSalesDesk("dashboard");
    warmNavigationData();
    warmViewData();
  } catch {
    $("#loginMessage").textContent = "Invalid email or password.";
  }
}

function warmViewData() {
  const run = () => {
    if (canAccessModule("cheques")) window.chequeManagement?.prefetch?.(currentUser).catch(error => console.warn(error));
    if (canAccessModule('administration')) window.administration?.prefetch?.({...currentUser,role:'Admin'}).catch(error=>console.warn(error));
    if (canAccessModule("inventory") && currentOolAccess()!=='none') window.OOL?.prefetch?.(currentUser).catch(error => console.warn(error));
    if (isPoOnlyUser()) return;
    loadSalesCrm().catch(error => console.warn(error));
    loadCosting().catch(error => console.warn(error));
    loadInventory().catch(error => console.warn(error));
    loadPurchaseOrders().catch(error => console.warn(error));
  };
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(run, { timeout: 1500 });
  } else {
    setTimeout(run, 500);
  }
}

function warmNavigationData() {
  const run = () => {
    if (canAccessModule("estimation"))
      window.estimationModule?.warm?.(currentUser)?.catch(() => {});
    if (canAccessModule("maintenance") && activeView !== "maintenance")
      window.maintenanceModule?.prefetch?.()?.catch(() => {});
    if (canAccessModule("projects") && activeView !== "projects")
      window.projectManagement?.prefetch?.()?.catch(() => {});
    if (canAccessModule("workflow") && activeView !== "documents")
      fetchWorkflowList("").catch(() => {});
  };
  if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 800 });
  else setTimeout(run, 200);
}

async function logout() {
  salesQuotationExpandedGroups.clear();
  purchaseExpandedGroups.clear();
  window.estimationModule?.reset?.();
  await api("/api/auth/logout", { method: "POST", body: "{}" }).catch(() => {});
  ++workflowCacheEpoch;
  workflowListCache.clear();
  workflowListLoads.clear();
  workflowProjectCache.clear();
  workflowProjectLoads.clear();
  orderBookSaveNotices.forEach(notice => notice.remove());
  orderBookSaveNotices.clear();
  window.maintenanceModule?.reset?.();
  window.projectManagement?.reset?.();
  window.chequeManagement?.reset?.();
  window.administration?.reset?.();
  window.OOL?.reset?.();
  currentUser = null;
  salesCrmState = null;
  costingState = null;
  salesQuotationDraft = null;
  salesQuotationJustCreated = false;
  salesCrmLoadedAt = 0;
  costingLoadedAt = 0;
  applyRoleAccess();
  showLogin();
}

function isPoOnlyUser() {
  return ["POONLY", "MTS"].includes(norm(currentUser?.role));
}

function isStaffUser() {
  return norm(currentUser?.role) === "STAFF";
}

const specialAccessSections = [
  ['sales', 'Sales Desk'], ['workflow', 'Workflow'], ['inventory', 'Inventory'],
  ['cheques', 'Cheque Tracker'], ['purchase', 'Purchase Orders'], ['area', 'Area Calculation'],
  ['projects', 'Projects'], ['maintenance', 'Maintenance'], ['administration', 'Administration'], ['settings', 'Settings']
];
function specialAccessLevel(section) {
  return appSettings?.specialAccess?.[section] || currentUser?.specialAccess?.[section] || '';
}
function canEditSpecialSection(section) {
  return isCurrentAdmin() || specialAccessLevel(section) === 'edit';
}

function currentOolAccess(){return norm(currentUser?.role)==='ADMIN'||specialAccessLevel('inventory')==='edit'?'edit':specialAccessLevel('inventory')==='view'?'view':appSettings?.oolAccess||currentUser?.oolAccess||(norm(currentUser?.role)==='STAFF'?'edit':'none');}
function staffPurchasePermissions(){return appSettings?.purchaseSupplierAccess||[];}
function canEditPurchaseSupplier(name=''){return canEditSpecialSection('purchase')||!isStaffUser()||staffPurchasePermissions().some(x=>x.edit&&(!name||String(x.supplierName).toUpperCase().replace(/[^A-Z0-9]/g,'')===String(name).toUpperCase().replace(/[^A-Z0-9]/g,'')));}
function canAccessModule(moduleName) {
  if(moduleName === "estimation") return ["ADMIN","MTS","POONLY"].includes(norm(currentUser?.role));
  if (specialAccessLevel(moduleName)) return true;
  if(moduleName==='inventory'&&currentOolAccess()==='view')return true;
  if(moduleName === "administration") return norm(currentUser?.role) === "ADMIN";
  if (moduleName === "cheques") return ["ADMIN", "STAFF", "MTS"].includes(norm(currentUser?.role));
  if (moduleName === "maintenance") return ["ADMIN", "MTS"].includes(norm(currentUser?.role));
  if(isStaffUser()&&moduleName==="purchase")return staffPurchasePermissions().some(x=>x.view||x.edit);
  if (isStaffUser() && ["projects", "area", "settings"].includes(moduleName)) return false;
  if (!isPoOnlyUser()) return true;
  if (moduleName === "projects") return true;
  return moduleName === "purchase" || moduleName === "area";
}

function hideProjectManagementView() {
  window.maintenanceModule?.dismiss?.();
  $("#projectsView")?.classList.add("hidden");
  $("#projectsBtn")?.classList.remove("active");
  document.querySelector(".topbar")?.classList.remove("projects-active");
  $("#maintenanceView")?.classList.add("hidden");
  $("#maintenanceBtn")?.classList.remove("active");
  $(".app-shell")?.classList.remove("maintenance-mode");
}

function showLockedModuleToast() {
  toast(isStaffUser() ? "This module is not available to Staff." : "This login has Purchase Orders and Area Calculation access only.");
}

function activeSidebarGroup() {
  if (activeView === "salesDesk") return "sales";
  if (activeView === "inventory") return "inventory";
  if (activeView === "canvas" || activeView === "documents") return "workflow";
  if (activeView === "maintenance") return "maintenance";
  if (activeView === "administration") return "administration";
  return "";
}

function toggleActiveSidebarGroup(group) {
  if (activeSidebarGroup() !== group) {
    collapsedSidebarGroups.delete(group);
    return false;
  }
  if (collapsedSidebarGroups.has(group)) collapsedSidebarGroups.delete(group);
  else collapsedSidebarGroups.add(group);
  applySidebarSubnavVisibility();
  return true;
}

function applySidebarSubnavVisibility() {
  document.querySelectorAll('[data-inventory-view]').forEach(button=>{if(button.dataset.inventoryView!=='ool')button.classList.toggle('hidden',isPoOnlyUser() && !specialAccessLevel('inventory'));});
  document.querySelector('[data-inventory-view="ool"]')?.classList.toggle("hidden", currentOolAccess()==='none');
  const activeGroup = activeSidebarGroup();
  [
    ["sales", "salesDeskBtn", "salesDeskSubnav"],
    ["workflow", "newProjectBtn", "projectSubnav"],
    ["inventory", "inventoryBtn", "inventorySubnav"],
    ["maintenance", "maintenanceBtn", "maintenanceSubnav"],
    ["administration", "administrationBtn", "administrationSubnav"]
  ].forEach(([group, buttonId, subnavId]) => {
    const button = $("#" + buttonId);
    const expanded = !button?.disabled && activeGroup === group && !collapsedSidebarGroups.has(group);
    const subnav = $("#" + subnavId);
    subnav?.classList.toggle("hidden", !expanded);
    if (subnav) subnav.inert = !expanded;
    button?.setAttribute("aria-expanded", String(expanded));
  });
}

function applyRoleAccess() {
  const poOnly = isPoOnlyUser();
  const lockIds = ["estimationBtn","salesDeskBtn", "newProjectBtn", "workflowCanvasBtn", "dxWorkflowBtn", "documentsBtn", "inventoryBtn", "chequeManagementBtn", "purchaseOrdersBtn", "settingsBtn", "projectsBtn", "areaCalculationBtn", "maintenanceBtn", "administrationBtn"];
  lockIds.forEach(id => {
    const button = document.getElementById(id);
    if (!button) return;
    const locked = !canAccessModule(id === "estimationBtn" ? "estimation" : id === "administrationBtn" ? "administration" : id === "maintenanceBtn" ? "maintenance" : id === "settingsBtn" ? "settings"
      : id === "projectsBtn" ? "projects" : id === "areaCalculationBtn" ? "area"
      : id === "purchaseOrdersBtn" ? "purchase"
      : id === "chequeManagementBtn" ? "cheques"
      : id === "inventoryBtn" ? "inventory" : id === "salesDeskBtn" ? "sales" : "workflow");
    button.disabled = locked;
    button.classList.toggle("locked-nav", locked);
    button.classList.toggle("hidden", locked);
    if (locked) button.title = poOnly ? "Locked for MTS users" : "Locked for Staff users";
    else button.removeAttribute("title");
  });
  applySidebarSubnavVisibility();
  $("#purchaseOrdersBtn")?.classList.toggle("active", activeView === "purchaseOrders");
  $("#areaCalculationBtn")?.classList.toggle("active", activeView === "areaCalculation");
  $("#projectsBtn")?.classList.toggle("active", activeView === "projects");
  $("#maintenanceBtn")?.classList.toggle("active", activeView === "maintenance");
  $("#chequeManagementBtn")?.classList.toggle("active", activeView === "cheques");
}

function applyAppSettings() {
  const company = appSettings?.company || {};
  for (const brand of document.querySelectorAll(".sidebar .brand, .login-brand")) {
    const mark = brand.querySelector(".brand-mark");
    const title = brand.querySelector("strong");
    const subtitle = brand.querySelector("span");
    if (title) title.textContent = company.name || "Comfort Zone";
    if (subtitle) subtitle.textContent = "Daikin Authorized Dealer";
    if (!mark) continue;
    if (company.logoUploadId) {
      const logoUrl = brand.classList.contains("login-brand")
        ? "/api/auth/branding/logo"
        : `/api/settings/uploads/${encodeURIComponent(company.logoUploadId)}`;
      mark.innerHTML = `<img src="${logoUrl}" alt="">`;
      mark.classList.add("has-logo");
    } else {
      mark.textContent = initialsText(company.name || "CZ").slice(0, 2);
      mark.classList.remove("has-logo");
    }
  }
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: options.body instanceof FormData ? undefined : { "Content-Type": "application/json" },
    credentials: "same-origin",
    ...options
  });
  if (response.status === 401 && path !== "/api/auth/me" && path !== "/api/auth/login") {
    currentUser = null;
    showLogin();
  }
  if (!response.ok) {
    const text = await response.text();
    try {
      const parsed = JSON.parse(text);
      throw new Error(parsed.error || parsed.message || text);
    } catch (error) {
      if (error instanceof SyntaxError) throw new Error(text);
      throw error;
    }
  }
  const type = response.headers.get("content-type") || "";
  return type.includes("application/json") ? response.json() : response.blob();
}

async function createProject(options = {}) {
  if (!canAccessModule("workflow")) return showPurchaseOrders("list");
  const openSequence = ++workflowOpenSequence;
  const requestedMode = options.workflowMode === "dx" ? "dx" : options.workflowMode === "vrv" ? "vrv" : "";
  let fresh = !!options.fresh;
  if (requestedMode && state && workflowMode(state) !== requestedMode) fresh = true;
  showCanvas(requestedMode);
  if (state && !fresh) {
    scheduleWorkflowRender({ fit: activeView === "canvas" && !canvas.innerHTML.trim() });
    return;
  }
  if (requestedMode === 'dx') { dxOpenFreshWorkflow(); return; }
  vrvOpenFreshWorkflow(openSequence);
}

function vrvOpenFreshWorkflow(openSequence = workflowOpenSequence) {
  const now = new Date().toISOString();
  const project = {
    id: costingId(), workflowMode: 'vrv', title: 'VRV Workflow', visible: false,
    ownerId: currentUser?.id || '', salesPerson: currentUser?.name || '',
    createdById: currentUser?.id || '', createdByName: currentUser?.name || '',
    createdAt: now, updatedAt: now,
    details: { customer: '', contactPerson: '', telNo: '', email: '', project: '', date: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()), location: '', model: 'Daikin', validity: 'Valid for 7 days', enquiryNo: '', preparedBy: currentUser?.name || '' },
    quotation: { quotationNo: '', generatedDocId: '', generatedPdfId: '' }, layoutVersion: 'screenshot-v5',
    nodes: [
      { id: 'details', type: 'projectDetails', title: 'Project / Client Details', x: 0, y: 0, locked: false, data: {} },
      { id: 'thermal-upload', type: 'thermalUpload', title: 'Thermal Sheet', x: 180, y: 255, locked: false, data: {} },
      { id: 'vrv-upload', type: 'vrvUpload', title: 'VRV Selection Report', x: 640, y: 250, locked: false, data: {} },
      { id: 'thermal-table', type: 'thermalTable', title: 'Export File', x: 55, y: 520, locked: false, width: 520, height: 205, data: {} },
      { id: 'boq-table', type: 'boqTable', title: 'BOQ / Price', x: 970, y: 430, locked: false, width: 650, height: 190, data: {} },
      { id: 'vrv-schedule', type: 'vrvSchedule', title: 'VRV Schedule', x: 170, y: 770, locked: false, width: 1550, height: 230, data: {} }
    ],
    uploads: [], tables: {
      thermal: { columns: [...defaultThermalColumns], rows: [] },
      vrvSchedule: { columns: [], rows: [] },
      costing: { columns: ['S.No', 'Model', 'Qty', 'Final Price (AED)', 'Increased Final Price (AED)', 'Amount (AED)'], rows: [], summary: { priceIncrease: 20 } },
      boq: { columns: ['S.No', 'Description', 'Qty', 'Unit'], rows: [], summary: { total: 0, vat: 0, netAmount: 0 } }
    },
    lookup: { indoorData: [], outdoorData: [] }, priceList: { items: [] }
  };
  state = project;
  projectPersisted = false;
  projectTouched = false;
  vrvStatus = 'Draft — enter Project Name, Client Name, or extract thermal data';
  applyCompactLayout(true);
  history.replaceState(null, "", location.pathname);
  setWorkflowSubnavActive('vrv');
  renderVrvWorkspace();
  api('/api/projects?draft=1', { method: 'POST', body: JSON.stringify({ workflowMode: 'vrv' }) }).then(draft => {
    if (openSequence !== workflowOpenSequence || state?.id !== project.id) return;
    state.lookup = draft.lookup || state.lookup;
    state.priceList = draft.priceList || state.priceList;
    if (!state.selectionNumber) state.selectionNumber = draft.selectionNumber;
    const input = canvas.querySelector('[data-vrv-number]');
    if (input && document.activeElement !== input) input.value = state.selectionNumber || '';
  }).catch(error => { if (openSequence === workflowOpenSequence && state?.id === project.id) toast(error.message || 'Could not load workflow details.'); });
}

function fetchWorkflowProject(id) {
  if (workflowProjectLoads.has(id)) return workflowProjectLoads.get(id);
  const cacheEpoch = workflowCacheEpoch;
  const request = api(`/api/projects/${id}`).then(project => {
    if (cacheEpoch === workflowCacheEpoch) workflowProjectCache.set(id, { project, loadedAt: Date.now() });
    return project;
  }).finally(() => { if (workflowProjectLoads.get(id) === request) workflowProjectLoads.delete(id); });
  workflowProjectLoads.set(id, request);
  return request;
}

function refreshOpenVrvWorkflow() {
  if (document.hidden || activeView !== 'canvas' || !state?.id || isDxWorkflow() || !projectPersisted ||
      projectTouched || workflowSaveInFlight || vrvBusy || vrvUploading || workflowUploadLoading || vrvRefreshPromise ||
      canvas.contains(document.activeElement) && document.activeElement?.matches?.('input, textarea, select, [contenteditable]')) return;
  const projectId = state.id;
  const openedState = state;
  const request = api(`/api/projects/${projectId}`).then(project => {
    if (activeView !== 'canvas' || state !== openedState || projectTouched || workflowSaveInFlight ||
        vrvBusy || vrvUploading || workflowUploadLoading || !project || project.updatedAt === state.updatedAt) return;
    // Keep the page the viewer is on while accepting another login's saved report and schedule.
    const step = state.vrv?.step;
    const reportTab = state.vrv?.reportTab;
    const scroller = document.querySelector('#canvasView');
    const top = scroller?.scrollTop || 0;
    const left = scroller?.scrollLeft || 0;
    const tablePositions = [...canvas.querySelectorAll('.vrv-table-scroll')].map(table => [table.scrollTop, table.scrollLeft]);
    state = project;
    state.vrv ||= {};
    if (step) state.vrv.step = step;
    if (reportTab) state.vrv.reportTab = reportTab;
    workflowProjectCache.set(projectId, { project: structuredClone(project), loadedAt: Date.now() });
    renderVrvWorkspace();
    if (scroller) { scroller.scrollTop = top; scroller.scrollLeft = left; }
    [...canvas.querySelectorAll('.vrv-table-scroll')].forEach((table, index) => {
      if (tablePositions[index]) [table.scrollTop, table.scrollLeft] = tablePositions[index];
    });
  }).catch(error => console.warn('Could not refresh VRV workflow', error))
    .finally(() => { if (vrvRefreshPromise === request) vrvRefreshPromise = null; });
  vrvRefreshPromise = request;
  return request;
}

async function loadProject(id, mode = '') {
  if (!canAccessModule("workflow")) return showPurchaseOrders("list");
  const openSequence = ++workflowOpenSequence;
  const cached = workflowProjectCache.get(id);
  const display = project => {
    if (openSequence !== workflowOpenSequence) return;
    state = structuredClone(project);
    dxSaveStatus = "All changes saved"; dxSearch = "";
    projectPersisted = true;
    projectTouched = false;
    if (workflowMode(state) === 'vrv') vrvStatus = 'All changes saved';
    if (workflowMode(state) === "dx") { dxBoqPreparedId = ''; configureDxWorkflow(state, { resetTables: false }); }
    if (workflowMode(state) === 'vrv' && state.vrv?.selectionMode !== 'manual' && !state.vrv?.scheduleCleared
        && !state.tables?.vrvSchedule?.rows?.length && state.extracted?.vrv?.vrvRows?.length) {
      buildVrvSchedule(state.extracted.vrv.vrvRows);
      scheduleProjectSave();
    }
    ensureWorkflowPreparedByDefault();
    applyCompactLayout(false);
    showCanvas();
    scheduleWorkflowRender({ fit: true });
  };
  if (cached) display(cached.project);
  else {
    showCanvas(mode);
    setWorkflowTitle(mode === 'dx' ? 'DX Workflow' : 'VRV Workflow');
    canvas.innerHTML = '<div class="dx-project-header dx-card"><div class="page-load-shimmer" style="height:46px"></div></div><div class="page-load-table"><div class="page-load-table-head"></div><div class="page-load-table-row"></div><div class="page-load-table-row"></div></div>';
  }
  const openedState = cached ? state : null;
  try {
    const project = await fetchWorkflowProject(id);
    if (openSequence !== workflowOpenSequence || (cached && (projectTouched || state !== openedState))) return;
    display(project);
  } catch (error) {
    if (openSequence !== workflowOpenSequence) return;
    if (!cached) renderPageLoadError('canvas', mode === 'dx' ? 'DX Workflow' : 'VRV Workflow', error, () => loadProject(id,mode));
    toast(error.message || 'Could not open workflow');
  }
}

function workflowMode(project = state) {
  return project?.workflowMode === "dx" ? "dx" : "vrv";
}

function isDxWorkflow(project = state) {
  return workflowMode(project) === "dx";
}

function ensureWorkflowPreparedByDefault(project = state) {
  if (!project?.details || project.details.preparedBy || !currentUser?.name) return;
  project.details.preparedBy = currentUser.name;
}

function workflowTitleFallback(project = state) {
  return isDxWorkflow(project) ? "DX Workflow" : "VRV Workflow";
}

function workflowThermalColumns(project = state) {
  return isDxWorkflow(project) ? [...dxExportColumns] : [...defaultThermalColumns];
}

function workflowScheduleColumns(project = state) {
  return isDxWorkflow(project) ? [...dxScheduleColumns] : [...(project?.tables?.vrvSchedule?.columns?.length ? project.tables.vrvSchedule.columns : [])];
}

function workflowScheduleTitle(project = state) {
  return isDxWorkflow(project) ? "DX Schedule" : "VRV Schedule";
}

function workflowTableDownloadFilename(key) {
  if (key === "vrvSchedule" && isDxWorkflow()) return "DX Schedule.xlsx";
  if (key === "thermal" && !isDxWorkflow() && state?.vrv?.mode !== "custom") {
    const ids = state.vrv?.exportSourceUploadIds || state.thermalChatSelection?.uploadIds || state.vrv?.selectedUploadIds || [];
    if (ids.length === 1) {
      const originalName = state.uploads?.find(upload => upload.id === ids[0])?.originalName || "";
      const name = originalName.replace(/\.[^.]+$/, "").replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").trim();
      if (name) return `Export - ${name}.xlsx`;
    }
    if (ids.length > 1) return "Export - Multiple VRV Uploads.xlsx";
  }
  return tableDownloadFilenames[key] || `${key}.xlsx`;
}

function configureDxWorkflow(project = state, options = {}) {
  if (!project) return;
  project.workflowMode = "dx";
  project.layoutVersion = "dx-workflow-v1";
  project.nodes = (project.nodes || [])
    .filter(node => !dxRemovedNodeIds.has(node.id))
    .map(node => node.id === "vrv-schedule" ? { ...node, title: "DX Schedule", type: "vrvSchedule" } : node);
  if (!project.nodes.some(node => node.id === "vrv-schedule")) {
    project.nodes.push({ id: "vrv-schedule", type: "vrvSchedule", title: "DX Schedule", x: dxWorkflowPositions["vrv-schedule"][0], y: dxWorkflowPositions["vrv-schedule"][1], locked: false, width: 1180, height: 230, data: {}, autoFollowExport: true });
  }
  project.tables = project.tables || {};
  project.tables.thermal = project.tables.thermal || { columns: workflowThermalColumns(project), rows: [] };
  if (options.resetTables || !project.tables.thermal.rows?.length) {
    project.tables.thermal.columns = workflowThermalColumns(project);
    if (options.resetTables) project.tables.thermal.rows = [];
  }
  project.tables.vrvSchedule = project.tables.vrvSchedule || { columns: [...dxScheduleColumns], rows: [] };
  project.tables.vrvSchedule.columns = [...dxScheduleColumns];
  if (options.resetTables) project.tables.vrvSchedule.rows = [];
  const scheduleNode = project.nodes.find(node => node.id === "vrv-schedule");
  if (scheduleNode && scheduleNode.autoFollowExport === undefined && !scheduleNode.userMoved) {
    scheduleNode.autoFollowExport = true;
  }
}

async function saveProject(options = {}) {
  if (isDxWorkflow()) return dxSave({manual:!!options.manual});
  if (!state) return;
  const opts = options && typeof options === "object" ? options : {};
  if (!opts.auto) projectTouched = true;
  const projectId = state.id;
  const pending = workflowSaveChain.catch(() => {}).then(async () => {
    if (!state || state.id !== projectId || (!projectTouched && !opts.force && !opts.manual)) return;
    const workflowStarted = workflowAutosaveReady();
    if (!workflowStarted && !opts.allowHidden) {
      if (opts.manual) toast("Enter a Project Name, Client Name, or extract thermal data before saving.");
      return;
    }
    state.visible = workflowStarted;
    state.title = state.details.project || state.details.customer || "Untitled Project";
    const snapshot = structuredClone(state);
    projectTouched = false;
    let saved;
    workflowSaveInFlight += 1;
    try {
      saved = await api(`/api/projects/${projectId}`, { method: "PUT", body: JSON.stringify(snapshot) });
    } catch (error) {
      if (state?.id === projectId) projectTouched = true;
      throw error;
    } finally {
      workflowSaveInFlight -= 1;
    }
    if (state?.id !== projectId) return;
    if (!projectTouched) state = saved;
    else {
      state.updatedAt = saved.updatedAt;
      if (state.selectionNumber === snapshot.selectionNumber || !state.selectionNumber) state.selectionNumber = saved.selectionNumber;
    }
    projectPersisted = true;
    if (!projectTouched) workflowProjectCache.set(projectId,{project:structuredClone(state),loadedAt:Date.now()});
    else {
      workflowProjectCache.delete(projectId);
      debounceSaveProject();
    }
    if (workflowMode(state) === 'vrv' && !projectTouched) {
      vrvStatus = 'All changes saved';
      const status = canvas.querySelector('[data-vrv-status]');
      if (status) status.textContent = vrvStatus;
      const number = canvas.querySelector('[data-vrv-number]');
      if (number && document.activeElement !== number) number.value = state.selectionNumber || '';
    }
    if (state.visible && !new URLSearchParams(location.search).get("project")) {
      history.replaceState(null, "", `?project=${state.id}`);
    }
    if (opts.manual || opts.showToast) toast("Workflow saved");
  });
  workflowSaveChain = pending;
  return pending;
}

async function ensureProjectSaved(options = {}) {
  projectTouched = true;
  await saveProject({ force: true, allowHidden: !!options.hidden });
}

function scheduleProjectSave() {
  if (!workflowAutosaveReady()) return;
  projectTouched = true;
  debounceSaveProject();
}

function workflowAutosaveReady() {
  if (!state) return false;
  if (projectPersisted && state.visible !== false) return true;
  if (String(state.details?.project || '').trim() || String(state.details?.customer || '').trim()) return true;
  return !!state.vrv?.lastExtracted && (state.tables?.thermal?.rows || []).some(row =>
    Object.entries(row).some(([key,value]) => !key.startsWith('__') && String(value ?? '').trim())
  );
}

function renderPageSkeleton(rootId, title) {
  const root = document.getElementById(rootId);
  if (!root) return;
  root.innerHTML = `<div class="page-load-shell" aria-busy="true" aria-label="Loading ${escapeHtml(title)}"><div class="page-load-heading"><h2>${escapeHtml(title)}</h2><span class="page-load-shimmer page-load-action"></span></div><div class="page-load-toolbar"><span class="page-load-shimmer"></span><span class="page-load-shimmer"></span><span class="page-load-shimmer"></span></div><div class="page-load-table"><div class="page-load-table-head"></div>${Array.from({ length: 5 }, () => '<div class="page-load-table-row"></div>').join('')}</div></div>`;
}

function renderPageLoadError(rootId, title, error, retry) {
  const root = document.getElementById(rootId);
  if (!root) return;
  root.innerHTML = `<div class="page-load-shell"><div class="page-load-heading"><h2>${escapeHtml(title)}</h2></div><p role="alert">${escapeHtml(error?.message || 'Could not load this page.')}</p><button type="button" class="ghost-button">Retry</button></div>`;
  root.querySelector('button')?.addEventListener('click', retry);
}

async function showDocuments() {
  if (!canAccessModule("workflow")) return showPurchaseOrders("list");
  if (state?.id && projectTouched) workflowProjectCache.delete(state.id);
  else if (state?.id && projectPersisted) workflowProjectCache.set(state.id,{project:structuredClone(state),loadedAt:Date.now()});
  activeView = "documents";
  hideProjectManagementView();
  setCanvasActionsVisible(false);
  renderViewActions();
  $("#canvasView").classList.add("hidden");
  $("#documentsView").classList.remove("hidden");
  $("#inventoryView").classList.add("hidden");
  $("#purchaseOrdersView").classList.add("hidden");
  $("#areaCalculationView").classList.add("hidden");
  $("#salesDeskView").classList.add("hidden");
  $("#settingsView").classList.add("hidden");
  $("#documentsBtn").classList.add("active");
  $("#workflowCanvasBtn").classList.remove("active");
  $("#dxWorkflowBtn").classList.remove("active");
  $("#newProjectBtn").classList.add("active");
  $("#inventoryBtn").classList.remove("active");
  $("#purchaseOrdersBtn").classList.remove("active");
  $("#areaCalculationBtn").classList.remove("active");
  $("#salesDeskBtn").classList.remove("active");
  $("#settingsBtn").classList.remove("active");
  $("#projectSubnav").classList.remove("hidden");
  $("#inventorySubnav").classList.add("hidden");
  $("#salesDeskSubnav").classList.add("hidden");
  applySidebarSubnavVisibility();
  $("#pageTitle").textContent = "My WorkFlows";
  $("#projectMeta").textContent = "Search and reopen saved workflow canvases.";
  const workflowActions = $("#viewActions");
  workflowActions.innerHTML = '<input id="workflowSearchTop" type="search" aria-label="Search workflows" placeholder="Search workflows...">';
  workflowActions.classList.remove("hidden");
  workflowActions.querySelector("input").value = $("#searchInput").value;
  const searchWorkflows = debounce(() => loadProjectList().catch(error => toast(error.message || "Could not refresh workflows")), 150);
  workflowActions.querySelector("input").addEventListener("input", event => {
    $("#searchInput").value = event.target.value;
    renderWorkflowList(workflowListCache.get(event.target.value));
    searchWorkflows();
  });
  loadProjectList().catch(error => {
    if (activeView === 'documents' && !workflowListCache.has($("#searchInput").value || ""))
      renderPageLoadError('projectList', 'My WorkFlows', error, showDocuments);
    toast(error.message || 'Unable to load Workflows');
  });
}

async function showProjects(projectId = "", tab = "overview") {
  if (!canAccessModule("projects")) return showLockedModuleToast();
  $("#maintenanceView").classList.add("hidden");
  $(".app-shell").classList.remove("maintenance-mode");
  $("#maintenanceBtn").classList.remove("active");
  activeView = "projects";
  document.querySelector(".topbar")?.classList.add("projects-active");
  setCanvasActionsVisible(false);
  renderViewActions();
  $("#canvasView").classList.add("hidden");
  $("#documentsView").classList.add("hidden");
  $("#inventoryView").classList.add("hidden");
  $("#purchaseOrdersView").classList.add("hidden");
  $("#areaCalculationView").classList.add("hidden");
  $("#salesDeskView").classList.add("hidden");
  $("#settingsView").classList.add("hidden");
  $("#projectsView").classList.remove("hidden");
  $("#newProjectBtn").classList.remove("active");
  $("#workflowCanvasBtn").classList.remove("active");
  $("#dxWorkflowBtn").classList.remove("active");
  $("#documentsBtn").classList.remove("active");
  $("#projectsBtn").classList.add("active");
  $("#inventoryBtn").classList.remove("active");
  $("#purchaseOrdersBtn").classList.remove("active");
  $("#areaCalculationBtn").classList.remove("active");
  $("#salesDeskBtn").classList.remove("active");
  $("#settingsBtn").classList.remove("active");
  $("#projectSubnav").classList.add("hidden");
  $("#inventorySubnav").classList.add("hidden");
  $("#salesDeskSubnav").classList.add("hidden");
  $("#pageTitle").textContent = "Projects";
  $("#projectMeta").textContent = "Monitor project progress, pending works, payments and follow-ups.";
  applySidebarSubnavVisibility();
  if (window.projectManagement?.open) await window.projectManagement.open(projectId, tab, { user: currentUser, users: appSettings?.users || [] });
}

window.showProjects = showProjects;

async function showMaintenance(page = "dashboard", recordId = "", navigate = true) {
  if (!canAccessModule("maintenance")) return showLockedModuleToast();
  activeView = "maintenance";
  setCanvasActionsVisible(false);
  renderViewActions();
  document.querySelector(".topbar")?.classList.remove("projects-active");
  $(".app-shell").classList.add("maintenance-mode");
  ["canvasView", "documentsView", "inventoryView", "purchaseOrdersView", "areaCalculationView", "salesDeskView", "projectsView", "settingsView"]
    .forEach(id => $("#" + id)?.classList.add("hidden"));
  $("#maintenanceView").classList.remove("hidden");
  document.querySelectorAll(".sidebar .nav-button").forEach(button => button.classList.remove("active"));
  $("#maintenanceBtn").classList.add("active");
  applySidebarSubnavVisibility();
  document.querySelectorAll("[data-maintenance-view]").forEach(button => button.classList.toggle("active", button.dataset.maintenanceView === page));
  if (navigate) {
    const nextPath = `/maintenance/${page}${recordId ? `/${encodeURIComponent(recordId)}` : ""}`;
    if (location.pathname !== nextPath) history.pushState({}, "", nextPath);
  }
  await window.maintenanceModule?.open(page, recordId);
}

window.showMaintenance = showMaintenance;

function showAdministration(page = 'dashboard', navigate = true) {
  if(!canAccessModule('administration'))return;
  activeView='administration';hideProjectManagementView();setCanvasActionsVisible(false);
  ['canvasView','documentsView','inventoryView','purchaseOrdersView','areaCalculationView','salesDeskView','settingsView','chequeManagementView'].forEach(id=>$('#'+id)?.classList.add('hidden'));
  $('#administrationView').classList.remove('hidden');
  document.querySelectorAll('.sidebar .nav-button, .sidebar .subnav button').forEach(b=>b.classList.remove('active'));
  $('#administrationBtn').classList.add('active');
  applySidebarSubnavVisibility();
  document.querySelectorAll('[data-administration-view]').forEach(b=>b.classList.toggle('active',b.dataset.administrationView===page));
  renderViewActions();
  if(navigate)history.pushState({},'',`/administration/${page}`);
  window.administration.open(page, specialAccessLevel('administration') ? { ...currentUser, role: 'Admin' } : currentUser);
}
window.showAdministration=showAdministration;


function showCanvas(mode = "") {
  if (!canAccessModule("workflow")) return showPurchaseOrders("list");
  activeView = "canvas";
  hideProjectManagementView();
  setCanvasActionsVisible(true);
  renderViewActions();
  $("#documentsView").classList.add("hidden");
  $("#inventoryView").classList.add("hidden");
  $("#purchaseOrdersView").classList.add("hidden");
  $("#areaCalculationView").classList.add("hidden");
  $("#salesDeskView").classList.add("hidden");
  $("#settingsView").classList.add("hidden");
  $("#canvasView").classList.remove("hidden");
  $("#newProjectBtn").classList.add("active");
  setWorkflowSubnavActive(mode || workflowMode(state));
  $("#documentsBtn").classList.remove("active");
  $("#inventoryBtn").classList.remove("active");
  $("#purchaseOrdersBtn").classList.remove("active");
  $("#areaCalculationBtn").classList.remove("active");
  $("#salesDeskBtn").classList.remove("active");
  $("#settingsBtn").classList.remove("active");
  $("#projectSubnav").classList.remove("hidden");
  $("#inventorySubnav").classList.add("hidden");
  $("#salesDeskSubnav").classList.add("hidden");
  applySidebarSubnavVisibility();
}

function setWorkflowSubnavActive(mode = "") {
  const current = mode === "dx" ? "dx" : "vrv";
  $("#workflowCanvasBtn")?.classList.toggle("active", current === "vrv");
  $("#dxWorkflowBtn")?.classList.toggle("active", current === "dx");
}

async function showInventory(screen = "dashboard") {
  if(isPoOnlyUser()&&currentOolAccess()==='view') screen='ool';
  if (!canAccessModule("inventory")) return showPurchaseOrders("list");
  activeView = "inventory";
  hideProjectManagementView();
  setCanvasActionsVisible(false);
  inventoryScreen = screen;
  if (screen === "supplier") supplierVerificationDismissed = false;
  renderViewActions();
  $("#canvasView").classList.add("hidden");
  $("#documentsView").classList.add("hidden");
  $("#inventoryView").classList.remove("hidden");
  $("#purchaseOrdersView").classList.add("hidden");
  $("#areaCalculationView").classList.add("hidden");
  $("#salesDeskView").classList.add("hidden");
  $("#settingsView").classList.add("hidden");
  $("#newProjectBtn").classList.remove("active");
  $("#workflowCanvasBtn").classList.remove("active");
  $("#dxWorkflowBtn").classList.remove("active");
  $("#documentsBtn").classList.remove("active");
  $("#inventoryBtn").classList.add("active");
  $("#purchaseOrdersBtn").classList.remove("active");
  $("#areaCalculationBtn").classList.remove("active");
  $("#salesDeskBtn").classList.remove("active");
  $("#settingsBtn").classList.remove("active");
  $("#projectSubnav").classList.add("hidden");
  $("#inventorySubnav").classList.remove("hidden");
  $("#salesDeskSubnav").classList.add("hidden");
  applySidebarSubnavVisibility();
  document.querySelectorAll("[data-inventory-view]").forEach(button => {
    const activeScreen = screen === "supplierAll" ? "supplier" : screen;
    button.classList.toggle("active", button.dataset.inventoryView === activeScreen);
  });
  const topbar = inventoryTopbarConfig();
  if (topbar) {
    const titleHtml = topbar.title === "Supplier DN"
      ? `<span>Inventory</span><b>›</b><strong class="inventory-section-title">${escapeHtml(topbar.title)} <span class="po-upload-spinner supplier-dn-title-spinner ${supplierDnUploadLoading || supplierDnConfirmPending.size ? "" : "hidden"}" role="status" aria-label="Processing supplier DN"></span></strong>`
      : `<span>Inventory</span><b>&lt;</b><strong>${escapeHtml(topbar.title)}${topbar.title === "Delivery Note" ? ` ${deliveryDownloadIndicatorHtml()}` : ''}</strong>`;
    $("#pageTitle").innerHTML = titleHtml;
    $("#projectMeta").textContent = topbar.subtitle;
  } else {
    $("#pageTitle").textContent = "Inventory";
    $("#projectMeta").textContent = "Quantity-only AC unit stock tracking.";
  }
  // OOL has its own endpoint and cache; do not wait for the larger Inventory payload.
  if (screen === "ool") { renderInventory(); return; }
  if (!inventoryState) {
    renderInventoryLoading();
    document.querySelectorAll("#viewActions [data-inventory-top-action], #viewActions [data-inventory-top-search]").forEach(control => { control.disabled = true; });
    loadInventory()
      .then(() => { if (activeView === "inventory") renderInventory(); })
      .catch(error => {
        if (activeView === "inventory") renderInventoryLoadError();
        toast(error.message || "Unable to load Inventory");
      });
    return;
  }
  renderInventory();
  refreshInventoryInBackground();
}

async function showPurchaseOrders(screen = "form") {
  if (!canAccessModule("purchase")) return showLockedModuleToast();
  if(isStaffUser()&&screen==="suppliers"&&!specialAccessLevel('purchase'))return showLockedModuleToast();
  if(isStaffUser()&&screen==="form"&&!canEditSpecialSection('purchase')&&!canEditPurchaseSupplier())screen="list";
  activeView = "purchaseOrders";
  hideProjectManagementView();
  setCanvasActionsVisible(false);
  purchaseScreen = screen;
  renderViewActions();
  $("#canvasView").classList.add("hidden");
  $("#documentsView").classList.add("hidden");
  $("#inventoryView").classList.add("hidden");
  $("#purchaseOrdersView").classList.remove("hidden");
  $("#areaCalculationView").classList.add("hidden");
  $("#salesDeskView").classList.add("hidden");
  $("#settingsView").classList.add("hidden");
  $("#newProjectBtn").classList.remove("active");
  $("#workflowCanvasBtn").classList.remove("active");
  $("#dxWorkflowBtn").classList.remove("active");
  $("#documentsBtn").classList.remove("active");
  $("#inventoryBtn").classList.remove("active");
  $("#purchaseOrdersBtn").classList.add("active");
  $("#areaCalculationBtn").classList.remove("active");
  $("#salesDeskBtn").classList.remove("active");
  $("#settingsBtn").classList.remove("active");
  $("#projectSubnav").classList.add("hidden");
  $("#inventorySubnav").classList.add("hidden");
  $("#salesDeskSubnav").classList.add("hidden");
  applySidebarSubnavVisibility();
  $("#pageTitle").innerHTML = `Purchase Orders <span class="po-upload-spinner po-title-spinner ${purchaseUploadLoading ? "" : "hidden"}" aria-label="Uploading quotation"></span><span class="po-save-indicator hidden" role="status" aria-live="polite"><span class="po-upload-spinner" aria-hidden="true"></span><span data-po-save-status></span></span><span class="po-save-indicator po-download-indicator ${purchaseDownloadPending ? "" : "hidden"}" role="status" aria-live="polite"><span class="po-upload-spinner" aria-hidden="true"></span>Downloading…</span>`;
  refreshPurchaseSaveState();
  $("#projectMeta").textContent = "Upload a quotation to auto-fill the PO form, or create a purchase order manually.";
  const needsInitialPurchase = !purchaseState;
  if (!purchaseDraft) purchaseDraft = newPurchaseDraft();
  if (needsInitialPurchase) {
    renderPageSkeleton('purchaseOrdersRoot', screen === 'list' ? 'Purchase Orders' : 'Purchase Order');
    loadPurchaseOrders().then(() => {
      if (activeView === 'purchaseOrders' && purchaseScreen === screen) renderPurchaseOrders();
    }).catch(error => {
      if (activeView === 'purchaseOrders' && purchaseScreen === screen) renderPageLoadError('purchaseOrdersRoot', 'Purchase Orders', error, () => showPurchaseOrders(screen));
      toast(error.message || 'Unable to load Purchase Orders');
    });
  } else {
    renderPurchaseOrders();
    refreshPurchaseOrdersInBackground();
  }
  if (screen === 'form') loadPurchaseProjectNames().catch(error => console.warn(error));
}

async function showAreaCalculation(mode = "detail") {
  if (!canAccessModule("area")) return showLockedModuleToast();
  activeView = "areaCalculation";
  hideProjectManagementView();
  setCanvasActionsVisible(false);
  areaCalculationMode = mode;
  renderViewActions();
  $("#canvasView").classList.add("hidden");
  $("#documentsView").classList.add("hidden");
  $("#inventoryView").classList.add("hidden");
  $("#purchaseOrdersView").classList.add("hidden");
  $("#areaCalculationView").classList.remove("hidden");
  $("#salesDeskView").classList.add("hidden");
  $("#settingsView").classList.add("hidden");
  $("#newProjectBtn").classList.remove("active");
  $("#workflowCanvasBtn").classList.remove("active");
  $("#dxWorkflowBtn").classList.remove("active");
  $("#documentsBtn").classList.remove("active");
  $("#inventoryBtn").classList.remove("active");
  $("#purchaseOrdersBtn").classList.remove("active");
  $("#areaCalculationBtn").classList.add("active");
  $("#salesDeskBtn").classList.remove("active");
  $("#settingsBtn").classList.remove("active");
  $("#projectSubnav").classList.add("hidden");
  $("#inventorySubnav").classList.add("hidden");
  $("#salesDeskSubnav").classList.add("hidden");
  applySidebarSubnavVisibility();
  $("#pageTitle").innerHTML = `<span>Area Calculation</span><b>&lt;</b><strong>Duct Area Calculator <span class="po-upload-spinner area-title-spinner ${areaCalculationUploadLoading ? "" : "hidden"}" aria-label="Uploading drawing"></span></strong>`;
  $("#projectMeta").textContent = "Upload duct drawings and review editable fabrication area calculations.";
  const needsInitialArea = !areaCalculationState;
  if (needsInitialArea) {
    renderPageSkeleton('areaCalculationRoot', 'Area Calculation');
    loadAreaCalculations().then(() => {
      if (activeView !== 'areaCalculation' || areaCalculationMode !== mode) return;
      if (!areaCalculationActiveId && areaCalculationState?.calculations?.length) areaCalculationActiveId = areaCalculationState.calculations[0].id;
      renderAreaCalculation();
    }).catch(error => {
      if (activeView === 'areaCalculation' && areaCalculationMode === mode) renderPageLoadError('areaCalculationRoot', 'Area Calculation', error, () => showAreaCalculation(mode));
      toast(error.message || 'Unable to load Area Calculation');
    });
  } else {
    if (!areaCalculationActiveId && areaCalculationState?.calculations?.length) areaCalculationActiveId = areaCalculationState.calculations[0].id;
    renderAreaCalculation();
    refreshAreaCalculationsInBackground();
  }
}

function refreshAreaTitleSpinner() {
  const spinner = document.querySelector(".area-title-spinner");
  if (spinner) spinner.classList.toggle("hidden", !areaCalculationUploadLoading);
}

function refreshPurchaseTitleSpinner() {
  const spinner = document.querySelector(".po-title-spinner");
  if (spinner) spinner.classList.toggle("hidden", !purchaseUploadLoading);
}

function refreshPurchaseSaveState() {
  refreshPurchaseDownloadState();
  const indicator = document.querySelector(".po-save-indicator");
  if (indicator) {
    indicator.classList.toggle("hidden", !purchaseSaveMode);
    const label = indicator.querySelector("[data-po-save-status]");
    if (label) label.textContent = purchaseSaveMode === "create" ? "Creating Purchase Order..." : "Saving Draft...";
  }
  for (const [id, mode, idleLabel, busyLabel] of [
    ["poCreateBtn", "create", "Create Purchase Order", "Creating..."],
    ["poSaveDraftBtn", "draft", "Save Draft", "Saving..."]
  ]) {
    const button = document.getElementById(id);
    if (!button) continue;
    button.disabled = !!purchaseSaveMode;
    button.setAttribute("aria-busy", String(purchaseSaveMode === mode));
    const label = button.querySelector("[data-po-save-label]");
    if (label) label.textContent = purchaseSaveMode === mode ? busyLabel : idleLabel;
    button.querySelector(".po-button-spinner")?.classList.toggle("hidden", purchaseSaveMode !== mode);
  }
}

function refreshPurchaseDownloadState() {
  document.querySelector('.po-download-indicator')?.classList.toggle('hidden', !purchaseDownloadPending);
  document.querySelectorAll('#poDownloadBtn, [data-menu-action="download-po"]').forEach(button => {
    button.disabled = purchaseDownloadPending;
    button.setAttribute('aria-busy', String(purchaseDownloadPending));
    const label = button.querySelector('[data-po-download-label]');
    if (label) label.textContent = purchaseDownloadPending ? 'Downloading…' : 'Download PDF';
    else if (button.dataset.menuAction === 'download-po') button.textContent = purchaseDownloadPending ? 'Downloading…' : 'Download';
  });
}

function refreshSupplierDnTitleSpinner() {
  const spinner = document.querySelector(".supplier-dn-title-spinner");
  if (spinner) spinner.classList.toggle("hidden", !supplierDnUploadLoading && !supplierDnConfirmPending.size);
}

function workflowTitleHtml(title) {
  const busy = workflowUploadLoading || dxQuotationOpening || vrvQuotationOpening;
  return `${escapeHtml(title || "Workflow")} <span class="po-upload-spinner workflow-title-spinner ${busy ? "" : "hidden"}" role="status" aria-label="${workflowUploadLoading ? "Uploading workflow file" : "Processing quotation"}"></span>`;
}

function setWorkflowTitle(title) {
  $("#pageTitle").innerHTML = workflowTitleHtml(title);
}

function refreshWorkflowTitleSpinner() {
  const spinner = document.querySelector(".workflow-title-spinner");
  if (spinner) {
    spinner.classList.toggle("hidden", !workflowUploadLoading && !dxQuotationOpening && !vrvQuotationOpening);
    spinner.setAttribute("aria-label", workflowUploadLoading ? "Uploading workflow file" : "Processing quotation");
  }
}

function showWorkflowQuotationFeedback(button, label) {
  if (!button) return;
  const spinner = document.createElement("span");
  spinner.className = "workflow-quotation-spinner";
  spinner.setAttribute("aria-hidden", "true");
  button.replaceChildren(spinner, document.createTextNode(label));
  button.dataset.quotationProcessing = "";
  button.setAttribute("aria-busy", "true");
  button.closest(".dx-footer")?.querySelectorAll("button").forEach(action => { action.disabled = true; });
  refreshWorkflowTitleSpinner();
}

function waitForWorkflowFeedbackPaint() {
  return new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
}

async function showSalesDesk(screen = "dashboard") {
  if (!canAccessModule("sales")) return showPurchaseOrders("list");
  if (screen === "costing" && costingMode === "prices" && !costingPriceListAvailable()) costingMode = "all";
  activeView = "salesDesk";
  hideProjectManagementView();
  setCanvasActionsVisible(false);
  salesDeskScreen = screen;
  renderViewActions();
  $("#canvasView").classList.add("hidden");
  $("#documentsView").classList.add("hidden");
  $("#inventoryView").classList.add("hidden");
  $("#purchaseOrdersView").classList.add("hidden");
  $("#areaCalculationView").classList.add("hidden");
  $("#salesDeskView").classList.remove("hidden");
  $("#settingsView").classList.add("hidden");
  $("#newProjectBtn").classList.remove("active");
  $("#workflowCanvasBtn").classList.remove("active");
  $("#dxWorkflowBtn").classList.remove("active");
  $("#documentsBtn").classList.remove("active");
  $("#inventoryBtn").classList.remove("active");
  $("#purchaseOrdersBtn").classList.remove("active");
  $("#areaCalculationBtn").classList.remove("active");
  $("#salesDeskBtn").classList.add("active");
  $("#settingsBtn").classList.remove("active");
  $("#projectSubnav").classList.add("hidden");
  $("#inventorySubnav").classList.add("hidden");
  $("#salesDeskSubnav").classList.remove("hidden");
  applySidebarSubnavVisibility();
  document.querySelectorAll("[data-sales-view]").forEach(button => {
    button.classList.toggle("active", button.dataset.salesView === screen);
  });
  syncSalesDeskTopbar();
  if (screen === "costing" && !costingState) {
    renderCostingLoading();
    document.querySelectorAll("#viewActions [data-costing-action]").forEach(button => { button.disabled = true; });
    loadCosting()
      .then(() => { if (activeView === "salesDesk" && salesDeskScreen === "costing") renderSalesDesk(); })
      .catch(error => {
        if (activeView === "salesDesk" && salesDeskScreen === "costing") renderSalesDeskLoadError("Costing data could not be loaded.", "costing");
        toast(error.message || "Unable to load Costing Sheet");
      });
    return;
  }
  if (screen !== "costing" && !salesCrmState) {
    renderSalesCrmLoading();
    loadSalesCrm()
      .then(() => { if (activeView === "salesDesk" && salesDeskScreen === screen) renderSalesDesk(); })
      .catch(error => {
        if (activeView === "salesDesk" && salesDeskScreen === screen) renderSalesDeskLoadError("Sales Desk data could not be loaded.", "sales");
        toast(error.message || "Unable to load Sales Desk");
      });
    return;
  }
  if (screen === "quotation" && salesQuotationMode === "create" && !inventoryState) {
    loadInventory().then(() => activeView === "salesDesk" && renderSalesDesk()).catch(() => {});
  }
  renderSalesDesk();
  refreshSalesCrmInBackground();
}

async function showSettings() {
  if (!canAccessModule("settings")) return showPurchaseOrders("list");
  activeView = "settings";
  hideProjectManagementView();
  setCanvasActionsVisible(false);
  renderViewActions();
  $("#canvasView").classList.add("hidden");
  $("#documentsView").classList.add("hidden");
  $("#inventoryView").classList.add("hidden");
  $("#purchaseOrdersView").classList.add("hidden");
  $("#areaCalculationView").classList.add("hidden");
  $("#salesDeskView").classList.add("hidden");
  $("#settingsView").classList.remove("hidden");
  $("#newProjectBtn").classList.remove("active");
  $("#workflowCanvasBtn").classList.remove("active");
  $("#dxWorkflowBtn").classList.remove("active");
  $("#documentsBtn").classList.remove("active");
  $("#inventoryBtn").classList.remove("active");
  $("#purchaseOrdersBtn").classList.remove("active");
  $("#areaCalculationBtn").classList.remove("active");
  $("#salesDeskBtn").classList.remove("active");
  $("#settingsBtn").classList.add("active");
  $("#projectSubnav").classList.add("hidden");
  $("#inventorySubnav").classList.add("hidden");
  $("#salesDeskSubnav").classList.add("hidden");
  applySidebarSubnavVisibility();
  $("#pageTitle").textContent = "Settings";
  $("#projectMeta").textContent = "Admin settings, company details, attachments, and login access.";
  if (settingsDraft) {
    renderSettings();
    return;
  }
  renderPageSkeleton('settingsRoot', 'Settings');
  Promise.all([loadSettings(), loadCosting().catch(error => { console.warn(error); return null; })])
    .then(() => { if (activeView === 'settings') renderSettings(); })
    .catch(error => {
      if (activeView === 'settings') renderPageLoadError('settingsRoot', 'Settings', error, showSettings);
      toast(error.message || 'Unable to load Settings');
    });
}

function showChequeManagement() {
  activeView = 'cheques';
  hideProjectManagementView();
  setCanvasActionsVisible(false);
  for (const id of ['canvasView', 'documentsView', 'inventoryView', 'purchaseOrdersView', 'areaCalculationView', 'salesDeskView', 'settingsView']) document.getElementById(id)?.classList.add('hidden');
  $('#chequeManagementView').classList.remove('hidden');
  document.querySelectorAll('.sidebar .nav-button, .sidebar .subnav button').forEach(button => button.classList.remove('active'));
  $('#chequeManagementBtn').classList.add('active');
  $('#pageTitle').innerHTML = '<span class="chq-title-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M6 10h12M7 15h5m4 0h2"/></svg></span>Cheque Tracker';
  $('#projectMeta').textContent = 'Track incoming and issued cheques across all companies.';
  renderViewActions();
  window.chequeManagement?.open(currentUser);
}

async function loadSettings() {
  const response = await api("/api/settings");
  currentUser = response.user;
  appSettings = response.settings;
  settingsDraft = structuredClone(appSettings);
  applyAppSettings();
}

function renderSettings() {
  const root = $("#settingsRoot");
  if (!canAccessModule('settings')) {
    root.innerHTML = `<div class="inventory-card"><h2>Settings</h2><p class="inventory-muted">Only Admin users can edit company settings and login access.</p></div>`;
    return;
  }
  settingsDraft = settingsDraft || structuredClone(appSettings);
  root.innerHTML = `
    <div class="settings-page">
      ${specialAccessLevel('settings') === 'view' ? '<p class="settings-access-notice">View access · Changes require Edit access.</p>' : ''}
      <div class="settings-grid">
        ${settingsCompanyCard("company", "Company Details")}
        ${settingsAttachmentsCard()}
      </div>
      ${isCurrentAdmin() ? settingsUsersCard() : ''}
      ${isCurrentAdmin() ? '<section class="inventory-card settings-card staff-po-settings" id="staffPOAccessSettings"></section><section class="inventory-card settings-card settings-ool" id="oolListSettings"></section>' : ''}
      ${isCurrentAdmin() ? window.chequeManagement?.settingsCard?.() || '' : ''}
      ${isCurrentAdmin() ? settingsCostingCard() + settingsSalesTargetsCard() : ''}
    </div>
  `;
  if (specialAccessLevel('settings') === 'view') {
    root.querySelectorAll('input, textarea, select, button').forEach(control => {
      control.disabled = true;
      control.setAttribute('aria-disabled', 'true');
    });
  }
  if (isCurrentAdmin()) {
    window.chequeManagement?.loadSettings?.();
    window.staffPOSettings?.mount(root.querySelector("#staffPOAccessSettings"));
    window.oolSettings?.mount(root.querySelector("#oolListSettings"));
  }
}

function settingsCostingCard() {
  const settings = costingState?.settings || { priceListLocked: false };
  return `<section class="inventory-card settings-card settings-costing-card">
    <div class="inventory-topbar"><div><h2>Costing Sheet Management</h2><p class="inventory-muted">Manage Price List editing access.</p></div></div>
    <div class="settings-costing-controls">
      <label class="settings-costing-lock"><input type="checkbox" data-costing-lock ${settings.priceListLocked ? "checked" : ""}><span>Lock Price List</span></label>
    </div>
  </section>`;
}

function settingsSalesTargetsCard() {
  const users = (settingsDraft?.users || []).filter(user => user.active !== false && ["ADMIN", "STAFF"].includes(norm(user.role)));
  const month = new Date().toISOString().slice(0, 7);
  return `<section class="inventory-card settings-card sales-target-settings">
    <div class="inventory-topbar"><div><h2>Sales Targets</h2><p class="inventory-muted">Monthly targets take effect from the selected month. Earlier months keep their existing target.</p></div></div>
    <div class="sales-target-controls"><label>Sales Person<select id="salesTargetPerson">${users.map(user => `<option value="${escapeHtml(user.id)}">${escapeHtml(user.name || user.email)}</option>`).join("")}</select></label><label>Effective Month<input id="salesTargetMonth" type="month" min="${month}" value="${month}"></label><label>Monthly Target (AED)<input id="salesTargetAmount" type="number" min="0" step="0.01" value="300000"></label><button class="primary-button" type="button" data-save-sales-target>Save Target</button></div>
    <p class="inventory-muted" id="salesTargetCurrent">Default: AED 300,000 per person per month.</p>
  </section>`;
}

async function saveSalesTarget() {
  const userId = $("#salesTargetPerson")?.value;
  const effectiveMonth = $("#salesTargetMonth")?.value;
  const amount = Number($("#salesTargetAmount")?.value);
  try {
    const result = await api("/api/settings/sales-targets", { method: "PUT", body: JSON.stringify({ userId, effectiveMonth, amount }) });
    appSettings.salesTargets = result.salesTargets;
    settingsDraft.salesTargets = result.salesTargets;
    if (salesCrmState) salesCrmState.settings.salesTargets = result.salesTargets;
    toast("Sales target saved");
  } catch (error) { toast(error.message || "Unable to save sales target"); }
}

function isCurrentAdmin() {
  return String(currentUser?.role || "").toLowerCase() === "admin";
}

function settingsCompanyCard(companyKey, title) {
  const company = settingsDraft?.[companyKey] || {};
  return `
    <section class="inventory-card settings-card">
      <div class="inventory-topbar">
        <div><h2>${escapeHtml(title)}</h2><p class="inventory-muted">Used for app branding and company documents.</p></div>
        <button class="primary-button" data-save-company="${companyKey}">Save</button>
      </div>
      <div class="settings-logo-row">
        <div class="settings-logo-preview">${company.logoUploadId ? `<img src="/api/settings/uploads/${encodeURIComponent(company.logoUploadId)}" alt="">` : initialsText(company.name || "CZ").slice(0, 2)}</div>
        <label class="ghost-button settings-upload-button">Upload Logo<input type="file" data-settings-upload-logo="${companyKey}" accept=".png,.jpg,.jpeg,.svg"></label>
      </div>
      <div class="form-grid">
        <label>Company Name<input data-company-key="${companyKey}" data-company-field="name" value="${escapeHtml(company.name || "")}"></label>
        <label>TRN<input data-company-key="${companyKey}" data-company-field="trn" value="${escapeHtml(company.trn || "")}"></label>
        <label>Phone<input data-company-key="${companyKey}" data-company-field="phone" value="${escapeHtml(company.phone || "")}"></label>
        <label>Email<input data-company-key="${companyKey}" data-company-field="email" value="${escapeHtml(company.email || "")}"></label>
        <label>Website<input data-company-key="${companyKey}" data-company-field="website" value="${escapeHtml(company.website || "")}"></label>
        <label class="span-two">Address<textarea data-company-key="${companyKey}" data-company-field="address">${escapeHtml(company.address || "")}</textarea></label>
      </div>
    </section>
  `;
}

function settingsAttachmentsCard() {
  const attachments = settingsDraft?.attachments || [];
  return `
    <section class="inventory-card settings-card">
      <div class="inventory-topbar">
        <div><h2>Attachments</h2><p class="inventory-muted">Upload templates, certificates, letterheads, and company files.</p></div>
        <label class="primary-button settings-upload-button">Attach File<input type="file" data-settings-upload-file></label>
      </div>
      <table class="inventory-table settings-attachments-table">
        <thead><tr><th>File</th><th>Type</th><th>Size</th><th>Uploaded</th><th>Action</th></tr></thead>
        <tbody>${attachments.map(file => `
          <tr>
            <td><strong>${escapeHtml(file.originalName)}</strong></td>
            <td>${escapeHtml(file.category || "Attachment")}</td>
            <td>${prettyBytes(file.size || 0)}</td>
            <td>${file.createdAt ? new Date(file.createdAt).toLocaleDateString("en-GB") : ""}</td>
            <td>${rowMenu([
              { label: "Preview", action: "settings-preview-file", id: file.id },
              { label: "Delete", action: "settings-delete-file", id: file.id, danger: true }
            ])}</td>
          </tr>`).join("") || `<tr><td colspan="5">No files attached.</td></tr>`}</tbody>
      </table>
    </section>
  `;
}

function settingsUsersCard() {
  const users = settingsDraft?.users || [];
  return `
    <section class="inventory-card settings-card settings-users-card">
      <div class="inventory-topbar">
        <div><h2>Login Access</h2><p class="inventory-muted">Only active users can login with their email and password.</p></div>
        <div class="settings-user-actions">
          <button class="ghost-button" data-save-settings-users>Save</button>
          <button class="primary-button" data-add-settings-user>Add User</button>
        </div>
      </div>
      <table class="inventory-table settings-users-table">
        <colgroup><col class="settings-user-name"><col class="settings-user-role"><col class="settings-user-email"><col class="settings-user-contact"><col class="settings-user-position"><col class="settings-user-status"><col class="settings-user-action"></colgroup>
        <thead><tr><th>Name</th><th>Role</th><th>Email</th><th>Contact</th><th>Position</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>${users.map(user => `
          <tr>
            <td><input data-settings-user="${escapeHtml(user.id)}" data-user-field="name" value="${escapeHtml(user.name || "")}"></td>
            <td><select data-settings-user="${escapeHtml(user.id)}" data-user-field="role">${loginRoles.map(role => `<option ${user.role === role ? "selected" : ""}>${role}</option>`).join("")}</select></td>
            <td><input data-settings-user="${escapeHtml(user.id)}" data-user-field="email" type="email" value="${escapeHtml(user.email || "")}"></td>
            <td><input data-settings-user="${escapeHtml(user.id)}" data-user-field="contact" type="tel" value="${escapeHtml(user.contact || "")}" placeholder="Mobile number"></td>
            <td><input data-settings-user="${escapeHtml(user.id)}" data-user-field="position" value="${escapeHtml(user.position || "")}" placeholder="Company position"></td>
            <td><select data-settings-user="${escapeHtml(user.id)}" data-user-field="active"><option value="true" ${user.active !== false ? "selected" : ""}>Active</option><option value="false" ${user.active === false ? "selected" : ""}>Disabled</option></select></td>
            <td>${rowMenu([
              ...(!isCurrentAdmin() || user.role === 'Admin' ? [] : [{ label: "Special Access", action: "settings-special-access", id: user.id }]),
              { label: "Set Password", action: "settings-password-user", id: user.id },
              { label: "Save", action: "settings-save-user", id: user.id },
              { label: "Delete", action: "settings-delete-user", id: user.id, danger: true }
            ])}</td>
          </tr>`).join("")}</tbody>
      </table>
      <div class="settings-new-user hidden" id="settingsNewUser">
        <h3>New User</h3>
        <div class="form-grid">
          <label>Name<input id="settingsNewUserName"></label>
          <label>Role<select id="settingsNewUserRole">${loginRoles.map(role => `<option ${role === "Staff" ? "selected" : ""}>${role}</option>`).join("")}</select></label>
          <label>Email<input id="settingsNewUserEmail" type="email"></label>
          <label>Contact<input id="settingsNewUserContact" type="tel" placeholder="Mobile number"></label>
          <label>Position<input id="settingsNewUserPosition" placeholder="Company position"></label>
          <label>Password<input id="settingsNewUserPassword" type="password"></label>
        </div>
        <div class="inventory-actions"><button class="ghost-button" data-cancel-settings-user>Cancel</button><button class="primary-button" data-save-new-settings-user>Save User</button></div>
      </div>
      <dialog class="settings-special-dialog" id="settingsSpecialAccessDialog" aria-labelledby="settingsSpecialAccessTitle">
        <div class="settings-special-head"><div><h3 id="settingsSpecialAccessTitle">Special Access</h3><p data-special-user></p></div><button type="button" data-special-close aria-label="Close Special Access">×</button></div>
        <p class="settings-special-hint">Choose main sidebar sections. View is read only; Edit gives admin level access within that section. Login and Special Access management stays with Admin.</p>
        <div class="settings-special-list">${specialAccessSections.map(([section, label]) => `<label><span>${escapeHtml(label)}</span><select data-special-section="${section}" aria-label="${escapeHtml(label)} access"><option value="">No special access</option><option value="view">View</option><option value="edit">Edit</option></select></label>`).join('')}</div>
        <div class="settings-special-actions"><button type="button" class="ghost-button" data-special-close>Cancel</button><button type="button" class="primary-button" data-special-save>Save Access</button></div>
      </dialog>
    </section>
  `;
}

async function handleSettingsClick(event) {
  const target = event.target.closest("button");
  if (!target || !$("#settingsRoot").contains(target)) return;
  if (target.dataset.specialClose !== undefined) return $("#settingsSpecialAccessDialog")?.close();
  if (target.dataset.specialSave !== undefined) return saveSpecialAccess(target);
  if (target.dataset.chequeSettingsSave !== undefined) return window.chequeManagement?.saveSettings();
  if (target.dataset.rowMenu !== undefined) {
    const menu = target.closest(".row-menu").querySelector(".row-menu-list");
    document.querySelectorAll(".row-menu-list").forEach(list => {
      if (list !== menu) list.classList.add("hidden");
    });
    menu.classList.toggle("hidden");
    return;
  }
  if (target.dataset.saveCompany) return saveSettingsCompany(target.dataset.saveCompany);
  if (target.dataset.saveSalesTarget !== undefined) return saveSalesTarget();
  if (target.dataset.saveSettingsUsers !== undefined) return saveSettingsUsers(target);
  if (target.dataset.addSettingsUser !== undefined) {
    $("#settingsNewUser")?.classList.remove("hidden");
    $("#settingsNewUserName")?.focus();
    return;
  }
  if (target.dataset.cancelSettingsUser !== undefined) {
    $("#settingsNewUser")?.classList.add("hidden");
    return;
  }
  if (target.dataset.saveNewSettingsUser !== undefined) return saveNewSettingsUser();
  if (target.dataset.menuAction) {
    document.querySelectorAll(".row-menu-list").forEach(list => list.classList.add("hidden"));
    if (target.dataset.menuAction === "settings-preview-file") return window.open(`/api/settings/uploads/${encodeURIComponent(target.dataset.menuId)}`, "_blank");
    if (target.dataset.menuAction === "settings-delete-file") return deleteSettingsUpload(target.dataset.menuId);
    if (target.dataset.menuAction === "settings-save-user") return saveSettingsUser(target.dataset.menuId);
    if (target.dataset.menuAction === "settings-special-access") return openSpecialAccess(target.dataset.menuId);
    if (target.dataset.menuAction === "settings-password-user") return setSettingsUserPassword(target.dataset.menuId);
    if (target.dataset.menuAction === "settings-delete-user") return deleteSettingsUser(target.dataset.menuId);
  }
}

function openSpecialAccess(userId) {
  if (!isCurrentAdmin()) return;
  const user = settingsDraft?.users?.find(entry => entry.id === userId);
  const dialog = $("#settingsSpecialAccessDialog");
  if (!user || !dialog) return;
  dialog.dataset.userId = userId;
  dialog.querySelector('[data-special-user]').textContent = `${user.name || user.email} · ${user.role}`;
  dialog.querySelectorAll('[data-special-section]').forEach(select => {
    select.value = user.specialAccess?.[select.dataset.specialSection] || '';
  });
  dialog.showModal();
}

async function saveSpecialAccess(button) {
  if (!isCurrentAdmin()) return;
  const dialog = $("#settingsSpecialAccessDialog");
  const userId = dialog?.dataset.userId;
  if (!userId || button.disabled) return;
  const specialAccess = Object.fromEntries([...dialog.querySelectorAll('[data-special-section]')]
    .filter(select => select.value).map(select => [select.dataset.specialSection, select.value]));
  button.disabled = true;
  try {
    const result = await api(`/api/settings/users/${encodeURIComponent(userId)}/special-access`, {
      method: 'PUT', body: JSON.stringify({ specialAccess })
    });
    dialog.close();
    appSettings = result.settings;
    settingsDraft = structuredClone(appSettings);
    renderSettings();
    toast('Special Access saved');
  } catch (error) { toast(error.message || 'Could not save Special Access'); }
  finally { button.disabled = false; }
}

function handleSettingsInput(event) {
  const companyKey = event.target.dataset.companyKey;
  const companyField = event.target.dataset.companyField;
  if (companyKey && companyField) {
    settingsDraft[companyKey] = settingsDraft[companyKey] || {};
    settingsDraft[companyKey][companyField] = event.target.value;
    return;
  }
  const userId = event.target.dataset.settingsUser;
  const userField = event.target.dataset.userField;
  if (userId && userField) {
    const user = settingsDraft.users.find(item => item.id === userId);
    if (!user) return;
    user[userField] = userField === "active" ? event.target.value === "true" : event.target.value;
  }
}

function handleSettingsChange(event) {
  handleSettingsInput(event);
  if (["salesTargetPerson", "salesTargetMonth"].includes(event.target.id)) {
    const changes = (settingsDraft?.salesTargets || []).filter(entry => entry.userId === $("#salesTargetPerson")?.value && entry.effectiveMonth <= $("#salesTargetMonth")?.value).sort((a, b) => b.effectiveMonth.localeCompare(a.effectiveMonth));
    $("#salesTargetAmount").value = changes.length ? changes[0].amount : 300000;
    $("#salesTargetCurrent").textContent = changes.length ? `Current target: ${salesMoney(changes[0].amount)} from ${changes[0].effectiveMonth}.` : "Default: AED 300,000 per person per month.";
    return;
  }
  if (event.target.dataset.costingLock !== undefined) return saveCostingSettings(event.target.checked);
  if (event.target.dataset.settingsUploadLogo) uploadSettingsFile(event.target.files?.[0], "Logo", event.target.dataset.settingsUploadLogo);
  if (event.target.dataset.settingsUploadFile !== undefined) uploadSettingsFile(event.target.files?.[0], "Attachment", "");
}

async function saveCostingSettings(locked = false) {
  try {
    costingState = await api("/api/costing/settings", { method: "PUT", body: JSON.stringify({ priceListLocked: locked }) });
    costingLoadedAt = Date.now();
    renderSettings();
    toast(locked ? "Price List locked" : "Costing settings saved");
  } catch (error) {
    renderSettings();
    toast(error.message || "Could not save Costing settings");
  }
}

async function saveSettingsCompany(companyKey) {
  const company = settingsDraft?.[companyKey] || {};
  const response = await api("/api/settings/company", {
    method: "PUT",
    body: JSON.stringify({ companyKey, ...company })
  });
  appSettings = response.settings;
  settingsDraft = structuredClone(appSettings);
  applyAppSettings();
  renderSettings();
  toast("Company settings saved");
}

async function uploadSettingsFile(file, category, companyKey) {
  if (!file) return;
  const form = new FormData();
  form.append("file", file);
  form.append("category", category);
  if (companyKey) form.append("companyKey", companyKey);
  const response = await api("/api/settings/uploads", { method: "POST", body: form });
  appSettings = response.settings;
  settingsDraft = structuredClone(appSettings);
  applyAppSettings();
  renderSettings();
  toast(category === "Logo" ? "Logo uploaded" : "File attached");
}

async function saveSettingsUser(userId, password = "") {
  const user = settingsDraft.users.find(item => item.id === userId);
  if (!user) return;
  const payload = { ...user };
  if (password) payload.password = password;
  const response = await api("/api/settings/users", { method: "POST", body: JSON.stringify(payload) });
  appSettings = response.settings;
  settingsDraft = structuredClone(appSettings);
  renderSettings();
  toast("User saved");
}

async function saveSettingsUsers(button) {
  const changedUsers = settingsDraft.users.filter(user => {
    const saved = appSettings.users.find(item => item.id === user.id);
    return saved && ["name", "role", "email", "contact", "position", "active"].some(field => (user[field] ?? "") !== (saved[field] ?? ""));
  });
  if (!changedUsers.length) return toast("No changes to save");
  button.disabled = true;
  try {
    const response = await api("/api/settings/users/batch", {
      method: "PUT",
      body: JSON.stringify({ users: changedUsers })
    });
    appSettings = response.settings;
    settingsDraft = structuredClone(appSettings);
    currentUser = response.user;
    renderSettings();
    toast("Login access saved");
  } catch (error) {
    alert(error.message || "Could not save login access");
  } finally {
    button.disabled = false;
  }
}

async function saveNewSettingsUser() {
  const payload = {
    name: $("#settingsNewUserName").value.trim(),
    role: $("#settingsNewUserRole").value,
    email: $("#settingsNewUserEmail").value.trim(),
    contact: $("#settingsNewUserContact").value.trim(),
    position: $("#settingsNewUserPosition").value.trim(),
    password: $("#settingsNewUserPassword").value
  };
  if (!payload.name || !payload.email || !payload.password) return alert("Name, email, and password are required.");
  const response = await api("/api/settings/users", { method: "POST", body: JSON.stringify(payload) });
  appSettings = response.settings;
  settingsDraft = structuredClone(appSettings);
  renderSettings();
  toast("User added");
}

async function setSettingsUserPassword(userId) {
  const password = prompt("Enter new password for this user:");
  if (!password) return;
  await saveSettingsUser(userId, password);
}

async function deleteSettingsUser(userId) {
  if (!confirm("Delete this login access?")) return;
  const response = await api(`/api/settings/users/${encodeURIComponent(userId)}`, { method: "DELETE" });
  appSettings = response.settings;
  settingsDraft = structuredClone(appSettings);
  renderSettings();
  toast("User deleted");
}

async function deleteSettingsUpload(uploadId) {
  if (!confirm("Delete this attachment?")) return;
  const response = await api(`/api/settings/uploads/${encodeURIComponent(uploadId)}`, { method: "DELETE" });
  appSettings = response.settings;
  settingsDraft = structuredClone(appSettings);
  applyAppSettings();
  renderSettings();
  toast("Attachment deleted");
}

async function loadSalesCrm(options = {}) {
  const force = !!options.force;
  if (!force && salesCrmState && Date.now() - salesCrmLoadedAt < viewDataRefreshMs) return salesCrmState;
  if (salesCrmLoadPromise) return salesCrmLoadPromise;
  salesCrmLoadPromise = api("/api/sales-crm")
    .then(state => {
      if (options.canApply && !options.canApply()) return salesCrmState;
      salesCrmState = state;
      salesCrmLoadedAt = Date.now();
      return state;
    })
    .finally(() => {
      salesCrmLoadPromise = null;
    });
  return salesCrmLoadPromise;
}

function salesHasActiveEditor() {
  return !!(document.querySelector(".sales-drawer-backdrop, #salesDeskRoot .modal-backdrop") ||
    document.activeElement?.closest?.("#salesDeskView input, #salesDeskView textarea, #salesDeskView select, #salesDeskView [contenteditable]"));
}

function refreshSalesCrmInBackground(force = false) {
  if (!salesCrmState || !force && Date.now() - salesCrmLoadedAt < viewDataRefreshMs || salesHasActiveEditor() || !window.appLiveRefreshIdle?.()) return;
  const previous = salesCrmState;
  loadSalesCrm({ force: true, canApply: () => !salesHasActiveEditor() && window.appLiveRefreshIdle?.() })
    .then(() => {
      if (activeView === "salesDesk" && salesDeskScreen !== "costing" && !(salesDeskScreen === "quotation" && salesQuotationMode === "create") && !salesHasActiveEditor() && window.appLiveRefreshIdle?.() &&
        JSON.stringify(previous) !== JSON.stringify(salesCrmState)) window.appRenderLiveUpdate($("#salesDeskRoot"), renderSalesDesk);
    })
    .catch(error => console.warn(error));
}

function salesData() {
  if (salesCrmState) return salesCrmState;
  return isStaffUser() && !specialAccessLevel('sales') ? { ...salesCrmData, leads: [], quotations: [] } : salesCrmData;
}

function nextSalesEnquiryNoDefault() {
  return salesData().settings?.nextEnquiryNo || `EN${String(new Date().getFullYear()).slice(-2)}-1001`;
}

function salesDeskTopbarConfig() {
  if (activeView !== "salesDesk") return null;
  const costingDisplayMode = costingMode === "prices" && !costingPriceListAvailable() ? "all" : costingMode;
  if (salesDeskScreen === "quotation" && salesQuotationMode === "create") {
    const canDownloadPdf = !!salesQuotationDraft?.id && String(salesQuotationDraft.status || "").toLowerCase() !== "draft";
    return {
      title: "Create New Quotation",
      subtitle: "Prepare a quotation inside Sales Desk.",
      search: "",
      actions: `<button class="sales-secondary" data-sales-action="quotation-list">Quotation List</button><div class="row-menu quote-pdf-menu"><button class="sales-secondary quote-download-pdf" data-row-menu aria-label="Download quotation PDF" aria-haspopup="menu" ${canDownloadPdf ? "" : "disabled title=\"Create the quotation to download its PDF\""}><img src="/assets/maintenance-icons/download.svg" alt="">Download PDF<img src="/assets/maintenance-icons/chevron-down.svg" alt=""></button><div class="row-menu-list hidden" role="menu"><button data-sales-action="download-created-quote-pdf" data-pdf-variant="bulk" role="menuitem"><strong>Bulk Pricing Quotation</strong><small>Default · without unit price</small></button><button data-sales-action="download-created-quote-pdf" data-pdf-variant="breakup" role="menuitem"><strong>Breakup Quotation</strong><small>With unit price</small></button></div></div><button class="sales-primary" data-sales-action="save-quote">Save Draft</button><button class="sales-primary quote-create-button" data-sales-action="send-quote">Create Quotation</button>`
    };
  }
  const configs = {
    dashboard: {
      title: "Dashboard",
      subtitle: "Overview of leads, quotations, orders, inventory and sales activity.",
      search: "",
      actions: ""
    },
    orderSummary: {
      title: "Order Book Summary",
      subtitle: "Sales performance and collections from the Order Book.",
      search: "",
      actions: `<button class="sales-secondary" data-sales-action="summary-back">Back to Dashboard</button><button class="sales-secondary" data-order-summary-export>Export Excel</button>`
    },
    leads: {
      title: "Leads & Enquiry Pipeline",
      subtitle: "Track HVAC enquiries, quotations, follow-ups and project opportunities.",
      search: "Search by customer, project, enquiry no...",
      actions: `<button class="sales-secondary" data-sales-lead-filter-toggle>Filters</button><button class="sales-primary" data-sales-action="new-lead">+ New Enquiry</button>`
    },
    customers: {
      title: "Customers",
      subtitle: "Customer and company records for the Sales Desk.",
      search: "Search CRM...",
      actions: `<button class="sales-secondary" data-sales-export="customers">Export CSV</button><button class="sales-primary" data-sales-action="add-customer">Add Customer</button>`
    },
    costing: {
      title: costingDisplayMode === "prices" ? "Price List" : costingDisplayMode === "all" ? "All Costing Sheets" : "Costing Sheet",
      subtitle: costingDisplayMode === "prices" ? "Manage model master prices, multipliers, and final unit pricing for costing." : costingDisplayMode === "all" ? "Open and continue saved model-wise costing sheets." : "Model-wise costing with auto pricing, margin, and quotation values.",
      search: "",
      actions: costingDisplayMode === "prices"
        ? `${costingState?.settings?.priceListLocked ? `<span class="costing-price-locked">Price List Locked</span>` : ""}<button class="sales-secondary" data-costing-action="back-to-costing"><img src="/assets/maintenance-icons/arrow-left.svg" alt="">Back to Costing</button><div class="row-menu costing-top-menu"><button class="sales-secondary costing-top-menu-button" data-row-menu title="More Price List actions" aria-label="More Price List actions"><img src="/assets/maintenance-icons/ellipsis.svg" alt=""></button><div class="row-menu-list hidden">${costingState?.settings?.priceListLocked ? "" : `<button data-costing-action="add-price"><img src="/assets/maintenance-icons/plus.svg" alt="">Add Model</button><label class="costing-menu-import"><img src="/assets/maintenance-icons/upload.svg" alt="">Import Price<input id="costingPriceImport" type="file" accept=".xlsx,.csv" hidden></label>`}<button data-costing-action="export-prices"><img src="/assets/maintenance-icons/download.svg" alt="">Export Excel</button></div></div>`
        : costingDisplayMode === "all"
          ? `<button class="sales-primary costing-new-button" data-costing-action="new-sheet"><img src="/assets/maintenance-icons/plus.svg" alt="">New Costing</button><button class="sales-secondary" data-costing-action="back-to-costing">Current Costing</button>${costingPriceListAvailable() ? `<button class="sales-secondary" data-costing-action="show-prices">Price List</button>` : ""}<div class="row-menu costing-top-menu"><button class="sales-secondary costing-top-menu-button" data-row-menu title="More costing actions" aria-label="More costing actions"><img src="/assets/maintenance-icons/ellipsis.svg" alt=""></button><div class="row-menu-list hidden"><button data-costing-action="export-all-sheets">Export Excel</button></div></div>`
          : costingTopbarActions()
    },
    projects: {
      title: "Projects",
      subtitle: "Manage active HVAC projects, BOQ delivery, stock reservation, and project progress.",
      search: "Search by project, customer, location...",
      actions: `<button data-sales-project-mode="list" title="List View" aria-label="List View" class="sales-secondary ${salesProjectMode === 'list' ? 'pw-view-active' : ''}"><img src="/assets/maintenance-icons/list.svg" alt=""></button><button data-sales-project-mode="overview" title="Overview View" aria-label="Overview View" class="sales-secondary ${salesProjectMode === 'overview' ? 'pw-view-active' : ''}"><img src="/assets/maintenance-icons/layout-dashboard.svg" alt=""></button><button class="sales-secondary" data-sales-export="projects">Export CSV</button><button class="sales-primary" data-sales-action="new-project">New Project</button>`
    },
    quotation: {
      title: "Quotations",
      subtitle: "Track draft, sent, revised, approved, and lost quotations.",
      search: "Search quotations...",
      actions: `<button class="sales-secondary" data-sales-export="quotations">Export CSV</button><button class="sales-primary" data-sales-action="create-quotation">Create Quotation</button>`
    },
    orderBook: {
      title: "Order Book",
      subtitle: "Track confirmed HVAC orders, job progress, invoices, payments and balance collection.",
      search: "Search by order no, customer, job...",
      actions: `<button class="sales-secondary" data-sales-order-book-filter-toggle>Filters</button>${isCurrentAdmin() ? `<button class="sales-secondary" data-order-book-import>Import Orders</button>` : ""}<button class="sales-primary" data-sales-action="new-order-book">New Order</button>`
    }
  };
  return configs[salesDeskScreen] || null;
}

function syncSalesDeskTopbar() {
  const config = salesDeskTopbarConfig();
  document.querySelector(".topbar")?.classList.toggle("quotation-shell", !!config);
  if (config) {
    const importing=salesDeskScreen==='costing'&&window.CostingMaterialImport?.isBusy(currentUser?.id);
    $("#pageTitle").innerHTML = `<span>Sales Desk</span><b>&lt;</b><strong>${escapeHtml(config.title)}</strong>${importing?'<span class="costing-import-title-progress" role="status" aria-label="Reading imported materials" title="Reading and matching imported materials…"><i class="po-upload-spinner" aria-hidden="true"></i></span>':''}`;
    $("#projectMeta").textContent = config.subtitle;
  } else {
    $("#pageTitle").textContent = "Sales Desk";
    $("#projectMeta").textContent = "CRM workspace from lead to quotation.";
  }
}

function costingPriceListAvailable() {
  return costingState?.settings?.priceListLocked === false;
}

function costingTopbarActions() {
  return `<button class="sales-primary costing-new-button" data-costing-action="new-sheet"><img src="/assets/maintenance-icons/plus.svg" alt="">New Costing</button><button class="sales-secondary" data-costing-action="show-all-sheets"><img src="/assets/maintenance-icons/list.svg" alt="">All Costing Sheets</button>${costingPriceListAvailable() ? `<button class="sales-secondary" data-costing-action="show-prices">Price List</button>` : ""}<div class="row-menu costing-top-menu"><button class="sales-secondary costing-top-menu-button" data-row-menu title="More costing actions" aria-label="More costing actions"><img src="/assets/maintenance-icons/ellipsis.svg" alt=""></button><div class="row-menu-list hidden"><button data-costing-action="import-materials">Import</button><button data-costing-action="export-costing">Export Excel</button></div></div>`;
}

function inventoryTopbarConfig() {
  if (activeView !== "inventory") return null;
  const configs = {
    dashboard: {
      title: "Dashboard",
      subtitle: "Simple AC unit stock summary.",
      searchId: "inventorySearch",
      searchValue: inventoryDashboardSearchQuery,
      search: "Search model, description, or DN...",
      searchClass: "inventory-dashboard-search",
      actions: `<button class="sales-primary inventory-dashboard-upload" data-inventory-top-action="upload-dn"><img src="/assets/cloud-upload.svg" alt="">Upload DN</button>`
    },
    supplier: {
      title: "Supplier DN",
      subtitle: "Upload, verify, and confirm stock in.",
      searchId: "supplierSearchInput",
      searchValue: supplierSearchQuery,
      search: "Search DN No, Project Name, Model No",
      actions: `<button class="sales-secondary" data-inventory-top-action="supplier-all">Supplier DN</button><button class="sales-primary" data-inventory-top-action="upload-dn">Upload DN</button>`
    },
    supplierAll: {
      title: "Supplier DN",
      subtitle: "All uploaded and manual stock entries.",
      searchId: "supplierAllSearchInput",
      searchValue: supplierSearchQuery,
      search: "Search DN No, Project Name, Model No",
      actions: `<button class="sales-secondary" data-inventory-top-action="supplier-latest">Latest 5</button><button class="sales-primary" data-inventory-top-action="upload-dn">Upload DN</button>`
    },
    delivery: {
      title: "Delivery Note",
      subtitle: "Create, manage, and track outbound delivery notes.",
      searchId: "deliverySearchInput",
      searchValue: deliverySearchQuery,
      search: "Search delivery note...",
      actions: `<button class="sales-primary" data-inventory-top-action="new-delivery">Create Delivery Note</button><details class="delivery-top-menu"><summary aria-label="More Delivery Note actions" title="More Delivery Note actions"><img src="/assets/maintenance-icons/ellipsis.svg" alt=""></summary><div class="delivery-top-menu-list"><button type="button" data-inventory-top-action="return-delivery">Return Delivery Notes</button><button type="button" data-inventory-top-action="customer-list">Customer List</button><button type="button" data-inventory-top-action="add-customer">Add Customer</button></div></details>`
    },
    returns: {
      title: "Return Delivery Notes",
      subtitle: "Record items returned to the warehouse.",
      searchId: "returnSearchInput",
      searchValue: returnSearchQuery,
      search: "Search return notes...",
      actions: `<button class="sales-secondary" data-inventory-top-action="delivery-list">Delivery Notes</button><button class="sales-primary" data-inventory-top-action="new-return">Create Return Delivery Note</button>`
    },
    stock: {
      title: "Stock",
      subtitle: "Manage AC unit model master and view full stock details.",
      searchId: "stockSearchInput",
      searchValue: "",
      search: "Search model or description",
      searchClass: "stock-top-search",
      beforeSearchActions: isCurrentAdmin() ? `<button class="sales-primary stock-add-button" data-inventory-top-action="add-stock"><img src="/assets/maintenance-icons/plus.svg" alt="">New Stock / Return</button>` : "",
      actions: ""
    }
  };
  return configs[inventoryScreen] || null;
}

function renderSalesDesk() {
  if (salesDeskScreen === "costing" && costingMode === "prices" && !costingPriceListAvailable()) costingMode = "all";
  syncSalesDeskTopbar();
  renderViewActions();
  const root = $("#salesDeskRoot");
  const html = {
    dashboard: salesDashboardHtml,
    orderSummary: orderBookPremiumSummaryHtml,
    leads: salesLeadsHtml,
    customers: salesCustomersHtml,
    costing: costingSheetHtml,
    projects: salesProjectsHtml,
    quotation: salesQuotationHtml,
    orderBook: salesOrderBookHtml,
    followUps: salesFollowUpsHtml
  }[salesDeskScreen];
  root.innerHTML = `<div class="sales-page sales-screen-${salesDeskScreen}">${html ? html() : salesDashboardHtml()}</div>`;
  if (salesDeskScreen === 'quotation' && salesQuotationMode === 'create') mountQuotationSelectionLink(root);
  if (salesDeskScreen === "costing") requestAnimationFrame(syncCostingDeleteRail);
}

function renderCostingLoading() {
  renderPageSkeleton('salesDeskRoot', costingMode === 'prices' ? 'Model Price List' : costingMode === 'all' ? 'All Costing Sheets' : 'Costing Sheet');
}

function renderSalesCrmLoading() {
  renderPageSkeleton('salesDeskRoot', 'Sales Desk');
}

function renderSalesDeskLoadError(message, source) {
  const root = $("#salesDeskRoot");
  root.innerHTML = `<div class="sales-page"><section class="costing-all-page"><div class="sales-load-error" role="alert"><span>${escapeHtml(message)}</span><button class="sales-secondary" data-sales-retry="${source}">Retry</button></div></section></div>`;
  root.querySelector("[data-sales-retry]")?.addEventListener("click", () => showSalesDesk(salesDeskScreen));
}

function syncCostingDeleteRail() {
  document.querySelectorAll(".costing-table-shell").forEach(shell => {
    const table = shell.querySelector(".costing-table");
    const rail = shell.querySelector(".costing-row-actions");
    if (!table || !rail) return;
    const rows = [...table.querySelectorAll("thead tr, tbody tr")];
    rail.style.gridTemplateRows = rows.map(row => `${row.getBoundingClientRect().height}px`).join(" ");
  });
}

function salesPageHeader(title, subtitle, actions = "") {
  if (salesDeskTopbarConfig()) return "";
  return `
    <div class="sales-header">
      <div>
        <h2>${escapeHtml(title)}</h2>
        <p>${escapeHtml(subtitle)}</p>
      </div>
      <div class="sales-header-actions">
        <div class="sales-search"><span>Search</span><input data-sales-search value="${escapeHtml(salesSearchQuery)}" placeholder="Search CRM..."></div>
        ${actions}
      </div>
    </div>
  `;
}

function salesDashboardHtml() {
  const data = salesData();
  const leads = (data.leads || []).map((lead, index) => normalizeSalesLead(lead, index));
  const quotations = data.quotations || [];
  const projects = data.projects || [];
  const orders = salesOrderBookRows();
  const orderStats = salesOrderBookStats(orders);
  const leadStats = salesLeadStats(leads);
  const quotationStats = salesDashboardQuotationStats(quotations);
  const projectStats = salesDashboardProjectStats(projects);
  const todayItems = salesDashboardTodayItems({ leads, quotations, projects, orders });
  const quotePendingPct = salesDashboardPercent(leadStats.quotePending, Math.max(leads.length, 1));
  const fullyPaidOrders = orders.filter(order => norm(order.paymentStatus) === "FULLYPAID").length;
  const paymentPendingPct = salesDashboardPercent(orderStats.totalOrders ? orderStats.totalOrders - fullyPaidOrders : 0, Math.max(orderStats.totalOrders, 1));
  const installationPending = projects.filter(project => norm(project.status).includes("INSTALLATION")).length;
  const completedProjects = projects.filter(project => ["COMPLETED", "CLOSED", "JOBINHAND"].includes(norm(project.status))).length;
  return `
    ${salesPageHeader("Dashboard", "Overview of leads, quotations, orders and sales activity.", `<button class="sales-secondary" data-sales-export="leads">Export CSV</button><button class="sales-primary" data-sales-action="new-lead">+ New Enquiry</button>`)}
    <div class="sales-dashboard-kpis">
      ${salesDashboardKpi("Open Enquiries", leadStats.open, "Active enquiries", "blue")}
      ${salesDashboardKpi("Quotation Pending", leadStats.quotePending, "Quotes not prepared", "orange")}
      ${salesDashboardKpi("Total Orders", orderStats.totalOrders, "Confirmed orders", "blue")}
      ${salesDashboardKpi("Payment Received", salesCompactMoney(orderStats.received), "Including VAT", "green")}
      ${salesDashboardKpi("Active Projects", projectStats.active, "In progress", "purple")}
      ${salesDashboardKpi("Order Value", salesCompactMoney(orderStats.orderValue), "Including VAT", "red")}
    </div>
    <div class="sales-dashboard-layout">
      <div class="sales-dashboard-main">
        <div class="sales-dashboard-card-grid">
          ${salesDashboardListCard("Active Projects", [
            ["Ongoing", projectStats.ongoing],
            ["Site Visit Done", projectStats.siteVisit],
            ["Negotiation", projectStats.negotiation],
            ["Quotation Sent", projectStats.quotationSent]
          ], "View All Projects", "projects")}
          ${salesDashboardQuotationCard(quotationStats)}
          ${salesDashboardListCard("Leads & Enquiries", [
            ["New Enquiries", leadStats.open],
            ["Follow-up Due", leadStats.followDue],
            ["Tender Jobs", leads.filter(lead => lead.status === "Tender").length],
            ["Pipeline Value", salesCompactMoney(leadStats.pipelineValue)]
          ], "View All Enquiries", "leads")}
          ${salesDashboardOrderBookCard(orderStats)}
        </div>
      </div>
      <aside class="sales-dashboard-today sales-card">
        <div class="sales-card-title"><h3>Today</h3></div>
        <div class="sales-timeline sales-activity-timeline">
          ${todayItems.map(item => `
            <div>
              <span class="sales-activity-dot ${escapeHtml(item.tone)}"></span>
              <strong>${escapeHtml(item.label)}</strong>
              <span>${escapeHtml(item.title)}</span>
              <small>${escapeHtml(item.detail)}</small>
            </div>`).join("") || `<p class="inventory-muted">No activity today.</p>`}
        </div>
      </aside>
    </div>
    <section class="sales-card sales-quick-status">
      <h3>Quick Status Breakdown</h3>
      <div>
        ${salesDashboardProgress("Quotation Pending", quotePendingPct, `${leadStats.quotePending} of ${leads.length}`)}
        ${salesDashboardProgress("Payment Pending", paymentPendingPct, `${orderStats.totalOrders - fullyPaidOrders} of ${orderStats.totalOrders}`, "red")}
        ${salesDashboardProgress("Installation Pending", salesDashboardPercent(installationPending, Math.max(projects.length, 1)), `${installationPending} of ${projects.length}`, "blue")}
        ${salesDashboardProgress("Completed Projects", salesDashboardPercent(completedProjects, Math.max(projects.length, 1)), `${completedProjects} of ${projects.length}`, "green")}
      </div>
    </section>
  `;
}

function salesDashboardKpi(label, value, caption, tone = "blue") {
  return `
    <article class="sales-dashboard-kpi ${tone}">
      <div class="pipeline-kpi-icon">${salesPipelineKpiIcon(label)}</div>
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(String(value))}</strong>
      <small>${escapeHtml(caption)}</small>
    </article>
  `;
}

function salesDashboardListCard(title, rows, buttonLabel, view) {
  return `
    <section class="sales-card sales-dashboard-module">
      <div class="sales-card-title"><h3>${escapeHtml(title)}</h3><button data-sales-goto="${escapeHtml(view)}">›</button></div>
      <div class="sales-dashboard-list">
        ${rows.map(([label, value], index) => `<div><span class="sales-dot dot-${index + 1}"></span><strong>${escapeHtml(label)}</strong><b>${escapeHtml(String(value))}</b></div>`).join("")}
      </div>
      <button class="sales-card-link" data-sales-goto="${escapeHtml(view)}">${escapeHtml(buttonLabel)}</button>
    </section>
  `;
}

function salesDashboardQuotationCard(stats) {
  return `
    <section class="sales-card sales-dashboard-module">
      <div class="sales-card-title"><h3>Quotations</h3><button data-sales-goto="quotation">›</button></div>
      <div class="sales-dashboard-mini-grid">
        ${["Draft", "Sent", "Revised", "Approved", "Lost"].map(status => `<div class="${status.toLowerCase()}"><span>${status}</span><strong>${stats[status.toLowerCase()] || 0}</strong></div>`).join("")}
      </div>
      <button class="sales-card-link" data-sales-goto="quotation">View All Quotations</button>
    </section>
  `;
}

function salesDashboardOrderBookCard(stats) {
  return `
    <section class="sales-card sales-dashboard-module">
      <div class="sales-card-title"><h3>Order Book</h3><button data-sales-goto="orderBook" aria-label="View Order Book">›</button></div>
      <div class="sales-dashboard-mini-grid">
        <div><span>Total Orders</span><strong>${stats.totalOrders}</strong></div>
        <div><span>Order Value</span><strong>${escapeHtml(salesCompactMoney(stats.orderValue))}</strong></div>
        <div><span>Payment Received</span><strong class="success-text">${escapeHtml(salesCompactMoney(stats.received))}</strong></div>
        <div><span>Balance to Receive</span><strong class="danger-text">${escapeHtml(salesCompactMoney(stats.balance))}</strong></div>
      </div>
      <button class="sales-card-link" data-sales-goto="orderBook">View All Orders</button>
      <button class="sales-card-link" type="button" data-sales-goto="orderSummary">Order Book Summary</button>
    </section>
  `;
}

function orderSummaryTarget(person, month, people, changes) {
  const user = people.find(entry => [entry.name, entry.email].some(value => norm(value) === norm(person)));
  const applicable = (changes || []).filter(entry => entry.userId === user?.id && entry.effectiveMonth <= month).sort((a, b) => b.effectiveMonth.localeCompare(a.effectiveMonth));
  return applicable.length ? Number(applicable[0].amount) : 300000;
}

function orderBookSummaryHtml() {
  const all = salesOrderBookRows();
  const people = salesData().settings?.salesPeople || [];
  const changes = salesData().settings?.salesTargets || [];
  const year = orderSummaryYear || String(new Date().getFullYear());
  const years = [...new Set([year, ...all.map(order => nativeDateValue(order.date).slice(0, 4)).filter(Boolean)])].sort().reverse();
  const names = [...new Set(all.map(order => order.salesPerson).filter(Boolean))].sort();
  const divisions = [...new Set(all.map(order => order.division).filter(Boolean))].sort();
  const rows = all.filter(order => nativeDateValue(order.date).startsWith(year) && (!orderSummaryPerson || order.salesPerson === orderSummaryPerson) && (!orderSummaryUnitType || order.typeOfUnit === orderSummaryUnitType) && (!orderSummaryDivision || order.division === orderSummaryDivision));
  const live = rows.filter(order => !["CANCELLED", "CLOSED"].includes(norm(order.status)));
  const value = live.reduce((sum, order) => sum + order.valueWithoutVat, 0);
  const received = live.reduce((sum, order) => sum + order.paymentReceived, 0);
  const balance = live.reduce((sum, order) => sum + Math.max(0, order.balance), 0);
  const profit = live.reduce((sum, order) => sum + order.equipmentProfit, 0);
  const monthly = Array.from({ length: 12 }, (_, index) => ({ month: `${year}-${String(index + 1).padStart(2, "0")}`, label: new Date(Number(year), index, 1).toLocaleString("en-US", { month: "short" }), value: 0 }));
  live.forEach(order => { const key = nativeDateValue(order.date).slice(0, 7); const cell = monthly.find(item => item.month === key); if (cell) cell.value += order.valueWithoutVat; });
  const maxMonth = Math.max(1, ...monthly.map(item => item.value));
  const byPerson = names.filter(name => !orderSummaryPerson || name === orderSummaryPerson).map(name => {
    const own = live.filter(order => order.salesPerson === name);
    const activeMonths = [...new Set(own.map(order => nativeDateValue(order.date).slice(0, 7)).filter(Boolean))];
    const actual = own.reduce((sum, order) => sum + order.valueWithoutVat, 0);
    const target = activeMonths.reduce((sum, month) => sum + orderSummaryTarget(name, month, people, changes), 0);
    return { name, actual, target, months: activeMonths.length };
  }).filter(item => item.months).sort((a, b) => b.actual - a.actual);
  const byCustomer = [...new Set(live.map(order => order.customer).filter(Boolean))].map(name => ({ name, orders: live.filter(order => order.customer === name), value: live.filter(order => order.customer === name).reduce((sum, order) => sum + order.valueWithoutVat, 0) })).sort((a, b) => b.value - a.value).slice(0, 5);
  const byDivision = divisions.map(name => ({ name, value: live.filter(order => order.division === name).reduce((sum, order) => sum + order.valueWithoutVat, 0) })).filter(item => item.value);
  const byBrand = [...new Set(live.map(order => order.brand).filter(Boolean))].map(name => ({ name, value: live.filter(order => order.brand === name).reduce((sum, order) => sum + order.valueWithoutVat, 0) })).sort((a, b) => b.value - a.value).slice(0, 6);
  const statusCounts = [...new Set(rows.map(order => order.status))].map(name => ({ name, count: rows.filter(order => order.status === name).length }));
  const select = (field, items, placeholder, selected) => `<select data-order-summary-filter="${field}"><option value="">${placeholder}</option>${items.map(item => `<option value="${escapeHtml(item)}" ${item === selected ? "selected" : ""}>${escapeHtml(item)}</option>`).join("")}</select>`;
  return `<div class="order-summary-page">
    <div class="order-summary-toolbar"><div><h2>Order Book Summary</h2><p>Live sales and collection performance</p></div><div class="order-summary-filters">${select("year", years, "All years", year)}${isCurrentAdmin() ? select("person", names, "All sales people", orderSummaryPerson) : ""}${select("unitType", ORDER_BOOK_UNIT_TYPES, "All unit types", orderSummaryUnitType)}${select("division", divisions, "All divisions", orderSummaryDivision)}</div></div>
    <div class="order-summary-kpis">
      ${[["Order Value", salesCompactMoney(value), "Excluding VAT"], ["Gross Profit", salesCompactMoney(profit), "Equipment profit"], ["Balance Receivable", salesCompactMoney(balance), "Outstanding"], ["Orders", rows.length, `${rows.length - live.length} cancelled or closed`], ["Average Order", salesCompactMoney(live.length ? value / live.length : 0), "Excluding VAT"]].map(([label, amount, note]) => `<div><span>${label}</span><strong>${amount}</strong><small>${note}</small></div>`).join("")}
    </div>
    <div class="order-summary-grid"><section class="order-summary-panel order-summary-wide"><h3>Order Value by Month</h3><p>Booked value excluding VAT</p><div class="order-summary-bars">${monthly.map(item => `<div><span>${item.label}</span><div><i style="width:${Math.max(0, item.value / maxMonth * 100)}%"></i></div><b>${escapeHtml(salesCompactMoney(item.value))}</b></div>`).join("")}</div></section>
    <section class="order-summary-panel"><h3>Collection Rate</h3><p>Payments received against order value</p><div class="order-summary-rate">${value ? Math.min(100, Math.round(received / (value * 1.05) * 100)) : 0}%</div><div class="order-summary-meter"><i style="width:${value ? Math.min(100, received / (value * 1.05) * 100) : 0}%"></i></div><div class="order-summary-split"><span>Received ${escapeHtml(salesCompactMoney(received))}</span><span>Outstanding ${escapeHtml(salesCompactMoney(balance))}</span></div></section>
    <section class="order-summary-panel"><h3>Salesperson Performance</h3><p>Targets apply from the month set in Settings</p><div class="order-summary-table-wrap"><table><thead><tr><th>Sales Person</th><th>Active Months</th><th>Actual</th><th>Target</th><th>Achievement</th></tr></thead><tbody>${byPerson.map(item => `<tr><td>${escapeHtml(item.name)}</td><td>${item.months}</td><td>${escapeHtml(salesMoney(item.actual))}</td><td>${escapeHtml(salesMoney(item.target))}</td><td><strong class="${item.actual >= item.target ? "success-text" : "danger-text"}">${item.target ? Math.round(item.actual / item.target * 100) : 0}%</strong></td></tr>`).join("") || `<tr><td colspan="5">No orders in this period.</td></tr>`}</tbody></table></div></section>
    <section class="order-summary-panel"><h3>Order Status</h3><div class="order-summary-breakdown">${statusCounts.map(item => `<div><span>${escapeHtml(item.name)}</span><strong>${item.count}</strong></div>`).join("") || "No orders"}</div><h3>Division Split</h3><div class="order-summary-breakdown">${byDivision.map(item => `<div><span>${escapeHtml(item.name)}</span><strong>${escapeHtml(salesCompactMoney(item.value))}</strong></div>`).join("") || "No data"}</div></section>
    <section class="order-summary-panel"><h3>Top Customers</h3><div class="order-summary-breakdown">${byCustomer.map(item => `<div><span>${escapeHtml(item.name)} <small>(${item.orders.length})</small></span><strong>${escapeHtml(salesCompactMoney(item.value))}</strong></div>`).join("") || "No orders"}</div><h3>Brand Split</h3><div class="order-summary-breakdown">${byBrand.map(item => `<div><span>${escapeHtml(item.name)}</span><strong>${escapeHtml(salesCompactMoney(item.value))}</strong></div>`).join("") || "No data"}</div></section>
    <section class="order-summary-panel order-summary-full"><h3>Sales Report by Month</h3><p>Order value excluding VAT; cancelled and closed orders excluded</p><div class="order-summary-table-wrap"><table><thead><tr><th>Sales Person</th>${monthly.map(item => `<th>${item.label}</th>`).join("")}<th>Total</th></tr></thead><tbody>${byPerson.map(person => `<tr><td>${escapeHtml(person.name)}</td>${monthly.map(item => { const actual = live.filter(order => order.salesPerson === person.name && nativeDateValue(order.date).startsWith(item.month)).reduce((sum, order) => sum + order.valueWithoutVat, 0); const target = orderSummaryTarget(person.name, item.month, people, changes); return `<td class="${actual ? actual >= target ? "order-summary-met" : "order-summary-below" : ""}" title="Target ${escapeHtml(salesMoney(target))}">${actual ? escapeHtml(salesCompactMoney(actual)) : "-"}</td>`; }).join("")}<td><strong>${escapeHtml(salesCompactMoney(person.actual))}</strong></td></tr>`).join("") || `<tr><td colspan="14">No orders in this period.</td></tr>`}</tbody></table></div></section>
    <section class="order-summary-panel order-summary-full"><h3>Orders</h3><p>${rows.length} orders in this view</p><input class="order-summary-search" data-order-summary-search placeholder="Search customer, job or order no..." aria-label="Search summary orders"><div class="order-summary-table-wrap"><table><thead><tr><th>Order No.</th><th>Date</th><th>Customer</th><th>Job</th><th>Sales Person</th><th>Division</th><th>Value</th><th>Balance</th><th>Status</th></tr></thead><tbody>${rows.map(order => `<tr data-order-summary-row="${escapeHtml([order.orderNo, order.customer, order.jobDescription, order.salesPerson].join(" ").toLowerCase())}"><td>${escapeHtml(order.orderNo)}</td><td>${escapeHtml(order.date || "-")}</td><td>${escapeHtml(order.customer)}</td><td>${escapeHtml(order.jobDescription)}</td><td>${escapeHtml(order.salesPerson || "-")}</td><td>${escapeHtml(order.division || "-")}</td><td>${escapeHtml(salesMoney(order.valueWithoutVat))}</td><td>${escapeHtml(salesMoney(order.balance))}</td><td>${escapeHtml(order.status)}</td></tr>`).join("") || `<tr><td colspan="9">No orders in this period.</td></tr>`}</tbody></table></div></section></div>
  </div>`;
}

function orderBookPremiumSummaryHtml() {
  const all = salesOrderBookRows();
  const people = salesData().settings?.salesPeople || [];
  const changes = salesData().settings?.salesTargets || [];
  const year = orderSummaryYear || String(new Date().getFullYear());
  const month = orderSummaryMonth;
  const period = month ? `${year}-${month}` : year;
  const monthName = month ? new Date(Number(year), Number(month) - 1, 1).toLocaleString("en-US", { month: "long" }) : "";
  const years = [...new Set([year, ...all.map(order => nativeDateValue(order.date).slice(0, 4)).filter(Boolean)])].sort().reverse();
  const names = [...new Set(all.map(order => order.salesPerson).filter(Boolean))].sort();
  const divisions = [...new Set(all.map(order => order.division).filter(Boolean))].sort();
  const statuses = [...new Set(all.map(order => order.status).filter(Boolean))].sort();
  const rows = all.filter(order => nativeDateValue(order.date).startsWith(period)
    && (!orderSummaryPerson || order.salesPerson === orderSummaryPerson)
    && (!orderSummaryUnitType || order.typeOfUnit === orderSummaryUnitType)
    && (!orderSummaryDivision || order.division === orderSummaryDivision)
    && (!orderSummaryStatus || order.status === orderSummaryStatus));
  const live = rows.filter(order => !["CANCELLED", "CLOSED"].includes(norm(order.status)));
  const total = (list, key) => list.reduce((sum, order) => sum + (Number(order[key]) || 0), 0);
  const value = total(live, "valueWithoutVat");
  const received = total(live, "paymentReceived");
  const balance = live.reduce((sum, order) => sum + Math.max(0, Number(order.balance) || 0), 0);
  const days = month ? new Date(Number(year), Number(month), 0).getDate() : 12;
  const series = Array.from({ length: days }, (_, index) => ({
    label: month ? String(index + 1) : new Date(Number(year), index, 1).toLocaleString("en-US", { month: "short" }),
    key: month ? `${period}-${String(index + 1).padStart(2, "0")}` : `${year}-${String(index + 1).padStart(2, "0")}`,
    value: 0
  }));
  live.forEach(order => {
    const date = nativeDateValue(order.date);
    const point = series.find(entry => date.startsWith(entry.key));
    if (point) point.value += Number(order.valueWithoutVat) || 0;
  });
  const max = Math.max(1, ...series.map(entry => entry.value));
  const points = series.map((entry, index) => `${20 + index * 760 / Math.max(1, series.length - 1)},${160 - entry.value / max * 140}`).join(" ");
  const chart = month ? `<div class="order-premium-chart"><div class="order-premium-chart-grid"></div><svg viewBox="0 0 800 180" preserveAspectRatio="none" role="img" aria-label="Daily order value chart"><polyline points="${points}" fill="none" stroke="#3579f6" stroke-width="2.5" vector-effect="non-scaling-stroke"/>${series.filter(entry => entry.value).map(entry => { const index = series.indexOf(entry); return `<circle cx="${20 + index * 760 / Math.max(1, series.length - 1)}" cy="${160 - entry.value / max * 140}" r="3.5" fill="#3579f6"><title>${entry.label}: ${escapeHtml(salesMoney(entry.value))}</title></circle>`; }).join("")}</svg><div class="order-premium-chart-labels"><span>1</span><span>${Math.ceil(days / 4)}</span><span>${Math.ceil(days / 2)}</span><span>${Math.ceil(days * 3 / 4)}</span><span>${days}</span></div></div>`
    : `<div class="order-summary-bars">${series.map(entry => `<div><span>${entry.label}</span><div><i style="width:${entry.value / max * 100}%"></i></div><b>${escapeHtml(salesCompactMoney(entry.value))}</b></div>`).join("")}</div>`;
  const byPerson = names.filter(name => !orderSummaryPerson || name === orderSummaryPerson).map(name => {
    const own = live.filter(order => order.salesPerson === name);
    const activeMonths = [...new Set(own.map(order => nativeDateValue(order.date).slice(0, 7)).filter(Boolean))];
    const actual = total(own, "valueWithoutVat");
    const target = activeMonths.reduce((sum, key) => sum + orderSummaryTarget(name, key, people, changes), 0);
    return { name, own, actual, target, months: activeMonths.length, profit: total(own, "equipmentProfit"), balance: own.reduce((sum, order) => sum + Math.max(0, Number(order.balance) || 0), 0) };
  }).filter(entry => entry.months).sort((a, b) => b.actual - a.actual);
  const byCustomer = [...new Set(live.map(order => order.customer).filter(Boolean))].map(name => ({ name, orders: live.filter(order => order.customer === name) })).map(entry => ({ ...entry, value: total(entry.orders, "valueWithoutVat") })).sort((a, b) => b.value - a.value).slice(0, 5);
  const byDivision = divisions.map(name => ({ name, value: total(live.filter(order => order.division === name), "valueWithoutVat") })).filter(entry => entry.value);
  const statusCounts = statuses.map(name => ({ name, count: rows.filter(order => order.status === name).length })).filter(entry => entry.count);
  const select = (field, options, label, selected) => `<label><span>${label}</span><select data-order-summary-filter="${field}">${options.map(([key, text]) => `<option value="${escapeHtml(key)}" ${key === selected ? "selected" : ""}>${escapeHtml(text)}</option>`).join("")}</select></label>`;
  const ratio = value ? Math.max(0, Math.min(100, received / (value * 1.05) * 100)) : 0;
  const searched = rows.filter(order => [order.orderNo, order.customer, order.jobDescription, order.salesPerson].join(" ").toLowerCase().includes(orderSummarySearch.toLowerCase()));
  const sorted = [...searched].sort((a, b) => (nativeDateValue(a.date).localeCompare(nativeDateValue(b.date)) || String(a.orderNo).localeCompare(String(b.orderNo))) * (orderSummarySort === "oldest" ? 1 : -1));
  const pages = Math.max(1, Math.ceil(sorted.length / 12));
  orderSummaryPage = Math.min(Math.max(1, orderSummaryPage), pages);
  const shown = sorted.slice((orderSummaryPage - 1) * 12, orderSummaryPage * 12);
  const panel = (title, caption, badge, body, extra = "") => `<section class="order-premium-panel ${extra}"><div class="order-premium-panel-head"><div><h3>${title}</h3><p>${caption}</p></div>${badge ? `<span>${badge}</span>` : ""}</div>${body}</section>`;
  return `<div class="order-premium-page">
    <div class="order-premium-toolbar"><div><div class="order-premium-eyebrow">Sales Intelligence</div><h2>Performance Overview <small>${month ? "MONTH VIEW" : "YEAR VIEW"}</small></h2><p>${month ? `${monthName} ${year}` : year} · All reports filtered to selected ${month ? "month" : "year"} · Excluding VAT</p></div><div class="order-premium-filters">
      ${select("year", years.map(item => [item, item]), "Year", year)}
      ${select("month", [["", "All Months"], ...Array.from({ length: 12 }, (_, i) => [String(i + 1).padStart(2, "0"), new Date(2000, i, 1).toLocaleString("en-US", { month: "long" })])], "Month", month)}
      ${isCurrentAdmin() ? select("person", [["", "All sales people"], ...names.map(name => [name, name])], "Sales Person", orderSummaryPerson) : ""}
      ${select("unitType", [["", "All unit types"], ...ORDER_BOOK_UNIT_TYPES.map(name => [name, name])], "Type of Unit", orderSummaryUnitType)}
      ${select("division", [["", "All divisions"], ...divisions.map(name => [name, name])], "Division", orderSummaryDivision)}
      ${select("status", [["", "All statuses"], ...statuses.map(name => [name, name])], "Status", orderSummaryStatus)}
      <button type="button" data-order-summary-reset>Clear</button></div></div>
    <div class="order-premium-kpis">${[
      ["Order Value", salesCompactMoney(value), "Booked value · Excl. VAT", "blue"],
      ["Total Received", salesCompactMoney(received), "Received Amount", "green"],
      ["Balance Receivable", salesCompactMoney(balance), "Uncollected · Excl. VAT", "amber"],
      ["Total Orders", rows.length, `${rows.length - live.length} cancelled or closed`, "purple"],
      ["Average Order", salesCompactMoney(live.length ? value / live.length : 0), "Average booked value", "coral"]
    ].map(([label, amount, note, tone]) => `<div class="order-premium-kpi ${tone}"><span>${label}</span><strong>${escapeHtml(String(amount))}</strong><small>${note}</small></div>`).join("")}</div>
    <div class="order-premium-grid">
      ${panel(month ? "Daily Order Value" : "Order Value by Month", `Booked sales for ${month ? `${monthName} ${year}` : year}`, month ? `${monthName.toUpperCase()} ${year}` : year, chart, "order-premium-wide")}
      ${panel("Collection Rate", "Payments received against booked value", "CASH FLOW", `<div class="order-premium-donut" style="--rate:${ratio}%"><div><strong>${ratio.toFixed(1)}%</strong><small>collected</small></div></div><div class="order-premium-cash"><div><span>Received</span><b>${escapeHtml(salesCompactMoney(received))}</b></div><div><span>Outstanding</span><b>${escapeHtml(salesCompactMoney(balance))}</b></div></div>`)}
      ${panel("Salesperson Performance", `Sales against configured targets for ${month ? `${monthName} ${year}` : year}`, "TARGET TRACKING", `<div class="order-premium-performance">${byPerson.map(entry => { const percent = entry.target ? Math.round(entry.actual / entry.target * 100) : 0; return `<div><b>${escapeHtml(entry.name)}<small>Target ${escapeHtml(salesCompactMoney(entry.target))} · ${entry.months} active ${entry.months === 1 ? "month" : "months"}</small></b><span class="order-premium-track"><i style="width:${Math.min(percent, 100)}%" class="${percent >= 100 ? "met" : ""}"></i></span><strong>${escapeHtml(salesCompactMoney(entry.actual))}</strong><em class="${percent >= 100 ? "met" : ""}">${percent}%</em></div>`; }).join("") || `<p>No orders in this period.</p>`}</div>`)}
      ${panel("Order Status", "Payment status across selected orders", `${rows.length} ORDERS`, `<div class="order-premium-metrics">${statusCounts.map((entry, index) => `<div><div><span>${escapeHtml(entry.name)}</span><b>${entry.count} <small>${rows.length ? Math.round(entry.count / rows.length * 100) : 0}%</small></b></div><i><b style="width:${rows.length ? entry.count / rows.length * 100 : 0}%;background:${["#139c80", "#e6a244", "#7861d9", "#df6670"][index % 4]}"></b></i></div>`).join("") || `<p>No orders in this period.</p>`}</div>`)}
      ${panel("Top Customers", "Highest order values for the selected period", "TOP 5", `<div class="order-premium-customers">${byCustomer.map((entry, index) => `<div><span>${String(index + 1).padStart(2, "0")}</span><b>${escapeHtml(entry.name)} <small>(${entry.orders.length})</small></b><strong>${escapeHtml(salesCompactMoney(entry.value))}</strong></div>`).join("") || `<p>No orders in this period.</p>`}</div>`)}
      ${panel("Division Split", "Order value by business division", "DIVISION MIX", `<div class="order-premium-metrics">${byDivision.map(entry => `<div><div><span>${escapeHtml(entry.name)}</span><b>${escapeHtml(salesCompactMoney(entry.value))}</b></div><i><b style="width:${value ? entry.value / value * 100 : 0}%"></b></i></div>`).join("") || `<p>No orders in this period.</p>`}</div>`)}
      ${panel(month ? "Sales Report by Salesperson" : "Sales Report by Month", month ? `Individual sales performance in ${monthName} ${year} · Excluding VAT` : `Individual sales performance in ${year} · Excluding VAT`, month ? "MONTHLY DETAIL" : "ANNUAL DETAIL", `<div class="order-premium-table-wrap ${month ? "" : "order-premium-annual"}"><table><thead><tr><th>Sales Person</th>${month ? `<th>Actual Sales</th><th>Monthly Target</th><th>Achievement</th><th>Total Orders</th>` : `${series.map(entry => `<th>${entry.label}</th>`).join("")}<th>Total</th>`}</tr></thead><tbody>${byPerson.map(entry => `<tr><td><b>${escapeHtml(entry.name)}</b></td>${month ? `<td>${escapeHtml(salesCompactMoney(entry.actual))}</td><td>${escapeHtml(salesCompactMoney(entry.target))}</td><td><span class="order-premium-achievement ${entry.actual >= entry.target ? "met" : ""}">${entry.target ? Math.round(entry.actual / entry.target * 100) : 0}%</span></td><td>${entry.own.length}</td>` : `${series.map(point => { const actual = total(entry.own.filter(order => nativeDateValue(order.date).startsWith(point.key)), "valueWithoutVat"); const target = orderSummaryTarget(entry.name, point.key, people, changes); return actual > 0 ? `<td class="order-premium-month-${actual >= target ? "met" : "below"}" title="Target ${escapeHtml(salesMoney(target))}">${escapeHtml(salesCompactMoney(actual))}</td>` : `<td class="order-premium-month-empty">—</td>`; }).join("")}<td><b>${escapeHtml(salesCompactMoney(entry.actual))}</b></td>`}</tr>`).join("") || `<tr><td colspan="${month ? 5 : 14}">No orders in this period.</td></tr>`}</tbody></table></div>`, "order-premium-full")}
      ${panel("Order Register", `${rows.length} matching orders · Select an order to view details`, "", `<div class="order-premium-register-tools"><input data-order-summary-search value="${escapeHtml(orderSummarySearch)}" placeholder="Search order, customer or project..." aria-label="Search summary orders"><select data-order-summary-sort aria-label="Sort orders"><option value="newest" ${orderSummarySort === "newest" ? "selected" : ""}>Newest first</option><option value="oldest" ${orderSummarySort === "oldest" ? "selected" : ""}>Oldest first</option></select></div><div class="order-premium-table-wrap"><table><thead><tr><th>Order No. / Date</th><th>Customer / Job</th><th>Sales Person</th><th>Division</th><th>Value (AED)</th><th>Received (AED)</th><th>Balance (AED)</th><th>Status</th></tr></thead><tbody>${shown.map(order => `<tr><td><button type="button" class="order-premium-order-link" data-order-summary-open="${escapeHtml(order.id)}">${escapeHtml(order.orderNo)}</button><small>${escapeHtml(order.date || "-")}</small></td><td><b>${escapeHtml(order.customer || "-")}</b><small>${escapeHtml(order.jobDescription || "-")}</small></td><td>${escapeHtml(order.salesPerson || "-")}</td><td>${escapeHtml(order.division || "-")}</td><td>${escapeHtml(salesMoney(order.orderValue))}</td><td>${escapeHtml(salesMoney(order.paymentReceived))}</td><td>${escapeHtml(salesMoney(order.balance))}</td><td><span class="order-premium-status ${norm(order.status).includes("PARTIALLYPAID") ? "partially-paid" : norm(order.status).includes("PENDING") ? "pending" : norm(order.status).includes("CANCEL") ? "cancelled" : norm(order.status).includes("HOLD") ? "hold" : ""}">${escapeHtml(order.status || "-")}</span></td></tr>`).join("") || `<tr><td colspan="8">No orders in this period.</td></tr>`}</tbody></table></div><div class="order-premium-pages"><span>Showing ${shown.length ? (orderSummaryPage - 1) * 12 + 1 : 0}–${Math.min(orderSummaryPage * 12, sorted.length)} of ${sorted.length} orders</span><div><button type="button" data-order-summary-page="previous" ${orderSummaryPage === 1 ? "disabled" : ""}>Previous</button><span>${orderSummaryPage} / ${pages}</span><button type="button" data-order-summary-page="next" ${orderSummaryPage === pages ? "disabled" : ""}>Next</button></div></div>`, "order-premium-full")}
    </div></div>`;
}

function exportOrderBookSummary() {
  const period = orderSummaryMonth ? `${orderSummaryYear || new Date().getFullYear()}-${orderSummaryMonth}` : orderSummaryYear || String(new Date().getFullYear());
  const rows = salesOrderBookRows().filter(order => nativeDateValue(order.date).startsWith(period)
    && (!orderSummaryPerson || order.salesPerson === orderSummaryPerson)
    && (!orderSummaryUnitType || order.typeOfUnit === orderSummaryUnitType)
    && (!orderSummaryDivision || order.division === orderSummaryDivision)
    && (!orderSummaryStatus || order.status === orderSummaryStatus));
  if (!rows.length) return toast("No orders in this period to export");
  const columns = ["Order No.", "Date", "Customer", "Job Description", "Sales Person", "Division", "Value without VAT (AED)", "Payment Received (AED)", "Balance (AED)", "Status"];
  const records = rows.map(order => Object.fromEntries(columns.map((column, index) => [column, [order.orderNo, order.date, order.customer, order.jobDescription, order.salesPerson, order.division, Number(order.valueWithoutVat) || 0, Number(order.paymentReceived) || 0, Number(order.balance) || 0, order.status][index]])));
  downloadBlob(buildTableWorkbookBlob({ title: "Order Book Summary", columns, rows: records, wrapText: true }), `Order Book Summary ${period}.xlsx`);
}

function salesDashboardProgress(label, percent, caption, tone = "orange") {
  const safePercent = Math.max(0, Math.min(100, Number(percent) || 0));
  return `
    <div class="sales-progress-item ${tone}">
      <div><strong>${escapeHtml(label)}</strong><span>${safePercent.toFixed(0)}%</span></div>
      <i><b style="width:${safePercent}%"></b></i>
      <small>${escapeHtml(caption)}</small>
    </div>
  `;
}

function salesDashboardQuotationStats(quotations = []) {
  return quotations.reduce((stats, quote) => {
    const key = norm(quote.status);
    if (key.includes("DRAFT")) stats.draft += 1;
    else if (key.includes("REVISED")) stats.revised += 1;
    else if (key.includes("APPROVED") || key.includes("WON") || key.includes("CONFIRMED")) stats.approved += 1;
    else if (key.includes("LOST")) stats.lost += 1;
    else if (isSentQuotationStatus(quote)) stats.sent += 1;
    return stats;
  }, { draft: 0, sent: 0, revised: 0, approved: 0, lost: 0 });
}

function salesDashboardProjectStats(projects = []) {
  const active = projects.filter(project => !["COMPLETED", "CLOSED", "LOST"].includes(norm(project.status)));
  return {
    active: active.length,
    ongoing: projects.filter(project => ["ONGOING", "ORDERCONFIRMED", "MATERIALPENDING"].some(status => norm(project.status).includes(status))).length,
    siteVisit: projects.filter(project => norm(project.status).includes("SITEVISIT")).length,
    negotiation: projects.filter(project => norm(project.status).includes("NEGOTIATION")).length,
    quotationSent: projects.filter(project => norm(project.status).includes("QUOTATIONSENT")).length
  };
}

function salesDashboardInventoryStats() {
  const dashboard = inventoryState?.dashboard || {};
  const stock = dashboard.stock || [];
  return {
    totalModels: stock.length,
    totalStockUnits: stock.reduce((sum, item) => sum + Number(item.qty || 0), 0),
    recentIn: (dashboard.recentIn || []).length,
    recentOut: (dashboard.recentOut || []).length
  };
}

function salesDashboardTodayItems({ leads = [], quotations = [], projects = [], orders = [] } = {}) {
  const today = todaySalesDateInput();
  const items = [];
  leads.forEach(lead => {
    if (formatSalesDateInput(lead.receivedDate) === today) items.push({ label: "Enquiry", title: lead.enquiryNo, detail: lead.customer || lead.projectDescription, tone: "blue" });
  });
  quotations.forEach(quote => {
    if (formatSalesDateInput(quote.date) === today) items.push({ label: "Quotation", title: quote.no || quote.quotationNo || "Quotation", detail: quote.customer || quote.project || "", tone: "purple" });
  });
  orders.forEach(order => {
    if (formatSalesDateInput(order.date) === today) items.push({ label: "Order Book", title: order.orderNo, detail: order.customer || order.jobDescription || "", tone: "green" });
  });
  projects.forEach(project => {
    if (formatSalesDateInput(project.date) === today) items.push({ label: "Project", title: project.name, detail: project.customer || project.location || "", tone: "orange" });
  });
  return items.slice(0, 8);
}

function salesDashboardPercent(value, total) {
  return total ? (Number(value || 0) / total) * 100 : 0;
}

function isSentQuotationStatus(quote) {
  return ["SENT", "QUOTATIONSENT", "AWAITINGRESPONSE", "NEGOTIATION"].includes(norm(quote?.status));
}

function isWonQuotationStatus(quote) {
  return ["APPROVED", "WON", "CONFIRMED"].includes(norm(quote?.status));
}

function salesKpi(label, value, trend, caption, tone = "") {
  return `
    <article class="sales-kpi ${tone}">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value)}</strong>
      <small>${escapeHtml(trend)} ${escapeHtml(caption)}</small>
    </article>
  `;
}

function salesLeadsHtml() {
  const rawRows = salesData().leads || [];
  const normalizedRows = rawRows.map((lead, index) => normalizeSalesLead(lead, index));
  const searchedRows = salesLeadSearch(normalizedRows);
  const filteredRows = salesLeadAdvancedFilter(searchedRows);
  const mainRows = salesLeadViewMode === "board" || salesLeadShowsClosedRows() ? filteredRows : filteredRows.filter(lead => !salesLeadIsClosedStatus(lead));
  const rows = salesLeadViewMode === "board" ? mainRows : salesLeadTabFilter(mainRows);
  if (salesLeadViewMode === "split" && !salesLeadDetailId && rows.length) salesLeadDetailId = rows[0].id;
  const selected = salesLeadDetailId ? normalizedRows.find(lead => lead.id === salesLeadDetailId) : null;
  const stats = salesLeadStats(normalizedRows);
  const detailOpen = salesLeadViewMode === "table" && !!selected && !!salesLeadDetailId;
  return `
    <section class="sales-leads-page">
      <div class="pipeline-header">
        <div>
          <h2>Leads &amp; Enquiry Pipeline</h2>
          <p>Track HVAC enquiries, quotations, follow-ups and project opportunities.</p>
        </div>
        <div class="pipeline-actions">
          <div class="pipeline-search"><input data-sales-search value="${escapeHtml(salesSearchQuery)}" placeholder="Search by customer, project, enquiry no..."><span>Search</span></div>
          <button class="sales-secondary" data-sales-lead-filter-toggle>Filters</button>
          <button class="sales-primary" data-sales-action="new-lead">+ New Enquiry</button>
        </div>
      </div>
      <div class="pipeline-kpis">
        ${salesPipelineKpi("Open Enquiries", stats.open, "Active enquiries", "blue")}
        ${salesPipelineKpi("Quotation Pending", stats.quotePending, "Quotes not prepared", "orange")}
        ${salesPipelineKpi("Follow-ups Due", stats.followDue, "Due this week", "purple")}
        ${salesPipelineKpi("Pipeline Value", salesCompactNumber(stats.pipelineValue), "Total estimated value (AED)", "green")}
        ${salesPipelineKpi("Job in Hand Value", salesCompactNumber(stats.jobInHandValue), "Confirmed jobs (AED)", "blue")}
        ${salesPipelineKpi("Tender Value", salesCompactNumber(stats.tenderValue), "Tender stage value (AED)", "orange")}
      </div>
      ${salesLeadFiltersOpen ? salesLeadFilterPanel() : ""}
      <div class="pipeline-body ${detailOpen ? "has-detail" : ""} ${salesLeadViewMode !== "table" ? `lead-view-${salesLeadViewMode}` : ""}">
        <section class="pipeline-table-card quotation-table-card">
          <div class="pipeline-tabs-row">
            <div class="pipeline-tabs">
              ${salesLeadTabButton("all", "All Enquiries")}
              ${salesLeadTabButton("quotePending", "Quotation Pending")}
              ${salesLeadTabButton("followDue", "Follow-up Due")}
              ${salesLeadTabButton("tender", "Tender Jobs")}
              ${salesLeadTabButton("jobInHand", "Job in Hand")}
              ${salesLeadTabButton("lost", "Lost / Closed")}
            </div>
            <div class="lead-view-switcher">
              ${salesLeadViewButton("table", "Table")}
              ${salesLeadViewButton("split", "Split")}
              ${salesLeadViewButton("board", "Board")}
            </div>
          </div>
          ${salesLeadViewMode === "split" ? salesLeadSplitViewHtml(rows, selected) : salesLeadViewMode === "board" ? salesLeadBoardViewHtml(rows) : salesLeadTableViewHtml(rows)}
          <div class="pipeline-footer">Showing ${rows.length} of ${normalizedRows.length} enquiries</div>
        </section>
        ${detailOpen ? salesLeadDetailPanel(selected) : ""}
      </div>
    </section>
  `;
}

function salesPipelineKpi(label, value, caption, tone = "blue") {
  return `
    <article class="pipeline-kpi ${tone}">
      <div class="pipeline-kpi-icon">${salesPipelineKpiIcon(label)}</div>
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(String(value))}</strong>
      <small>${escapeHtml(caption)}</small>
    </article>
  `;
}

function salesPipelineKpiIcon(label) {
  const key = norm(label);
  if (key.includes("QUOTATION")) return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v5h5"/></svg>`;
  if (key.includes("FOLLOW")) return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v3M17 4v3M4 9h16M6 6h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><path d="M15 14h3v3"/></svg>`;
  if (key.includes("PIPELINE")) return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V5"/><path d="M4 19h16"/><path d="m7 15 4-4 3 3 5-7"/><path d="M16 7h3v3"/></svg>`;
  if (key.includes("JOB")) return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1"/><path d="M4 8h16v11H4z"/><path d="M4 13h16"/></svg>`;
  if (key.includes("TENDER")) return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h8v14H8z"/><path d="M10 9h4M10 13h4"/><path d="m16 17 4 4"/></svg>`;
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14v10H5z"/><path d="M8 8V6h8v2"/><path d="M8 13h8"/></svg>`;
}

function salesLeadRow(lead) {
  const customerLines = [lead.contactName, lead.contactNumber].filter(Boolean).map(value => `<span>${escapeHtml(value)}</span>`).join("");
  return `
    <tr class="${lead.id === salesLeadDetailId ? "selected" : ""}" data-sales-lead-row="${escapeHtml(lead.id)}">
      <td><button class="pipeline-link" data-sales-action="view-lead" data-sales-id="${escapeHtml(lead.id)}">${escapeHtml(lead.enquiryNo)}</button><br><span>${escapeHtml(lead.receivedDate)}</span></td>
      <td><div class="pipeline-cell-stack"><strong class="pipeline-customer">${escapeHtml(lead.customer)}</strong>${customerLines}</div></td>
      <td><strong class="pipeline-project-description">${escapeHtml(lead.projectDescription)}</strong><span class="pipeline-project-location">${escapeHtml(lead.plotNo || lead.location)}</span></td>
      <td>${salesProductBadge(lead.productType)}</td>
      <td>${salesBadge(lead.status)}</td>
      <td>${lead.estimatedValue ? Number(lead.estimatedValue).toLocaleString("en-AE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "-"}</td>
      <td>${escapeHtml(lead.salesPerson)}</td>
      <td>${rowMenu([
            { label: "View", action: "view-lead", id: lead.id },
            { label: "Edit", action: "edit-lead", id: lead.id },
            { label: "Create Costing", action: "lead-costing", id: lead.id },
            { label: "Create Customer", action: "lead-to-customer", id: lead.id },
            { label: "Create Workflow", action: "lead-create-workflow", id: lead.id },
            { label: "Add Follow-up", action: "lead-add-follow-up", id: lead.id },
            { label: "Delete", action: "delete-lead", id: lead.id, danger: true }
          ])}</td>
    </tr>
  `;
}

function salesLeadTableViewHtml(rows) {
  return `
    <div class="pipeline-table-wrap">
      <table class="sales-table quotation-table sales-pipeline-table">
        <thead><tr><th>Enquiry No</th><th>Customer / Contractor</th><th>Project / Description</th><th>Product Type</th><th>Status</th><th>Value (AED)</th><th>Sales Person</th><th>Actions</th></tr></thead>
        <tbody>${rows.map(lead => salesLeadRow(lead)).join("") || `<tr><td colspan="8" class="pipeline-empty">No enquiries found.</td></tr>`}</tbody>
      </table>
    </div>
  `;
}

function salesLeadViewButton(mode, label) {
  return `<button class="${salesLeadViewMode === mode ? "active" : ""}" data-sales-lead-view="${escapeHtml(mode)}">${salesPipelineSmallIcon(mode)}${escapeHtml(label)}</button>`;
}

function salesPipelineSmallIcon(mode) {
  if (mode === "split") return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h7v14H4z"/><path d="M13 5h7v14h-7z"/></svg>`;
  if (mode === "board") return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h4v14H4z"/><path d="M10 5h4v14h-4z"/><path d="M16 5h4v14h-4z"/></svg>`;
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/><path d="M8 5v14"/></svg>`;
}

function salesLeadSplitViewHtml(rows, selected) {
  return `
    <div class="lead-split-view">
      <div class="lead-split-list">
        <div class="lead-split-search"><span>Search</span><input data-sales-search value="${escapeHtml(salesSearchQuery)}" placeholder="Search enquiries"></div>
        <div class="lead-split-items">
          ${rows.map(lead => salesLeadSplitItem(lead)).join("") || `<div class="pipeline-empty">No enquiries found.</div>`}
        </div>
      </div>
      <div class="lead-split-detail">
        ${selected ? salesLeadSplitDetailHtml(selected) : `<div class="pipeline-empty">Select an enquiry to view details.</div>`}
      </div>
    </div>
  `;
}

function salesLeadSplitItem(lead) {
  return `
    <button class="lead-split-item ${lead.id === salesLeadDetailId ? "active" : ""}" data-sales-lead-select="${escapeHtml(lead.id)}">
      <span class="lead-card-icon">${salesPipelineKpiIcon("Open Enquiries")}</span>
      <span class="lead-split-item-main">
        <strong>${escapeHtml(lead.enquiryNo)}</strong>
        <b>${escapeHtml(lead.customer || "-")}</b>
        <small>${escapeHtml(lead.projectDescription || "-")}</small>
      </span>
      <span class="lead-split-item-meta">
        ${salesProductBadge(lead.productType)}
        ${salesBadge(lead.status)}
        <small>${escapeHtml(lead.receivedDate || "")}</small>
      </span>
    </button>
  `;
}

function salesLeadBoardViewHtml(rows) {
  const groups = salesLeadBoardGroups();
  return `
    <div class="lead-board-view">
      ${groups.map(group => {
        const groupRows = rows.filter(lead => salesLeadBoardGroupKey(lead) === group.key);
        return `
          <section class="lead-board-column ${escapeHtml(group.tone)}" data-lead-board-drop="${escapeHtml(group.key)}" data-lead-board-status="${escapeHtml(group.status)}">
            <div class="lead-board-column-head">
              <h4><span class="lead-board-column-icon ${escapeHtml(group.key)}" aria-hidden="true"></span>${escapeHtml(group.label)}</h4>
              <span>${groupRows.length}</span>
            </div>
            <div class="lead-board-cards">
              ${groupRows.map(lead => salesLeadBoardCard(lead)).join("") || `<div class="lead-board-empty"><span class="lead-board-empty-icon ${escapeHtml(group.key)}" aria-hidden="true"></span><span>No enquiries</span></div>`}
            </div>
          </section>
        `;
      }).join("")}
    </div>
  `;
}

function salesLeadBoardGroups() {
  return [
    { key: "new", label: "1. New Enquiry", tone: "blue", status: "New Enquiry" },
    { key: "negotiation", label: "2. Negotiation", tone: "green", status: "Negotiation" },
    { key: "follow", label: "3. Follow-up Due", tone: "purple", status: "Follow-up" },
    { key: "quote", label: "4. Quote Sent", tone: "orange", status: "Quote Sent" },
    { key: "order", label: "5. Order Received", tone: "blue", status: "Order Received" },
    { key: "closed", label: "6. Lost/Closed", tone: "gray", status: "Lost/Closed" }
  ];
}

function salesLeadBoardGroupKey(lead) {
  const status = norm(normalizeLeadStatus(lead.status));
  if (salesLeadIsLostStatus(lead)) return "closed";
  if (["COMPLETED", "CLOSED", "ONHOLD"].includes(status)) return "closed";
  if (["NEWENQUIRY", "SELECTIONPENDING", "QUOTEPENDING"].includes(status)) return "new";
  if (["QUOTESENT", "QUOTATIONSENT"].includes(status)) return "quote";
  if (["FOLLOWUP", "FOLLOWUPDUE", "REVISIONREQUIRED"].includes(status)) return "follow";
  if (["NEGOTIATION", "TENDER", "JOBINHAND"].includes(status)) return "negotiation";
  if (status === "ORDERRECEIVED") return "order";
  return "new";
}

function salesLeadBoardCard(lead) {
  const amount = Number(lead.estimatedValue);
  return `
    <article class="lead-board-card" draggable="true" data-lead-board-card="${escapeHtml(lead.id)}">
      <div class="lead-board-card-head">
        <button class="pipeline-link" data-sales-action="view-lead" data-sales-id="${escapeHtml(lead.id)}">${escapeHtml(lead.enquiryNo)}</button>
        ${salesProductBadge(lead.productType)}
      </div>
      <div class="lead-board-card-content">
        <strong>${escapeHtml(lead.customer || "-")}</strong>
        <p>${escapeHtml(lead.projectDescription || "")}</p>
      </div>
      <div class="lead-board-meta">
        <span class="lead-board-meta-row lead-board-amount">${Number.isFinite(amount) && amount > 0 ? `<img src="/assets/dx-icons/coins.svg" alt="" aria-hidden="true"><span>${amount.toLocaleString("en-US")} AED</span>` : ""}</span>
        <span class="lead-board-meta-row"><img src="/assets/maintenance-icons/calendar-days.svg" alt="" aria-hidden="true"><span>${escapeHtml(lead.receivedDate || "-")}</span></span>
        <span class="lead-board-meta-row"><img src="/assets/maintenance-icons/user-round.svg" alt="" aria-hidden="true"><span>${escapeHtml(lead.salesPerson || "-")}</span></span>
      </div>
    </article>
  `;
}

function salesLeadSplitDetailHtml(lead) {
  return `
    <div class="lead-split-detail-head">
      <span class="lead-card-icon">${salesPipelineKpiIcon("Open Enquiries")}</span>
      <div>
        <h3>${escapeHtml(lead.enquiryNo)}</h3>
        <p>Last updated: ${escapeHtml(lead.lastUpdated || lead.receivedDate)}${lead.updatedBy ? ` by ${escapeHtml(lead.updatedBy)}` : ""}</p>
      </div>
      ${salesBadge(lead.status)}
    </div>
    <div class="lead-split-detail-grid">
      ${salesLeadSplitInfoCard("Enquiry Information", [
        ["Sales Person", lead.salesPerson],
        ["S. No", lead.sNo],
        ["Enquiry No", lead.enquiryNo],
        ["Date Enquiry Received", lead.receivedDate],
        ["Date Enquiry Quoted", lead.quotedDate],
        ["Quote No", lead.quoteNo],
        ["Selection & Quote Prepared By", lead.preparedBy]
      ])}
      ${salesLeadSplitInfoCard("Customer & Project", [
        ["Customer", lead.customer],
        ["Project / Description", lead.projectDescription],
        ["Plot No", lead.plotNo],
        ["Client", lead.client],
        ["Main Contractor", lead.mainContractor],
        ["Consultant", lead.consultant],
        ["AC Contractor", lead.acContractor],
        ["Contact Name", lead.contactName],
        ["Contact Number", lead.contactNumber]
      ])}
      ${salesLeadSplitInfoCard("Product & Commercial", [
        ["Product Type", lead.productType],
        ["Scope", lead.scope],
        ["Status", lead.status],
        ["Tentative Finalizing Month", lead.finalizingMonth],
        ["Estimated Value (AED)", lead.estimatedValue ? Number(lead.estimatedValue).toLocaleString("en-US") : ""],
        ["Daikin Purchase Value (AED)", lead.daikinPurchaseValue ? Number(lead.daikinPurchaseValue).toLocaleString("en-US") : ""],
        ["Competitors", lead.competitors]
      ])}
      ${lead.orderBookNo || lead.projectName || lead.projectNo || lead.selectionNo ? salesLeadSplitInfoCard("Order Details", [
        ["Order Book No", lead.orderBookNo],
        ["Project Name", lead.projectName],
        ["Project No", lead.projectNo],
        ["Selection No", lead.selectionNo]
      ]) : ""}
      <section class="lead-split-info-card lead-split-history-card">
        <h4>Follow-up History</h4>
        <table>
          <colgroup><col><col><col></colgroup>
          <thead><tr><th>Date</th><th>Type</th><th>Note</th></tr></thead>
          <tbody>
            ${(lead.followUps || []).map((item, index) => `<tr><td>${escapeHtml(item.date || "-")}</td><td>${escapeHtml(item.type || "-")}</td><td>${escapeHtml(item.note || "-")}<button class="lead-follow-delete" data-sales-action="delete-lead-follow-up" data-sales-id="${escapeHtml(lead.id)}" data-follow-index="${index}" title="Delete follow-up">x</button></td></tr>`).join("") || `<tr><td colspan="3">No follow-up history yet.</td></tr>`}
          </tbody>
        </table>
      </section>
      ${salesLeadSplitInfoCard("Next Follow-up", [
        ["Next Follow-up Date", lead.nextFollowUpDate],
        ["Follow-up Type", lead.followUpType],
        ["Follow-up Note", lead.followUpNote],
        ["Priority", lead.priority]
      ], "lead-split-next-card")}
    </div>
    <div class="lead-split-actions">
      <button class="sales-secondary" data-sales-action="edit-lead" data-sales-id="${escapeHtml(lead.id)}">Edit Enquiry</button>
      <button class="sales-secondary" data-sales-action="lead-add-follow-up" data-sales-id="${escapeHtml(lead.id)}">Add Follow-up</button>
      <button class="sales-primary" data-sales-action="lead-quote" data-sales-id="${escapeHtml(lead.id)}">Create Quotation</button>
    </div>
  `;
}

function salesLeadSplitInfoCard(title, rows, extraClass = "") {
  return `
    <section class="lead-split-info-card ${escapeHtml(extraClass)}">
      <h4>${escapeHtml(title)}</h4>
      <dl>${rows.map(([label, value]) => `<div class="${label === "Project / Description" ? "lead-split-description-field" : ""}"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value || "-")}</dd></div>`).join("")}</dl>
    </section>
  `;
}

function salesLeadDetailPanel(lead) {
  return `
    <aside class="pipeline-detail">
      ${salesLeadDetailContent(lead)}
    </aside>
  `;
}

function salesLeadDetailContent(lead, options = {}) {
  const close = options.close !== false;
  return `
      <div class="pipeline-detail-head">
        <div class="pipeline-detail-title">
          <h3>${escapeHtml(lead.enquiryNo)}</h3>
          ${salesBadge(lead.status)}
        </div>
        ${close ? `<button class="mini-button" data-sales-action="close-lead-detail">X</button>` : ""}
      </div>
      <div class="pipeline-detail-meta">
        <p>Last updated: ${escapeHtml(lead.lastUpdated || lead.receivedDate)}${lead.updatedBy ? ` by ${escapeHtml(lead.updatedBy)}` : ""}</p>
        <div class="pipeline-detail-actions">
          ${rowMenu([
            { label: "View", action: "view-lead", id: lead.id },
            { label: "Edit", action: "edit-lead", id: lead.id },
            { label: "Create Costing", action: "lead-costing", id: lead.id },
            { label: "Add Follow-up", action: "lead-add-follow-up", id: lead.id },
            { label: "More", action: "lead-more", id: lead.id }
          ])}
        </div>
      </div>
      ${salesDetailSection("Enquiry Information", [
        ["Sales Person", lead.salesPerson],
        ["S. No", lead.sNo],
        ["Enquiry No", lead.enquiryNo],
        ["Date Enquiry Received", lead.receivedDate],
        ["Date Enquiry Quoted", lead.quotedDate],
        ["Quote No", lead.quoteNo],
        ["Selection & Quote Prepared By", lead.preparedBy]
      ])}
      ${salesDetailSection("Customer & Project", [
        ["Customer", lead.customer],
        ["Project / Description", lead.projectDescription],
        ["Plot No", lead.plotNo],
        ["Client", lead.client],
        ["Main Contractor", lead.mainContractor],
        ["Consultant", lead.consultant],
        ["AC Contractor", lead.acContractor],
        ["Contact Name", lead.contactName],
        ["Contact Number", lead.contactNumber]
      ])}
      ${salesDetailSection("Product & Commercial", [
        ["Product Type", lead.productType],
        ["Scope", lead.scope],
        ["Status", lead.status],
        ["Tentative Finalizing Month", lead.finalizingMonth],
        ["Estimated Value (AED)", lead.estimatedValue ? Number(lead.estimatedValue).toLocaleString("en-US") : ""],
        ["Daikin Purchase Value (AED)", lead.daikinPurchaseValue ? Number(lead.daikinPurchaseValue).toLocaleString("en-US") : ""],
        ["Competitors", lead.competitors]
      ])}
      ${lead.orderBookNo || lead.projectName || lead.projectNo || lead.selectionNo ? salesDetailSection("Order Details", [
        ["Order Book No", lead.orderBookNo],
        ["Project Name", lead.projectName],
        ["Project No", lead.projectNo],
        ["Selection No", lead.selectionNo]
      ]) : ""}
      <section class="pipeline-detail-section">
        <h4>Follow-up History</h4>
        <div class="pipeline-history">
          ${(lead.followUps || []).map(item => `<div><strong>${escapeHtml(item.date)}</strong><span>${escapeHtml(item.type)}</span><p>${escapeHtml(item.note)}</p><small>${escapeHtml(item.updatedBy)}</small></div>`).join("") || `<p class="pipeline-muted">No follow-up history yet.</p>`}
        </div>
      </section>
      ${salesDetailSection("Next Follow-up", [
        ["Next Follow-up Date", lead.nextFollowUpDate],
        ["Follow-up Type", lead.followUpType],
        ["Follow-up Note", lead.followUpNote],
        ["Priority", lead.priority]
      ])}
  `;
}

function salesDetailSection(title, rows) {
  return `
    <section class="pipeline-detail-section">
      <h4>${escapeHtml(title)}</h4>
      <dl>${rows.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value || "-")}</dd></div>`).join("")}</dl>
    </section>
  `;
}

function salesLeadTabButton(tab, label) {
  return `<button class="${salesLeadTab === tab ? "active" : ""}" data-sales-lead-tab="${escapeHtml(tab)}">${escapeHtml(label)}</button>`;
}

function salesLeadFilterPanel() {
  const productOptions = ["", ...salesProductTypes()];
  const statusOptions = ["", ...salesLeadStatuses()];
  const salesPeople = ["", ...uniqueValues((salesData().leads || []).map((lead, index) => normalizeSalesLead(lead, index).salesPerson))];
  const customers = ["", ...uniqueValues((salesData().leads || []).map((lead, index) => normalizeSalesLead(lead, index).customer))];
  return `
    <section class="pipeline-filter-panel">
      ${salesFilterSelect("salesPerson", "Sales Person", salesPeople)}
      ${salesFilterSelect("productType", "Product Type", productOptions)}
      ${salesFilterSelect("status", "Status", statusOptions)}
      <label>Date Received<input type="date" data-sales-lead-filter-field="receivedDate" value="${nativeDateValue(salesLeadFilters.receivedDate)}"></label>
      <label>Finalizing Month<input data-sales-lead-filter-field="finalizingMonth" placeholder="May 2026" value="${escapeHtml(salesLeadFilters.finalizingMonth)}"></label>
      <label>Min Value<input data-sales-lead-filter-field="minValue" inputmode="decimal" value="${escapeHtml(salesLeadFilters.minValue)}"></label>
      <label>Max Value<input data-sales-lead-filter-field="maxValue" inputmode="decimal" value="${escapeHtml(salesLeadFilters.maxValue)}"></label>
      ${salesFilterSelect("customer", "Customer", customers)}
      ${salesFilterSelect("flag", "Type", ["", "Tender", "Job in Hand", "Lost"])}
      <div class="pipeline-filter-actions">
        <button class="sales-secondary" data-sales-action="clear-lead-filters">Clear</button>
        <button class="sales-secondary" data-sales-export="leads">Export CSV</button>
      </div>
    </section>
  `;
}

function salesFilterSelect(key, label, options) {
  return `<label>${escapeHtml(label)}<select data-sales-lead-filter-field="${escapeHtml(key)}">${options.map(option => `<option value="${escapeHtml(option)}" ${salesLeadFilters[key] === option ? "selected" : ""}>${escapeHtml(option || "All")}</option>`).join("")}</select></label>`;
}

function normalizeSalesLead(lead = {}, index = 0) {
  const status = normalizeLeadStatus(lead.status);
  const customer = cleanDisplay(lead.customer || lead.contractor || "");
  const projectDescription = cleanDisplay(lead.projectDescription || lead.project || lead.requirement || "");
  const contactName = cleanDisplay(lead.contactName || lead.contact || (lead.customer && lead.customer.startsWith("Mr.") ? lead.customer : ""));
  const contactNumber = cleanDisplay(lead.contactNumber || lead.phone || "");
  const followUps = Array.isArray(lead.followUps) ? lead.followUps : lead.followUp ? [{
    date: formatSalesDateInput(lead.followUp),
    type: cleanDisplay(lead.followUpType || "Call"),
    note: cleanDisplay(lead.followUpNote || lead.priority || "Follow-up planned"),
    updatedBy: cleanDisplay(lead.updatedBy || lead.salesPerson || "")
  }] : [];
  const receivedDate = formatSalesDateInput(lead.receivedDate || lead.dateEnquiryReceived || lead.date || lead.createdAt || "");
  return {
    ...lead,
    id: lead.id || `lead-${index + 1}`,
    sNo: cleanDisplay(lead.sNo || lead.serialNo || String(index + 1)),
    enquiryNo: cleanDisplay(lead.enquiryNo || `EN${String(new Date().getFullYear()).slice(-2)}-${String(1000 + index + 1)}`),
    salesPerson: cleanDisplay(lead.salesPerson || lead.engineer || currentUser?.name || ""),
    customer,
    contractor: cleanDisplay(lead.contractor || customer),
    projectDescription,
    plotNo: cleanDisplay(lead.plotNo || lead.location || ""),
    location: cleanDisplay(lead.location || ""),
    client: cleanDisplay(lead.client || ""),
    mainContractor: cleanDisplay(lead.mainContractor || ""),
    consultant: cleanDisplay(lead.consultant || ""),
    acContractor: cleanDisplay(lead.acContractor || ""),
    contactName,
    contactNumber,
    productType: cleanDisplay(lead.productType || inferLeadProductType(lead.projectType || lead.requirement || "")),
    scope: cleanDisplay(lead.scope || lead.scopeNotes || lead.projectType || ""),
    status,
    estimatedValue: salesNumber(lead.estimatedValue ?? lead.value ?? lead.amount),
    daikinPurchaseValue: salesNumber(lead.daikinPurchaseValue ?? lead.daikinPurchase),
    quoteNo: cleanDisplay(lead.quoteNo || lead.quotationNo || ""),
    orderBookId: cleanDisplay(lead.orderBookId || ""),
    orderBookNo: cleanDisplay(lead.orderBookNo || ""),
    statusBeforeOrder: cleanDisplay(lead.statusBeforeOrder || ""),
    orderAutoDisabled: lead.orderAutoDisabled === true,
    projectName: cleanDisplay(lead.projectName || ""),
    projectNo: cleanDisplay(lead.projectNo || ""),
    selectionNo: cleanDisplay(lead.selectionNo || ""),
    quotedDate: formatSalesDateInput(lead.quotedDate || lead.dateEnquiryQuoted || ""),
    preparedBy: cleanDisplay(lead.preparedBy || lead.selectionPreparedBy || ""),
    finalizingMonth: cleanDisplay(lead.finalizingMonth || lead.tentativeFinalizingMonth || ""),
    competitors: cleanDisplay(lead.competitors || ""),
    followUps,
    nextFollowUpDate: formatSalesDateInput(lead.nextFollowUpDate || lead.followUp || ""),
    followUpType: cleanDisplay(lead.followUpType || ""),
    followUpNote: cleanDisplay(lead.followUpNote || ""),
    priority: cleanDisplay(lead.priority || ""),
    receivedDate,
    lastUpdated: formatSalesDateInput(lead.lastUpdated || lead.updatedAt || receivedDate),
    updatedBy: cleanDisplay(lead.updatedBy || lead.salesPerson || "")
  };
}

function cleanDisplay(value) {
  return String(value ?? "").trim();
}

function salesNumber(value) {
  const numeric = Number(String(value ?? "").replace(/[^\d.-]/g, ""));
  return Number.isFinite(numeric) ? numeric : 0;
}

function normalizeLeadStatus(status) {
  const text = cleanDisplay(status);
  const key = norm(text);
  if (!key) return "New Enquiry";
  if (key.includes("NEW LEAD")) return "New Enquiry";
  if (key === "LOST") return "Lost/Closed";
  if (key.includes("CONTACTED") || key.includes("SITE VISIT")) return "Selection Pending";
  if (key.includes("QUOTATION NEEDED") || key.includes("QUOTE PENDING")) return "Quote Pending";
  if (key === "SENT" || key.includes("QUOTE SENT") || key.includes("QUOTATION SENT")) return "Quote Sent";
  if (key.includes("WON") || key.includes("CONFIRMED") || key.includes("APPROVED")) return "Job in Hand";
  return text;
}

function inferLeadProductType(value) {
  const text = norm(value);
  if (text.includes("FAHU")) return "VRV + FAHU";
  if (text.includes("AHU")) return "VRV + AHU";
  if (text.includes("VRV")) return "VRV";
  if (text.includes("DX")) return "DX";
  if (text.includes("CHW")) return "CHW";
  if (text.includes("AIR")) return "AIRSIDE";
  return "";
}

function salesProductTypes() {
  return ["DX", "VRV", "CHW", "VRV + FAHU", "VRV + AHU", "VRV + DX", "Other"];
}

function salesLeadStatuses() {
  return ["New Enquiry", "Quote Pending", "Negotiation", "Tender", "Job in Hand", "Follow-up", "Quote Sent", "Order Received", "Lost/Closed"];
}

function salesFollowUpTypes() {
  return ["Call", "WhatsApp", "Email", "Meeting", "Site Visit"];
}

function salesProductBadge(productType) {
  const key = String(productType || "Other").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `<span class="sales-product ${key}">${escapeHtml(productType || "Other")}</span>`;
}

function salesLeadStats(rows) {
  const active = rows.filter(lead => !salesLeadIsClosedStatus(lead) && lead.status !== "Job in Hand");
  const quotePending = rows.filter(lead => ["Selection Pending", "Quote Pending"].includes(lead.status));
  const followDue = rows.filter(lead => ["Quote Sent", "Follow-up", "Negotiation"].includes(lead.status) && isLeadFollowDue(lead));
  const pipelineValue = active.reduce((sum, lead) => sum + Number(lead.estimatedValue || 0), 0);
  const jobInHandValue = rows.filter(lead => lead.status === "Job in Hand").reduce((sum, lead) => sum + Number(lead.estimatedValue || 0), 0);
  const tenderValue = rows.filter(lead => lead.status === "Tender").reduce((sum, lead) => sum + Number(lead.estimatedValue || 0), 0);
  return { open: active.length, quotePending: quotePending.length, followDue: followDue.length, pipelineValue, jobInHandValue, tenderValue };
}

function isLeadFollowDue(lead) {
  const date = parseSalesDate(lead.nextFollowUpDate);
  if (!date) return false;
  const diffDays = Math.floor((date - salesStartOfToday()) / 86400000);
  return diffDays <= 7;
}

function salesLeadTabFilter(rows) {
  if (salesLeadTab === "quotePending") return rows.filter(lead => ["Selection Pending", "Quote Pending"].includes(lead.status));
  if (salesLeadTab === "followDue") return rows.filter(lead => ["Quote Sent", "Follow-up", "Negotiation"].includes(lead.status) && isLeadFollowDue(lead));
  if (salesLeadTab === "tender") return rows.filter(lead => lead.status === "Tender");
  if (salesLeadTab === "jobInHand") return rows.filter(lead => lead.status === "Job in Hand");
  if (salesLeadTab === "lost") return rows.filter(lead => salesLeadIsClosedStatus(lead) || lead.status === "On Hold");
  return rows;
}

function salesLeadShowsClosedRows() {
  return !!salesSearchQuery.trim() || salesLeadTab !== "all" || Object.values(salesLeadFilters).some(value => String(value || "").trim());
}

function salesLeadIsClosedStatus(lead) {
  const status = norm(lead?.status);
  return ["COMPLETED", "LOST", "CLOSED", "LOSTCLOSED", "LOST/CLOSED"].includes(status);
}

function salesLeadIsLostStatus(lead) {
  const status = norm(normalizeLeadStatus(lead?.status));
  return ["LOST", "LOSTCLOSED", "LOST/CLOSED"].includes(status);
}

function salesLeadSearch(rows) {
  const q = salesSearchQuery.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter(lead => [
    lead.customer, lead.projectDescription, lead.enquiryNo, lead.quoteNo, lead.contactName,
    lead.productType, lead.status, lead.salesPerson
  ].join(" ").toLowerCase().includes(q));
}

function salesLeadAdvancedFilter(rows) {
  return rows.filter(lead => {
    if (salesLeadFilters.salesPerson && lead.salesPerson !== salesLeadFilters.salesPerson) return false;
    if (salesLeadFilters.productType && lead.productType !== salesLeadFilters.productType) return false;
    if (salesLeadFilters.status && lead.status !== salesLeadFilters.status) return false;
    if (salesLeadFilters.customer && lead.customer !== salesLeadFilters.customer) return false;
    if (salesLeadFilters.receivedDate && formatSalesDateInput(lead.receivedDate) !== formatSalesDateInput(salesLeadFilters.receivedDate)) return false;
    if (salesLeadFilters.finalizingMonth && !norm(lead.finalizingMonth).includes(norm(salesLeadFilters.finalizingMonth))) return false;
    if (salesLeadFilters.minValue && Number(lead.estimatedValue || 0) < Number(salesLeadFilters.minValue)) return false;
    if (salesLeadFilters.maxValue && Number(lead.estimatedValue || 0) > Number(salesLeadFilters.maxValue)) return false;
    if (salesLeadFilters.flag === "Tender" && lead.status !== "Tender") return false;
    if (salesLeadFilters.flag === "Job in Hand" && lead.status !== "Job in Hand") return false;
    if (salesLeadFilters.flag === "Lost" && !salesLeadIsClosedStatus(lead)) return false;
    return true;
  });
}

function uniqueValues(values) {
  return [...new Set(values.map(value => cleanDisplay(value)).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

function salesCustomerNames() {
  return (salesData().customers || []).map(customer => customer.name).filter(Boolean);
}

function findSalesCustomerByName(name) {
  const target = norm(name);
  if (!target) return null;
  return (salesData().customers || []).find(customer => norm(customer.name) === target) || null;
}

function requireSavedSalesCustomer(name, context = "Customer") {
  const customer = findSalesCustomerByName(name);
  if (!customer) {
    alert(`${context} must be selected from the saved Customer Database.`);
    return null;
  }
  return customer;
}

function salesCustomersHtml() {
  const data = salesData();
  const customers = data.customers || [];
  const rows = salesFilter(customers, ["name", "type", "contact", "phone", "email", "address", "detail", "trn", "salesPerson"]);
  const commercialCount = customers.filter(customer => customerTypeKey(customer) === "commercial").length;
  const residentialCount = customers.filter(customer => customerTypeKey(customer) === "residential").length;
  const quotationTotal = (data.quotations || []).reduce((sum, quote) => sum + Number(quote.amount || 0), 0);
  const revenuePerClient = customers.length ? quotationTotal / customers.length : 0;
  return `
    ${salesPageHeader("Customer Database", "Customer and company records for the Sales Desk.", `<button class="sales-secondary" data-sales-export="customers">Export CSV</button><button class="sales-primary" data-sales-action="add-customer">Add Customer</button>`)}
    <div class="sales-kpi-grid">
      ${salesKpi("Total Customers", customers.length.toLocaleString(), "Live", "records")}
      ${salesKpi("Commercial Clients", commercialCount.toLocaleString(), "Active", "accounts", "success")}
      ${salesKpi("Residential Clients", residentialCount.toLocaleString(), "Private", "customers")}
      ${salesKpi("Revenue / Client", salesCompactMoney(revenuePerClient), "Average", "value")}
    </div>
    <section class="quotation-table-card sales-customers-card">
      <table class="sales-table quotation-table sales-customers-table">
        <colgroup>
          <col class="customer-name-col">
          <col class="customer-contact-col">
          <col class="customer-address-col">
          <col class="customer-trn-col">
          <col class="customer-sales-col">
          <col class="customer-actions-col">
        </colgroup>
        <thead><tr><th>Customer / Company Name</th><th>Contact Person</th><th>Address</th><th>TRN Number</th><th>Sales Person</th><th>Actions</th></tr></thead>
        <tbody>${rows.map(customer => `
          <tr>
            <td><strong>${escapeHtml(customer.name || "-")}</strong><span class="customer-subline">${escapeHtml(customer.type || "-")}</span></td>
            <td class="customer-contact-cell">${customer.contact ? `<strong>${escapeHtml(customer.contact)}</strong>` : ""}${customer.phone ? `<span>${escapeHtml(customer.phone)}</span>` : ""}${customer.email ? `<span>${escapeHtml(customer.email)}</span>` : ""}${!customer.contact && !customer.phone && !customer.email ? "-" : ""}</td>
            <td>${escapeHtml(customer.detail || customer.address || "-")}${customer.detail && customer.address && customer.detail !== customer.address ? `<span class="customer-subline">${escapeHtml(customer.address)}</span>` : ""}</td>
            <td>${escapeHtml(customer.trn || "-")}</td>
            <td>${escapeHtml(customer.salesPerson || "-")}</td>
            <td>${rowMenu([
              { label: "History", action: "customer-history", id: customer.id },
              { label: "Edit", action: "edit-customer", id: customer.id },
              { label: "Delete", action: "delete-customer", id: customer.id, danger: true }
            ])}</td>
          </tr>`).join("") || '<tr><td colspan="6" class="sales-customers-empty">No customers found.</td></tr>'}</tbody>
      </table>
      <div class="quotation-table-footer"><span>Showing ${rows.length.toLocaleString()} of ${customers.length.toLocaleString()} customers</span></div>
    </section>
  `;
}

function customerTypeKey(customer) {
  const key = norm(customer?.type);
  if (key.includes("COMMERCIAL")) return "commercial";
  if (key.includes("RESIDENTIAL") || key.includes("PRIVATE") || key.includes("VILLA") || key.includes("APARTMENT")) return "residential";
  return "other";
}

function averageQuotationRevision(quotations = []) {
  const revisions = quotations.map(quote => {
    const revisionText = String(quote.revision || quote.no || "");
    const match = revisionText.match(/R(\d+)|(\d+)\s*Revisions?/i);
    return match ? Number(match[1] || match[2] || 0) : 0;
  });
  if (!revisions.length) return 0;
  return revisions.reduce((sum, value) => sum + value, 0) / revisions.length;
}

function followUpBucket(item) {
  const status = norm(item?.status);
  const due = norm(item?.due);
  const priority = norm(item?.priority);
  if (status.includes("COMPLETED") || status.includes("CONFIRMED")) return "completed";
  if (status.includes("OVERDUE") || due.includes("OVERDUE") || priority.includes("OVERDUE")) return "overdue";
  if (status.includes("TODAY") || due.includes("TODAY") || priority.includes("TODAY")) return "today";
  const date = followUpDate(item);
  if (date) {
    const diffDays = Math.floor((date - salesStartOfToday()) / 86400000);
    if (diffDays < 0) return "overdue";
    if (diffDays === 0) return "today";
    if (diffDays <= 7) return "upcoming";
    return "future";
  }
  return "upcoming";
}

function followUpDate(item) {
  const due = norm(item?.due);
  if (due.includes("TODAY")) return salesStartOfToday();
  const candidates = [item?.date, item?.followUp, item?.due].filter(Boolean);
  for (const value of candidates) {
    const parsed = parseSalesDate(value);
    if (parsed) return parsed;
  }
  return null;
}

function parseSalesDate(value) {
  const text = String(value || "").trim();
  if (!text) return null;
  const clean = text.replace(/(\d+)(st|nd|rd|th)/gi, "$1").replace(/,/g, " ");
  let match = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  match = clean.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (match) return new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]));
  const months = { jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7, sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11 };
  match = clean.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (match && months[match[2].toLowerCase()] !== undefined) return new Date(Number(match[3]), months[match[2].toLowerCase()], Number(match[1]));
  match = clean.match(/^([A-Za-z]+)\s+(\d{1,2})\s+(\d{4})/);
  if (match && months[match[1].toLowerCase()] !== undefined) return new Date(Number(match[3]), months[match[1].toLowerCase()], Number(match[2]));
  const fallback = new Date(text);
  return Number.isNaN(fallback.getTime()) ? null : new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate());
}

function salesStartOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function salesDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatSalesCalendarDate(dateKey) {
  if (dateKey === "No date") return dateKey;
  const date = parseSalesDate(dateKey);
  return date ? date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : dateKey;
}

function formatSalesDateInput(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  const parsed = parseSalesDate(text);
  if (!parsed) return text;
  return `${String(parsed.getDate()).padStart(2, "0")}/${String(parsed.getMonth() + 1).padStart(2, "0")}/${parsed.getFullYear()}`;
}

function nativeDateValue(value) {
  const parsed = parseSalesDate(value);
  return parsed ? salesDateKey(parsed) : "";
}

const SALES_PROJECT_TABS = [
  { key: "all", label: "All Projects" },
  { key: "ongoing", label: "Ongoing" },
  { key: "delivery", label: "Delivery Pending" },
  { key: "completed", label: "Completed" },
];

function salesProjectsHtml() {
  if (salesProjectMode === 'overview' && window.projectWorkspace) return window.projectWorkspace.render();
  if (salesProjectMode === "kanban") salesProjectMode = "list";
  if (!SALES_PROJECT_TABS.some(tab => tab.key === salesProjectFilter)) salesProjectFilter = "all";
  const searchableRows = salesFilter(salesData().projects || [], ["projectNo", "projectId", "name", "customer", "location", "type", "category", "productType", "requirement", "engineer", "status", "scope"]);
  const rows = searchableRows.filter(project => salesProjectMatchesTab(project, salesProjectFilter));
  const selected = salesSelectedProject(rows, searchableRows);
  return `
    ${salesPageHeader("Sales Desk < Projects", "Manage active HVAC projects, BOQ delivery, stock reservation, and project progress.", `<button class="sales-secondary" data-sales-export="projects">Export CSV</button><button class="sales-primary" data-sales-action="new-project">New Project</button>`)}
    <section class="sales-projects-layout ${selected ? "detail-open" : "detail-closed"}">
      <div class="sales-project-list-card">
        <div class="sales-project-tabs">
          ${SALES_PROJECT_TABS.map(tab => `<button class="${salesProjectFilter === tab.key ? "active" : ""}" data-sales-project-filter="${tab.key}">${escapeHtml(tab.label)}</button>`).join("")}
        </div>
        ${salesProjectTableHtml(rows)}
        <div class="sales-project-pagination">
          <span>Showing ${rows.length ? 1 : 0} to ${rows.length} of ${searchableRows.length} projects</span>
          <div><button class="active">1</button><button disabled>2</button><button disabled>3</button></div>
        </div>
      </div>
      ${selected ? salesProjectDetailHtml(selected) : ""}
    </section>
  `;
}

function salesProjectTableHtml(rows) {
  return `
    <table class="sales-table sales-project-table">
      <thead><tr><th>Project No.</th><th>Project & Customer</th><th>Location</th><th>Payment Status</th><th>Sales Person</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>${rows.map(project => {
        const projectNo = salesProjectNo(project);
        return `
        <tr class="${project.id === salesProjectDetailId ? "selected" : ""}">
          <td class="sales-project-number">${escapeHtml(projectNo || "-")}</td>
          <td><strong>${escapeHtml(project.name || projectNo)}</strong><br><span>${escapeHtml(project.customer || "-")}</span></td>
          <td>${escapeHtml(project.location || "-")}</td>
          <td>${salesProjectPaymentHtml(project)}</td>
          <td>${escapeHtml(salesProjectPeople(project) || "-")}</td>
          <td>${salesProjectStatusHtml(project)}</td>
          <td>
            <div class="sales-project-actions">
              ${rowMenu([
                { label: "View", action: "view-project", id: project.id },
                { label: "Edit", action: "edit-project", id: project.id },
                { label: "Delete", action: "delete-project", id: project.id, danger: true }
              ])}
            </div>
          </td>
        </tr>`;
      }).join("") || `<tr><td colspan="7">No projects found.</td></tr>`}</tbody>
    </table>
  `;
}

function salesSelectedProject(rows, allRows) {
  if (!salesProjectDetailId) return null;
  const selected = (allRows || []).find(project => project.id === salesProjectDetailId);
  if (!selected) salesProjectDetailId = "";
  return selected || null;
}

function salesProjectMatchesTab(project, tab) {
  const status = norm(salesProjectCurrentStatus(project));
  if (!tab || tab === "all") return true;
  if (tab === "ongoing") return status !== "COMPLETED";
  if (tab === "delivery") return ["PENDINGDELIVERY", "READYFORDELIVERY", "PARTIALLYDELIVERED", "DELIVERED"].includes(status);
  if (tab === "completed") return status === "COMPLETED";
  return true;
}

function salesProjectNo(project = {}) {
  return project.projectNo || project.projectId || project.no || "";
}

function salesProjectOrderBookNo(project = {}) {
  if (!salesProjectNo(project)) return project.orderBookNo || "";
  const linked = (salesData().orderBook || []).find(order => norm(order.projectNo) === norm(salesProjectNo(project)) && norm(order.customer) === norm(project.customer));
  return linked?.orderNo || project.orderBookNo || "";
}

function salesProjectDivision(project = {}) {
  const orderNo = salesProjectOrderBookNo(project);
  const order = (salesData().orderBook || []).find(item => norm(item.orderNo) === norm(orderNo));
  return order?.division || project.division || (["Trading", "Project/Inst", "Maint/Replace"].includes(project.category) ? project.category : "Project/Inst");
}

function salesProjectPaymentHtml(project = {}) {
  const orderNo = salesProjectOrderBookNo(project);
  const order = (salesData().orderBook || []).find(item => norm(item.orderNo) === norm(orderNo));
  const payment = order || project.linkedOrderPayment;
  if (!orderNo || !payment) return `<span class="sales-project-payment-empty">-</span>`;
  const value = Math.max(0, Number(payment.orderValue || 0));
  const received = Math.max(0, Number(payment.paymentReceived || 0));
  const pending = Math.max(0, value - received);
  const label = pending <= 0.01 ? "Payment Completed" : "Payment Pending";
  return `<div class="sales-project-payment ${pending > 0.01 ? "is-pending" : ""}"><strong>${escapeHtml(salesMoney(pending))}</strong><small>${label}</small></div>`;
}

function salesProjectDeliveryState(project = {}) {
  const rows = salesProjectBoqRows(project).filter(row => row.model || row.modelNo || row.description || Number(row.qty || row.quantity || 0));
  const linkedOrder = (salesData().orderBook || []).find(order => norm(order.orderNo) === norm(salesProjectOrderBookNo(project)));
  if (!rows.length) {
    const selected = linkedOrder?.deliveryStatus || project.status;
    return { status: orderBookDeliveryStatuses().includes(selected) ? selected : "Pending Delivery", readyRemaining: false };
  }
  const pendingByModel = new Map();
  const stockByModel = new Map();
  let delivered = false;
  for (const row of rows) {
    const quantity = Number(row.qty || row.quantity || 0);
    const deliveredQty = salesProjectBoqDeliveredQty(project, row);
    if (deliveredQty > 0) delivered = true;
    const pending = Math.max(0, quantity - deliveredQty);
    if (pending) {
      const model = salesProjectModelNo(row.model || row.modelNo || row.description || "");
      pendingByModel.set(model, (pendingByModel.get(model) || 0) + pending);
      if (model) stockByModel.set(model, Math.max(stockByModel.get(model) || 0, Number(row.stock || 0)));
    }
  }
  if (!pendingByModel.size) {
    const payment = linkedOrder || project.linkedOrderPayment;
    const paid = payment && Number(payment.orderValue || 0) - Number(payment.paymentReceived || 0) <= 0.01;
    return { status: paid ? "Completed" : "Delivered", readyRemaining: false };
  }
  const readyRemaining = [...pendingByModel].every(([model, pending]) => model
    && (inventoryState ? salesProjectStockQty(model) : stockByModel.get(model) || 0) >= pending);
  return { status: delivered ? "Partially Delivered" : readyRemaining ? "Ready for Delivery" : "Pending Delivery", readyRemaining: delivered && readyRemaining };
}

function salesProjectStatus(project = {}) {
  return project.status || "Ongoing";
}

function salesProjectCurrentStatus(project = {}) {
  return salesProjectDeliveryState(project).status;
}

function salesProjectStatusHtml(project = {}) {
  const state = salesProjectDeliveryState(project);
  return `<div class="sales-project-status-cell">${salesBadge(state.status)}${state.readyRemaining ? `<small>Ready for Delivery</small>` : ""}</div>`;
}

function salesProjectPeople(project = {}) {
  const ids = project.ownerIds?.length ? project.ownerIds : project.ownerId ? [project.ownerId] : [];
  const users = appSettings?.users || salesData().settings?.salesPeople || [];
  const names = ids.map((id, index) => users.find(user => user.id === id)?.name || project.salesPersons?.[index] || (id === project.ownerId ? project.salesPerson : "")).filter(Boolean);
  return [...new Set(names)].join(", ") || project.salesPerson || "";
}

function salesProjectAutoStatus(project = {}) {
  return salesProjectCurrentStatus(project);
}

function salesProjectProduct(project = {}) {
  return project.productType || project.requirement || project.category || project.type || "";
}

function salesProjectDetailHtml(project) {
  const boqRows = salesProjectBoqRows(project);
  const deliveryNotes = salesProjectDeliveryNotes(project);
  const linkedQuotations = (salesData().quotations || []).filter(quote => quote.salesProjectId === project.id);
  return `
    <aside class="sales-project-detail-panel order-book-detail" data-project-detail-id="${escapeHtml(project.id || "")}">
      <div class="pipeline-detail-head">
        <div class="pipeline-detail-title">
          <h3>${escapeHtml(project.name || salesProjectNo(project) || "Project")}</h3>
          ${salesProjectStatusHtml(project)}
        </div>
        <button class="mini-button" type="button" data-sales-project-close-detail aria-label="Close project details">X</button>
      </div>
      <div class="pipeline-detail-meta">
        <p>Created Date: ${escapeHtml(formatSalesDateInput(project.date || project.createdDate || ""))}${project.engineer ? ` by ${escapeHtml(project.engineer)}` : ""}</p>
        ${rowMenu([
          { label: "Edit", action: "edit-project", id: project.id },
          { label: "Delete", action: "delete-project", id: project.id, danger: true }
        ])}
      </div>
      ${linkedQuotations.length ? `<section class="pipeline-detail-section"><h4>Quotations</h4>${linkedQuotations.map(quote => `<button type="button" class="sales-project-linked-quote" data-sales-action="view-quote" data-sales-id="${escapeHtml(quote.id)}">${escapeHtml(quote.no || quote.quotationNo || "Quotation")}</button>`).join("")}</section>` : ""}
      <section class="pipeline-detail-section">
        <h4>BOQ / Delivery Details</h4>
        ${salesProjectBoqTableHtml(project, boqRows)}
      </section>
      <section class="pipeline-detail-section">
        <h4>Delivery History</h4>
        ${salesProjectDeliveryHistoryHtml(deliveryNotes, project.directDeliveryUploads || [])}
      </section>
    </aside>
  `;
}

function salesProjectDetailField(label, key, value = "", type = "text", options = []) {
  if (type === "select") {
    const selectedValue = String(value || "");
    return `<label>${escapeHtml(label)}<select data-project-detail-field="${escapeHtml(key)}">${options.map(option => `<option ${selectedValue === option ? "selected" : ""}>${escapeHtml(option)}</option>`).join("")}</select></label>`;
  }
  return `<label>${escapeHtml(label)}<input data-project-detail-field="${escapeHtml(key)}" ${type === "dateText" ? 'type="date"' : ""} value="${type === "dateText" ? nativeDateValue(value) : escapeHtml(value || "")}"></label>`;
}

function salesProjectBoqTableHtml(project, boqRows) {
  const deliveryStarted = boqRows.some(row => salesProjectBoqDeliveredQty(project, row) > 0);
  return `
    <table class="sales-mini-table sales-project-detail-boq-table">
      <thead><tr><th>Model</th><th>Qty</th><th>Delivered Qty</th><th>Pending Qty</th></tr></thead>
      <tbody>${boqRows.map(row => {
        const model = row.model || row.modelNo || "";
        const qty = Number(row.qty || row.quantity || 0) || 0;
        const delivered = salesProjectBoqDeliveredQty(project, row);
        const pending = qty - delivered;
        return `<tr class="${deliveryStarted && pending > 0 ? "sales-project-partial-delivery" : ""}"><td>${escapeHtml(model || "-")}</td><td>${qty || ""}</td><td class="sales-project-delivered-qty">${delivered || ""}</td><td class="sales-project-pending-qty">${pending}</td></tr>`;
      }).join("") || `<tr><td colspan="4">No BOQ items yet.</td></tr>`}</tbody>
    </table>
  `;
}

function salesProjectDeliveryHistoryHtml(notes, directUploads = []) {
  const noteRows = notes.flatMap(note => (note.lines || note.items || []).map(line => `<tr><td>${escapeHtml(formatSalesDateInput(note.date || ""))}</td><td>${escapeHtml(note.dnNo || note.no || "")}</td><td>${escapeHtml(line.modelNo || line.model || "")}</td><td>${escapeHtml(line.qtyGoingOut || line.qty || line.quantity || "")}</td></tr>`));
  const directRows = directUploads.filter(upload=>upload.verified!==false).flatMap(upload => {
    const lines = upload.lines?.length ? upload.lines : [{}];
    return lines.map(line => `<tr><td>${escapeHtml(formatSalesDateInput(upload.date || upload.uploadedAt || ""))}</td><td>${escapeHtml(upload.deliveryNoteNo || upload.originalName || "Direct Delivery")}</td><td>${escapeHtml(line.modelNo || line.model || "-")}</td><td>${escapeHtml(line.modelNo || line.model ? String(line.quantity ?? line.qty ?? 0) : "-")}</td></tr>`);
  });
  return `
    <table class="sales-mini-table">
      <thead><tr><th>Date</th><th>DN No</th><th>Model</th><th>Delivered Qty</th></tr></thead>
      <tbody>${[...noteRows, ...directRows].join("") || `<tr><td colspan="4">No delivery history.</td></tr>`}</tbody>
    </table>
  `;
}

function salesProjectBoqRows(project = {}) {
  if (Array.isArray(project.boq)) return project.boq;
  if (Array.isArray(project.items)) return project.items;
  return [];
}

function salesProjectDeliveryNotes(project = {}) {
  const projectName = norm(project.name || "");
  if (!projectName || !inventoryState) return [];
  return (inventoryState.deliveryNotes || []).filter(note => {
    const status = norm(note.status || "");
    const sameCustomer = !project.customer || !note.customerName || norm(note.customerName) === norm(project.customer);
    return norm(note.projectName || note.project || "") === projectName && sameCustomer && ["ISSUED", "DELIVERED"].includes(status);
  });
}

function salesProjectDeliveredQty(project, model) {
  const target = norm(model || "");
  if (!target) return 0;
  return salesProjectDeliveryNotes(project).reduce((total, note) => total + (note.lines || note.items || []).reduce((sum, line) => {
    return norm(line.modelNo || line.model || "") === target ? sum + (Number(line.qtyGoingOut || line.qty || line.quantity || 0) || 0) : sum;
  }, 0), 0);
}

function salesProjectBoqDeliveredQty(project, row = {}) {
  const model = salesProjectModelNo(row.model || row.modelNo || row.description || "");
  return Math.max(Number(row.deliveredQty || 0) || 0, salesProjectDeliveredQty(project, model));
}

function salesProjectStockQty(model) {
  const target = norm(model || "");
  if (!target || !inventoryState) return 0;
  const stockRows = [...(inventoryState.dashboard?.stock || []), ...(inventoryState.models || []), ...(inventoryState.stock || [])];
  const row = stockRows.find(item => norm(item.modelNo || item.model || item.name || "") === target);
  return Number(row?.currentQty || row?.qty || row?.quantity || 0) || 0;
}

function salesProjectProductTypes() {
  return ["", "DX", "VRV", "CHW", "VRV + FAHU", "VRV + AHU", "VRV + DX", "Other"];
}

function salesProjectStatusOptions() {
  return orderBookDeliveryStatuses();
}

function salesProjectCategoryOptions() {
  return ["", "Commercial", "Residential", "Trading", "Project/Inst", "AMC / Maintenance"];
}

function nextSalesProjectNo() {
  let nextNo = salesData().settings?.nextProjectNo || `PRJ-${String(new Date().getFullYear()).slice(-2)}-0001`;
  for (const project of salesData().projects || []) {
    const projectNo = salesProjectNo(project);
    if (!projectNo) continue;
    const candidate = nextSalesProjectNoFromBase(projectNo);
    if (projectNoSequenceValue(candidate) > projectNoSequenceValue(nextNo)) nextNo = candidate;
  }
  return nextNo;
}

function nextSalesProjectNoFromBase(value) {
  const text = String(value || "");
  const match = text.match(/^(.*?)(\d+)$/);
  if (!match) return `PRJ-${String(new Date().getFullYear()).slice(-2)}-0001`;
  return `${match[1]}${String(Number(match[2]) + 1).padStart(match[2].length, "0")}`;
}

function projectNoSequenceValue(value) {
  const match = String(value || "").match(/(\d+)$/);
  return match ? Number(match[1]) || 0 : 0;
}

function salesProjectNewId() {
  return `sales-project-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function salesProjectBlank() {
  const projectNo = nextSalesProjectNo();
  return {
    id: salesProjectNewId(),
    ownerId: currentUser?.id || "",
    ownerIds: currentUser?.id ? [currentUser.id] : [],
    salesPerson: currentUser?.name || "",
    projectNo,
    projectId: projectNo,
    name: "",
    customer: "",
    location: "",
    category: "",
    type: "Commercial",
    productType: "",
    engineer: currentUser?.name || "Admin User",
    status: "Ongoing",
    date: todaySalesDateInput(),
    createdDate: todaySalesDateInput(),
    targetDate: "",
    scope: "",
    boq: [],
    reserveStock: false,
    expectedDeliveryDate: "",
    deliveryNoteReference: "",
    remarks: "",
    directDeliveryUploads: [],
    value: ""
  };
}

function salesProjectDrawerField(label, key, value = "", options = null, type = "text", className = "") {
  if(key==='projectNo'&&!isCurrentAdmin())return `<label class="${className}">${escapeHtml(label)}<input data-project-drawer-field="projectNo" value="${escapeHtml(value||'')}" readonly aria-readonly="true" title="Only Admin can change Project No."></label>`;
  if (options) {
    return `<label class="${className}">${escapeHtml(label)}<select data-project-drawer-field="${escapeHtml(key)}">${options.map(option => `<option value="${escapeHtml(option)}" ${String(value || "") === option ? "selected" : ""}>${escapeHtml(option || "Select")}</option>`).join("")}</select></label>`;
  }
  if (type === "textarea") {
    return `<label class="${className}">${escapeHtml(label)}<textarea data-project-drawer-field="${escapeHtml(key)}">${escapeHtml(value || "")}</textarea></label>`;
  }
  if (type === "checkbox") {
    return `<label class="sales-project-check ${className}"><input type="checkbox" data-project-drawer-field="${escapeHtml(key)}" ${value ? "checked" : ""}> ${escapeHtml(label)}</label>`;
  }
  return `<label class="${className}">${escapeHtml(label)}<input data-project-drawer-field="${escapeHtml(key)}" ${type === "dateText" ? 'type="date"' : ""} value="${type === "dateText" ? nativeDateValue(value) : escapeHtml(value || "")}"></label>`;
}

function salesProjectDrawerBoqRowHtml(row = {}, index = 0, project = {}, persisted = false) {
  const model = salesProjectModelNo(row.model || row.modelNo || row.description || "");
  const qty = Number(row.qty || row.quantity || 0) || 0;
  const recordedDelivered = Number(row.deliveredQty || 0) || 0;
  const delivered = salesProjectBoqDeliveredQty(project, row);
  const pending = qty - delivered;
  const stock = model ? salesProjectStockQty(model) : "";
  const canReserve = pending > 0;
  const reserve = canReserve && !!(row.reserve || row.reserveStock);
  return `
    <tr data-project-boq-row ${persisted ? `data-project-boq-persisted-index="${index}"` : ""} data-project-boq-origin-model="${escapeHtml(model)}" ${row.imported ? "data-project-boq-imported" : ""}>
      <td>
        <input data-suggestion-list="salesProjectModelList" data-project-boq-field="model" value="${escapeHtml(model)}">
        <input type="hidden" data-project-boq-field="description" value="${escapeHtml(row.description || "")}">
      </td>
      <td><input inputmode="decimal" data-project-boq-field="qty" value="${qty || ""}"></td>
      <td><input data-project-boq-field="deliveredQty" data-recorded-delivered-qty="${recordedDelivered}" value="${delivered || ""}" readonly title="Calculated from delivered notes and verified direct deliveries"></td>
      <td data-project-boq-pending>${pending}</td>
      <td data-project-boq-stock>${model ? escapeHtml(String(stock)) : ""}</td>
      <td class="sales-project-reserve-cell">
        <label class="sales-project-row-toggle ${canReserve ? "" : "is-disabled"}" title="${canReserve ? "Reserve stock" : "No pending quantity to reserve"}">
          <input type="checkbox" data-project-boq-field="reserve" ${reserve ? "checked" : ""} ${canReserve ? "" : "disabled"}>
          <span></span>
        </label>
        <button class="sales-project-row-delete" type="button" data-delete-project-boq="${index}" aria-label="Delete BOQ row" ${reserve ? "disabled title=\"Unreserve this row before deleting it\"" : ""}>x</button>
      </td>
    </tr>
  `;
}

function salesProjectDirectDeliverySection(project = {}) {
  const uploads = Array.isArray(project.directDeliveryUploads) ? project.directDeliveryUploads : [];
  return `
    <section class="sales-project-form-section sales-project-direct-delivery">
      <h3 class="sales-project-direct-heading"><span>4</span> Direct Delivery Details <i class="po-upload-spinner sales-project-direct-spinner hidden" data-project-direct-spinner aria-label="Uploading delivery note"></i><input type="date" data-project-direct-date aria-label="Delivery note date" value="${nativeDateValue(todaySalesDateInput())}" hidden></h3>
      <p class="sales-project-direct-copy">Upload delivery note to detect delivered models and quantities.</p>
      <label class="sales-project-direct-upload" data-project-direct-upload-zone>
        <input type="file" data-project-direct-file accept=".pdf,.png,.jpg,.jpeg">
        <span class="sales-project-direct-upload-icon">⇧</span>
        <strong>Upload Delivery Note</strong>
        <small>Drag & drop PDF, JPG, or PNG here, or click to upload.</small>
      </label>
      <div class="sales-project-direct-detected" data-project-direct-review hidden>
        <h4>Detected Items</h4>
        <table class="sales-project-direct-table sales-project-direct-detected-table"><colgroup><col style="width:24%"><col style="width:9%"><col style="width:17%"><col style="width:45%"><col style="width:5%"></colgroup>
          <thead><tr><th>Detected Model</th><th>Quantity</th><th>SD Document</th><th>Status</th><th aria-label="Delete row"></th></tr></thead>
          <tbody data-project-direct-detected-body>
            ${salesProjectDirectDetectedRowsHtml([])}
          </tbody>
        </table>
        <div class="sales-project-direct-actions">
          <button type="button" class="ghost-button" data-clear-project-direct>Clear Upload</button>
          <button type="button" class="sales-primary" data-verify-project-direct>Verify & Update Delivered Qty</button>
        </div>
      </div>
      <div class="sales-project-direct-uploaded">
        <div class="sales-project-direct-uploaded-heading"><h4>Uploaded Information <span class="payment-reading-spinner" data-project-direct-saving role="status" aria-label="Saving delivery note" hidden></span></h4><span class="sales-project-direct-download-status hidden" data-project-direct-download-status role="status"><i class="po-upload-spinner" aria-hidden="true"></i>Downloading...</span></div>
        <table class="sales-project-direct-table">
          <thead><tr><th>Date</th><th>Delivery Note No.</th><th>Total Quantity</th><th>Actions</th></tr></thead>
          <tbody data-project-direct-uploaded-body>
            ${salesProjectDirectUploadsHtml(uploads.filter(upload=>!upload.recordedDeliveryId||upload.verified===true), project.id)}
          </tbody>
        </table>
        <div class="sales-project-direct-editor" data-project-direct-editor hidden></div>
      </div>
      <div class="sales-project-delivery-recorder" ${uploads.some(upload=>upload.recordedDeliveryId&&upload.verified!==true)?'':'hidden'}>
        <div class="sales-project-direct-uploaded-heading"><h4>Delivery Recorder</h4><small>Recorded notes awaiting project allocation</small></div>
        <table class="sales-project-direct-table"><thead><tr><th>Date</th><th>Delivery Note No.</th><th>Quantity</th><th>Status</th><th>Action</th></tr></thead><tbody data-project-recorded-body>${salesProjectRecordedDeliveriesHtml(uploads,project.id)}</tbody></table>
        <div class="sales-project-direct-editor" data-project-recorded-editor hidden></div>
      </div>
    </section>
  `;
}

function salesProjectDirectDetectedRowsHtml(rows = []) {
  return rows.map((row, index) => `
    <tr data-project-direct-detected-row>
      <td><input data-project-direct-field="modelNo" data-suggestion-list="salesProjectModelList" value="${escapeHtml(row.modelNo || "")}"></td>
      <td><input class="sales-project-orange-number" inputmode="decimal" data-project-direct-field="quantity" value="${escapeHtml(row.quantity ?? "")}"></td>
      <td><input data-project-direct-field="sdDocument" value="${escapeHtml(row.sdDocument || "")}" placeholder="SD Document"></td>
      <td><span class="sales-project-direct-status ${salesProjectDirectStatusClass(row.status)}">${escapeHtml(row.status || "Needs Review")}</span><div data-direct-ool-match>${oolMatchDetailHtml(row.modelNo,row.sdDocument)}</div></td>
      <td><button type="button" class="sales-project-direct-remove" data-remove-project-direct="${index}" aria-label="Delete ${escapeHtml(row.modelNo||'material')}" title="Delete row"><img src="/assets/maintenance-icons/trash-2.svg" alt=""></button></td>
    </tr>
  `).join("") || `<tr><td colspan="5" class="sales-project-direct-empty">No detected items yet.</td></tr>`;
}

function salesProjectDirectUploadsHtml(uploads = [], projectId = "") {
  return uploads.map(upload => {
    const uploadId = upload.uploadId || upload.id || "";
    return `
      <tr data-project-direct-upload-row="${escapeHtml(uploadId)}">
        <td>${escapeHtml(formatSalesDateInput(upload.date || upload.uploadedAt || ""))}</td>
        <td>${escapeHtml(upload.deliveryNoteNo || upload.originalName || "-")}</td>
        <td class="sales-project-orange-number">${escapeHtml(upload.totalQuantity ?? 0)}</td>
        <td class="sales-project-direct-menu-cell">
          <button type="button" class="sales-project-direct-menu-button" data-project-direct-menu="${escapeHtml(uploadId)}">...</button>
          <div class="sales-project-direct-menu" data-project-direct-menu-panel="${escapeHtml(uploadId)}">
            ${norm(currentUser?.role) === "ADMIN" ? `<button type="button" data-edit-project-direct-upload="${escapeHtml(uploadId)}">${upload.verified===false?"Edit & Verify":"Edit"}</button>` : ""}
            <button type="button" data-download-project-direct="${escapeHtml(uploadId)}">Download File</button>
            <button type="button" class="danger" data-delete-project-direct-upload="${escapeHtml(uploadId)}">Delete</button>
          </div>
        </td>
      </tr>
    `;
  }).join("") || `<tr><td colspan="4" class="sales-project-direct-empty">No uploaded delivery notes yet.</td></tr>`;
}

function salesProjectRecordedDeliveriesHtml(uploads=[],projectId='') {
  return uploads.filter(upload=>upload.recordedDeliveryId&&upload.verified!==true).map(upload=>`<tr><td>${escapeHtml(formatSalesDateInput(upload.date||upload.uploadedAt||''))}</td><td><a class="sales-project-recorded-note-link" href="/api/sales-crm/projects/${encodeURIComponent(projectId)}/direct-delivery/uploads/${encodeURIComponent(upload.uploadId||upload.id)}" data-download-project-direct="${escapeHtml(upload.uploadId||upload.id)}" download>${escapeHtml(upload.deliveryNoteNo||upload.originalName||'Delivery Note')}</a></td><td>${upload.totalQuantity||0}</td><td><span class="rd-status rd-unallocated">Not Allocated</span></td><td>${norm(currentUser?.role)==='ADMIN'?`<button type="button" class="sales-secondary" data-edit-project-direct-upload="${escapeHtml(upload.uploadId||upload.id)}">Allocate</button>`:''}</td></tr>`).join('')||'<tr><td colspan="5" class="sales-project-direct-empty">No pending recorded deliveries.</td></tr>';
}

function salesProjectDirectStatusClass(status = "") {
  const key = norm(status);
  if (key.includes("NOTINBOQ")) return "not-in-boq";
  if (key.includes("NEEDSREVIEW")) return "needs-review";
  return "matched";
}

function setupSalesProjectCustomerPicker(modal) {
  const input = modal.querySelector('[data-project-drawer-field="customer"]');
  const options = modal.querySelector('[data-project-customer-options]');
  const toggle = modal.querySelector('[data-project-customer-toggle]');
  if (!input || !options) return;
  const names = uniqueValues(salesCustomerNames());
  let activeIndex = -1;
  const close = () => {
    options.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    activeIndex = -1;
  };
  const render = () => {
    const query = input.value.trim().toLocaleLowerCase();
    const matches = names.filter(name => name.toLocaleLowerCase().includes(query));
    options.innerHTML = matches.map((name, index) => `<button type="button" id="salesProjectCustomerOption${index}" role="option" data-project-customer-option="${escapeHtml(name)}" aria-selected="false">${escapeHtml(name)}</button>`).join("");
    options.hidden = !matches.length;
    input.setAttribute("aria-expanded", String(!options.hidden));
    activeIndex = -1;
    input.removeAttribute("aria-activedescendant");
  };
  const setActive = index => {
    const buttons = [...options.querySelectorAll('[role="option"]')];
    if (!buttons.length) return;
    activeIndex = (index + buttons.length) % buttons.length;
    buttons.forEach((button, position) => {
      button.classList.toggle("is-active", position === activeIndex);
      button.setAttribute("aria-selected", String(position === activeIndex));
    });
    input.setAttribute("aria-activedescendant", buttons[activeIndex].id);
    buttons[activeIndex].scrollIntoView({ block: "nearest" });
  };
  input.addEventListener("focus", render);
  input.addEventListener("input", render);
  input.addEventListener("keydown", event => {
    if (event.key === "Escape") { close(); return; }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (options.hidden) render();
      setActive(activeIndex < 0 ? event.key === "ArrowDown" ? 0 : options.children.length - 1 : activeIndex + (event.key === "ArrowDown" ? 1 : -1));
    }
    if (event.key === "Enter" && !options.hidden) {
      event.preventDefault();
      options.children[activeIndex < 0 ? 0 : activeIndex]?.click();
    }
  });
  input.addEventListener("blur", close);
  toggle?.addEventListener("mousedown", event => event.preventDefault());
  toggle?.addEventListener("click", () => {
    const wasOpen = !options.hidden;
    input.focus();
    if (wasOpen) close();
  });
  options.addEventListener("mousedown", event => event.preventDefault());
  options.addEventListener("click", event => {
    const option = event.target.closest('[data-project-customer-option]');
    if (!option) return;
    input.value = option.dataset.projectCustomerOption;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    close();
  });
}

function openSalesProjectDrawer(itemId = "", draft = null) {
  if (itemId && pendingSalesProjectSaves.has(itemId)) return toast("This project is still saving.");
  const existing = itemId ? structuredClone((salesData().projects || []).find(item => item.id === itemId)) : null;
  const project = draft ? structuredClone(draft) : existing || salesProjectBlank();
  const modelOptions = (inventoryState?.models || inventoryState?.stock || []).map(item => item.modelNo || item.model || item.name || "").filter(Boolean);
  const salesPeople = (appSettings?.users || []).filter(user => user.active !== false && user.id && user.name);
  const selectedSalesPeople = [...new Set((project.ownerIds?.length ? project.ownerIds : project.ownerId ? [project.ownerId] : []).filter(Boolean))].slice(0, 3);
  const salesPersonField = canEditSpecialSection('sales')
    ? `<div class="sales-project-person-field"><span>Sales Person</span><div class="sales-project-person-picker" data-project-person-picker><div data-project-person-tags></div><input type="text" data-project-person-search role="combobox" aria-label="Search sales people" aria-autocomplete="list" aria-expanded="false" autocomplete="off" placeholder="Search sales people"><div class="sales-project-person-options" data-project-person-options role="listbox" hidden></div></div></div>`
    : `<div class="sales-project-person-field"><span>Sales Person</span><div data-project-person-tags></div></div>`;
  const modal = document.createElement("div");
  modal.className = "sales-project-drawer-backdrop";
  modal.innerHTML = `
    <section class="sales-project-drawer">
      <div class="sales-project-drawer-head">
        <div>
          <h2>${existing ? "Edit Project" : "New Project"}</h2>
          <p>Create a new HVAC project and capture all relevant details.</p>
        </div>
        <button class="mini-button" data-close-project-drawer>X</button>
      </div>
      <datalist id="salesProjectModelList">${modelOptions.map(name => `<option value="${escapeHtml(name)}"></option>`).join("")}</datalist>
      <div class="sales-project-drawer-body">
        <section class="sales-project-form-section">
          <h3><span>1</span> Project Information</h3>
          <div class="sales-project-form-grid">
            ${salesProjectDrawerField("Project No", "projectNo", salesProjectNo(project))}
            ${salesProjectDrawerField("Project Name", "name", project.name)}
            <div class="sales-project-customer-field"><label for="salesProjectCustomer">Customer</label><div class="sales-project-customer-control"><input id="salesProjectCustomer" data-project-drawer-field="customer" value="${escapeHtml(project.customer || "")}" placeholder="Search or select customer" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="salesProjectCustomerOptions" aria-expanded="false"><button type="button" data-project-customer-toggle aria-label="Show customers" tabindex="-1"><img src="/assets/maintenance-icons/chevron-down.svg" alt=""></button></div><div id="salesProjectCustomerOptions" class="sales-project-customer-options" data-project-customer-options role="listbox" hidden></div></div>
            ${salesProjectDrawerField("Location", "location", project.location)}
            ${salesProjectDrawerField("Division", "division", salesProjectDivision(project), ["Project/Inst", "Maint/Replace", "Trading"])}
            ${salesProjectDrawerField("Status", "status", salesProjectCurrentStatus(project) === "Completed" ? "Delivered" : salesProjectCurrentStatus(project), salesProjectStatusOptions())}
            ${salesPersonField}
            ${salesProjectDrawerField("Created Date", "createdDate", formatSalesDateInput(project.createdDate || project.date || todaySalesDateInput()), null, "dateText")}
            <label>Orderbook No.<select data-project-drawer-field="orderBookNo"><option value="">Select Orderbook No.</option>${salesProjectOrderBookNo(project) && !(salesData().orderBook || []).some(order => norm(order.orderNo) === norm(salesProjectOrderBookNo(project))) ? `<option value="${escapeHtml(salesProjectOrderBookNo(project))}" selected>${escapeHtml(salesProjectOrderBookNo(project))}</option>` : ''}${(salesData().orderBook || []).filter(order => norm(order.customer) === norm(project.customer) && (!(salesData().projects || []).some(other => other.id !== project.id && norm(salesProjectOrderBookNo(other)) === norm(order.orderNo)))).map(order => `<option value="${escapeHtml(order.orderNo)}" ${norm(salesProjectOrderBookNo(project)) === norm(order.orderNo) ? "selected" : ""}>${escapeHtml(order.orderNo)}</option>`).join("")}</select></label>
          </div>
        </section>
        <section class="sales-project-form-section">
          <h3><span>2</span> Scope / Work Description</h3>
          ${salesProjectDrawerField("Scope / Work Description", "scope", project.scope || project.description || "", null, "textarea")}
        </section>
        <section class="sales-project-form-section">
          <div class="sales-project-boq-heading"><div class="sales-project-boq-heading-title"><h3><span>3</span> BOQ / Delivery Details</h3><button type="button" class="sales-project-boq-reading" data-project-boq-reading aria-live="polite" hidden disabled><span class="sales-project-boq-spinner" aria-hidden="true"></span>Reading BOQ...</button></div><label class="sales-project-boq-upload sales-secondary"><img src="/assets/maintenance-icons/upload.svg" alt="">Upload BOQ<input type="file" accept=".csv,.xlsx,.pdf,.png,.jpg,.jpeg,.webp" data-project-boq-upload hidden></label></div><p class="sales-project-boq-feedback" data-project-boq-feedback role="status" hidden></p>
          <div class="sales-project-boq-wrap">
            <table class="sales-project-boq-edit">
              <colgroup>
                <col class="sales-project-boq-model">
                <col class="sales-project-boq-qty">
                <col class="sales-project-boq-delivered">
                <col class="sales-project-boq-pending">
                <col class="sales-project-boq-stock">
                <col class="sales-project-boq-reserve">
              </colgroup>
              <thead><tr><th>Model</th><th>BOQ</th><th>Delivered Qty</th><th>Pending Qty</th><th>Stock</th><th>Reserve</th></tr></thead>
              <tbody>${(salesProjectBoqRows(project).length ? salesProjectBoqRows(project) : [{}]).map((row, index) => salesProjectDrawerBoqRowHtml(row, index, project, !!existing && !draft && index < salesProjectBoqRows(existing).length)).join("")}</tbody>
            </table>
          </div>
          <button class="sales-secondary sales-project-add-boq" data-add-project-boq>Add BOQ Row</button>
        </section>
        ${salesProjectDirectDeliverySection(project)}
      </div>
      <div class="sales-project-drawer-actions">
        <button class="ghost-button" data-close-project-drawer>Cancel</button>
        <button class="sales-primary" data-save-project-drawer>${existing ? "Save Changes" : "Save Project"}</button>
      </div>
    </section>
  `;
  document.body.appendChild(modal);
  modal._projectBase = project;
  const orderBookSelect = modal.querySelector('[data-project-drawer-field="orderBookNo"]');
  const projectCustomer = modal.querySelector('[data-project-drawer-field="customer"]');
  const projectDivision = modal.querySelector('[data-project-drawer-field="division"]');
  setupSalesProjectCustomerPicker(modal);
  orderBookSelect?.addEventListener("change", () => {
    const order = (salesData().orderBook || []).find(item => norm(item.orderNo) === norm(orderBookSelect.value));
    if (order?.division && projectDivision) projectDivision.value = order.division;
    const statusField = modal.querySelector('[data-project-drawer-field="status"]');
    if (order?.deliveryStatus && statusField && !salesProjectBoqRows(project).length) statusField.value = order.deliveryStatus;
  });
  projectCustomer?.addEventListener("input", () => {
    const selected = orderBookSelect.value;
    const orders = (salesData().orderBook || []).filter(order => norm(order.customer) === norm(projectCustomer.value)
      && !(salesData().projects || []).some(other => other.id !== project.id && norm(salesProjectOrderBookNo(other)) === norm(order.orderNo)));
    const keepHiddenLink = norm(selected) === norm(project.orderBookNo) && norm(projectCustomer.value) === norm(project.customer)
      && !orders.some(order => norm(order.orderNo) === norm(selected));
    orderBookSelect.innerHTML = `<option value="">Select Orderbook No.</option>${keepHiddenLink ? `<option value="${escapeHtml(selected)}">${escapeHtml(selected)}</option>` : ''}${orders.map(order => `<option value="${escapeHtml(order.orderNo)}">${escapeHtml(order.orderNo)}</option>`).join("")}`;
    if (keepHiddenLink || orders.some(order => norm(order.orderNo) === norm(selected))) orderBookSelect.value = selected;
  });
  modal._salesPersonIds = selectedSalesPeople;
  const personSearch = modal.querySelector("[data-project-person-search]");
  const personOptions = modal.querySelector("[data-project-person-options]");
  let activePersonIndex = 0;
  const renderSalesPersonOptions = () => {
    if (!personSearch) return;
    const matches = salesPeople.filter(user => !modal._salesPersonIds.includes(user.id) && user.name.toLowerCase().includes(personSearch.value.trim().toLowerCase()));
    const open = document.activeElement === personSearch && modal._salesPersonIds.length < 3;
    personOptions.hidden = !open;
    personSearch.setAttribute("aria-expanded", String(open));
    if (!open) return;
    activePersonIndex = Math.min(activePersonIndex, Math.max(matches.length - 1, 0));
    personOptions.innerHTML = matches.length
      ? matches.map((user, index) => `<button type="button" role="option" aria-selected="${index === activePersonIndex}" class="${index === activePersonIndex ? "active" : ""}" data-project-person-option="${escapeHtml(user.id)}">${escapeHtml(user.name)}</button>`).join("")
      : `<span class="sales-project-person-no-match">No matching users</span>`;
  };
  const renderSalesPersonTags = () => {
    modal.querySelector("[data-project-person-tags]").innerHTML = modal._salesPersonIds.map(id => {
      const assignedIndex = modal._salesPersonIds.indexOf(id);
      const name = salesPeople.find(user => user.id === id)?.name || project.salesPersons?.[assignedIndex] || (id === project.ownerId ? project.salesPerson : id);
      return `<span class="sales-project-person-tag">${escapeHtml(name)}${norm(currentUser?.role) === "ADMIN" ? `<button type="button" data-project-person-remove="${escapeHtml(id)}" aria-label="Remove ${escapeHtml(name)}">×</button>` : ""}</span>`;
    }).join("") || `<span class="sales-project-person-empty">No sales person tagged</span>`;
    if (personSearch) {
      personSearch.value = "";
      personSearch.disabled = modal._salesPersonIds.length >= 3;
      personSearch.placeholder = personSearch.disabled ? "Maximum 3 sales people" : "Search sales people";
      renderSalesPersonOptions();
    }
  };
  renderSalesPersonTags();
  modal._directDeliveryUploads = structuredClone(project.directDeliveryUploads || []);
  modal._directDeliveryDetected = [];
  modal._directDeliveryPendingUpload = null;
  modal.querySelectorAll("[data-close-project-drawer]").forEach(button => button.addEventListener("click", () => modal.remove()));
  modal.querySelector("[data-add-project-boq]").addEventListener("click", () => {
    modal.querySelector(".sales-project-boq-edit tbody").insertAdjacentHTML("beforeend", salesProjectDrawerBoqRowHtml({}, modal.querySelectorAll("[data-project-boq-row]").length, project));
    salesProjectRefreshDrawerStatus(modal);
  });
  modal.querySelector("[data-project-boq-upload]").addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    const label = event.target.closest(".sales-project-boq-upload");
    const reading = modal.querySelector("[data-project-boq-reading]");
    const feedback = modal.querySelector("[data-project-boq-feedback]");
    const saveButton = modal.querySelector("[data-save-project-drawer]");
    label.classList.add("is-loading");
    reading.hidden = false;
    feedback.hidden = true;
    saveButton.disabled = true;
    try {
      const form = new FormData();
      form.append("file", file);
      const result = await api("/api/sales-crm/projects/boq/preview", { method: "POST", body: form });
      if (!modal.isConnected) return;
      if (!Array.isArray(result.rows) || !result.rows.length) throw new Error("No Model and BOQ quantity rows were recognized. Check the file or enter them manually.");
      const body = modal.querySelector(".sales-project-boq-edit tbody");
      const existing = [...body.querySelectorAll("[data-project-boq-row]")];
      if (existing.length === 1 && !existing[0].querySelector('[data-project-boq-field="model"]')?.value.trim()) existing[0].remove();
      result.rows.forEach(row => body.insertAdjacentHTML("beforeend", salesProjectDrawerBoqRowHtml({ ...row, imported: true }, body.children.length, project)));
      body.querySelectorAll("[data-project-boq-imported]").forEach(row => salesProjectUpdateBoqRow(row, false, project));
      salesProjectRefreshDrawerStatus(modal);
      feedback.textContent = `${result.rows.length} BOQ row${result.rows.length === 1 ? "" : "s"} added. Review before saving.`;
      feedback.classList.remove("is-error");
      feedback.hidden = false;
      loadInventory({ force: true }).then(() => {
        if (modal.isConnected) body.querySelectorAll("[data-project-boq-imported]").forEach(row => salesProjectUpdateBoqRow(row, false, project));
      }).catch(error => console.warn("Could not refresh stock model matches", error));
    } catch (error) {
      feedback.textContent = error.message || "Could not import BOQ file";
      feedback.classList.add("is-error");
      feedback.hidden = false;
    }
    finally { label.classList.remove("is-loading"); reading.hidden = true; saveButton.disabled = false; event.target.value = ""; }
  });
  modal.addEventListener("input", event => {
    if (event.target === personSearch) {
      activePersonIndex = 0;
      renderSalesPersonOptions();
      return;
    }
    if (event.target.dataset.suggestionList) toggleSuggestionList(event.target);
    const row = event.target.closest("[data-project-boq-row]");
    if (row) { salesProjectUpdateBoqRow(row, false, project); salesProjectRefreshDirectDetectedStatuses(modal); if (!modal.querySelector("[data-project-direct-editor]")?.hidden) refreshSalesProjectDirectEditor(modal); }
    const directRow=event.target.closest('[data-project-direct-detected-row]');
    if(directRow) directRow.querySelector('[data-direct-ool-match]').innerHTML=oolMatchDetailHtml(directRow.querySelector('[data-project-direct-field="modelNo"]').value,directRow.querySelector('[data-project-direct-field="sdDocument"]').value);
    if (event.target.closest("[data-project-direct-edit-line]")) refreshSalesProjectDirectEditor(modal);
  });
  modal.addEventListener("change", event => {
    if (event.target.dataset.projectDirectFile !== undefined) return uploadSalesProjectDirectDelivery(modal, project, event.target.files?.[0]);
    if (event.target.dataset.suggestionList) toggleSuggestionList(event.target);
    const row = event.target.closest("[data-project-boq-row]");
    if (row) { salesProjectUpdateBoqRow(row, true, project); salesProjectRefreshDirectDetectedStatuses(modal); if (!modal.querySelector("[data-project-direct-editor]")?.hidden) refreshSalesProjectDirectEditor(modal); }
    if (event.target.closest("[data-project-direct-detected-row]")) salesProjectRefreshDirectDetectedStatuses(modal);
  });
  personSearch?.addEventListener("focus", renderSalesPersonOptions);
  personSearch?.addEventListener("keydown", event => {
    const options = [...personOptions.querySelectorAll("[data-project-person-option]")];
    if (event.key === "Escape") {
      personOptions.hidden = true;
      personSearch.setAttribute("aria-expanded", "false");
      personSearch.blur();
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      activePersonIndex = (activePersonIndex + (event.key === "ArrowDown" ? 1 : -1) + options.length) % (options.length || 1);
      renderSalesPersonOptions();
    }
    if (event.key === "Enter" && options.length) {
      event.preventDefault();
      options[activePersonIndex]?.click();
    }
  });
  modal.addEventListener("click", event => {
    if (event.target.closest("[data-project-person-picker]") && event.target !== personSearch && !event.target.closest("[data-project-person-option], [data-project-person-remove]")) personSearch?.focus();
    const personOption = event.target.closest("[data-project-person-option]");
    if (personOption) {
      const id = personOption.dataset.projectPersonOption;
      if (id && modal._salesPersonIds.length < 3 && !modal._salesPersonIds.includes(id)) modal._salesPersonIds.push(id);
      renderSalesPersonTags();
      personSearch?.focus();
      return;
    }
    const removePerson = event.target.closest("[data-project-person-remove]");
    if (removePerson) {
      modal._salesPersonIds = modal._salesPersonIds.filter(id => id !== removePerson.dataset.projectPersonRemove);
      renderSalesPersonTags();
      return;
    }
    if (!event.target.closest("[data-project-person-picker]") && personOptions) {
      personOptions.hidden = true;
      personSearch.setAttribute("aria-expanded", "false");
    }
    const deleteButton = event.target.closest("[data-delete-project-boq]");
    if (deleteButton) {
      const row = deleteButton.closest("[data-project-boq-row]");
      if (!row || deleteButton.disabled || modal._boqDeletePending) return;
      if (row.querySelector('[data-project-boq-field="reserve"]')?.checked) return;
      deleteSalesProjectBoqRow(modal, row);
      return;
    }
    if (event.target.closest("[data-clear-project-direct]")) clearSalesProjectDirectDelivery(modal);
    if (event.target.closest("[data-verify-project-direct]")) verifySalesProjectDirectDelivery(modal, project);
    const directMenuButton = event.target.closest("[data-project-direct-menu]");
    if (directMenuButton) {
      const menuId = directMenuButton.dataset.projectDirectMenu;
      modal.querySelectorAll("[data-project-direct-menu-panel]").forEach(panel => {
        panel.classList.toggle("open", panel.dataset.projectDirectMenuPanel === menuId && !panel.classList.contains("open"));
      });
      return;
    }
    if (!event.target.closest(".sales-project-direct-menu-cell")) {
      modal.querySelectorAll("[data-project-direct-menu-panel]").forEach(panel => panel.classList.remove("open"));
    }
    const removeDetected = event.target.closest("[data-remove-project-direct]");
    if (removeDetected) {
      removeDetected.closest("[data-project-direct-detected-row]")?.remove();
      salesProjectRefreshDirectDetectedStatuses(modal);
    }
    const downloadUpload = event.target.closest("[data-download-project-direct]");
    if (downloadUpload) {
      event.preventDefault();
      modal.querySelectorAll("[data-project-direct-menu-panel]").forEach(panel => panel.classList.remove("open"));
      downloadSalesProjectDirectUpload(modal, project.id, downloadUpload.dataset.downloadProjectDirect);
      return;
    }
    const editUpload = event.target.closest("[data-edit-project-direct-upload]");
    if (editUpload && norm(currentUser?.role) === "ADMIN") openSalesProjectDirectEditor(modal, editUpload.dataset.editProjectDirectUpload);
    if (event.target.closest("[data-cancel-project-direct-edit]")) (modal._activeDirectEditor||modal.querySelector("[data-project-direct-editor]")).hidden = true;
    if (event.target.closest("[data-add-project-direct-line]")) { modal.querySelector("[data-project-direct-edit-lines]").insertAdjacentHTML("beforeend", salesProjectDirectEditLineHtml()); refreshSalesProjectDirectEditor(modal); }
    if (event.target.closest("[data-remove-project-direct-line]")) { event.target.closest("[data-project-direct-edit-line]")?.remove(); refreshSalesProjectDirectEditor(modal); }
    if (event.target.closest("[data-save-project-direct-edit]")) saveSalesProjectDirectEdit(modal, project);
    const deleteUpload = event.target.closest("[data-delete-project-direct-upload]");
    if (deleteUpload) deleteSalesProjectDirectUpload(modal, project, deleteUpload.dataset.deleteProjectDirectUpload);
  });
  modal.querySelector("[data-save-project-drawer]").addEventListener("click", () => {
    const payload = collectSalesProjectDrawer(modal, modal._projectBase);
    if (!modal._salesPersonIds.length) return alert("Tag at least one sales person.");
    if (!payload.name.trim()) return alert("Project name is required.");
    if (!payload.customer.trim()) return alert("Customer is required.");
    const button = modal.querySelector("[data-save-project-drawer]");
    if (button.disabled) return;
    button.disabled = true;
    modal.remove();
    saveSalesProjectInBackground(payload);
  });
  loadInventory({ force: true })
    .then(() => {
      if (modal.isConnected) { modal.querySelectorAll("[data-project-boq-row]").forEach(row => salesProjectUpdateBoqRow(row, false, project)); salesProjectRefreshDirectDetectedStatuses(modal); }
    })
    .catch(error => console.warn("Could not refresh project delivery quantities", error));
}

function salesProjectUpdateBoqRow(row, normalizeModel = false, project = {}) {
  const modelInput = row.querySelector('[data-project-boq-field="model"]');
  const model = normalizeModel ? salesProjectModelNo(modelInput?.value || "") : modelInput?.value.trim() || "";
  if (normalizeModel && modelInput) modelInput.value = model;
  const qty = Number(row.querySelector('[data-project-boq-field="qty"]')?.value || 0) || 0;
  const deliveredInput = row.querySelector('[data-project-boq-field="deliveredQty"]');
  const recordedDelivered = Number(deliveredInput?.dataset.recordedDeliveredQty || 0) || 0;
  const delivered = Math.max(recordedDelivered, salesProjectDeliveredQty(project, model));
  const descriptionInput = row.querySelector('[data-project-boq-field="description"]');
  const modelInfo = salesProjectModelInfo(model);
  const pending = qty - delivered;
  const canReserve = pending > 0;
  const stock = salesProjectStockQty(model);
  const pendingCell = row.querySelector("[data-project-boq-pending]");
  const stockCell = row.querySelector("[data-project-boq-stock]");
  const reserveInput = row.querySelector('[data-project-boq-field="reserve"]');
  const reserveToggle = reserveInput?.closest(".sales-project-row-toggle");
  if (deliveredInput) deliveredInput.value = delivered || "";
  if (descriptionInput && modelInfo?.description) descriptionInput.value = modelInfo.description;
  if (pendingCell) pendingCell.textContent = String(pending);
  if (stockCell) stockCell.textContent = model ? String(stock) : "";
  row.querySelector('[data-project-boq-field="model"]')?.closest("td")?.classList.toggle("sales-project-model-unmatched", !!model && row.hasAttribute("data-project-boq-imported") && !modelInfo);
  if (reserveInput) {
    if (!canReserve) reserveInput.checked = false;
    reserveInput.disabled = !canReserve;
  }
  if (reserveToggle) {
    reserveToggle.classList.toggle("is-disabled", !canReserve);
    reserveToggle.title = canReserve ? "Reserve stock" : "No pending quantity to reserve";
  }
  const deleteButton = row.querySelector("[data-delete-project-boq]");
  if (deleteButton) {
    deleteButton.disabled = !!reserveInput?.checked;
    deleteButton.title = deleteButton.disabled ? "Unreserve this row before deleting it" : "Delete BOQ row";
  }
  const modal = row.closest(".sales-project-drawer-backdrop");
  if (modal) salesProjectRefreshDrawerStatus(modal);
}

function salesProjectRefreshDrawerStatus(modal) {
  const statusField = modal.querySelector('[data-project-drawer-field="status"]');
  if (!statusField) return;
  const project = { ...modal._projectBase, boq: collectSalesProjectBoqRows(modal), status: statusField.value };
  if (!project.boq.length) return;
  const status = salesProjectCurrentStatus(project);
  statusField.value = status === "Completed" ? "Delivered" : status;
}

async function uploadSalesProjectDirectDelivery(modal, project, file) {
  if (!file) return;
  const input = modal.querySelector("[data-project-direct-file]");
  const form = new FormData();
  form.append("file", file);
  form.append("projectId", project.id || "");
  const uploadZone = modal.querySelector("[data-project-direct-upload-zone]");
  const spinner = modal.querySelector("[data-project-direct-spinner]");
  uploadZone?.classList.add("is-loading");
  spinner?.classList.remove("hidden");
  try {
    const result = await api("/api/sales-crm/projects/direct-delivery/upload", { method: "POST", body: form });
    modal._directDeliveryPendingUpload = result.upload;
    const detectedDate = modal.querySelector("[data-project-direct-date]");
    if (detectedDate) detectedDate.value = nativeDateValue(result.upload?.date || todaySalesDateInput());
    salesProjectRenderDirectUploadZone(modal, result.upload);
    const rows = (result.detected?.lines || result.upload?.lines || []).map(line => ({
      sdDocument: line.sdDocument || "",
      modelNo: salesProjectModelNo(line.modelNo || line.model || ""),
      quantity: Number(line.quantity || line.finalQty || line.detectedQty || 0) || "",
      status: line.status || ""
    }));
    modal._directDeliveryDetected = salesProjectApplyDirectStatuses(modal, rows.length ? rows : [{ modelNo: "", quantity: "", status: "Needs Review" }]);
    salesProjectRenderDirectDetected(modal);
    toast(result.message || "Delivery note scanned. Review detected items.");
  } catch (error) {
    toast(error.message || "Delivery note upload failed");
  } finally {
    uploadZone?.classList.remove("is-loading");
    spinner?.classList.add("hidden");
    if (input) input.value = "";
  }
}

function salesProjectRenderDirectDetected(modal) {
  const review = modal.querySelector("[data-project-direct-review]");
  if (review) review.hidden = !modal._directDeliveryPendingUpload;
  const body = modal.querySelector("[data-project-direct-detected-body]");
  if (body) body.innerHTML = salesProjectDirectDetectedRowsHtml(modal._directDeliveryDetected || []);
}

function salesProjectRenderDirectUploads(modal, project) {
  const body = modal.querySelector("[data-project-direct-uploaded-body]");
  if (body) body.innerHTML = salesProjectDirectUploadsHtml((modal._directDeliveryUploads || []).filter(upload=>!upload.recordedDeliveryId||upload.verified===true), project.id);
  const recorded=modal.querySelector('[data-project-recorded-body]');if(recorded)recorded.innerHTML=salesProjectRecordedDeliveriesHtml(modal._directDeliveryUploads||[],project.id);
  const section=modal.querySelector('.sales-project-delivery-recorder');if(section)section.hidden=!(modal._directDeliveryUploads||[]).some(upload=>upload.recordedDeliveryId&&upload.verified!==true);
}

function salesProjectRenderDirectUploadZone(modal, upload = null) {
  const zone = modal.querySelector("[data-project-direct-upload-zone]");
  if (!zone) return;
  const title = zone.querySelector("strong");
  const detail = zone.querySelector("small");
  if (title) title.textContent = upload?.originalName || "Upload Delivery Note";
  if (detail) detail.textContent = upload ? `${prettyBytes(upload.size || 0)} uploaded. Review detected items, then verify.` : "Drag & drop PDF, JPG, or PNG here, or click to upload.";
  zone.classList.toggle("has-file", !!upload);
  const date = modal.querySelector("[data-project-direct-date]");
  if (date) date.hidden = !upload;
}

function salesProjectCollectDirectRows(modal) {
  return Array.from(modal.querySelectorAll("[data-project-direct-detected-row]")).map(row => {
    const model = salesProjectModelNo(row.querySelector('[data-project-direct-field="modelNo"]')?.value || "");
    const quantity = Number(row.querySelector('[data-project-direct-field="quantity"]')?.value || 0) || 0;
    return { modelNo: model, sdDocument: row.querySelector('[data-project-direct-field="sdDocument"]')?.value || "", quantity };
  }).filter(row => row.modelNo || row.quantity);
}

function salesProjectApplyDirectStatuses(modal, rows = []) {
  const boqModels = new Set(collectSalesProjectBoqRows(modal).map(row => norm(row.model)).filter(Boolean));
  return rows.map(row => {
    const modelNo = salesProjectModelNo(row.modelNo || "");
    const quantity = Number(row.quantity || 0) || 0;
    let status = row.status || "Matched";
    if (!modelNo || !quantity) status = "Needs Review";
    else if (!boqModels.has(norm(modelNo))) status = "Not in BOQ";
    else status = "Matched";
    return { modelNo, sdDocument: row.sdDocument || "", quantity: quantity || "", status };
  });
}

function salesProjectRefreshDirectDetectedStatuses(modal) {
  modal._directDeliveryDetected = salesProjectApplyDirectStatuses(modal, salesProjectCollectDirectRows(modal));
  salesProjectRenderDirectDetected(modal);
}

function salesProjectDirectEditLineHtml(line = {}) {
  return `<tr data-project-direct-edit-line data-recorded-row-id="${escapeHtml(line.recordedRowId||'')}"><td><input data-edit-direct-model data-suggestion-list="salesProjectModelList" value="${escapeHtml(line.modelNo || "")}"></td><td><input data-edit-direct-sd value="${escapeHtml(line.sdDocument || "")}" placeholder="SD Document"></td><td><input data-edit-direct-qty type="number" min="0" step="1" value="${escapeHtml(line.quantity ?? "")}"></td><td class="sales-project-direct-edit-status-cell"><span data-edit-direct-status class="sales-project-direct-status">Needs Review</span><button type="button" class="sales-project-direct-row-remove" data-remove-project-direct-line aria-label="Delete material row" title="Delete row">&times;</button></td></tr>`;
}

function refreshSalesProjectDirectEditor(modal) {
  const boqModels = new Set(collectSalesProjectBoqRows(modal).map(row => norm(row.model)).filter(Boolean));
  modal.querySelectorAll("[data-project-direct-edit-line]").forEach(row => {
    const model = salesProjectModelNo(row.querySelector("[data-edit-direct-model]")?.value || "");
    const qty = Number(row.querySelector("[data-edit-direct-qty]")?.value || 0);
    const status = !model || !qty ? "Needs Review" : boqModels.has(norm(model)) ? "Matched" : "Not in BOQ";
    const badge = row.querySelector("[data-edit-direct-status]");
    badge.textContent = status;
    badge.className = `sales-project-direct-status ${salesProjectDirectStatusClass(status)}`;
  });
  salesProjectRefreshDirectOolMatch(modal);
}

function salesProjectRefreshDirectOolMatch(modal){
  const editor=modal._activeDirectEditor,box=editor?.querySelector('[data-edit-direct-ool-match]');if(!box)return;
  if(!modal._directOolLines){box.textContent='Finding matching OOL Purchase Orders…';return;}
  const pos=new Set();for(const row of editor.querySelectorAll('[data-project-direct-edit-line]')){const model=norm(row.querySelector('[data-edit-direct-model]').value),sd=sdReferenceKey(row.querySelector('[data-edit-direct-sd]').value);if(model&&sd)for(const line of modal._directOolLines)if(norm(line.model)===model&&sdReferenceKey(line.sd)===sd&&line.poNo)pos.add(line.poNo);}
  box.textContent=pos.size?'Matching OOL Purchase Order'+(pos.size>1?'s':'')+': '+[...pos].join(', '):'No matching OOL Purchase Order found.';
}

function openSalesProjectDirectEditor(modal, uploadId) {
  if (modal._directEditSaving) return;
  const upload = (modal._directDeliveryUploads || []).find(item => (item.uploadId || item.id) === uploadId);
  if (!upload) return;
  for(const old of modal.querySelectorAll('[data-project-direct-editor],[data-project-recorded-editor]')){old.hidden=true;old.innerHTML='';}
  const editor=modal.querySelector(upload.recordedDeliveryId&&upload.verified!==true?'[data-project-recorded-editor]':'[data-project-direct-editor]');
  modal._activeDirectEditor=editor;
  editor.dataset.editUploadId = uploadId;
  editor.innerHTML = `<div class="sales-project-direct-editor-head"><h4>${upload.verified===false?"Allocate Recorded Delivery":"Edit Delivery Note"}</h4><button type="button" class="ghost-button" data-cancel-project-direct-edit>Cancel</button></div>
    <div class="sales-project-direct-editor-fields"><label>Detected Date<input type="date" data-edit-direct-date value="${nativeDateValue(upload.date || upload.uploadedAt)}"></label><label>Delivery Note No.<input data-edit-direct-no value="${escapeHtml(upload.deliveryNoteNo || "")}"></label></div>
    <div class="sales-project-direct-edit-wrap"><table class="sales-project-direct-table"><colgroup><col style="width:29%"><col style="width:26%"><col style="width:18%"><col style="width:27%"></colgroup><thead><tr><th>Detected Model</th><th>SD Document</th><th>Quantity</th><th>Status</th></tr></thead><tbody data-project-direct-edit-lines>${(upload.lines || []).map(salesProjectDirectEditLineHtml).join("")}</tbody></table></div><div class="sales-project-direct-ool-match" data-edit-direct-ool-match role="status"></div>
    <div class="sales-project-direct-actions"><button type="button" class="ghost-button" data-add-project-direct-line>Add Row</button><button type="button" class="sales-primary" data-save-project-direct-edit>${upload.verified===false?"Verify & Update Delivery":"Save Changes"}</button></div>`;
  editor.hidden = false;
  refreshSalesProjectDirectEditor(modal);
  api('/api/ool',{headers:{'X-OOL-View':'compact'}}).then(data=>{modal._directOolLines=data.lines||[];if(editor.isConnected)salesProjectRefreshDirectOolMatch(modal);}).catch(()=>{const box=editor.querySelector('[data-edit-direct-ool-match]');if(box)box.textContent='Matching OOL Purchase Orders could not load.';});
  editor.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

async function saveSalesProjectDirectEdit(modal, project) {
  if (norm(currentUser?.role) !== "ADMIN" || modal._directEditSaving) return;
  const editor = modal._activeDirectEditor || modal.querySelector("[data-project-direct-editor]");
  const uploadId = editor?.dataset.editUploadId;
  if (!editor || !uploadId) return;
  const date = editor.querySelector("[data-edit-direct-date]")?.value;
  const deliveryNoteNo = editor.querySelector("[data-edit-direct-no]")?.value.trim();
  const lines = [...editor.querySelectorAll("[data-project-direct-edit-line]")].map(row => ({
    recordedRowId:row.dataset.recordedRowId||'',
    sdDocument: row.querySelector("[data-edit-direct-sd]")?.value || "",
    modelNo: salesProjectModelNo(row.querySelector("[data-edit-direct-model]")?.value || ""),
    quantity: Number(row.querySelector("[data-edit-direct-qty]")?.value || 0)
  })).filter(line => line.modelNo || line.quantity);
  if (!date || !deliveryNoteNo || !lines.length || lines.some(line => !line.modelNo || !Number.isInteger(line.quantity) || line.quantity <= 0)) return toast("Enter a date, delivery note number, and valid model quantities.");
  const button = editor.querySelector("[data-save-project-direct-edit]");
  const previousUploads = structuredClone(modal._directDeliveryUploads || []);
  modal._directEditSaving = true;
  editor.hidden = true;
  modal._directDeliveryUploads = previousUploads.map(upload => (upload.uploadId || upload.id) === uploadId ? {...upload,date:formatSalesDateInput(date),deliveryNoteNo,lines,totalQuantity:lines.reduce((total,line)=>total+line.quantity,0)} : upload);
  salesProjectRenderDirectUploads(modal, project);
  const spinner = modal.querySelector('[data-project-direct-saving]');
  if (spinner) spinner.hidden = false;
  const controls = [...modal.querySelectorAll('.sales-project-direct-delivery button,.sales-project-direct-delivery input,[data-save-project-drawer]')].map(control=>({control,disabled:control.disabled}));
  controls.forEach(({control})=>control.disabled=true);
  button.disabled = true;
  try {
    salesCrmState = await api(`/api/sales-crm/projects/${encodeURIComponent(project.id)}/direct-delivery/uploads/${encodeURIComponent(uploadId)}`, { method: "PATCH", body: JSON.stringify({ date: formatSalesDateInput(date), deliveryNoteNo, lines }) });
    const saved = (salesData().projects || []).find(item => item.id === project.id);
    modal._directDeliveryUploads = structuredClone(saved?.directDeliveryUploads || []);
    salesProjectRenderDirectUploads(modal, project);
    editor.hidden = true;
    (saved?.boq || []).forEach((row, index) => {
      const target = modal.querySelectorAll("[data-project-boq-row]")[index];
      const delivered = target?.querySelector('[data-project-boq-field="deliveredQty"]');
      if (delivered) { delivered.dataset.recordedDeliveredQty = String(row.deliveredQty || 0); salesProjectUpdateBoqRow(target, false, saved); }
    });
    window.dispatchEvent(new Event("recorded-deliveries-updated"));
    toast("Delivery note updated");
  } catch (error) {
    modal._directDeliveryUploads = previousUploads;
    salesProjectRenderDirectUploads(modal, project);
    if (modal.isConnected) { editor.hidden = false; editor.scrollIntoView({block:'nearest'}); }
    toast(error.message || "Could not update delivery note. Your edits are ready to retry.");
  }
  finally {
    modal._directEditSaving = false;
    if (spinner) spinner.hidden = true;
    controls.forEach(({control,disabled})=>control.disabled=disabled);
    button.disabled = false;
  }
}

function clearSalesProjectDirectDelivery(modal) {
  modal._directDeliveryDetected = [];
  modal._directDeliveryPendingUpload = null;
  const detectedDate = modal.querySelector("[data-project-direct-date]");
  if (detectedDate) detectedDate.value = nativeDateValue(todaySalesDateInput());
  salesProjectRenderDirectDetected(modal);
  salesProjectRenderDirectUploadZone(modal, null);
}

async function verifySalesProjectDirectDelivery(modal, project) {
  const detectedRows = salesProjectApplyDirectStatuses(modal, salesProjectCollectDirectRows(modal));
  if (!detectedRows.length) return toast("No detected items to verify.");
  const boqBody = modal.querySelector(".sales-project-boq-edit tbody");
  for (const item of detectedRows) {
    if (!item.modelNo) continue;
    const quantity = Number(item.quantity || 0) || 0;
    const existingRow = Array.from(modal.querySelectorAll("[data-project-boq-row]")).find(row => {
      const model = salesProjectModelNo(row.querySelector('[data-project-boq-field="model"]')?.value || "");
      return norm(model) === norm(item.modelNo);
    });
    if (existingRow) {
      const deliveredInput = existingRow.querySelector('[data-project-boq-field="deliveredQty"]');
      deliveredInput.dataset.recordedDeliveredQty = String((Number(deliveredInput.dataset.recordedDeliveredQty || 0) || 0) + quantity);
      salesProjectUpdateBoqRow(existingRow, true, project);
    } else if (boqBody) {
      boqBody.insertAdjacentHTML("beforeend", salesProjectDrawerBoqRowHtml({ model: item.modelNo, qty: quantity, deliveredQty: quantity }, modal.querySelectorAll("[data-project-boq-row]").length, project));
      salesProjectUpdateBoqRow(boqBody.lastElementChild, true, project);
    }
  }
  const upload = modal._directDeliveryPendingUpload || {
    id: `direct-delivery-${Date.now()}`,
    uploadId: "",
    originalName: "Manual Delivery Update",
    date: todaySalesDateInput()
  };
  const savedUpload = {
    ...upload,
    date: formatSalesDateInput(modal.querySelector("[data-project-direct-date]")?.value || upload.date || todaySalesDateInput()),
    deliveryNoteNo: upload.deliveryNoteNo || upload.originalName || "",
    totalQuantity: detectedRows.reduce((sum, row) => sum + (Number(row.quantity || 0) || 0), 0),
    lines: detectedRows
  };
  modal._directDeliveryUploads = [savedUpload, ...(modal._directDeliveryUploads || [])];
  clearSalesProjectDirectDelivery(modal);
  salesProjectRenderDirectUploads(modal, project);
  const payload = collectSalesProjectDrawer(modal, project);
  if (payload.name?.trim() && payload.customer?.trim()) {
    salesCrmState = await api("/api/sales-crm/projects", { method: "POST", body: JSON.stringify(payload) });
  }
  if(salesCrmState.oolAutoAllocation?.warnings?.length)toast(salesCrmState.oolAutoAllocation.warnings.join(' '));
  if (salesCrmState.oolAutoAllocation?.reviewRequired) window.OOL.reviewReceipt(salesCrmState.oolAutoAllocation.reviewSourceIds[0]);
  toast(salesCrmState.oolAutoAllocation?.warnings?.length?salesCrmState.oolAutoAllocation.warnings.join(" "):"Delivery note verified. Delivered quantities updated successfully.");
}

async function downloadSalesProjectDirectUpload(modal, projectId, uploadId) {
  if (!projectId || !uploadId) return toast("Save the project before downloading this upload.");
  if (modal._directDownloadPending) return;
  modal._directDownloadPending = true;
  const status = modal.querySelector("[data-project-direct-download-status]");
  status?.classList.remove("hidden");
  try {
    const project = (salesData().projects || []).find(item => item.id === projectId);
    const upload = (project?.directDeliveryUploads || []).find(item => item.uploadId === uploadId || item.id === uploadId);
    const blob = await api(`/api/sales-crm/projects/${encodeURIComponent(projectId)}/direct-delivery/uploads/${encodeURIComponent(uploadId)}`);
    downloadBlob(blob, upload?.originalName || "Delivery Note");
    toast("Delivery note download started.");
  } catch (error) {
    toast(error.message || "Could not download the delivery note.");
  } finally {
    status?.classList.add("hidden");
    modal._directDownloadPending = false;
  }
}

async function deleteSalesProjectDirectUpload(modal, project, uploadId) {
  if (!uploadId) return;
  const upload = (modal._directDeliveryUploads || []).find(item => item.uploadId === uploadId || item.id === uploadId);
  if (!upload) return;
  const savedProject = (salesData().projects || []).find(item => item.id === project.id);
  const savedUpload = (savedProject?.directDeliveryUploads || []).some(item => item.uploadId === uploadId || item.id === uploadId);
  const previousUploads = modal._directDeliveryUploads;
  const previousBoq = [...modal.querySelectorAll("[data-project-boq-row]")].map(row => row.querySelector('[data-project-boq-field="deliveredQty"]')?.dataset.recordedDeliveredQty || "0");
  const quantitiesByModel = new Map();
  for (const line of upload.verified===false?[]:upload.lines || []) {
    const model = norm(line.modelNo || line.model);
    if (!model) continue;
    quantitiesByModel.set(model, (quantitiesByModel.get(model) || 0) + Math.max(0, Number(line.quantity || 0)));
  }
  for (const [model, quantity] of quantitiesByModel) {
    const row = Array.from(modal.querySelectorAll("[data-project-boq-row]")).find(item => {
      const currentModel = item.querySelector('[data-project-boq-field="model"]')?.value;
      return norm(currentModel) === model || norm(item.dataset.projectBoqOriginModel) === model;
    });
    if (!row) continue;
    const deliveredInput = row.querySelector('[data-project-boq-field="deliveredQty"]');
    deliveredInput.dataset.recordedDeliveredQty = String(Math.max(0, Number(deliveredInput.dataset.recordedDeliveredQty || 0) - quantity));
    salesProjectUpdateBoqRow(row, false, project);
  }
  modal._directDeliveryUploads = (modal._directDeliveryUploads || []).filter(item => item.uploadId !== uploadId && item.id !== uploadId);
  salesProjectRenderDirectUploads(modal, project);
  if (savedUpload) {
    try {
      salesCrmState = await api(`/api/sales-crm/projects/${encodeURIComponent(project.id)}/direct-delivery/uploads/${encodeURIComponent(uploadId)}`, { method: "DELETE" });
    } catch (error) {
      modal._directDeliveryUploads = previousUploads;
      salesProjectRenderDirectUploads(modal, project);
      [...modal.querySelectorAll("[data-project-boq-row]")].forEach((row, index) => {
        const input = row.querySelector('[data-project-boq-field="deliveredQty"]');
        if (input) { input.dataset.recordedDeliveredQty = previousBoq[index]; salesProjectUpdateBoqRow(row, false, project); }
      });
      toast(error.message || "Could not delete uploaded file");
      return;
    }
  }
  if (savedUpload && activeView === "salesDesk") renderSalesDesk();
  toast("Uploaded delivery note deleted");
}

function salesProjectModelInfo(value = "") {
  const key = norm(salesProjectModelNo(value));
  if (!key || !inventoryState) return null;
  return [...(inventoryState.models || []), ...(inventoryState.dashboard?.stock || []), ...(inventoryState.stock || [])]
    .find(item => norm(item.modelNo || item.model || item.name || "") === key) || null;
}

function salesProjectModelNo(value = "") {
  const text = String(value || "").trim();
  if (!text) return "";
  const exact = [...(inventoryState?.models || []), ...(inventoryState?.dashboard?.stock || []), ...(inventoryState?.stock || [])]
    .find(item => norm(item.modelNo || item.model || item.name || "") === norm(text));
  if (exact) return exact.modelNo || exact.model || exact.name || text;
  const splitModel = text.split(/\s+-\s+/)[0]?.trim();
  const splitMatch = [...(inventoryState?.models || []), ...(inventoryState?.dashboard?.stock || []), ...(inventoryState?.stock || [])]
    .find(item => norm(item.modelNo || item.model || item.name || "") === norm(splitModel));
  return splitMatch ? (splitMatch.modelNo || splitMatch.model || splitMatch.name || splitModel) : splitModel || text;
}

function collectSalesProjectDrawer(modal, baseProject) {
  const payload = { ...baseProject };
  payload.ownerIds = [...(modal._salesPersonIds || [])];
  modal.querySelectorAll("[data-project-drawer-field]").forEach(field => {
    const key = field.dataset.projectDrawerField;
    payload[key] = field.type === "checkbox" ? field.checked : field.value.trim();
  });
  modal.querySelectorAll("[data-project-field]").forEach(field => {
    const key = field.dataset.projectField;
    payload[key] = field.type === "checkbox" ? field.checked : field.value.trim();
  });
  payload.projectNo = payload.projectNo || nextSalesProjectNo();
  payload.projectId = payload.projectNo;
  payload.createdDate = formatSalesDateInput(payload.createdDate || payload.date || todaySalesDateInput());
  payload.date = payload.createdDate;
  payload.targetDate = formatSalesDateInput(payload.targetDate || "");
  payload.expectedDeliveryDate = formatSalesDateInput(payload.expectedDeliveryDate || "");
  payload.type = payload.category || payload.type || "Commercial";
  payload.requirement = payload.productType || payload.requirement || "";
  payload.boq = collectSalesProjectBoqRows(modal);
  payload.directDeliveryUploads = modal._directDeliveryUploads || [];
  if (payload.boq.length) payload.status = salesProjectAutoStatus(payload);
  return payload;
}

function collectSalesProjectBoqRows(container) {
  return Array.from(container.querySelectorAll("[data-project-boq-row]")).map(row => {
    const get = key => {
      const field = row.querySelector(`[data-project-boq-field="${key}"]`);
      if (!field) return "";
      return field.type === "checkbox" ? field.checked : field.value.trim();
    };
    const qty = Number(get("qty")) || 0;
    const deliveredField = row.querySelector('[data-project-boq-field="deliveredQty"]');
    const deliveredQty = Number(deliveredField?.dataset.recordedDeliveredQty || 0) || 0;
    const pendingQty = qty - (Number(deliveredField?.value || 0) || 0);
    const model = salesProjectModelNo(get("model"));
    return {
      model,
      description: get("description"),
      qty,
      deliveredQty,
      reserve: pendingQty > 0 && !!get("reserve"),
      pendingQty,
      stock: salesProjectStockQty(model)
    };
  }).filter(row => row.model || row.description || row.qty || row.deliveredQty);
}

async function deleteSalesProjectBoqRow(modal, row) {
  const persistedIndex = row.dataset.projectBoqPersistedIndex;
  const base = modal._projectBase;
  const saveButton = modal.querySelector("[data-save-project-drawer]");
  const parent = row.parentElement;
  const nextRow = row.nextSibling;
  row.remove();
  salesProjectRefreshDrawerStatus(modal);
  if (persistedIndex === undefined || !base?.id) return;

  const index = Number(persistedIndex);
  const payload = structuredClone(base);
  payload.boq.splice(index, 1);
  modal._boqDeletePending = true;
  pendingSalesProjectSaves.set(base.id, payload);
  saveButton.disabled = true;
  const noticeId = `project-boq:${base.id}`;
  showOrderBookSaveNotice(noticeId, "saving", "Deleting BOQ row...");
  try {
    const saved = await saveSalesProject(payload, { notify: false });
    modal._projectBase = saved;
    parent.querySelectorAll("[data-project-boq-persisted-index]").forEach(other => {
      if (Number(other.dataset.projectBoqPersistedIndex) > index) other.dataset.projectBoqPersistedIndex -= 1;
    });
    showOrderBookSaveNotice(noticeId, "saved", "BOQ row deleted");
  } catch (error) {
    if (modal.isConnected) {
      parent.insertBefore(row, nextRow?.parentElement === parent ? nextRow : null);
      salesProjectRefreshDrawerStatus(modal);
    }
    showOrderBookSaveNotice(noticeId, "failed", error.message || "Could not delete BOQ row", () => {
      if (modal.isConnected && row.isConnected) deleteSalesProjectBoqRow(modal, row);
      else openSalesProjectDrawer(base.id);
    });
  } finally {
    modal._boqDeletePending = false;
    pendingSalesProjectSaves.delete(base.id);
    if (modal.isConnected) saveButton.disabled = false;
  }
}

async function saveSalesProjectInBackground(payload) {
  if (pendingSalesProjectSaves.has(payload.id)) return;
  const userId = currentUser?.id;
  pendingSalesProjectSaves.set(payload.id, payload);
  const noticeId = `project:${payload.id}`;
  showOrderBookSaveNotice(noticeId, "saving", `Saving project ${payload.name}...`);
  try {
    await saveSalesProject(payload, { notify: false });
    if (currentUser?.id === userId) showOrderBookSaveNotice(noticeId, "saved", `Project ${payload.name} saved`);
  } catch (error) {
    if (currentUser?.id === userId) showOrderBookSaveNotice(noticeId, "failed", error.message || "Could not save project", () => {
      openSalesProjectDrawer(payload.id, payload);
    });
  } finally {
    pendingSalesProjectSaves.delete(payload.id);
  }
}

async function saveSalesProject(payload, options = {}) {
  const response = await api("/api/sales-crm/projects?compact=1", { method: "POST", body: JSON.stringify(payload) });
  const projects = [...(salesData().projects || [])];
  const index = projects.findIndex(project => project.id === response.savedItemId);
  if (index >= 0) projects[index] = response.savedItem;
  else projects.unshift(response.savedItem);
  const orderBook = (salesData().orderBook || []).map(order => {
    if (norm(order.orderNo) === norm(response.savedItem.orderBookNo)) return { ...order, projectNo: salesProjectNo(response.savedItem), division: response.savedItem.division };
    if (norm(order.projectNo) === norm(salesProjectNo(response.savedItem))) return { ...order, projectNo: "" };
    return order;
  });
  salesCrmState = { ...salesData(), projects, orderBook, settings: { ...salesData().settings, nextProjectNo: response.nextProjectNo } };
  salesCrmLoadedAt = Date.now();
  if (activeView === "salesDesk" && salesDeskScreen === "projects") renderSalesDesk();
  if (options.notify !== false) toast("Project saved");
  return response.savedItem;
}

async function saveSalesProjectDetail(projectId) {
  const project = salesData().projects.find(item => item.id === projectId);
  const panel = document.querySelector(".sales-project-detail-panel");
  if (!project || !panel) return;
  const payload = { ...project };
  panel.querySelectorAll("[data-project-detail-field]").forEach(field => {
    const key = field.dataset.projectDetailField;
    payload[key] = field.value.trim();
  });
  payload.projectNo = payload.projectNo || payload.projectId || nextSalesProjectNo();
  payload.projectId = payload.projectNo;
  payload.createdDate = formatSalesDateInput(payload.date || payload.createdDate || todaySalesDateInput());
  payload.date = payload.createdDate;
  payload.type = payload.category || payload.type || "Commercial";
  payload.requirement = payload.productType || payload.requirement || "";
  payload.boq = collectSalesProjectBoqRows(panel);
  await saveSalesProject(payload);
}

async function markSalesProjectLost(projectId) {
  const project = salesData().projects.find(item => item.id === projectId);
  if (!project) return;
  await saveSalesProject({ ...project, status: "Lost / Closed" });
}

function salesKanbanHtml(rows) {
  const groups = ["Site Visit Done", "Quotation Sent", "Negotiation"];
  return `<div class="sales-kanban">${groups.map(status => `
    <div class="sales-kanban-col">
      <h4>${escapeHtml(status)}</h4>
      ${rows.filter(project => project.status === status).map(project => `
        <article>
          <strong>${escapeHtml(project.name)}</strong>
          <span>${escapeHtml(project.customer)}</span>
          <small>${escapeHtml(formatProjectValue(project.value))}</small>
        </article>`).join("") || `<p class="inventory-muted">No projects.</p>`}
    </div>`).join("")}</div>`;
}

function formatProjectValue(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  if (/aed/i.test(text)) return text;
  const number = Number(text.replace(/,/g, ""));
  return Number.isFinite(number) ? salesMoney(number) : text;
}

function salesQuotationHtml() {
  return salesQuotationMode === "create" ? salesCreateQuotationHtml() : salesQuotationListHtml();
}

function quotationBaseNo(no = "") {
  return String(no || "").replace(/-R\d+$/i, "");
}

function syncSalesQuotationRevisionFields(quote = {}) {
  const quotationNo = String(quote.quotationNo || quote.no || "").trim();
  const revisionMatch = quotationNo.match(/-R(\d+)$/i);
  quote.quotationNo = quotationNo;
  quote.no = quotationNo;
  quote.baseQuotationNo = quotationNo ? quotationBaseNo(quotationNo) : "";
  quote.revisionNo = revisionMatch ? Number(revisionMatch[1]) || 0 : 0;
  quote.revision = quote.revisionNo ? `Revision R${quote.revisionNo}` : (quote.revision || "Fresh Quote");
  return quote;
}

function cleanNextSalesQuotationNo() {
  return salesData().settings?.nextQuotationNo || defaultSalesQuotationNo();
}

function defaultSalesQuotationNo() {
  return `CZ-QTN-${String(new Date().getFullYear()).slice(-2)}`;
}

function quotationRevisionNo(quote = {}) {
  const match = String(quote.no || quote.quotationNo || "").match(/-R(\d+)$/i);
  if (match) return Number(match[1]) || 0;
  return Number(quote.revisionNo || 0) || 0;
}

function quotationRevisionLabel(quote = {}) {
  const revisionNo = quotationRevisionNo(quote);
  return revisionNo ? `Revision R${revisionNo}` : (quote.revision || "Fresh Quote");
}

function sortQuotationsByRevision(rows, allQuotes = []) {
  const groupOrder = new Map();
  allQuotes.forEach((quote, index) => {
    const baseNo = quotationBaseNo(quote.baseQuotationNo || quote.no || quote.quotationNo || "");
    if (baseNo && !groupOrder.has(baseNo)) groupOrder.set(baseNo, index);
  });
  return [...rows].sort((a, b) => {
    const baseA = quotationBaseNo(a.baseQuotationNo || a.no || a.quotationNo || "");
    const baseB = quotationBaseNo(b.baseQuotationNo || b.no || b.quotationNo || "");
    const orderDiff = (groupOrder.get(baseA) ?? Number.MAX_SAFE_INTEGER) - (groupOrder.get(baseB) ?? Number.MAX_SAFE_INTEGER);
    if (orderDiff) return orderDiff;
    const revisionDiff = quotationRevisionNo(a) - quotationRevisionNo(b);
    if (revisionDiff) return revisionDiff;
    return String(b.date || "").localeCompare(String(a.date || ""));
  });
}

function salesQuotationListHtml() {
  const quotations = salesData().quotations || [];
  const allGroups = quotationGroups.group(quotations);
  const groups = quotationGroups.filter(allGroups, salesSearchQuery, salesQuotationTab);
  const {totalValue,pendingDrafts:pendingSent,conversionRate,sent:sentCount} = quotationGroups.metrics(allGroups);
  const showingText = groups.length ? `Showing ${groups.length} of ${allGroups.length} quotation groups` : "Showing 0 quotation groups";
  const quotationKpis = [
    { label: "Total Value", value: salesCompactMoney(totalValue), caption: "Pipeline value", tone: "blue", icon: "coins" },
    { label: "Pending Drafts", value: pendingSent.toLocaleString(), caption: "Quotes waiting", tone: "orange", icon: "file-pen-line" },
    { label: "Conversion Rate", value: `${conversionRate.toFixed(1)}%`, caption: "Won deals", tone: "green", icon: "trending-up" },
    { label: "Quotation Sent", value: sentCount.toLocaleString(), caption: "Live sent quotations", tone: "purple", icon: "send" }
  ];
  return `
    <div class="quotation-page">
      <header class="quotation-topbar">
        <div>
          <div class="quotation-title-row">
            <span>Sales Desk</span>
            <b>&lt;</b>
            <h2>Quotations</h2>
          </div>
          <p>Track draft, sent, revised, approved, and lost quotations.</p>
        </div>
        <div class="quotation-actions">
          <label class="quotation-search">
            <span>⌕</span>
            <input data-sales-search value="${escapeHtml(salesSearchQuery)}" placeholder="Search quotations...">
          </label>
          <button class="sales-secondary" data-sales-export="quotations">⇩ Export CSV</button>
          <button class="sales-primary" data-sales-action="create-quotation">⊕ Create Quotation</button>
        </div>
      </header>
      <div class="quotation-kpi-grid">
        ${quotationKpis.map(kpi => `
          <article class="quotation-kpi quotation-kpi-${kpi.tone}">
            <div class="quotation-kpi-icon" data-icon="${kpi.icon}" aria-hidden="true"></div>
            <span>${escapeHtml(kpi.label)}</span>
            <strong>${escapeHtml(kpi.value)}</strong>
            <small>${escapeHtml(kpi.caption)}</small>
          </article>
        `).join("")}
      </div>
      <section class="quotation-table-card">
        <div class="quotation-tabs">
          ${salesQuotationTabButton("all", "All Quotations")}
          ${salesQuotationTabButton("draft", "Draft")}
          ${salesQuotationTabButton("sent", "Sent")}
        </div>
        <table class="sales-table quotation-table sales-quotation-table">
        <thead><tr><th>Quotation No</th><th>Customer</th><th>Project</th><th>Amount</th><th>Status</th><th>Sales Person</th><th>Actions</th></tr></thead>
        <tbody>${groups.map((group,index)=>{
          const expanded=salesQuotationExpandedGroups.get(group.key)??(salesQuotationExpandedGroups.size===0&&group.key===groups.find(entry=>entry.historyMatch)?.key);
          return salesQuotationGroupRow(group.latest,group,index,false,expanded)+(expanded?group.visibleHistory.map(quote=>salesQuotationGroupRow(quote,group,index,true,expanded)).join(''):'');
        }).join('')}</tbody>
      </table>
        <div class="quotation-table-footer">
          <span>${showingText}</span>
          <div class="quotation-pagination"><button disabled>‹</button><button class="active">1</button><button disabled>›</button></div>
        </div>
      </section>
    </div>
  `;
}

function salesQuotationGroupRow(quote,group,index,historical,expanded){
  const hasHistory=group.history.length>0;
  const expandable=!historical&&hasHistory;
  const label=historical?(quotationGroups.revision(quote)?'Previous Revision':'Original'):'';
  return `<tr class="${historical?'quotation-history-row':'quotation-parent-row'} ${expandable?'quotation-expandable-row':''} ${index%2?'is-alternate':''}" data-quotation-version="${escapeHtml(quote.id)}" ${expandable?`data-quotation-group="${escapeHtml(group.key)}" data-expanded="${expanded}" tabindex="0" aria-expanded="${expanded}" aria-label="${expanded?'Collapse':'Expand'} revisions for ${escapeHtml(quote.no||quote.quotationNo)}"`:''}>
    <td><div class="quotation-number-line"><strong>${escapeHtml(quote.no||quote.quotationNo)}</strong></div><div class="quotation-version-meta"><span>${escapeHtml(quote.date||'')}</span>${label?`<span class="quotation-version-label">${label}</span>`:''}${expandable?`<span class="quotation-revision-count">${group.history.length} ${group.history.length===1?'Revision':'Revisions'}</span>`:''}${!historical&&group.historyMatch?'<span class="quotation-version-label">History match</span>':''}</div></td>
    <td>${escapeHtml(quote.customer)}</td><td>${escapeHtml(quote.project)}<br><span>${escapeHtml(quote.location)}</span></td><td>${salesMoney(quote.amount)}</td><td>${salesBadge(quote.status)}</td><td>${escapeHtml(quote.salesperson||quote.salesPerson||quote.preparedBy||'')}</td>
    <td>${rowMenu([{label:'View',action:'view-quote',id:quote.id},{label:'Edit',action:'edit-quote',id:quote.id},{label:'PDF',action:'pdf-quote',id:quote.id},{label:'Revision',action:'revision-quote',id:quote.id},{label:'Create Project',action:'create-project-from-quote',id:quote.id},{label:'Create Order Book',action:'create-order-book-from-quote',id:quote.id},{label:'Delete',action:'delete-quote',id:quote.id,danger:true}])}</td>
  </tr>`;
}

function toggleSalesQuotationGroup(row) {
  const key=row.dataset.quotationGroup;
  const expanded=row.dataset.expanded!=='true';
  salesQuotationExpandedGroups.clear();
  for(const group of quotationGroups.group(salesData().quotations||[])) salesQuotationExpandedGroups.set(group.key,false);
  salesQuotationExpandedGroups.set(key,expanded);
  renderSalesDesk();
}

function handleSalesQuotationRowKeydown(event) {
  if(event.target.matches('[data-quotation-group]')&&['Enter',' '].includes(event.key)) {
    event.preventDefault();
    const key=event.target.dataset.quotationGroup;
    toggleSalesQuotationGroup(event.target);
    Array.from(document.querySelectorAll('[data-quotation-group]')).find(row=>row.dataset.quotationGroup===key)?.focus();
  }
}

function salesQuotationTabButton(value, label) {
  return salesChip(label, {
    class: salesQuotationTab === value ? "active" : "",
    "data-sales-quotation-tab": value
  });
}

function salesQuotePersonUsers() {
  const users = appSettings?.users?.length ? appSettings.users : appSettings?.salesPeople?.length ? appSettings.salesPeople : [currentUser];
  return users.filter(user => user?.id && user.name && user.active !== false && ["ADMIN", "STAFF"].includes(norm(user.role)));
}

function canChooseSalesDocumentPerson() {
  return isStaffUser() || canEditSpecialSection('sales');
}

function salesQuotePersonName() {
  const draft = salesQuotationDraft || {};
  const users = salesQuotePersonUsers();
  const selected = users.find(user => user.id === draft.ownerId)
    || users.find(user => !draft.ownerId && norm(user.name) === norm(draft.salesperson));
  if (selected) {
    draft.ownerId = selected.id;
    draft.salesperson = selected.name;
  }
  return selected?.name || draft.salesperson || "";
}

function salesQuotePersonFieldHtml() {
  const name = salesQuotePersonName();
  const linked = salesQuotePersonUsers().some(user => user.id === salesQuotationDraft?.ownerId);
  return `<div class="sales-quote-person-field"><span>Sales Person</span><div class="sales-quote-person-picker" data-sales-quote-person-picker>
    <input type="text" data-sales-quote-person-input class="${linked ? "is-linked" : ""}" value="${escapeHtml(name)}" ${canChooseSalesDocumentPerson() ? 'role="combobox" aria-autocomplete="list" aria-expanded="false" autocomplete="off"' : "readonly"} aria-label="Sales Person" placeholder="Select or type a name">
    ${canChooseSalesDocumentPerson() ? `<div class="sales-project-person-options" data-sales-quote-person-options role="listbox" hidden></div>` : ""}
  </div></div>`;
}

function renderSalesQuotePersonOptions() {
  const input = document.querySelector("[data-sales-quote-person-input]");
  const options = document.querySelector("[data-sales-quote-person-options]");
  if (!input || !options) return;
  const query = salesQuotationDraft?.ownerId && input.value === salesQuotationDraft.salesperson ? "" : input.value.trim().toLowerCase();
  const matches = salesQuotePersonUsers().filter(user => user.name.toLowerCase().includes(query));
  const open = document.activeElement === input;
  options.hidden = !open;
  input.setAttribute("aria-expanded", String(open));
  if (!open) return;
  options.innerHTML = matches.length
    ? matches.map(user => `<button type="button" role="option" data-sales-quote-person-option="${escapeHtml(user.id)}">${escapeHtml(user.name)}</button>`).join("")
    : `<span class="sales-project-person-no-match">No matching sales people</span>`;
}

function updateSalesQuotePersonInput(input) {
  if (!salesQuotationDraft || !canChooseSalesDocumentPerson()) return;
  const person = salesQuotePersonUsers().find(user => norm(user.name) === norm(input.value));
  salesQuotationDraft.ownerId = person?.id || "";
  salesQuotationDraft.salesperson = person?.name || input.value;
  input.classList.toggle("is-linked", !!person);
  renderSalesQuotePersonOptions();
}

function handleSalesQuotePersonKeydown(event) {
  if (!event.target.matches("[data-sales-quote-person-input]") || !["Backspace", "Delete"].includes(event.key) || !salesQuotationDraft?.ownerId || !canChooseSalesDocumentPerson()) return;
  event.preventDefault();
  event.target.value = "";
  salesQuotationDraft.ownerId = "";
  salesQuotationDraft.salesperson = "";
  event.target.classList.remove("is-linked");
  renderSalesQuotePersonOptions();
}

function salesQuoteEnquiryNumbers(customer, quoteId = "", quoteNo = "") {
  const customerKey = norm(customer);
  if (!customerKey) return [];
  const quotations = salesData().quotations || [];
  const currentNo = quoteNo || quotations.find(quote => quote.id === quoteId)?.no || "";
  return uniqueValues((salesData().leads || [])
    .filter(lead => {
      if (norm(lead.customer) !== customerKey) return false;
      const family=quotationGroups.key({no:currentNo});
      if (lead.quoteNo && quotationGroups.key({no:lead.quoteNo}) !== family) return false;
      return !quotations.some(quote => quote.id !== quoteId && norm(quote.warranty || quote.enquiryNo) === norm(lead.enquiryNo)
        && quotationGroups.key(quote) !== family);
    })
    .map(lead => lead.enquiryNo)
    .filter(Boolean));
}

function renderSalesQuoteEnquiryOptions() {
  const input = document.querySelector("[data-sales-quote-enquiry-input]");
  const options = document.querySelector("[data-sales-quote-enquiry-options]");
  if (!input || !options) return;
  const open = document.activeElement === input;
  input.setAttribute("aria-expanded", String(open));
  options.hidden = !open;
  if (!open) return;
  const matches = salesQuoteEnquiryNumbers(salesQuotationDraft.customer, salesQuotationDraft.id, salesQuotationDraft.quotationNo)
    .filter(number => norm(number).includes(norm(input.value)));
  options.innerHTML = matches.length
    ? matches.map(number => `<button type="button" role="option" data-sales-quote-enquiry-option="${escapeHtml(number)}">${escapeHtml(number)}</button>`).join("")
    : `<span class="sales-project-person-no-match">No available enquiries</span>`;
}

function salesQuoteCustomerProjects(customer) {
  const customerKey = norm(customer);
  return customerKey ? (salesData().projects || []).filter(project => project.id && project.name && norm(project.customer) === customerKey) : [];
}

function renderSalesQuoteProjectOptions() {
  const input = document.querySelector("[data-sales-quote-project-input]");
  const options = document.querySelector("[data-sales-quote-project-options]");
  if (!input || !options) return;
  const open = document.activeElement === input;
  input.setAttribute("aria-expanded", String(open));
  options.hidden = !open;
  if (!open) return;
  const selected = (salesData().projects || []).find(project => project.id === salesQuotationDraft?.salesProjectId);
  const query = selected && input.value === selected.name ? "" : norm(input.value);
  const matches = salesQuoteCustomerProjects(salesQuotationDraft?.customer)
    .filter(project => !query || norm(project.name).includes(query) || norm(salesProjectNo(project)).includes(query));
  options.innerHTML = matches.length
    ? matches.map(project => `<button type="button" role="option" data-sales-quote-project-option="${escapeHtml(project.id)}"><strong>${escapeHtml(project.name)}</strong><small>${escapeHtml(salesProjectNo(project))}</small></button>`).join("")
    : `<span class="sales-project-person-no-match">${salesQuotationDraft?.customer ? "No matching projects. You can enter a new name." : "Select a customer to see its projects."}</span>`;
}

function salesCreateQuotationHtml() {
  salesQuotationDraft = salesQuotationDraft || quoteDraftFromSource();
  salesQuotationDraft.quoteType = salesQuotationDraft.quoteType || "VRV";
  if (salesQuotationDraft.quoteType === "VRV" && !String(salesQuotationDraft.terms || "").trim()) {
    salesQuotationDraft.terms = quoteVrvTerms;
  }
  const quoteType = salesQuotationDraft.quoteType || "VRV";
  const itemSubtotal = salesQuotationDraft.items.reduce((sum, item) => sum + Number(item.qty || 0) * Number(item.unitPrice || 0), 0);
  const manualSubtotalText = String(salesQuotationDraft.manualSubtotal ?? "").trim();
  const subtotal = manualSubtotalText ? Number(manualSubtotalText.replace(/,/g, "")) || 0 : itemSubtotal;
  const discount = Number(salesQuotationDraft.discount || 0);
  const taxable = Math.max(0, subtotal - discount);
  const vat = taxable * 0.05;
  const total = taxable + vat;
  const modelOptions = salesQuoteModelOptions();
  const showCombineRefnets = salesQuoteCanShowRefnetToggle();
  const quoteUnitOptions = ["Nos", "Sets", "Meters", "Units", "Lot"];
  return `
    <div class="sales-quote-create-page">
    <div class="sales-quote-layout">
      <div class="sales-quote-main">
        <section class="sales-card sales-quote-details-card">
          <div class="sales-card-title"><div class="sales-document-heading-copy"><h3>Quotation Details</h3>${salesDocumentCreatorHtml(salesQuotationDraft,!!salesQuotationDraft.id)}</div>${salesBadge(salesQuotationDraft.status || "Draft")}</div>
          <div class="sales-form-grid">
          <label>Quotation No<input data-sales-quote-field="quotationNo" value="${escapeHtml(salesQuotationDraft.quotationNo)}"></label>
          <label>Quotation Date<input type="date" data-sales-quote-field="quotationDate" value="${nativeDateValue(salesQuotationDraft.quotationDate)}"></label>
          <label>Validity<select data-sales-quote-field="validity">${["7 Days", "15 Days", "30 Days"].map(v => `<option ${salesQuotationDraft.validity === v ? "selected" : ""}>${v}</option>`).join("")}</select></label>
          ${salesQuotePersonFieldHtml()}
          <label>Customer Name<input data-sales-quote-field="customer" list="salesQuoteCustomerList" placeholder="Type to search customer..." value="${escapeHtml(salesQuotationDraft.customer || "")}"><datalist id="salesQuoteCustomerList">${salesCustomerNames().map(name => `<option value="${escapeHtml(name)}"></option>`).join("")}</datalist></label>
          <div class="sales-quote-project-field"><span>Project Name</span><div class="sales-quote-project-picker" data-sales-quote-project-picker><input data-sales-quote-field="project" data-sales-quote-project-input role="combobox" aria-label="Project Name" aria-autocomplete="list" aria-expanded="false" autocomplete="off" placeholder="Select or type a project..." value="${escapeHtml(salesQuotationDraft.project || "")}"><div class="sales-project-person-options" data-sales-quote-project-options role="listbox" hidden></div></div></div>
          <label>Payment Terms<input data-sales-quote-field="paymentTerms" value="${escapeHtml(salesQuotationDraft.paymentTerms)}"></label>
          <label>Availability<input data-sales-quote-field="deliveryTime" value="${escapeHtml(salesQuotationDraft.deliveryTime || "To be discussed")}"></label>
          <div class="sales-quote-enquiry-field"><span>Enquiry no</span><div class="sales-quote-enquiry-picker" data-sales-quote-enquiry-picker><input data-sales-quote-field="warranty" data-sales-quote-enquiry-input role="combobox" aria-label="Enquiry no" aria-autocomplete="list" aria-expanded="false" autocomplete="off" value="${escapeHtml(salesQuotationDraft.warranty === "1 Year" ? "" : salesQuotationDraft.warranty || "")}"><div class="sales-project-person-options" data-sales-quote-enquiry-options role="listbox" hidden></div></div></div>
          </div>
        </section>
        <section class="sales-card sales-quote-items-card">
          <datalist id="salesQuoteModelList">
            ${modelOptions.map(item => `<option value="${escapeHtml(salesQuoteModelDisplay(item))}"></option>`).join("")}
          </datalist>
          <div class="sales-card-title quote-item-breakdown-title">
            <h3>Item Breakdown</h3>
            ${showCombineRefnets ? `<label class="quote-refnet-toggle"><input type="checkbox" data-sales-quote-combine-refnets ${salesQuotationDraft.combineRefnets ? "checked" : ""}><span>Combine Refnets</span></label>` : ""}
          </div>
          <div class="sales-quote-table-wrap"><table class="sales-table sales-quote-table">
          <colgroup><col class="quote-col-description"><col class="quote-col-qty"><col class="quote-col-unit"><col class="quote-col-price"><col class="quote-col-action"></colgroup>
          <thead><tr><th>Description</th><th>Qty</th><th>Unit</th><th>Price (AED)</th><th>Action</th></tr></thead>
          <tbody>${salesQuotationDraft.items.map((item, index) => `
            <tr>
              <td><input data-suggestion-list="salesQuoteModelList" data-sales-quote-line="${index}" data-field="description" placeholder="Type model no..." value="${escapeHtml(item.description)}"></td>
              <td><input type="number" data-sales-quote-line="${index}" data-field="qty" value="${Number(item.qty || 0)}"></td>
              <td><select data-sales-quote-line="${index}" data-field="unit">${quoteUnitOptions.map(unit => `<option ${item.unit === unit ? "selected" : ""}>${unit}</option>`).join("")}</select></td>
              <td><input type="number" min="0" step="0.01" data-sales-quote-line="${index}" data-field="unitPrice" value="${Number(item.unitPrice || 0).toFixed(2)}"></td>
              <td><button data-sales-delete-quote-line="${index}">Delete</button></td>
            </tr>`).join("")}</tbody>
          </table></div>
          <div class="inventory-actions quote-item-actions"><button class="ghost-button" data-sales-action="add-quote-item">+ Add Item</button></div>
        </section>
        <section class="sales-card sales-quote-notes-card">
          <div class="sales-notes-block">
            <div class="sales-notes-heading">
              <h3>Additional Remarks / Notes</h3>
              <div class="quote-template-toggle" aria-label="Quotation template">
                ${["VRV", "FAHU"].map(type => `<button type="button" class="${quoteType === type ? "active" : ""}" data-sales-quote-preset="${type}">${type}</button>`).join("")}
              </div>
            </div>
            <textarea data-sales-quote-field="notes">${escapeHtml(salesQuotationDraft.notes)}</textarea>
          </div>
        </section>
        <section class="sales-card sales-quote-terms-card">
          <h3>Terms &amp; Conditions</h3>
          <label class="sales-notes"><span class="sr-only">Terms &amp; Conditions</span><textarea data-sales-quote-field="terms">${escapeHtml(salesQuotationDraft.terms || "")}</textarea></label>
        </section>
      </div>
      <div class="sales-quote-side">
        <aside class="sales-card sales-summary-card">
          <h3>Financial Summary</h3>
          <div><span>Subtotal</span><input data-sales-quote-field="manualSubtotal" inputmode="decimal" pattern="[0-9]*[.]?[0-9]*" value="${escapeHtml(manualSubtotalText || money(itemSubtotal))}"></div>
          <div><span>Discount</span><input data-sales-quote-field="discount" inputmode="decimal" pattern="[0-9]*[.]?[0-9]*" value="${Number(salesQuotationDraft.discount || 0)}"></div>
          <div><span>VAT (5%)</span><strong data-sales-summary="vat">${salesMoney(vat)}</strong></div>
          <div class="sales-total"><span>Grand Total</span><strong data-sales-summary="total">${salesMoney(total)}</strong></div>
        </aside>
        ${salesQuotationDraft.sourceCostingSheetId ? `<button type="button" class="sales-selection-sheet-link sales-costing-origin-link" data-costing-action="open-linked-sheet" data-costing-sheet-id="${escapeHtml(salesQuotationDraft.sourceCostingSheetId)}"><span class="sales-selection-sheet-icon" aria-hidden="true"><img src="/assets/dx-icons/file-text.svg" alt=""></span><span class="sales-selection-sheet-copy"><strong>Costing Sheet</strong><span class="sales-selection-sheet-number" data-costing-origin-title>Loading…</span></span></button>` : ''}
        ${salesQuotationDraft.sourceDxWorkflowId ? `<button type="button" class="sales-selection-sheet-link" data-selection-sheet-link aria-label="Open linked DX Selection Sheet"><span class="sales-selection-sheet-icon" aria-hidden="true"><img src="/assets/dx-icons/file-text.svg" alt=""></span><span class="sales-selection-sheet-copy"><strong>DX Selection Sheet</strong><span class="sales-selection-sheet-number" data-selection-sheet-number>Loading…</span></span></button>` : ''}
      </div>
    </div>
    </div>
  `;
}

const quotationSelectionRecords = new WeakMap();
function mountQuotationSelectionLink(root) {
  const costingTitle = root.querySelector('[data-costing-origin-title]');
  if (costingTitle && salesQuotationDraft?.sourceCostingSheetId) {
    const sheetId = salesQuotationDraft.sourceCostingSheetId;
    loadCosting().then(store => {
      if (!costingTitle.isConnected) return;
      const sheet = (store.sheets || []).find(item => item.id === sheetId);
      costingTitle.textContent = sheet?.title || sheet?.project || 'Open Costing Sheet';
    }).catch(() => { if (costingTitle.isConnected) costingTitle.textContent = 'Open Costing Sheet'; });
  }
  const card = root.querySelector('[data-selection-sheet-link]');
  const quote = salesQuotationDraft;
  if (!card || !quote?.sourceDxWorkflowId) return;
  if (!quotationSelectionRecords.has(quote)) {
    quotationSelectionRecords.set(quote, api(`/api/projects/${encodeURIComponent(quote.sourceDxWorkflowId)}`));
  }
  const record = quotationSelectionRecords.get(quote);
  record.then(project => {
    if (!card.isConnected || salesQuotationDraft !== quote) return;
    if (project.workflowMode !== 'dx') { card.hidden = true; return; }
    quote.dxSelectionNumber = project.selectionNumber || '';
    card.querySelector('[data-selection-sheet-number]').textContent = project.selectionNumber || 'Open Selection Sheet';
  }).catch(() => {
    if (!card.isConnected) return;
    card.querySelector('[data-selection-sheet-number]').textContent = 'Sheet unavailable';
    card.disabled = true;
  });
  card.addEventListener('click', async () => {
    if (!canAccessModule('workflow')) return showLockedModuleToast();
    card.disabled = true;
    try {
      const project = await record;
      if (project.workflowMode !== 'dx') return;
      await loadProject(project.id);
      if (state?.id === project.id && isDxWorkflow()) await dxAction('boq');
    } catch (error) { toast(error.message || 'Could not open Selection Sheet.'); }
    finally { if (card.isConnected) card.disabled = false; }
  });
}

function salesQuoteModelOptions() {
  const rows = [
    ...(inventoryState?.dashboard?.stock || []),
    ...(inventoryState?.models || [])
  ];
  return Array.from(new Map(rows
    .filter(item => item?.modelNo)
    .map(item => [norm(item.modelNo), item])
  ).values()).sort((a, b) => String(a.modelNo || "").localeCompare(String(b.modelNo || "")));
}

function salesQuoteModelDisplay(item = {}) {
  const modelNo = String(item.modelNo || "").trim();
  const description = String(item.description || "").trim();
  return description ? `${modelNo} - ${description}` : modelNo;
}

function normalizeSalesQuoteModelValue(value = "") {
  const typed = String(value || "").trim();
  if (!typed) return "";
  const typedKey = norm(typed);
  const match = salesQuoteModelOptions().find(item => {
    const modelKey = norm(item.modelNo);
    const displayKey = norm(salesQuoteModelDisplay(item));
    return typedKey === modelKey || typedKey === displayKey;
  });
  return match ? salesQuoteModelDisplay(match) : typed;
}

function toggleSuggestionList(input) {
  const listId = input?.dataset?.suggestionList;
  if (!listId) return;
  if (String(input.value || "").trim()) input.setAttribute("list", listId);
  else input.removeAttribute("list");
}

function salesOrderBookHtml() {
  if (["material", "delivery", "installation", "closed"].includes(salesOrderBookTab)) salesOrderBookTab = "all";
  const orders = salesOrderBookRows();
  const searched = salesOrderBookSearch(orders);
  const filtered = salesOrderBookAdvancedFilter(searched);
  const rows = salesOrderBookTabFilter(filtered).sort((a, b) => String(b.orderNo || "").localeCompare(String(a.orderNo || ""), undefined, { numeric: true, sensitivity: "base" }));
  const totalsRow = salesOrderBookHasActiveFilters() ? salesOrderBookTotalsRow(rows) : "";
  const selected = salesOrderBookDetailId ? orders.find(order => order.id === salesOrderBookDetailId) : null;
  const detailOpen = !!selected;
  const stats = salesOrderBookStats(orders);
  return `
    <section class="order-book-page">
      <div class="order-book-header">
        <div>
          <h2>Order Book</h2>
          <p>Track confirmed HVAC orders, job progress, invoices, payments and balance collection.</p>
        </div>
        <div class="order-book-actions">
          <div class="pipeline-search"><input data-sales-search value="${escapeHtml(salesSearchQuery)}" placeholder="Search by order no, customer, job..."><span>Search</span></div>
          <button class="sales-secondary" data-sales-order-book-filter-toggle>Filters</button>
          ${isCurrentAdmin() ? `<button class="sales-secondary" data-order-book-import>Import Orders</button><input type="file" accept=".json,application/json" data-order-book-import-file hidden>` : ""}
          <button class="sales-primary" data-sales-action="new-order-book">New Order</button>
        </div>
      </div>
      <div class="order-book-kpis">
        ${orderBookKpi("Total Orders", stats.totalOrders, "All confirmed orders", "blue")}
        ${orderBookKpi("Order Value", salesCompactMoney(stats.orderValue), "Including VAT", "green")}
        ${orderBookKpi("Payment Received", salesCompactMoney(stats.received), "Including VAT", "purple")}
        ${orderBookKpi("Balance to Receive", salesCompactMoney(stats.balance), "Pending collection", "orange")}
        ${orderBookKpi("Pending Jobs", stats.pendingJobs, "Not completed", "sky")}
        ${orderBookKpi("Delivery Pending", stats.deliveryPending, "Delivery Status", "red")}
      </div>
      ${salesOrderBookFiltersOpen ? salesOrderBookFilterPanel(orders) : ""}
      <div class="order-book-tabs" role="tablist" aria-label="Order status">
        ${salesOrderBookTabButton("all", "All Orders", filtered)}
        ${salesOrderBookTabButton("partial", "Partially Done", filtered)}
        ${salesOrderBookTabButton("completed", "Completed", filtered)}
        ${salesOrderBookTabButton("invoice", "Invoice Pending", filtered)}
        ${salesOrderBookTabButton("payment", "Payment Pending", filtered)}
      </div>
      <div class="order-book-body ${detailOpen ? "has-detail" : ""}">
        <section class="order-book-table-card">
          <div class="pipeline-table-wrap ${totalsRow ? "has-totals" : ""}">
            <table class="sales-table order-book-table ${totalsRow ? "has-totals" : ""}">
              <thead><tr><th>Order No</th><th>Customer</th><th>Job Description</th><th>Order Value</th><th>Received</th><th>Balance</th><th>Order Status</th><th aria-label="Order actions"></th></tr></thead>
              <tbody>${rows.map(order => salesOrderBookRow(order)).join("") || `<tr><td colspan="8" class="pipeline-empty">No orders found.</td></tr>`}</tbody>
              ${totalsRow ? `<tfoot>${totalsRow}</tfoot>` : ""}
            </table>
          </div>
          <div class="pipeline-footer">Showing ${rows.length} of ${orders.length} orders</div>
        </section>
        ${detailOpen ? salesOrderBookDetailPanel(selected) : ""}
      </div>
    </section>
  `;
}

function salesOrderBookHasActiveFilters() {
  return !!(salesSearchQuery.trim() || salesOrderBookTab !== "all" ||
    ["salesPerson", "customer", "dateRange", "orderStatus", "paymentStatus", "balancePending"].some(key => String(salesOrderBookFilters[key] || "").trim()));
}

function salesOrderBookTotalsRow(orders) {
  const totals = salesOrderBookStats(orders);
  return `<tr class="order-book-totals-row"><td></td><td></td><td></td><td>${salesMoney(totals.orderValue)}</td><td>${salesMoney(totals.received)}</td><td>${salesMoney(totals.balance)}</td><td></td><td></td></tr>`;
}

function orderBookKpi(label, value, caption, tone = "blue") {
  const icons = {
    "Total Orders": "clipboard-check", "Order Value": "coins",
    "Payment Received": "hand-coins", "Balance to Receive": "layers-3",
    "Pending Jobs": "hard-hat", "Delivery Pending": "truck"
  };
  return `
    <article class="order-book-kpi ${tone}">
      <div class="order-book-kpi-heading"><span class="order-book-icon" style="--order-icon:url('/assets/dx-icons/${icons[label]}.svg')" aria-hidden="true"></span><span>${escapeHtml(label)}</span></div>
      <strong>${escapeHtml(String(value))}</strong>
      <small>${escapeHtml(caption)}</small>
    </article>
  `;
}

function salesOrderBookTabButton(tab, label, orders) {
  const icons = { all: "layout-grid", partial: "hourglass", completed: "check", invoice: "file-text", payment: "wallet" };
  const active = salesOrderBookTab === tab;
  return `<button class="${active ? "active" : ""}" role="tab" aria-selected="${active}" data-sales-order-book-tab="${escapeHtml(tab)}"><span class="order-book-icon" style="--order-icon:url('/assets/dx-icons/${icons[tab]}.svg')" aria-hidden="true"></span><span class="order-book-tab-label">${escapeHtml(label)}</span><span class="order-book-tab-count">${salesOrderBookTabFilter(orders, tab).length}</span></button>`;
}

function salesOrderBookFilterPanel(orders) {
  const salesPeople = uniqueValues(orders.map(order => order.salesPerson));
  const customers = uniqueValues([
    ...orders.map(order => order.customer),
    ...(salesData().customers || []).map(customer => customer.name)
  ]);
  const customerListId = "order-book-customer-filter-list";
  return `
    <section class="order-book-filter-panel">
      ${orderBookFilterSelect("Sales Person", "salesPerson", ["", ...salesPeople])}
      <label>Customer
        <input data-sales-order-book-filter-field="customer" list="${customerListId}" placeholder="Search/select customer name" value="${escapeHtml(salesOrderBookFilters.customer)}">
        <datalist id="${customerListId}">${customers.map(customer => `<option value="${escapeHtml(customer)}"></option>`).join("")}</datalist>
      </label>
      ${orderBookFilterSelect("Date Range", "dateRange", ["", "This Month", "Last Month", "Custom Range"])}
      ${salesOrderBookFilters.dateRange === "Custom Range" ? `
        <label>From<input type="date" data-sales-order-book-filter-field="startDate" value="${nativeDateValue(salesOrderBookFilters.startDate)}"></label>
        <label>To<input type="date" data-sales-order-book-filter-field="endDate" value="${nativeDateValue(salesOrderBookFilters.endDate)}"></label>
      ` : ""}
      ${orderBookFilterSelect("Order Status", "orderStatus", ["", ...orderBookStatuses()])}
      ${orderBookFilterSelect("Payment Status", "paymentStatus", ["", "Not Paid", "Advance Paid", "Partially Paid", "Fully Paid"])}
      ${orderBookFilterSelect("Balance Pending", "balancePending", ["", "Has Balance", "No Balance", "High Balance"])}
      <div class="order-book-filter-actions">
        <button class="sales-secondary" data-sales-action="clear-order-book-filters">Clear</button>
        <button class="sales-secondary" data-sales-export="orderBook">Export CSV</button>
      </div>
    </section>
  `;
}

function orderBookFilterSelect(label, key, options) {
  return `
    <label>${escapeHtml(label)}
      <select data-sales-order-book-filter-field="${escapeHtml(key)}">
        ${options.map(option => `<option value="${escapeHtml(option)}" ${salesOrderBookFilters[key] === option ? "selected" : ""}>${escapeHtml(option || "All")}</option>`).join("")}
      </select>
    </label>
  `;
}

function salesOrderBookRows() {
  return (salesData().orderBook || []).map((order, index) => normalizeOrderBookOrder(order, index));
}

function normalizeOrderBookOrder(order = {}, index = 0) {
  const invoices = Array.isArray(order.invoices) ? order.invoices : [];
  const payments = Array.isArray(order.payments) ? order.payments : [];
  const valueWithoutVat = salesNumber(order.valueWithoutVat);
  const vatAmount = salesNumber(order.vatAmount || (valueWithoutVat ? valueWithoutVat * 0.05 : 0));
  const orderValue = salesNumber(order.orderValue || order.valueIncludingVat || (valueWithoutVat + vatAmount));
  const invoiceAmount = invoices.reduce((sum, item) => sum + salesNumber(item.totalAmount || item.amount), 0);
  const received = order.paymentTrackingVersion === 2 ? salesNumber(order.legacyPaymentReceived) + payments.filter(p=>p.status==='Received').reduce((s,p)=>s+salesNumber(p.amount),0) : invoices.length ? invoiceAmount : salesNumber(order.paymentReceived || payments.reduce((sum, item) => sum + salesNumber(item.amount), 0));
  const balance = orderValue - received;
  const paymentStatus = orderBookPaymentStatus(received, balance, invoiceAmount);
  const invoiceStatus = orderBookInvoiceStatus(invoices, invoiceAmount, orderValue);
  const status = order.sourceValueMissing ? "Payment Pending" : orderBookStatusFromPayment(orderValue, received);
  const equipmentValue = salesNumber(order.equipmentValue);
  const equipmentCost = salesNumber(order.equipmentCost);
  const equipmentProfit = equipmentValue - equipmentCost;
  const grossMargin = salesNumber(order.grossMargin || (equipmentValue ? (equipmentProfit / equipmentValue) * 100 : 0));
  return {
    ...order,
    id: order.id || `order-${index + 1}`,
    orderNo: order.orderNo || `CZ${String(new Date().getFullYear()).slice(-2)}-${String(1000 + index + 1)}`,
    date: order.sourceDateMissing ? "" : formatSalesDateInput(order.date || todaySalesDateInput()),
    customer: order.customer || "",
    jobDescription: order.jobDescription || order.project || "",
    location: order.location || "",
    contactPerson: order.contactPerson || "",
    contactNumber: order.contactNumber || "",
    division: order.importedFromOrderBook ? order.division || "" : order.division || "Project/Inst",
    typeOfUnit: order.typeOfUnit === "VRV+DX" ? "VRV + DX" : order.typeOfUnit || "OTHERS",
    brand: order.importedFromOrderBook ? order.brand || "" : order.brand || "Daikin",
    salesPerson: order.salesPerson || "",
    status,
    deliveryStatus: order.deliveryStatus || "Pending Delivery",
    remarks: order.remarks || "",
    valueWithoutVat,
    vatAmount,
    orderValue,
    installationValue: salesNumber(order.installationValue),
    equipmentValue,
    equipmentCost,
    otherCosts: salesNumber(order.otherCosts),
    equipmentProfit,
    grossMargin,
    paymentReceived: received,
    balance,
    invoiceAmount,
    paymentStatus,
    invoiceStatus,
    invoices,
    payments,
    timeline: Array.isArray(order.timeline) ? order.timeline : [],
    po: order.po || {}
  };
}

function orderBookPaymentStatus(received, balance, invoiceAmount = 0) {
  if (received <= 0) return "Not Paid";
  if (balance < 0) return "Fully Paid";
  if (balance <= 0.01) return "Fully Paid";
  if (!invoiceAmount) return "Advance Paid";
  return "Partially Paid";
}

function orderBookStatusFromPayment(orderValue, paymentReceived) {
  const value = salesNumber(orderValue);
  const received = salesNumber(paymentReceived);
  if (Math.abs(value - received) <= 0.01) return "Completed";
  if (received <= 0) return "Payment Pending";
  if (value > 0 && received >= value - 0.01) return "Completed";
  return "Partially Paid";
}

function orderBookInvoiceStatus(invoices, invoiceAmount, orderValue) {
  if (!invoices.some(invoice => invoice.fileData)) return "Not Attached";
  if (invoiceAmount > 0 && invoiceAmount < orderValue) return "Partial";
  return "Attached";
}

function salesOrderBookStats(orders) {
  return {
    totalOrders: orders.length,
    orderValue: orders.reduce((sum, order) => sum + order.orderValue, 0),
    received: orders.reduce((sum, order) => sum + order.paymentReceived, 0),
    balance: orders.reduce((sum, order) => sum + Math.max(0, order.balance), 0),
    pendingJobs: orders.filter(order => !["COMPLETED", "CLOSED", "CANCELLED"].includes(norm(order.status))).length,
    deliveryPending: orders.filter(order => orderBookIsDeliveryPending(order)).length
  };
}

function orderBookIsDeliveryPending(order = {}) {
  const deliveryStatus = norm(order.deliveryStatus || order.status);
  return deliveryStatus !== "DELIVERED";
}

function salesOrderBookSearch(rows) {
  const q = salesSearchQuery.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter(order => [
    order.orderNo, order.customer, order.jobDescription, order.location, order.status,
    order.division, order.brand, order.salesPerson, order.invoiceStatus
  ].join(" ").toLowerCase().includes(q));
}

function salesOrderBookAdvancedFilter(rows) {
  return rows.filter(order => {
    if (salesOrderBookFilters.salesPerson && norm(order.salesPerson) !== norm(salesOrderBookFilters.salesPerson)) return false;
    if (salesOrderBookFilters.customer && !norm(order.customer).includes(norm(salesOrderBookFilters.customer))) return false;
    if (salesOrderBookFilters.orderStatus && norm(order.status) !== norm(salesOrderBookFilters.orderStatus)) return false;
    if (salesOrderBookFilters.paymentStatus && norm(order.paymentStatus) !== norm(salesOrderBookFilters.paymentStatus)) return false;
    if (!orderMatchesOrderBookDateRange(order)) return false;
    const balance = Number(order.balance || 0);
    if (salesOrderBookFilters.balancePending === "Has Balance" && balance <= 0.01) return false;
    if (salesOrderBookFilters.balancePending === "No Balance" && balance > 0.01) return false;
    if (salesOrderBookFilters.balancePending === "High Balance" && balance < 50000) return false;
    return true;
  });
}

function orderMatchesOrderBookDateRange(order) {
  const range = salesOrderBookFilters.dateRange;
  if (!range) return true;
  const orderDate = parseSalesDate(order.date);
  if (!orderDate) return false;
  const today = salesStartOfToday();
  if (range === "This Month") {
    return orderDate.getFullYear() === today.getFullYear() && orderDate.getMonth() === today.getMonth();
  }
  if (range === "Last Month") {
    const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const end = new Date(today.getFullYear(), today.getMonth(), 0);
    return orderDate >= start && orderDate <= end;
  }
  if (range === "Custom Range") {
    const start = parseSalesDate(salesOrderBookFilters.startDate);
    const end = parseSalesDate(salesOrderBookFilters.endDate);
    if (start && orderDate < start) return false;
    if (end && orderDate > end) return false;
  }
  return true;
}

function salesOrderBookTabFilter(rows, tab = salesOrderBookTab) {
  if (tab === "partial") return rows.filter(order => norm(order.status).includes("PARTIALLY"));
  if (tab === "completed") return rows.filter(order => norm(order.status).includes("COMPLETED"));
  if (tab === "invoice") return rows.filter(order => order.invoiceStatus !== "Attached" || norm(order.status).includes("INVOICE"));
  if (tab === "payment") return rows.filter(order => order.balance > 0.01 || norm(order.status).includes("PAYMENT"));
  if (tab === "closed") return rows.filter(order => ["CLOSED", "CANCELLED"].includes(norm(order.status)));
  return rows;
}

function salesOrderBookRow(order) {
  return `
    <tr class="${order.id === salesOrderBookDetailId ? "selected" : ""}">
      <td><button class="pipeline-link" data-sales-action="view-order-book" data-sales-id="${escapeHtml(order.id)}">${escapeHtml(order.orderNo)}</button><br><span class="order-book-subline">${escapeHtml(order.date)}</span></td>
      <td><strong>${escapeHtml(order.customer)}</strong><br><span>${escapeHtml(order.location)}</span></td>
      <td><strong>${escapeHtml(order.jobDescription)}</strong><br><span class="order-book-subline">${escapeHtml(order.division)}</span></td>
      <td>${salesMoneyPlain(order.orderValue)}</td>
      <td class="money-positive">${salesMoneyPlain(order.paymentReceived)}</td>
      <td class="${order.balance > 0 ? "money-danger" : "money-positive"}">${salesMoneyPlain(Math.max(0, order.balance))}</td>
      <td>${salesOrderBookBadge(order.status, "status", true)}</td>
      <td>
        <div class="order-book-row-menu">
          ${rowMenu([
            { label: "View", action: "view-order-book", id: order.id },
            { label: "Edit", action: "edit-order-book", id: order.id },
            { label: "Upload Invoice", action: "order-book-invoice", id: order.id },
            { label: "Delete", action: "delete-order-book", id: order.id, danger: true }
          ], true)}
        </div>
      </td>
    </tr>
  `;
}

function openSalesOrderBookDetail(orderId) {
  if (!salesOrderBookRows().some(order => order.id === orderId)) return toast("Order not found. Refresh the Order Book and try again.");
  salesOrderBookDetailId = orderId;
  renderSalesDesk();
  const detail = $("#salesDeskRoot .order-book-detail");
  detail?.scrollIntoView({ block: window.matchMedia("(max-width: 1280px)").matches ? "start" : "nearest", inline: "nearest" });
  detail?.focus({ preventScroll: true });
}

function salesOrderBookBadge(label, type = "", withIcon = false) {
  const key = String(label || "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const icon = key === "completed" ? "check" : key.includes("partial") ? "hourglass" : key.includes("pending") ? "hourglass" : "file-text";
  return `<span class="order-book-badge ${type} ${key}">${withIcon ? `<span class="order-book-icon" style="--order-icon:url('/assets/dx-icons/${icon}.svg')" aria-hidden="true"></span>` : ""}${escapeHtml(label || "-")}</span>`;
}

function salesMoneyPlain(value) {
  return Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function salesOrderBookDetailPanel(order) {
  return `
    <aside class="order-book-detail" tabindex="-1">
      <div class="pipeline-detail-head">
        <div class="pipeline-detail-title">
          <h3>${escapeHtml(order.orderNo)}</h3>
          ${salesOrderBookBadge(order.status, "status")}
        </div>
        <button class="mini-button" data-sales-action="close-order-book-detail">X</button>
      </div>
      <div class="pipeline-detail-meta">
        <p>Order Date: ${escapeHtml(order.date)}${order.salesPerson ? ` by ${escapeHtml(order.salesPerson)}` : ""}</p>
        ${rowMenu([
          { label: "Edit", action: "edit-order-book", id: order.id },
          { label: "Upload PO", action: "order-book-po", id: order.id },
          { label: "Delete", action: "delete-order-book", id: order.id, danger: true }
        ])}
      </div>
      ${salesDetailSection("Order Information", [
        ["Order No", order.orderNo],
        ["Date", order.date],
        ["Customer", order.customer],
        ["Job Description", order.jobDescription],
        ["Division", order.division],
        ["Type of Unit", order.typeOfUnit === "VRV+DX" ? "VRV + DX" : order.typeOfUnit || "OTHERS"],
        ["Brand", order.brand],
        ["Sales Person", order.salesPerson],
        ["Order Status", order.status],
        ["Delivery Status", order.deliveryStatus],
        ["Remarks", order.remarks]
      ])}
      ${salesDetailSection("Commercial Summary", [
        ["Value without VAT", salesMoney(order.valueWithoutVat)],
        ["VAT Amount", salesMoney(order.vatAmount)],
        ["Value including VAT", salesMoney(order.orderValue)],
        ["Installation without VAT", salesMoney(order.installationValue)],
        ["Equipment without VAT", salesMoney(order.equipmentValue)],
        ["Equipment Cost", salesMoney(order.equipmentCost)],
        ["Other Costs without VAT", salesMoney(order.otherCosts)],
        ["Equipment Profit", salesMoney(order.equipmentProfit)],
        ["Gross Margin", `${order.grossMargin.toFixed(2)}%`]
      ])}
      ${salesDetailSection("Payment Summary", [
        ["Order Value Inc. VAT", salesMoney(order.orderValue)],
        [order.importedFromOrderBook ? "Payment Entries Total" : "Invoice Amount", salesMoney(order.invoiceAmount)],
        ["Payment Received", salesMoney(order.paymentReceived)],
        ["Balance to Receive", salesMoney(Math.max(0, order.balance))],
        ["Payment Status", order.paymentStatus]
      ])}
      ${order.importReview ? salesDetailSection("Import Review", [["Check source", order.importReview]]) : ""}
      <section class="pipeline-detail-section">
        <h4>Purchase Order Attachment</h4>
        <dl>
          <div><dt>PO No</dt><dd>${escapeHtml(order.po?.poNo || "-")}</dd></div>
          <div><dt>PO Date</dt><dd>${escapeHtml(order.po?.poDate || "-")}</dd></div>
          <div><dt>PO Value</dt><dd>${order.po?.poValue ? salesMoney(order.po.poValue) : "-"}</dd></div>
          <div><dt>File</dt><dd>${escapeHtml(order.po?.fileName || "No PO attached")}</dd></div>
        </dl>
        <div class="order-book-detail-actions">
          <button class="sales-secondary" data-sales-action="order-book-po" data-sales-id="${escapeHtml(order.id)}">${order.po?.fileName ? "Replace PO" : "Upload PO"}</button>
          ${order.po?.fileData ? `<button class="sales-secondary" data-menu-action="download-order-book-po" data-menu-id="${escapeHtml(order.id)}">Download PO</button>` : ""}
        </div>
      </section>
      <section class="pipeline-detail-section">
        <h4>Payment Records</h4>
        <div class="order-book-mini-table">
          ${(order.invoices || []).map((invoice, index) => `<div>${invoice.fileData ? `<button class="pipeline-link" data-menu-action="download-order-book-invoice" data-menu-id="${escapeHtml(order.id)}" data-invoice-index="${index}">${escapeHtml(invoice.invoiceNo || invoice.fileName || "Invoice")}</button>` : `<span>${escapeHtml(invoice.invoiceNo || "Payment")}</span>`}<span>${escapeHtml(invoice.invoiceDate || "")}</span><span>${invoice.totalAmount ? salesMoney(invoice.totalAmount) : "-"}</span><span>${escapeHtml(invoice.remarks || "")}</span></div>`).join("")}
          ${(order.payments||[]).map(payment=>`<div><span>${escapeHtml(payment.invoiceNo||'Payment')}</span><span>${escapeHtml(payment.date||'')}</span><span>${salesMoney(payment.amount)}</span><span>${escapeHtml(payment.method||'Cash')} · ${escapeHtml(payment.remarks||'')}</span></div>`).join('')}
          ${!(order.invoices||[]).length&&!(order.payments||[]).length?'<p class="pipeline-muted">No payments recorded yet.</p>':''}
        </div>
      </section>
      <section class="pipeline-detail-section">
        <h4>Job Timeline</h4>
        <div class="sales-timeline">
          ${(order.timeline || []).map(item => `<div><span>${escapeHtml(item.date || "")}</span><strong>${escapeHtml(item.label || "")}</strong><p>${escapeHtml(item.note || "")}</p></div>`).join("") || `<div><span>${escapeHtml(order.date)}</span><strong>Order Confirmed</strong><p>Order record created.</p></div>`}
        </div>
      </section>
    </aside>
  `;
}

function blankOrderBookOrder() {
  const no = nextOrderBookNo();
  return {
    id: crypto.randomUUID(),
    createNew: true,
    orderNo: no,
    date: todaySalesDateInput(),
    customer: "",
    jobDescription: "",
    location: "",
    contactPerson: "",
    contactNumber: "",
    salesPerson: currentUser?.name || "",
    salesPersonId: currentUser?.id || "",
    division: "Project/Inst",
    typeOfUnit: "OTHERS",
    brand: "Daikin",
    status: "Order Confirmed",
    remarks: "",
    valueWithoutVat: 0,
    vatAmount: 0,
    orderValue: 0,
    installationValue: 0,
    equipmentValue: 0,
    equipmentCost: 0,
    otherCosts: 0,
    paymentReceived: 0,
    paymentTrackingVersion: 2,
    legacyPaymentReceived: 0,
    invoices: [],
    payments: [],
    timeline: []
  };
}

function nextOrderBookNo() {
  const prefix = `CZ${String(new Date().getFullYear()).slice(-2)}-`;
  const highest = (salesData().orderBook || []).reduce((max, order) => {
    const number = order.orderNo;
    const suffix = String(number || "").startsWith(prefix) ? String(number).slice(prefix.length) : "";
    return /^\d+$/.test(suffix) ? Math.max(max, Number(suffix)) : max;
  }, 0);
  const hint = String(salesData().nextOrderBookNo || "");
  const hintSuffix = hint.startsWith(prefix) ? hint.slice(prefix.length) : "";
  const next = Math.max(highest + 1, /^\d+$/.test(hintSuffix) ? Number(hintSuffix) : 1);
  return `${prefix}${String(next).padStart(4, "0")}`;
}

function showOrderBookSaveNotice(orderId, status, message, retry) {
  let notice = orderBookSaveNotices.get(orderId);
  if (!notice) {
    notice = document.createElement("div");
    notice.className = "order-book-save-notice";
    notice.setAttribute("role", "status");
    notice.style.top = `${24 + orderBookSaveNotices.size * 64}px`;
    document.body.appendChild(notice);
    orderBookSaveNotices.set(orderId, notice);
  }
  clearTimeout(notice._dismissTimer);
  notice.classList.toggle("is-error", status === "failed");
  notice.replaceChildren();
  const label = document.createElement("span");
  label.textContent = message;
  notice.appendChild(label);
  if (retry) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Retry";
    button.addEventListener("click", () => {
      notice.remove();
      orderBookSaveNotices.delete(orderId);
      retry();
    });
    notice.appendChild(button);
  }
  if (status === "saved") notice._dismissTimer = setTimeout(() => {
    notice.remove();
    orderBookSaveNotices.delete(orderId);
  }, 3000);
}

async function saveOrderBookInBackground(payload) {
  if (pendingOrderBookSaves.has(payload.id)) return;
  const userId = currentUser?.id;
  pendingOrderBookSaves.set(payload.id, payload);
  showOrderBookSaveNotice(payload.id, "saving", `Saving order ${payload.orderNo}...`);
  try {
    let response;
    try {
      response = await api("/api/sales-crm/orderBook?compact=1", { method: "POST", body: JSON.stringify(payload) });
    } catch (error) {
      if (!payload.createNew) throw error;
      const latest = await api("/api/sales-crm").catch(() => null);
      const savedItem = latest?.orderBook?.find(order => order.id === payload.id);
      if (!savedItem) throw error;
      response = { savedItem, savedItemId: savedItem.id, savedOrderNo: savedItem.orderNo, nextOrderBookNo: latest.nextOrderBookNo };
    }
    if (currentUser?.id !== userId) return;
    const orders = [...(salesData().orderBook || [])];
    const index = orders.findIndex(order => order.id === response.savedItemId);
    const previousOrderNo = index >= 0 ? orders[index].orderNo : "";
    const visible = !isStaffUser() || specialAccessLevel('sales') || response.savedItem.salesPersonId === userId;
    if (index >= 0 && !visible) orders.splice(index, 1);
    else if (index >= 0) orders[index] = response.savedItem;
    else if (visible) orders.unshift(response.savedItem);
    const projects = (salesData().projects || []).map(project => {
      if (norm(salesProjectNo(project)) === norm(response.savedItem.projectNo) && norm(project.customer) === norm(response.savedItem.customer)) return { ...project, orderBookNo: response.savedItem.orderNo, division: response.savedItem.division };
      if (previousOrderNo && norm(project.orderBookNo) === norm(previousOrderNo)) return { ...project, orderBookNo: "" };
      return project;
    });
    salesCrmState = { ...salesData(), orderBook: orders, projects, nextOrderBookNo: response.nextOrderBookNo };
    salesCrmLoadedAt = Date.now();
    window.projectWorkspace?.updateOrder?.(response.savedItem);
    if(!visible&&salesOrderBookDetailId===response.savedItemId)salesOrderBookDetailId="";
    if (activeView === "salesDesk" && salesDeskScreen === "orderBook") renderSalesDesk();
    showOrderBookSaveNotice(payload.id, "saved", `Order ${response.savedOrderNo || payload.orderNo} saved`);
  } catch (error) {
    if (currentUser?.id !== userId) return;
    showOrderBookSaveNotice(payload.id, "failed", error.message || "Order could not be saved.", () => {
      showSalesDesk("orderBook");
      openOrderBookForm(payload.id, payload);
    });
  } finally {
    pendingOrderBookSaves.delete(payload.id);
  }
}

function openOrderBookForm(orderId = "", draft = null) {
  if (orderId && pendingOrderBookSaves.has(orderId)) return toast("This order is still saving.");
  const existing = orderId ? salesOrderBookRows().find(item => item.id === orderId) : null;
  const item = draft ? structuredClone(draft) : existing ? structuredClone(existing) : blankOrderBookOrder();
  const modal = document.createElement("div");
  modal.className = "modal-backdrop sales-drawer-backdrop";
  modal.innerHTML = `
    <aside class="sales-lead-drawer order-book-drawer">
      <div class="sales-lead-drawer-head">
        <div><h2>${existing ? "Edit Order" : "New Order"}</h2><p>Capture confirmed HVAC order, commercial and payment details.</p></div>
        <button class="mini-button" data-close-sales-modal>X</button>
      </div>
      <div class="sales-lead-form">
        ${orderBookFormSection("Basic Details", [
          orderBookField("orderNo", "Order No", item.orderNo),
          orderBookField("date", "Date", item.date, "dateText"),
          orderBookCustomerField(item.customer),
          orderBookField("jobDescription", "Job Description", item.jobDescription, "textarea"),
          orderBookField("location", "Location", item.location),
          orderBookField("contactPerson", "Contact Person", item.contactPerson),
          orderBookField("contactNumber", "Contact Number", item.contactNumber),
          orderBookSalesPersonField(item),
          orderBookField("division", "Division", item.division, "select", ["Project/Inst", "Maint/Replace", "Trading"]),
          orderBookField("typeOfUnit", "Type of Unit", item.typeOfUnit === "VRV+DX" ? "VRV + DX" : item.typeOfUnit || "OTHERS", "select", ORDER_BOOK_UNIT_TYPES),
          orderBookField("brand", "Brand", item.brand),
          `<div class="order-book-project-field"><label for="orderBookProjectNo">Project No.</label><input id="orderBookProjectNo" data-order-book-field="projectNo" value="${escapeHtml(item.projectNo || "")}" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" placeholder="Search project no. or name"><div class="order-book-project-options" data-order-book-project-options role="listbox" hidden></div></div>`,
          `<div class="order-book-grid-spacer"></div>`,
          `<div class="order-book-po-upload"><button type="button" class="sales-secondary order-book-inline-upload" id="scanOrderBookPoBtn">Upload PO</button><div class="order-book-po-file"><small id="orderBookPoScanStatus">${escapeHtml(item.po?.fileName || "Upload PO to auto-fill order details")}</small><button type="button" class="order-book-po-remove" id="removeOrderBookPoBtn" title="Remove uploaded PO" aria-label="Remove uploaded PO" ${item.po?.fileName ? "" : "hidden"}>×</button></div></div>`,
          `<textarea id="orderBookUploadedPoJson" hidden>${escapeHtml(item.po ? JSON.stringify(item.po) : "")}</textarea>`
        ])}
        ${orderBookFormSection("Commercial Details", [
          orderBookField("valueWithoutVat", "Value without VAT", item.valueWithoutVat, "money"),
          orderBookField("vatAmount", "VAT Amount", item.vatAmount, "money"),
          orderBookField("orderValue", "Value including VAT", item.orderValue, "money"),
          orderBookField("installationValue", "Installation without VAT", item.installationValue, "money"),
          orderBookField("equipmentValue", "Equipment without VAT", item.equipmentValue, "money"),
          orderBookField("equipmentCost", "Equipment Cost", item.equipmentCost, "money"),
          orderBookField("otherCosts", "Other Costs without VAT", item.otherCosts, "money")
        ])}
        ${orderBookFormSection("Payment & Job Status", [
          orderBookField("paymentReceived", "Payment Received Inc. VAT", item.paymentReceived, "readonlyMoney"),
          orderBookField("deliveryStatus", "Delivery Status", item.deliveryStatus || "Pending Delivery", "select", orderBookDeliveryStatuses()),
          orderBookField("status", "Order Status", item.status, "select", orderBookJobStatuses()),
          orderBookField("remarks", "Remarks", item.remarks, "textarea")
        ])}
        ${orderBookInvoicePaymentsSection(item)}
      </div>
      <div class="sales-lead-drawer-actions">
        <button class="ghost-button" data-close-sales-modal>Cancel</button>
        <button class="primary-button" id="saveOrderBookBtn">Save Order</button>
      </div>
    </aside>
  `;
  document.body.appendChild(modal);
  modal.dataset.orderBookId = item.id || "";
  setupOrderBookCustomerPicker(modal);
  setupOrderBookProjectPicker(modal);
  modal.querySelectorAll("[data-close-sales-modal]").forEach(button => button.addEventListener("click", () => modal.remove()));
  modal.querySelector("#scanOrderBookPoBtn")?.addEventListener("click", () => scanOrderBookPoIntoForm(modal));
  modal.querySelector("#removeOrderBookPoBtn")?.addEventListener("click", () => {
    const hidden = modal.querySelector("#orderBookUploadedPoJson");
    if (hidden) {
      hidden.value = "";
      hidden.dataset.removed = "true";
    }
    modal.dataset.poScanToken = "";
    modal.querySelector("#orderBookPoScanStatus").textContent = "Upload PO to auto-fill order details";
    modal.querySelector("#removeOrderBookPoBtn").hidden = true;
  });
  modal.querySelector("#scanOrderBookInvoiceBtn")?.addEventListener("click", () => scanOrderBookInvoiceIntoForm(modal));
  modal.querySelector("#addOrderBookPaymentBtn")?.addEventListener("click", () => {
    if(item.paymentTrackingVersion===2){
      const body=modal.querySelector('[data-order-payment-rows]');body.querySelector('.order-book-empty-row')?.remove();
      body.insertAdjacentHTML('beforeend',orderBookPaymentRowHtml({id:crypto.randomUUID(),date:new Date().toISOString().slice(0,10),amount:'',method:'Cash',status:'Pending'}));
      body.lastElementChild.querySelector('[data-payment-field="amount"]').focus();return;
    }
    const body = modal.querySelector("#orderBookInvoiceRows");
    body.querySelector(".order-book-empty-row")?.remove();
    body.insertAdjacentHTML("beforeend", orderBookInvoiceRowHtml({ id: `manual-${Date.now()}-${Math.random().toString(36).slice(2)}` }));
    body.lastElementChild?.querySelector('[data-order-invoice-field="totalAmount"]')?.focus();
  });
  modal.addEventListener("change",event=>{if(event.target.matches('.payment-status-select')){event.target.classList.toggle('is-received',event.target.value==='Received');event.target.classList.toggle('is-pending',event.target.value==='Pending');const row=event.target.closest('tr'),locked=event.target.value==='Received';row.querySelectorAll('input[data-payment-field]:not([data-payment-field=remarks]),input[data-order-invoice-field]:not([data-order-invoice-field=remarks])').forEach(field=>field.disabled=locked);setPaymentDateLocked(row,locked);if(locked)row.querySelector('.payment-row-remove')?.remove();else if(!row.querySelector('.payment-row-remove'))row.querySelector('.payment-remarks-cell').insertAdjacentHTML('beforeend',`<button type="button" class="payment-row-remove" ${row.hasAttribute('data-order-payment-row')?'data-delete-order-payment':'data-delete-order-invoice'} aria-label="Delete payment row">×</button>`);}});
  modal.addEventListener("input", event => {
    if (event.target.matches('[data-order-book-field="valueWithoutVat"]')) {
      const value = salesNumber(event.target.value);
      const vat = Math.round(value * 0.05 * 100) / 100;
      modal.querySelector('[data-order-book-field="vatAmount"]').value = vat.toFixed(2);
      modal.querySelector('[data-order-book-field="orderValue"]').value = (value + vat).toFixed(2);
      updateOrderBookStatusFromPayment(modal);
    }
    if (event.target.matches("[data-order-invoice-field]")) updateOrderBookPaymentReceivedFromInvoices(modal);
    if (event.target.matches('[data-order-book-field="orderValue"], [data-order-book-field="paymentReceived"], [data-order-invoice-field="totalAmount"]')) updateOrderBookStatusFromPayment(modal);
  });
  modal.addEventListener("click", event => {
    const paymentDelete=event.target.closest("[data-delete-order-payment]");
    if(paymentDelete){paymentDelete.closest("[data-order-payment-row]")?.remove();return;}
    const deleteButton = event.target.closest("[data-delete-order-invoice]");
    if (deleteButton) {
      deleteButton.closest("[data-order-invoice-row]")?.remove();
      updateOrderBookPaymentReceivedFromInvoices(modal);
    }
  });
  modal.querySelector("#saveOrderBookBtn").addEventListener("click", async () => {
    const button = modal.querySelector("#saveOrderBookBtn");
    if (button.disabled) return;
    const invalidDate=[...modal.querySelectorAll('[data-payment-date-text]')].find(input=>paymentDateIso(input.value)===null);
    if(invalidDate){invalidDate.setCustomValidity('Enter a valid date as DD/MM/YYYY.');invalidDate.reportValidity();return;}
    const payload = collectOrderBookPayload(modal, item);
    if(payload.payments.some(payment=>!(payment.amount>0)))return alert("Enter a payment amount greater than zero.");
    if (!payload.orderNo || !payload.customer) return alert("Order No and customer are required.");
    if (payload.projectNo && (salesData().orderBook || []).some(order => order.id !== payload.id && norm(order.projectNo) === norm(payload.projectNo))) return alert(`Project No. ${payload.projectNo} is already linked to another order.`);
    if (!payload.salesPersonId) return alert("Select a sales person.");
    const savedCustomer = existing && existing.importedFromOrderBook && norm(payload.customer) === norm(existing.customer)
      ? { name: existing.customer }
      : requireSavedSalesCustomer(payload.customer, "Order customer");
    if (!savedCustomer) return;
    payload.customer = savedCustomer.name;
    if (!existing && payload.orderNo !== item.orderNo) payload.manualOrderNo = true;
    button.disabled = true;
    button.textContent = "Saving...";
    salesOrderBookDetailId="";
    modal.remove();
    if(activeView==="salesDesk"&&salesDeskScreen==="orderBook")renderSalesDesk();
    saveOrderBookInBackground(payload);
  });
}

function setupOrderBookCustomerPicker(modal) {
  const input = modal.querySelector('[data-order-book-field="customer"]');
  const options = modal.querySelector('[data-order-book-customer-options]');
  const toggle = modal.querySelector('[data-order-book-customer-toggle]');
  if (!input || !options) return;
  const names = uniqueValues(salesCustomerNames()).sort((a, b) => a.localeCompare(b));
  let activeIndex = -1;
  const close = () => {
    options.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    activeIndex = -1;
  };
  const render = () => {
    const query = input.value.trim().toLocaleLowerCase();
    const matches = names.filter(name => name.toLocaleLowerCase().includes(query));
    options.innerHTML = matches.map((name, index) => `<button type="button" id="orderBookCustomerOption${index}" role="option" data-order-book-customer-option="${escapeHtml(name)}" aria-selected="false">${escapeHtml(name)}</button>`).join("");
    options.hidden = !matches.length;
    input.setAttribute("aria-expanded", String(!options.hidden));
    activeIndex = -1;
    input.removeAttribute("aria-activedescendant");
  };
  const setActive = index => {
    const buttons = [...options.querySelectorAll('[role="option"]')];
    if (!buttons.length) return;
    activeIndex = (index + buttons.length) % buttons.length;
    buttons.forEach((button, position) => {
      button.classList.toggle("is-active", position === activeIndex);
      button.setAttribute("aria-selected", String(position === activeIndex));
    });
    input.setAttribute("aria-activedescendant", buttons[activeIndex].id);
    buttons[activeIndex].scrollIntoView({ block: "nearest" });
  };
  input.addEventListener("focus", render);
  input.addEventListener("input", render);
  input.addEventListener("keydown", event => {
    if (event.key === "Escape") { close(); return; }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (options.hidden) render();
      setActive(activeIndex < 0 ? event.key === "ArrowDown" ? 0 : options.children.length - 1 : activeIndex + (event.key === "ArrowDown" ? 1 : -1));
    }
    if (event.key === "Enter" && !options.hidden) {
      event.preventDefault();
      options.children[activeIndex < 0 ? 0 : activeIndex]?.click();
    }
  });
  input.addEventListener("blur", close);
  toggle?.addEventListener("mousedown", event => event.preventDefault());
  toggle?.addEventListener("click", () => {
    const wasOpen = !options.hidden;
    input.focus();
    if (wasOpen) close();
  });
  options.addEventListener("mousedown", event => event.preventDefault());
  options.addEventListener("click", event => {
    const option = event.target.closest('[data-order-book-customer-option]');
    if (!option) return;
    input.value = option.dataset.orderBookCustomerOption;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    close();
  });
}

function setupOrderBookProjectPicker(modal) {
  const input = modal.querySelector('[data-order-book-field="projectNo"]');
  const customer = modal.querySelector('[data-order-book-field="customer"]');
  const options = modal.querySelector("[data-order-book-project-options]");
  const description = modal.querySelector('[data-order-book-field="jobDescription"]');
  if (!input || !customer || !options) return;
  const render = () => {
    const customerKey = norm(customer.value);
    const query = norm(input.value);
    const used = new Set((salesData().orderBook || []).filter(order => order.id !== modal.dataset.orderBookId).map(order => norm(order.projectNo)).filter(Boolean));
    const matches = customerKey ? (salesData().projects || []).filter(project => norm(project.customer) === customerKey && !used.has(norm(salesProjectNo(project)))
      && (!query || norm(salesProjectNo(project)).includes(query) || norm(project.name).includes(query))).slice(0, 30) : [];
    options.innerHTML = matches.map(project => `<button type="button" role="option" data-order-project-no="${escapeHtml(salesProjectNo(project))}"><strong>${escapeHtml(salesProjectNo(project))}</strong><span>${escapeHtml(project.name || "")}</span></button>`).join("");
    options.hidden = document.activeElement !== input || !matches.length;
    input.setAttribute("aria-expanded", String(!options.hidden));
  };
  input.addEventListener("focus", render);
  input.addEventListener("input", render);
  customer.addEventListener("input", () => { input.value = ""; render(); });
  options.addEventListener("mousedown", event => event.preventDefault());
  options.addEventListener("click", event => {
    const option = event.target.closest("[data-order-project-no]");
    if (!option) return;
    input.value = option.dataset.orderProjectNo;
    const projectName = option.querySelector("span")?.textContent?.trim() || "";
    if (projectName && description) {
      const current = description.value.trim();
      const previous = input.dataset.selectedProjectName || "";
      const base = previous && current === previous ? "" : previous && current.endsWith(` - ${previous}`) ? current.slice(0, -(` - ${previous}`).length).trim() : current;
      description.value = !base ? projectName : base === projectName || base.endsWith(` - ${projectName}`) ? base : `${base} - ${projectName}`;
      input.dataset.selectedProjectName = projectName;
    }
    options.hidden = true;
    input.setAttribute("aria-expanded", "false");
  });
  input.addEventListener("keydown", event => {
    if (event.key === "Escape") options.hidden = true;
    if (event.key === "Enter" && !options.hidden) { event.preventDefault(); options.querySelector("button")?.click(); }
  });
  input.addEventListener("blur", () => { options.hidden = true; input.setAttribute("aria-expanded", "false"); });
}

function orderBookStatuses() {
  return ["Order Confirmed", "Material Pending", "Ready for Delivery", "Delivered", "Installation Pending", "Partially Done", "Completed", "Invoice Pending", "Payment Pending", "Partially Paid", "Closed", "On Hold", "Cancelled"];
}

function orderBookJobStatuses() {
  return ["Order Confirmed", "Partially Done", "Completed", "Payment Pending", "Partially Paid", "Cancelled"];
}

function orderBookDeliveryStatuses() {
  return ["Ready for Delivery", "Pending Delivery", "Partially Delivered", "Delivered"];
}

function orderBookFormSection(title, fields) {
  return `<section class="sales-lead-form-section"><h3>${escapeHtml(title)}</h3><div class="sales-lead-form-grid">${fields.join("")}</div></section>`;
}

function orderBookInvoicePaymentsSection(item) {
  const invoices = Array.isArray(item.invoices) ? item.invoices : [];
  return `
    <section class="sales-lead-form-section order-book-payments-section">
      <div class="order-book-section-head">
        <div class="order-book-payment-heading"><h3>Payment Register<span class="payment-reading-spinner" data-order-invoice-progress role="status" aria-label="Reading invoice" hidden></span></h3><small id="orderBookInvoiceScanStatus" class="order-book-scan-status">Upload an invoice to fill payment details.</small></div>
        <div class="order-book-payment-actions"><button type="button" class="sales-secondary" id="addOrderBookPaymentBtn">Add Payment</button><button type="button" class="sales-secondary" id="scanOrderBookInvoiceBtn">Upload Invoice</button></div>
      </div>
      <div class="order-book-payment-table-wrap">
        <table class="order-book-payment-table">
          <thead>
            <tr>
              <th>Invoice Date</th>
              <th>Payment (AED)</th>
              <th>Invoice</th>
              <th>Status</th>
              <th>Remarks</th>
            </tr>
          </thead>
          <tbody id="orderBookInvoiceRows" data-order-payment-rows>
            ${invoices.map(orderBookInvoiceRowHtml).join("")}${(item.payments||[]).map(orderBookPaymentRowHtml).join("")}${!invoices.length&&!(item.payments||[]).length?`<tr class="order-book-empty-row"><td colspan="5">No payments recorded.</td></tr>`:""}
          </tbody>
        </table>
      </div>

    </section>
  `;
}

function orderBookPaymentStatusSelect(status,field,locked=false) {
  return `<select class="payment-status-select ${status==='Received'?'is-received':'is-pending'}" ${field} aria-label="Payment status" >${['Received','Pending'].map(value=>`<option ${value===status?'selected':''}>${value}</option>`).join('')}</select>`;
}
function orderBookPaymentRowHtml(payment) {
  const locked=payment.status==='Received';
  return `<tr data-order-payment-row="${escapeHtml(payment.id)}"><td>${paymentDateInput(nativeDateValue(payment.date),'data-payment-field="date" aria-label="Payment date"',locked)}</td><td><input type="number" min="0.01" step="0.01" data-payment-field="amount" ${locked?'disabled':''} value="${escapeHtml(payment.amount)}"></td><td><input data-payment-field="invoiceNo" ${locked?'disabled':''} value="${escapeHtml(payment.invoiceNo||'')}"></td><td>${orderBookPaymentStatusSelect(payment.status||'Received','data-payment-field="status"',locked)}</td><td class="payment-remarks-cell"><input data-payment-field="remarks" value="${escapeHtml(payment.remarks||'')}">${locked?'':'<button type="button" class="payment-row-remove" data-delete-order-payment aria-label="Delete payment row">×</button>'}</td></tr>`;
}

function orderBookInvoiceRowHtml(invoice = {}) {
  const status=invoice.status||(invoice.paymentConfirmed===false?'Pending':'Received');
  const locked=status==='Received';
  const payload = escapeHtml(JSON.stringify({
    id: invoice.id || String(Date.now()),fileName: invoice.fileName || '',fileType: invoice.fileType || '',fileSize: invoice.fileSize || 0,fileData: invoice.fileData || '',invoiceNo: invoice.invoiceNo || '',method:invoice.method||'Cash',status,paymentConfirmed:invoice.paymentConfirmed===true
  }));
  return `<tr data-order-invoice-row data-invoice-payload="${payload}">
      <td>${paymentDateInput(nativeDateValue(invoice.invoiceDate||invoice.date),'data-order-invoice-field="invoiceDate" aria-label="Invoice date"',locked)}</td>
      <td><input data-order-invoice-field="totalAmount" ${locked?'disabled':''} inputmode="decimal" value="${escapeHtml(invoice.totalAmount ? String(invoice.totalAmount) : invoice.amount!=null?String(invoice.amount):'')}"></td>
      <td><span class="order-book-file-pill">${escapeHtml(invoice.fileName || invoice.invoiceNo || 'Manual entry')}</span></td>
      <td>${orderBookPaymentStatusSelect(status,'data-order-invoice-field="status"',locked)}</td>
      <td class="payment-remarks-cell"><input data-order-invoice-field="remarks" value="${escapeHtml(invoice.remarks || '')}">${locked?'':'<button type="button" class="payment-row-remove" data-delete-order-invoice aria-label="Delete payment row">×</button>'}</td>
    </tr>`;
}

function orderBookField(key, label, value = "", type = "text", options = []) {
  if(key==='orderNo'&&!isCurrentAdmin())return `<label>${escapeHtml(label)}<input data-order-book-field="orderNo" value="${escapeHtml(value||'')}" readonly aria-readonly="true" title="Only Admin can change Orderbook No."></label>`;
  const attrs = `data-order-book-field="${escapeHtml(key)}"`;
  if (type === "readonly") return `<label>${escapeHtml(label)}<input ${attrs} value="${escapeHtml(value || "")}" readonly title="Final number is assigned when saved"></label>`;
  if (type === "readonlyMoney") return `<label>${escapeHtml(label)}<input ${attrs} value="${escapeHtml(value ? String(value) : "")}" readonly title="Calculated from payment rows"></label>`;
  if (type === "textarea") return `<label class="span-two">${escapeHtml(label)}<textarea ${attrs}>${escapeHtml(value || "")}</textarea></label>`;
  if (type === "select") return `<label>${escapeHtml(label)}<select ${attrs}>${options.map(option => `<option value="${escapeHtml(option)}" ${String(value) === option ? "selected" : ""}>${escapeHtml(option)}</option>`).join("")}</select></label>`;
  if (type === "list") {
    const listId = `order-book-${key}-${Math.random().toString(36).slice(2)}`;
    return `<label>${escapeHtml(label)}<input ${attrs} list="${listId}" value="${escapeHtml(value || "")}"><datalist id="${listId}">${uniqueValues(options).map(option => `<option value="${escapeHtml(option)}"></option>`).join("")}</datalist></label>`;
  }
  if (type === "dateText") return `<label>${escapeHtml(label)}<input type="date" ${attrs} value="${nativeDateValue(value)}"></label>`;
  if (type === "money") return `<label>${escapeHtml(label)}<input ${attrs} inputmode="decimal" value="${escapeHtml(value ? String(value) : "")}"></label>`;
  return `<label>${escapeHtml(label)}<input ${attrs} value="${escapeHtml(value || "")}"></label>`;
}

function orderBookCustomerField(value = "") {
  return `<div class="order-book-customer-field"><label for="orderBookCustomer">Customer</label><div class="order-book-customer-control"><input id="orderBookCustomer" data-order-book-field="customer" value="${escapeHtml(value || "")}" placeholder="Search or select customer" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="orderBookCustomerOptions" aria-expanded="false"><button type="button" data-order-book-customer-toggle aria-label="Show customers" tabindex="-1"><img src="/assets/maintenance-icons/chevron-down.svg" alt=""></button></div><div id="orderBookCustomerOptions" class="order-book-customer-options" data-order-book-customer-options role="listbox" hidden></div></div>`;
}

function orderBookSalesPersonField(item) {
  const people = orderBookSalesPeople();
  const selected = orderBookSalesPersonId(item, people);
  return `<label class="order-book-sales-person"><span class="sales-lead-label-text">Sales Person<span class="required-star">*</span></span><select data-order-book-field="salesPersonId" required>
    <option value="">Select sales person</option>
    ${people.map(person => `<option value="${escapeHtml(person.id)}" ${person.id === selected ? "selected" : ""}>${escapeHtml(person.name)}</option>`).join("")}
  </select></label>`;
}

function orderBookSalesPeople() {
  const users = appSettings?.users?.length ? appSettings.users : salesData().settings?.orderBookSalesPeople?.length
    ? salesData().settings.orderBookSalesPeople : [currentUser];
  return users.filter(person => person?.id && person.name && person.active !== false && ["ADMIN", "STAFF"].includes(norm(person.role)));
}

function orderBookSalesPersonId(item, people) {
  if (!item.id) return currentUser?.id || "";
  if (item.salesPersonId) return item.salesPersonId;
  const legacyNames = { ABHISHEK: "ABHISHEK", AMAL: "AMALSAIMON", AMALSAIMON: "AMALSAIMON", YOONUS: "YOONUS", ALAA: "ALAAALANI", ALAAALANI: "ALAAALANI" };
  const name = legacyNames[norm(item.salesPerson)] || "";
  return people.find(person => norm(person.name) === name)?.id || "others";
}

function collectOrderBookPayload(modal, base) {
  const payload = { ...base };
  modal.querySelectorAll("[data-order-book-field]").forEach(input => {
    const key = input.dataset.orderBookField;
    const value = input.value.trim();
    payload[key] = ["valueWithoutVat", "vatAmount", "orderValue", "installationValue", "equipmentValue", "equipmentCost", "otherCosts", "paymentReceived"].includes(key)
      ? salesNumber(value)
      : key === "date" ? formatSalesDateInput(value) : value;
  });
  payload.payments = [...modal.querySelectorAll('[data-order-payment-row]')].map(row=>{
    const payment=(base.payments||[]).find(payment=>payment.id===row.dataset.orderPaymentRow);
    const updated={...payment,id:row.dataset.orderPaymentRow,status:payment?.status||'Received'};
    row.querySelectorAll('[data-payment-field]').forEach(input=>{updated[input.dataset.paymentField]=input.dataset.paymentField==='amount'?salesNumber(input.value):input.dataset.paymentField==='date'?paymentDateIso(input.value):input.value;});
    return payment?.status==='Received'&&updated.status==='Received'?{...payment,remarks:updated.remarks}:updated;
  });
  payload.invoices = collectOrderBookInvoiceRows(modal).map(invoice=>{
    const original=(base.invoices||[]).find(row=>row.id===invoice.id);
    const originalStatus=original?.status||(original?.paymentConfirmed===false?'Pending':'Received');
    const nextStatus=invoice.status||(invoice.paymentConfirmed===false?'Pending':'Received');
    // Read-only cells must not rewrite the original values or attachment metadata.
    if(original&&originalStatus==='Received'&&nextStatus==='Received')return {...original,remarks:invoice.remarks};
    return {...original,...invoice};
  });
  const invoicePaymentTotal = payload.invoices.reduce((sum, invoice) => sum + salesNumber(invoice.totalAmount), 0);
  payload.invoiceAmount = invoicePaymentTotal;
  if (payload.invoices.length && payload.paymentTrackingVersion !== 2) payload.paymentReceived = invoicePaymentTotal;
  if (!payload.vatAmount && payload.valueWithoutVat) payload.vatAmount = payload.valueWithoutVat * 0.05;
  if (!payload.orderValue && payload.valueWithoutVat) payload.orderValue = payload.valueWithoutVat + payload.vatAmount;
  if (payload.valueWithoutVat || payload.orderValue) payload.sourceValueMissing = false;
  if (payload.date) payload.sourceDateMissing = false;
  if (payload.importReview) {
    payload.importReview = payload.importReview.split("; ").filter(note =>
      !(!payload.sourceValueMissing && note.startsWith("Value without VAT is blank")) &&
      !(!payload.sourceDateMissing && note.startsWith("Order date is blank"))
    ).join("; ");
  }
  payload.status = orderBookStatusFromPayment(payload.orderValue, payload.paymentReceived);
  const uploadedPoJson = modal.querySelector("#orderBookUploadedPoJson")?.value || "";
  if (modal.querySelector("#orderBookUploadedPoJson")?.dataset.removed === "true") payload.po = {};
  if (uploadedPoJson) {
    try {
      payload.po = { ...(payload.po || {}), ...JSON.parse(uploadedPoJson) };
    } catch {}
  }
  payload.equipmentProfit = salesNumber(payload.equipmentValue) - salesNumber(payload.equipmentCost);
  payload.grossMargin = payload.equipmentValue ? (payload.equipmentProfit / payload.equipmentValue) * 100 : 0;
  payload.timeline = Array.isArray(payload.timeline) && payload.timeline.length ? payload.timeline : [{ date: payload.date, label: "Order Confirmed", note: "Order record created." }];
  return payload;
}

function collectOrderBookInvoiceRows(modal) {
  return Array.from(modal.querySelectorAll("[data-order-invoice-row]")).map(row => {
    let payload = {};
    try {
      payload = JSON.parse(row.dataset.invoicePayload || "{}");
    } catch {}
    row.querySelectorAll("[data-order-invoice-field]").forEach(input => {
      const key = input.dataset.orderInvoiceField;
      payload[key] = key === "totalAmount" ? salesNumber(input.value) : key === "invoiceDate" ? formatSalesDateInput(input.value) : input.value.trim();
    });
    payload.amount = payload.totalAmount;
    return payload;
  });
}

function updateOrderBookPaymentReceivedFromInvoices(modal) {
  if((salesData().orderBook || []).find(o=>o.id===modal.dataset.orderBookId)?.paymentTrackingVersion===2) return;
  const total = collectOrderBookInvoiceRows(modal).reduce((sum, invoice) => sum + salesNumber(invoice.totalAmount), 0);
  fillOrderBookField(modal, "paymentReceived", total || "");
  updateOrderBookStatusFromPayment(modal);
}

function updateOrderBookStatusFromPayment(modal) {
  const orderValue = modal.querySelector('[data-order-book-field="orderValue"]')?.value || "";
  const paymentReceived = modal.querySelector('[data-order-book-field="paymentReceived"]')?.value || "";
  fillOrderBookField(modal, "status", orderBookStatusFromPayment(orderValue, paymentReceived));
}

async function scanOrderBookPoIntoForm(modal) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".pdf,.png,.jpg,.jpeg,.doc,.docx";
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    const scanToken = `${Date.now()}-${Math.random()}`;
    modal.dataset.poScanToken = scanToken;
    const status = modal.querySelector("#orderBookPoScanStatus");
    const previousStatus = status?.textContent || "";
    if (status) status.textContent = "Scanning PO...";
    try {
      const form = new FormData();
      form.append("file", file);
      const [result, storedFile] = await Promise.all([
        api("/api/sales-crm/order-book/extract-po", { method: "POST", body: form }),
        fileToStoredAttachment(file)
      ]);
      if (!modal.isConnected || modal.dataset.poScanToken !== scanToken) return;
      const extracted = result.order || {};
      const matchedCustomer = findSalesCustomerByName(extracted.customer);
      fillOrderBookField(modal, "customer", matchedCustomer ? matchedCustomer.name : "", true);
      fillOrderBookField(modal, "jobDescription", extracted.jobDescription, true);
      fillOrderBookField(modal, "location", extracted.location, true);
      fillOrderBookField(modal, "contactPerson", extracted.contactPerson, true);
      fillOrderBookField(modal, "contactNumber", extracted.contactNumber, true);
      fillOrderBookField(modal, "division", extracted.division, true);
      fillOrderBookField(modal, "valueWithoutVat", extracted.valueWithoutVat, true);
      fillOrderBookField(modal, "vatAmount", extracted.vatAmount, true);
      fillOrderBookField(modal, "orderValue", extracted.orderValue, true);
      updateOrderBookStatusFromPayment(modal);
      const poPayload = {
        ...storedFile,
        poNo: extracted.poNo || "",
        poDate: formatSalesDateInput(extracted.poDate || ""),
        poValue: salesNumber(extracted.orderValue || 0)
      };
      const hidden = modal.querySelector("#orderBookUploadedPoJson");
      if (hidden) {
        hidden.value = JSON.stringify(poPayload);
        hidden.dataset.removed = "false";
      }
      if (status) status.textContent = file.name;
      modal.querySelector("#removeOrderBookPoBtn").hidden = false;
      toast(result.message || "PO scanned. Review and save the order.");
    } catch (error) {
      if (modal.dataset.poScanToken !== scanToken) return;
      if (status) status.textContent = previousStatus || "Could not scan PO. Fill details manually.";
      toast(error.message || "Could not scan PO");
    }
  };
  input.click();
}

async function scanOrderBookInvoiceIntoForm(modal) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".pdf,.png,.jpg,.jpeg,.doc,.docx";
  input.multiple = true;
  input.onchange = async () => {
    const files = Array.from(input.files || []);
    if (!files.length||modal.dataset.invoiceScanning) return;
    modal.dataset.invoiceScanning="true";
    const progress=modal.querySelector("[data-order-invoice-progress]"),button=modal.querySelector("#scanOrderBookInvoiceBtn");
    if(progress)progress.hidden=false;if(button)button.disabled=true;
    const status = modal.querySelector("#orderBookInvoiceScanStatus");
    const tbody = modal.querySelector("#orderBookInvoiceRows");

    if (tbody) tbody.querySelector(".order-book-empty-row")?.remove();
    try {
    for (const file of files) {
      try {
        const form = new FormData();
        form.append("file", file);
        const [result, storedFile] = await Promise.all([
          api("/api/sales-crm/order-book/extract-invoice", { method: "POST", body: form }),
          fileToStoredAttachment(file)
        ]);
        const extracted = result.invoice || {};
        const invoice = {
          id: String(Date.now()) + Math.random().toString(36).slice(2),
          ...storedFile,
          invoiceNo: extracted.invoiceNo || "",
          invoiceDate: formatSalesDateInput(extracted.invoiceDate || todaySalesDateInput()),
          totalAmount: salesNumber(extracted.totalAmount) || "",
          status: "Received",
          paymentConfirmed: true,
          remarks: ""
        };
        tbody?.insertAdjacentHTML("beforeend", orderBookInvoiceRowHtml(invoice));
      } catch (error) {
        const storedFile = await fileToStoredAttachment(file);
        const invoice = {
          id: String(Date.now()) + Math.random().toString(36).slice(2),
          ...storedFile,
          invoiceDate: todaySalesDateInput(),
          totalAmount: "",
          status: "Pending",
          paymentConfirmed: false,
          remarks: ""
        };
        tbody?.insertAdjacentHTML("beforeend", orderBookInvoiceRowHtml(invoice));
      }
    }
    updateOrderBookPaymentReceivedFromInvoices(modal);
    } finally { delete modal.dataset.invoiceScanning;if(progress)progress.hidden=true;if(button)button.disabled=false; }
  };
  input.click();
}

function fillOrderBookField(modal, key, value, onlyEmpty = false) {
  if (value === undefined || value === null || value === "") return;
  const field = modal.querySelector(`[data-order-book-field="${CSS.escape(key)}"]`);
  if (!field) return;
  if (onlyEmpty && String(field.value).trim() !== "") return;
  field.value = field.type === "date" ? nativeDateValue(value)
    : ["valueWithoutVat", "vatAmount", "orderValue", "paymentReceived"].includes(key) ? salesNumber(value) || "" : value;
}

async function scanOrderBookAttachmentInvoice(modal) {
  const file = modal.querySelector("#orderBookFileInput")?.files?.[0];
  if (!file) return;
  const status = modal.querySelector("#orderBookAttachmentScanStatus");
  if (status) status.textContent = "Scanning invoice...";
  try {
    const form = new FormData();
    form.append("file", file);
    const result = await api("/api/sales-crm/order-book/extract-invoice", { method: "POST", body: form });
    const invoice = result.invoice || {};
    const set = (key, value) => {
      const field = modal.querySelector(`[data-order-attach-field="${CSS.escape(key)}"]`);
      if (field && value !== undefined && value !== null && value !== "") field.value = value;
    };
    set("invoiceNo", invoice.invoiceNo || "");
    set("invoiceDate", nativeDateValue(invoice.invoiceDate || todaySalesDateInput()));
    set("totalAmount", salesNumber(invoice.totalAmount) || "");
    if (status) status.textContent = invoice.totalAmount ? "Invoice scanned. Verify before saving." : "Invoice scanned, but amount was unclear. Enter amount manually.";
  } catch (error) {
    if (status) status.textContent = "Could not scan invoice. Enter amount manually.";
  }
}

function openOrderBookAttachment(orderId, kind) {
  const order = salesOrderBookRows().find(item => item.id === orderId);
  if (!order) return;
  const isPo = kind === "po";
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="modal order-book-upload-modal">
      <div class="inventory-topbar">
        <div><h2>${isPo ? "Upload Purchase Order" : "Upload Invoice"}</h2><p class="inventory-muted">Attach file and verify detected details before saving.</p></div>
        <button class="mini-button" data-close-sales-modal>Close</button>
      </div>
      <div class="form-grid">
        <label class="span-two">File<input type="file" id="orderBookFileInput" accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"></label>
        ${isPo ? `
          <label>PO No<input data-order-attach-field="poNo" value="${escapeHtml(order.po?.poNo || "")}"></label>
          <label>PO Date<input type="date" data-order-attach-field="poDate" value="${nativeDateValue(order.po?.poDate || order.date || "")}"></label>
          <label>PO Value<input data-order-attach-field="poValue" inputmode="decimal" value="${escapeHtml(order.po?.poValue || order.orderValue || "")}"></label>
          <label class="span-two">Job Description<input data-order-attach-field="jobDescription" value="${escapeHtml(order.jobDescription || "")}"></label>
        ` : `
          <label>Invoice No<input data-order-attach-field="invoiceNo"></label>
          <label>Invoice Date<input type="date" data-order-attach-field="invoiceDate" value="${nativeDateValue(todaySalesDateInput())}"></label>
          <label>Amount Excl. VAT<input data-order-attach-field="amountExVat" inputmode="decimal"></label>
          <label>VAT Amount<input data-order-attach-field="vatAmount" inputmode="decimal"></label>
          <label>Total Amount<input data-order-attach-field="totalAmount" inputmode="decimal"></label>
          <label class="span-two">Remarks<input data-order-attach-field="remarks"></label>
          <small class="span-two order-book-scan-status" id="orderBookAttachmentScanStatus">Upload invoice to scan total amount. If unclear, leave blank and enter manually.</small>
        `}
      </div>
      <div class="inventory-actions">
        <button class="ghost-button" data-close-sales-modal>Cancel</button>
        <button class="primary-button" id="saveOrderBookAttachmentBtn">${isPo ? "Save PO" : "Save Invoice"}</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelectorAll("[data-close-sales-modal]").forEach(button => button.addEventListener("click", () => modal.remove()));
  if (!isPo) {
    modal.querySelector("#orderBookFileInput")?.addEventListener("change", () => scanOrderBookAttachmentInvoice(modal));
  }
  modal.querySelector("#saveOrderBookAttachmentBtn").addEventListener("click", async () => {
    const file = modal.querySelector("#orderBookFileInput").files?.[0];
    const fields = {};
    modal.querySelectorAll("[data-order-attach-field]").forEach(input => fields[input.dataset.orderAttachField] = input.value.trim());
    const filePayload = file ? await fileToStoredAttachment(file) : {};
    const payload = { ...order };
    if (isPo) {
      payload.po = { ...(payload.po || {}), ...filePayload, poNo: fields.poNo, poDate: formatSalesDateInput(fields.poDate), poValue: salesNumber(fields.poValue) };
      payload.date = payload.po.poDate || payload.date;
      payload.orderValue = payload.po.poValue || payload.orderValue;
      payload.jobDescription = fields.jobDescription || payload.jobDescription;
    } else {
      payload.invoices = [{ id: String(Date.now()), ...filePayload, invoiceNo: fields.invoiceNo, invoiceDate: formatSalesDateInput(fields.invoiceDate), amountExVat: salesNumber(fields.amountExVat), vatAmount: salesNumber(fields.vatAmount), totalAmount: salesNumber(fields.totalAmount), remarks: fields.remarks }, ...(payload.invoices || [])];
      payload.invoiceAmount = payload.invoices.reduce((sum, invoice) => sum + salesNumber(invoice.totalAmount), 0);
      if(payload.paymentTrackingVersion!==2) payload.paymentReceived = payload.invoiceAmount;
    }
    salesCrmState = await api("/api/sales-crm/orderBook", { method: "POST", body: JSON.stringify(payload) });
    salesOrderBookDetailId = order.id;
    modal.remove();
    renderSalesDesk();
    toast(isPo ? "Purchase order saved" : "Invoice saved");
  });
}

function fileToStoredAttachment(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ fileName: file.name, fileType: file.type, fileSize: file.size, fileData: reader.result });
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function downloadOrderBookAttachment(orderId, kind, invoiceIndex = "") {
  const order = salesOrderBookRows().find(item => item.id === orderId);
  const file = kind === "po" ? order?.po : (order?.invoices || [])[Number(invoiceIndex)];
  if (!file?.fileData) return toast("No file attached");
  const link = document.createElement("a");
  link.href = file.fileData;
  link.download = file.fileName || "attachment";
  link.click();
}

function salesFollowUpsHtml() {
  const followUps = salesFollowUpRows();
  const searchableRows = salesFilter(followUps, ["customer", "phone", "project", "quotation", "date", "due", "status"]);
  const rows = salesFollowUpFilter ? searchableRows.filter(item => followUpBucket(item) === salesFollowUpFilter) : searchableRows;
  const overdueCount = followUps.filter(item => followUpBucket(item) === "overdue").length;
  const todayCount = followUps.filter(item => followUpBucket(item) === "today").length;
  const upcomingCount = followUps.filter(item => followUpBucket(item) === "upcoming").length;
  const completedCount = followUps.filter(item => ["COMPLETED", "CONFIRMED"].some(status => norm(item.status).includes(status))).length;
  const successRate = followUps.length ? (completedCount / followUps.length) * 100 : 0;
  const filterLabels = [
    ["", "All"],
    ["overdue", "Overdue"],
    ["today", "Today"],
    ["upcoming", "Upcoming"],
    ["completed", "Completed"]
  ];
  return `
    ${salesPageHeader("Follow-ups", "Manage and track sent quotation follow-ups.", `<button class="sales-secondary" data-sales-export="followUps">Export CSV</button><button class="sales-primary" data-sales-action="add-follow-up">Add Follow-up</button>`)}
    <div class="sales-kpi-grid">
      ${salesKpi("Overdue Follow-ups", overdueCount.toLocaleString(), "Needs", "attention", "warning")}
      ${salesKpi("Due Today", todayCount.toLocaleString(), "Today", "follow-up")}
      ${salesKpi("Upcoming This Week", upcomingCount.toLocaleString(), "Planned", "range")}
      ${salesKpi("Success Rate", `${successRate.toFixed(1)}%`, "Confirmed", "follow-ups", "success")}
    </div>
    <section class="sales-card">
      <div class="sales-filter-row">
        ${salesChip("List View", { class: salesFollowUpMode === "list" ? "active" : "", "data-sales-follow-mode": "list" })}
        ${salesChip("Calendar View", { class: salesFollowUpMode === "calendar" ? "active" : "", "data-sales-follow-mode": "calendar" })}
        ${salesChip("Filter", { class: salesFollowUpFilterOpen || salesFollowUpFilter ? "active" : "", "data-sales-follow-filter-toggle": "1" })}
        <span class="sales-filter-count">Showing: ${rows.length} of ${searchableRows.length}</span>
      </div>
      ${salesFollowUpFilterOpen ? `<div class="sales-filter-row">${filterLabels.map(([value, label]) => salesChip(label, { class: salesFollowUpFilter === value ? "active" : "", "data-sales-follow-filter": value })).join("")}</div>` : ""}
      ${salesFollowUpMode === "calendar" ? salesFollowUpCalendarHtml(rows) : salesFollowUpTableHtml(rows)}
    </section>
  `;
}

function salesFollowUpRows() {
  const data = salesData();
  const manualRows = (data.followUps || []).map(item => ({ ...item, status: normalizeFollowUpStatus(item.status), source: "manual" }));
  const manualQuotationKeys = new Set(manualRows.map(item => norm(item.quotation)).filter(Boolean));
  const quotationRows = (data.quotations || [])
    .filter(isFollowUpQuotation)
    .filter(quote => !manualQuotationKeys.has(norm(quote.no)))
    .map(quotationFollowUpRow);
  return [...quotationRows, ...manualRows];
}

function normalizeFollowUpStatus(status) {
  const key = norm(status);
  if (key.includes("CONFIRMED") || key.includes("COMPLETED") || key.includes("DONE")) return "Confirmed";
  if (key.includes("NEGOTIATION")) return "Negotiation";
  if (key.includes("AWAITING") || key.includes("OVERDUE")) return "Awaiting Response";
  return "Quotation Sent";
}

function isFollowUpQuotation(quote) {
  return ["SENT", "QUOTATIONSENT", "AWAITINGRESPONSE", "NEGOTIATION", "CONFIRMED"].includes(norm(quote?.status));
}

function quotationFollowUpRow(quote) {
  const customer = (salesData().customers || []).find(item => norm(item.name) === norm(quote.customer)) || {};
  const displayStatus = norm(quote.status) === "SENT" ? "Quotation Sent" : quote.status || "Quotation Sent";
  return {
    id: `quote-${quote.id}`,
    quoteId: quote.id,
    source: "quotation",
    avatar: customer.icon || initialsText(quote.customer),
    customer: quote.customer || "",
    phone: customer.phone || "",
    project: quote.project || "",
    quotation: quote.no || "",
    date: formatSalesDateInput(quote.date || ""),
    due: "",
    type: "Quotation",
    status: displayStatus
  };
}

function findSalesQuotation(identifier) {
  const key = norm(identifier);
  return (salesData().quotations || []).find(item => norm(item.id) === key || norm(item.no) === key);
}

function salesFollowUpTableHtml(rows) {
  return `
    <table class="sales-table">
      <thead><tr><th>Customer</th><th>Project</th><th>Quotation No.</th><th>Quotation Date</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>${rows.map(item => `
        <tr>
          <td>${salesAvatar(item.avatar)}<strong>${escapeHtml(item.customer)}</strong><br><span>${escapeHtml(item.phone)}</span></td>
          <td>${escapeHtml(item.project)}</td>
          <td>${escapeHtml(item.quotation)}</td>
          <td>${escapeHtml(item.date)}${item.due ? `<br><span>${escapeHtml(item.due)}</span>` : ""}</td>
          <td>${item.source === "quotation" ? salesQuotationFollowStatusSelect(item) : salesManualFollowStatusSelect(item)}</td>
          <td>${item.source === "quotation" ? rowMenu([
            { label: "View", action: "view-quote", id: item.quoteId || item.quotation },
            { label: "Edit Quotation", action: "edit-quote", id: item.quoteId || item.quotation },
            { label: "PDF", action: "pdf-quote", id: item.quoteId || item.quotation }
          ]) : rowMenu([
            { label: "Edit", action: "edit-follow-up", id: item.id },
            { label: "Done", action: "complete-follow-up", id: item.id },
            { label: "Delete", action: "delete-follow-up", id: item.id, danger: true }
          ])}</td>
        </tr>`).join("") || `<tr><td colspan="6">No follow-ups found.</td></tr>`}</tbody>
    </table>
  `;
}

function salesQuotationFollowStatusSelect(item) {
  const statuses = ["Quotation Sent", "Awaiting Response", "Negotiation", "Confirmed"];
  return `<select class="sales-inline-select" data-quote-follow-status="${escapeHtml(item.quoteId)}">${statuses.map(status => `<option value="${escapeHtml(status)}" ${norm(item.status) === norm(status) ? "selected" : ""}>${escapeHtml(status)}</option>`).join("")}</select>`;
}

function salesManualFollowStatusSelect(item) {
  const statuses = ["Quotation Sent", "Awaiting Response", "Negotiation", "Confirmed"];
  return `<select class="sales-inline-select" data-manual-follow-status="${escapeHtml(item.id)}">${statuses.map(status => `<option value="${escapeHtml(status)}" ${norm(item.status) === norm(status) ? "selected" : ""}>${escapeHtml(status)}</option>`).join("")}</select>`;
}

function salesFollowUpCalendarHtml(rows) {
  const groups = new Map();
  rows.forEach(item => {
    const date = followUpDate(item);
    const key = date ? salesDateKey(date) : "No date";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  });
  const sortedGroups = [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
  return `<div class="sales-kanban sales-follow-calendar">
    ${sortedGroups.map(([dateKey, items]) => `
      <div class="sales-kanban-col">
        <h4>${escapeHtml(formatSalesCalendarDate(dateKey))}</h4>
        ${items.map(item => `<article>
          <strong>${escapeHtml(item.customer)}</strong>
          <span>${escapeHtml(item.project)}</span>
          <small>${escapeHtml(item.quotation)}${item.quotation ? " - " : ""}${escapeHtml(item.status)}</small>
        </article>`).join("")}
      </div>`).join("") || `<p class="inventory-muted">No follow-ups found.</p>`}
  </div>`;
}

function salesFilter(rows, fields) {
  const q = salesSearchQuery.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter(row => fields.map(field => row[field] || "").join(" ").toLowerCase().includes(q));
}

function salesChip(label, attrs = {}) {
  const className = ["sales-chip", attrs.class || ""].filter(Boolean).join(" ");
  const attributes = Object.entries(attrs)
    .filter(([key]) => key !== "class")
    .map(([key, value]) => ` ${key}="${escapeHtml(value)}"`)
    .join("");
  return `<button class="${className}"${attributes}>${escapeHtml(label)}</button>`;
}

function salesAvatar(text) {
  return `<span class="sales-avatar">${escapeHtml(text || "CZ")}</span>`;
}

function initialsText(value) {
  return String(value || "CZ").trim().split(/\s+/).slice(0, 2).map(part => part[0] || "").join("").toUpperCase() || "CZ";
}

function salesBadge(status) {
  const key = String(status || "").toLowerCase().replace(/\s+/g, "-");
  return `<span class="sales-badge ${key}">${escapeHtml(status || "")}</span>`;
}

function salesMoney(value) {
  return `AED ${Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function salesCompactMoney(value) {
  const amount = Number(value || 0);
  if (Math.abs(amount) >= 1000000) return `AED ${(amount / 1000000).toFixed(1).replace(/\.0$/, "")}m`;
  if (Math.abs(amount) >= 1000) return `AED ${(amount / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return `AED ${amount.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

function salesCompactNumber(value) {
  const amount = Number(value || 0);
  if (Math.abs(amount) >= 1000000) return `${(amount / 1000000).toFixed(1).replace(/\.0$/, "")}m`;
  if (Math.abs(amount) >= 1000) return `${(amount / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return amount.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

function clearSalesLeadBoardDragState() {
  document.querySelectorAll(".lead-board-card.dragging, .lead-board-column.drag-over").forEach(element => {
    element.classList.remove("dragging", "drag-over");
  });
}

function handleSalesLeadBoardDragStart(event) {
  const card = event.target.closest("[data-lead-board-card]");
  if (salesLeadViewMode !== "board" || !card || event.target.closest("button")) return;
  salesLeadDraggedId = card.dataset.leadBoardCard || "";
  if (!salesLeadDraggedId) return;
  card.classList.add("dragging");
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", salesLeadDraggedId);
}

function handleSalesLeadBoardDragOver(event) {
  const column = event.target.closest("[data-lead-board-drop]");
  if (salesLeadViewMode !== "board" || !column || !salesLeadDraggedId) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "move";
  document.querySelectorAll(".lead-board-column.drag-over").forEach(element => {
    if (element !== column) element.classList.remove("drag-over");
  });
  column.classList.add("drag-over");
}

function handleSalesLeadBoardDragLeave(event) {
  const column = event.target.closest("[data-lead-board-drop]");
  if (!column || column.contains(event.relatedTarget)) return;
  column.classList.remove("drag-over");
}

function updateSalesLeadStatusLocal(leadId, status) {
  const current = salesData();
  if (!current?.leads) return;
  salesCrmState = {
    ...current,
    leads: current.leads.map(lead => lead.id === leadId ? { ...lead, status } : lead)
  };
  salesCrmLoadedAt = Date.now();
}

async function handleSalesLeadBoardDrop(event) {
  const column = event.target.closest("[data-lead-board-drop]");
  if (salesLeadViewMode !== "board" || !column) return;
  event.preventDefault();
  const leadId = event.dataTransfer?.getData("text/plain") || salesLeadDraggedId;
  const nextStatus = column.dataset.leadBoardStatus || "";
  clearSalesLeadBoardDragState();
  salesLeadDraggedId = "";
  if (!leadId || !nextStatus) return;
  const lead = (salesData().leads || []).find(item => item.id === leadId);
  if (!lead || salesLeadBoardGroupKey(lead) === column.dataset.leadBoardDrop) return;
  updateSalesLeadStatusLocal(leadId, nextStatus);
  salesLeadDetailId = leadId;
  renderSalesDesk();
  try {
    salesCrmState = await api("/api/sales-crm/leads", {
      method: "POST",
      body: JSON.stringify({ ...lead, status: nextStatus })
    });
    salesCrmLoadedAt = Date.now();
    renderSalesDesk();
    toast(`Enquiry moved to ${nextStatus}`);
  } catch (error) {
    await loadSalesCrm({ force: true });
    renderSalesDesk();
    toast(error.message || "Unable to move enquiry");
  }
}

function handleSalesLeadBoardDragEnd() {
  salesLeadDraggedId = "";
  clearSalesLeadBoardDragState();
}

async function handleSalesClick(event) {
  const quotationRow=event.target.closest('[data-quotation-group]');
  if(quotationRow&&$("#salesDeskRoot").contains(quotationRow)&&!event.target.closest('button,a,input,select,textarea,[role="menu"],.row-menu')) {
    toggleSalesQuotationGroup(quotationRow);
    return;
  }
  const target = event.target.closest("button");
  const inSalesRoot = !!(target && $("#salesDeskRoot").contains(target));
  const inSalesTopbar = !!(target && $("#viewActions")?.contains(target));
  if (!target || (!inSalesRoot && !inSalesTopbar)) return;
  if (target.dataset.salesQuoteEnquiryOption !== undefined) {
    const number = target.dataset.salesQuoteEnquiryOption;
    salesQuotationDraft.warranty = number;
    const input = document.querySelector("[data-sales-quote-enquiry-input]");
    if (input) { input.value = number; input.setAttribute("aria-expanded", "false"); input.blur(); }
    document.querySelector("[data-sales-quote-enquiry-options]").hidden = true;
    return;
  }
  if (target.dataset.salesQuoteProjectOption !== undefined) {
    const project = salesQuoteCustomerProjects(salesQuotationDraft?.customer)
      .find(item => item.id === target.dataset.salesQuoteProjectOption);
    if (!project) return;
    salesQuotationDraft.project = project.name;
    salesQuotationDraft.salesProjectId = project.id;
    const input = document.querySelector("[data-sales-quote-project-input]");
    if (input) { input.value = project.name; input.setAttribute("aria-expanded", "false"); input.blur(); }
    document.querySelector("[data-sales-quote-project-options]").hidden = true;
    return;
  }
  if (target.dataset.salesQuotePersonOption) {
    const person = salesQuotePersonUsers().find(user => user.id === target.dataset.salesQuotePersonOption);
    if (!person) return;
    salesQuotationDraft.ownerId = person.id;
    salesQuotationDraft.salesperson = person.name;
    const input = document.querySelector("[data-sales-quote-person-input]");
    if (input) { input.value = person.name; input.classList.add("is-linked"); input.blur(); }
    document.querySelector("[data-sales-quote-person-options]").hidden = true;
    return;
  }
  if (target.dataset.orderBookImport !== undefined) return $("#salesDeskRoot [data-order-book-import-file]")?.click();
  if (target.dataset.orderSummaryExport !== undefined) return exportOrderBookSummary();
  if (target.dataset.orderSummaryReset !== undefined) {
    orderSummaryYear = String(new Date().getFullYear());
    orderSummaryMonth = "";
    orderSummaryPerson = "";
    orderSummaryUnitType = "";
    orderSummaryDivision = "";
    orderSummaryStatus = "";
    orderSummarySearch = "";
    orderSummaryPage = 1;
    return renderSalesDesk();
  }
  if (target.dataset.orderSummaryPage) {
    orderSummaryPage += target.dataset.orderSummaryPage === "next" ? 1 : -1;
    return renderSalesDesk();
  }
  if (target.dataset.orderSummaryOpen) {
    salesOrderBookDetailId = target.dataset.orderSummaryOpen;
    return showSalesDesk("orderBook");
  }
  if (target.dataset.salesAction === "summary-back") return showSalesDesk("dashboard");
  if (target.dataset.costingAction) return handleCostingClick(target.dataset.costingAction, target);
  if (target.dataset.rowMenu !== undefined) {
    toggleSalesFloatingMenu(target);
    return;
  }
  if (target.dataset.menuAction) {
    return handleSalesMenuAction(target.dataset.menuAction, target.dataset.menuId, target.dataset);
  }
  if (target.dataset.salesExport) {
    exportSalesCsv(target.dataset.salesExport);
    return;
  }
  if (target.dataset.goInventory) {
    showInventory(target.dataset.goInventory);
    return;
  }
  if (target.dataset.salesGoto) {
    showSalesDesk(target.dataset.salesGoto);
    return;
  }
  if (target.dataset.salesQuotationTab) {
    salesQuotationTab = target.dataset.salesQuotationTab;
    renderSalesDesk();
    return;
  }
  if (target.dataset.salesLeadTab) {
    salesLeadTab = target.dataset.salesLeadTab;
    salesLeadDetailId = "";
    renderSalesDesk();
    return;
  }
  if (target.dataset.salesLeadView) {
    salesLeadViewMode = target.dataset.salesLeadView;
    if (salesLeadViewMode !== "split") salesLeadDetailId = "";
    renderSalesDesk();
    return;
  }
  if (target.dataset.salesLeadSelect) {
    salesLeadDetailId = target.dataset.salesLeadSelect;
    renderSalesDesk();
    return;
  }
  if (target.dataset.salesLeadFilterToggle !== undefined) {
    salesLeadFiltersOpen = !salesLeadFiltersOpen;
    renderSalesDesk();
    return;
  }
  if (target.dataset.salesAction === "clear-lead-filters") {
    salesLeadFilters = { salesPerson: "", productType: "", status: "", receivedDate: "", finalizingMonth: "", minValue: "", maxValue: "", customer: "", flag: "" };
    renderSalesDesk();
    return;
  }
  if (target.dataset.salesLeadFilter !== undefined) {
    salesLeadFilter = target.dataset.salesLeadFilter;
    renderSalesDesk();
    return;
  }
  if (target.dataset.salesQuotePreset) {
    applySalesQuotePreset(target.dataset.salesQuotePreset);
    return;
  }
  if (target.dataset.salesProjectMode) {
    salesProjectMode = target.dataset.salesProjectMode;
    renderSalesDesk();
    return;
  }
  if (target.dataset.salesProjectFilter !== undefined) {
    salesProjectFilter = target.dataset.salesProjectFilter;
    renderSalesDesk();
    return;
  }
  if (target.dataset.salesProjectSelect) {
    salesProjectDetailId = target.dataset.salesProjectSelect;
    renderSalesDesk();
    return;
  }
  if (target.dataset.salesProjectCloseDetail !== undefined) {
    salesProjectDetailId = "";
    renderSalesDesk();
    return;
  }
  if (target.dataset.salesProjectDetailSave) {
    saveSalesProjectDetail(target.dataset.salesProjectDetailSave);
    return;
  }
  if (target.dataset.salesFollowMode) {
    salesFollowUpMode = target.dataset.salesFollowMode;
    renderSalesDesk();
    return;
  }
  if (target.dataset.salesFollowFilterToggle !== undefined) {
    salesFollowUpFilterOpen = !salesFollowUpFilterOpen;
    renderSalesDesk();
    return;
  }
  if (target.dataset.salesFollowFilter !== undefined) {
    salesFollowUpFilter = target.dataset.salesFollowFilter;
    renderSalesDesk();
    return;
  }
  if (target.dataset.salesOrderBookTab) {
    salesOrderBookTab = target.dataset.salesOrderBookTab;
    renderSalesDesk();
    return;
  }
  if (target.dataset.salesOrderBookFilterToggle !== undefined) {
    salesOrderBookFiltersOpen = !salesOrderBookFiltersOpen;
    renderSalesDesk();
    return;
  }
  if (target.dataset.salesAction === "clear-order-book-filters") {
    salesOrderBookFilters = { salesPerson: "", customer: "", dateRange: "", startDate: "", endDate: "", orderStatus: "", paymentStatus: "", balancePending: "" };
    renderSalesDesk();
    return;
  }
  if (target.dataset.salesDeleteQuoteLine) {
    salesQuotationDraft.items.splice(Number(target.dataset.salesDeleteQuoteLine), 1);
    renderSalesDesk();
    return;
  }
  const action = target.dataset.salesAction;
  if (action === "create-quotation") {
    return startSalesQuotationDraft({}, target);
  }
  if (action === "import-leads") toast("Excel import for enquiry pipeline will be mapped in the next step");
  if (action === "view-lead") {
    salesLeadDetailId = target.dataset.salesId || "";
    if (salesLeadViewMode === "board") salesLeadViewMode = "split";
    renderSalesDesk();
  }
  if (action === "close-lead-detail") {
    salesLeadDetailId = "";
    renderSalesDesk();
  }
  if (action === "call-lead") {
    const lead = normalizeSalesLead(salesData().leads.find(item => item.id === target.dataset.salesId) || {});
    if (lead.contactNumber) location.href = `tel:${lead.contactNumber.replace(/\s+/g, "")}`;
  }
  if (action === "lead-quote") {
    const lead = normalizeSalesLead(salesData().leads.find(item => item.id === target.dataset.salesId) || {});
    return startSalesQuotationDraft({ customer: lead.customer || "", project: lead.projectDescription || "", location: lead.location || lead.plotNo || "", enquiryNo: lead.enquiryNo || "", sourceLeadId: lead.id || target.dataset.salesId || "" });
  }
  if (action === "project-quote") {
    const project = salesData().projects.find(item => item.id === target.dataset.salesId);
    return startSalesQuotationDraft({ customer: project?.customer || "", project: project?.name || "", location: project?.location || "" });
  }
  if (action === "quotation-list") {
    salesQuotationMode = "list";
    renderSalesDesk();
  }
  if (action === "add-quote-item") {
    salesQuotationDraft.items.push({ description: "", qty: 1, unit: "Nos", unitPrice: 0 });
    renderSalesDesk();
  }
  if (action === "save-quote") return saveSalesQuotation("Draft", target);
  if (action === "send-quote") return saveSalesQuotation("Sent", target);
  if (action === "download-created-quote-pdf" && salesQuotationDraft?.id && String(salesQuotationDraft.status || "").toLowerCase() !== "draft") {
    document.querySelectorAll(".row-menu-list").forEach(list => list.classList.add("hidden"));
    return downloadSalesQuotationPdf(salesQuotationDraft.id, target.dataset.pdfVariant);
  }
  if (action === "view-quote") openSalesQuotationViewModal(target.dataset.salesId);
  if (action === "pdf-quote") downloadSalesQuotationPdf(target.dataset.salesId);
  if (action === "copy-quote" || action === "revision-quote") return createSalesQuotationRevision(target.dataset.salesId);
  if (action === "create-project-from-quote") createProjectFromQuotation(target.dataset.salesId);
  if (action === "create-order-book-from-quote") createOrderBookFromQuotation(target.dataset.salesId);
  if (action === "edit-quote") editSalesQuotation(target.dataset.salesId);
  if (action === "delete-quote") deleteSalesItem("quotations", target.dataset.salesId);
  if (action === "new-lead") openSalesLeadDrawer();
  if (action === "edit-lead") openSalesLeadDrawer(target.dataset.salesId);
  if (action === "delete-lead") deleteSalesItem("leads", target.dataset.salesId);
  if (action === "lead-add-follow-up") openSalesLeadFollowUp(target.dataset.salesId);
  if (action === "delete-lead-follow-up") deleteLeadFollowUp(target.dataset.salesId, target.dataset.followIndex);
  if (action === "add-customer") openSalesForm("customers");
  if (action === "edit-customer") openSalesForm("customers", target.dataset.salesId);
  if (action === "delete-customer") deleteSalesItem("customers", target.dataset.salesId);
  if (action === "customer-history") {
    salesQuotationMode = "list";
    salesSearchQuery = salesData().customers.find(item => item.id === target.dataset.salesId)?.name || "";
    showSalesDesk("quotation");
  }
  if (action === "view-project") {
    salesProjectDetailId = target.dataset.salesId || "";
    renderSalesDesk();
  }
  if (action === "edit-project") openSalesProjectDrawer(target.dataset.salesId);
  if (action === "new-project") openSalesProjectDrawer();
  if (action === "project-lost") markSalesProjectLost(target.dataset.salesId);
  if (action === "delete-project") deleteSalesItem("projects", target.dataset.salesId);
  if (action === "add-follow-up") openSalesForm("followUps");
  if (action === "edit-follow-up") openSalesForm("followUps", target.dataset.salesId);
  if (action === "delete-follow-up") deleteSalesItem("followUps", target.dataset.salesId);
  if (action === "complete-follow-up") completeSalesFollowUp(target.dataset.salesId);
  if (action === "new-order-book") openOrderBookForm();
  if (action === "view-order-book") return openSalesOrderBookDetail(target.dataset.salesId || "");
  if (action === "close-order-book-detail") {
    salesOrderBookDetailId = "";
    renderSalesDesk();
  }
  if (action === "edit-order-book") openOrderBookForm(target.dataset.salesId);
  if (action === "delete-order-book") deleteSalesItem("orderBook", target.dataset.salesId);
  if (action === "order-book-po") openOrderBookAttachment(target.dataset.salesId, "po");
  if (action === "order-book-invoice") openOrderBookAttachment(target.dataset.salesId, "invoice");
  if (action === "order-book-import") toast("Excel import mapping for Order Book can be added in the next step");
}

async function handleSalesMenuAction(action, itemId, meta = {}) {
  document.querySelectorAll(".row-menu-list").forEach(list => list.classList.add("hidden"));
  const quote = ["view-quote", "pdf-quote", "copy-quote", "revision-quote", "create-project-from-quote", "create-order-book-from-quote", "edit-quote", "delete-quote"].includes(action) ? findSalesQuotation(itemId) : null;
  const quoteId = quote?.id || itemId;
  if (action === "lead-to-customer") return createCustomerFromLead(itemId);
  if (action === "lead-create-project") return createProjectFromLead(itemId);
  if (action === "lead-create-workflow") return createWorkflowFromLead(itemId);
  if (action === "lead-costing") return createCostingFromLead(itemId);
  if (action === "lead-quote") {
    const lead = normalizeSalesLead(salesData().leads.find(item => item.id === itemId) || {});
    return startSalesQuotationDraft({ customer: lead.customer || "", project: lead.projectDescription || "", location: lead.location || lead.plotNo || "", enquiryNo: lead.enquiryNo || "", sourceLeadId: lead.id || itemId || "" });
  }
  if (action === "view-lead") {
    salesLeadDetailId = itemId;
    return renderSalesDesk();
  }
  if (action === "edit-lead") return openSalesLeadDrawer(itemId);
  if (action === "lead-add-follow-up") return openSalesLeadFollowUp(itemId);
  if (action === "lead-more") return toast("More enquiry actions can be added here");
  if (action === "delete-lead") return deleteSalesItem("leads", itemId);
  if (action === "customer-history") {
    salesQuotationMode = "list";
    salesSearchQuery = salesData().customers.find(item => item.id === itemId)?.name || "";
    return showSalesDesk("quotation");
  }
  if (action === "edit-customer") return openSalesForm("customers", itemId);
  if (action === "delete-customer") return deleteSalesItem("customers", itemId);
  if (action === "project-quote") {
    const project = salesData().projects.find(item => item.id === itemId);
    return startSalesQuotationDraft({ customer: project?.customer || "", project: project?.name || "", salesProjectId: project?.id || "", location: project?.location || "" });
  }
  if (action === "view-project") {
    salesProjectDetailId = itemId;
    return renderSalesDesk();
  }
  if (action === "edit-project") return openSalesProjectDrawer(itemId);
  if (action === "project-lost") return markSalesProjectLost(itemId);
  if (action === "delete-project") return deleteSalesItem("projects", itemId);
  if (action === "view-quote") return openSalesQuotationViewModal(quoteId);
  if (action === "pdf-quote") return downloadSalesQuotationPdf(quoteId);
  if (action === "copy-quote" || action === "revision-quote") return createSalesQuotationRevision(quoteId);
  if (action === "create-project-from-quote") return createProjectFromQuotation(quoteId);
  if (action === "create-order-book-from-quote") return createOrderBookFromQuotation(quoteId);
  if (action === "edit-quote") return editSalesQuotation(quoteId);
  if (action === "delete-quote") return deleteSalesItem("quotations", quoteId);
  if (action === "edit-follow-up") return openSalesForm("followUps", itemId);
  if (action === "complete-follow-up") return completeSalesFollowUp(itemId);
  if (action === "delete-follow-up") return deleteSalesItem("followUps", itemId);
  if (action === "view-order-book") return openSalesOrderBookDetail(itemId);
  if (action === "edit-order-book") return openOrderBookForm(itemId);
  if (action === "order-book-po") return openOrderBookAttachment(itemId, "po");
  if (action === "order-book-invoice") return openOrderBookAttachment(itemId, "invoice");
  if (action === "download-order-book-po") return downloadOrderBookAttachment(itemId, "po");
  if (action === "download-order-book-invoice") return downloadOrderBookAttachment(itemId, "invoice", meta.invoiceIndex);
  if (action === "delete-order-book") return deleteSalesItem("orderBook", itemId);
}

function handleSalesInput(event) {
  if (event.target.dataset.salesQuoteProjectInput !== undefined) {
    salesQuotationDraft.project = event.target.value;
    salesQuotationDraft.salesProjectId = "";
    renderSalesQuoteProjectOptions();
    return;
  }
  if (event.target.dataset.salesQuoteEnquiryInput !== undefined) {
    salesQuotationDraft.warranty = event.target.value;
    renderSalesQuoteEnquiryOptions();
    return;
  }
  if (event.target.dataset.salesQuotePersonInput !== undefined) {
    updateSalesQuotePersonInput(event.target);
    return;
  }
  if (event.target.dataset.orderSummarySearch !== undefined) {
    const cursor = event.target.selectionStart || 0;
    orderSummarySearch = event.target.value;
    orderSummaryPage = 1;
    renderSalesDesk();
    const input = document.querySelector("[data-order-summary-search]");
    input?.focus();
    input?.setSelectionRange(cursor, cursor);
    return;
  }
  if (event.target.dataset.costingAllSearch !== undefined) {
    const cursor = event.target.selectionStart || 0;
    costingAllSearchQuery = event.target.value;
    renderSalesDesk();
    const input = document.querySelector("[data-costing-all-search]");
    if (input) {
      input.focus();
      input.setSelectionRange(cursor, cursor);
    }
    return;
  }
  if (event.target.dataset.costingField || event.target.dataset.costingSearch !== undefined) {
    handleCostingInput(event);
    return;
  }
  if (event.target.dataset.suggestionList) {
    toggleSuggestionList(event.target);
  }
  if (event.target.matches("[data-sales-search]")) {
    const cursor = event.target.selectionStart || 0;
    if (salesDeskScreen === "costing" && costingMode === "prices") {
      costingSearchQuery = event.target.value;
      renderSalesDesk();
      const input = document.querySelector("[data-sales-search]");
      if (input) {
        input.focus();
        input.setSelectionRange(cursor, cursor);
      }
      return;
    }
    salesSearchQuery = event.target.value;
    renderSalesDesk();
    const input = document.querySelector("[data-sales-search]");
    if (input) {
      input.focus();
      input.setSelectionRange(cursor, cursor);
    }
    return;
  }
  if (event.target.dataset.salesLeadFilterField) {
    const key = event.target.dataset.salesLeadFilterField;
    salesLeadFilters[key] = event.target.value;
    renderSalesDesk();
    return;
  }
  if (event.target.dataset.salesOrderBookFilterField) {
    const key = event.target.dataset.salesOrderBookFilterField;
    const cursor = event.target.type === "date" ? 0 : event.target.selectionStart || 0;
    salesOrderBookFilters[key] = event.target.value;
    renderSalesDesk();
    const input = document.querySelector(`[data-sales-order-book-filter-field="${CSS.escape(key)}"]`);
    if (input && input.tagName === "INPUT") {
      input.focus();
      if (input.type !== "date") input.setSelectionRange(cursor, cursor);
    }
    return;
  }
  if (event.target.dataset.salesQuoteField && ["manualSubtotal", "discount"].includes(event.target.dataset.salesQuoteField)) {
    const cleanValue = sanitizeSalesMoneyInput(event.target.value);
    if (event.target.value !== cleanValue) event.target.value = cleanValue;
    salesQuotationDraft[event.target.dataset.salesQuoteField] = cleanValue;
    updateSalesQuoteSummaryValues();
    return;
  }
  updateSalesQuotationDraft(event, false);
}

async function importOrderBookFile(input) {
  const file = input.files?.[0];
  if (!file) return;
  const button = $("#salesDeskRoot [data-order-book-import]");
  if (button) { button.disabled = true; button.textContent = "Importing..."; }
  try {
    const parsed = JSON.parse(await file.text());
    const orders = Array.isArray(parsed) ? parsed : parsed.orderBook;
    if (!Array.isArray(orders)) throw new Error("Select a JSON file containing Order Book records.");
    const result = await api("/api/sales-crm/orderBook/import", { method: "POST", body: JSON.stringify({ orders }) });
    await loadSalesCrm({ force: true });
    renderSalesDesk();
    toast(`${result.imported} orders imported; ${result.skipped} already existed. ${result.total} total.`);
  } catch (error) {
    toast(error.message || "Order import failed.");
  } finally {
    input.value = "";
    if (button?.isConnected) { button.disabled = false; button.textContent = "Import Orders"; }
  }
}

function handleSalesChange(event) {
  if (event.target.dataset.orderBookImportFile !== undefined) return importOrderBookFile(event.target);
  if (event.target.dataset.orderSummaryFilter) {
    const field = event.target.dataset.orderSummaryFilter;
    if (field === "year") orderSummaryYear = event.target.value;
    if (field === "month") orderSummaryMonth = event.target.value;
    if (field === "person") orderSummaryPerson = event.target.value;
    if (field === "unitType") orderSummaryUnitType = event.target.value;
    if (field === "division") orderSummaryDivision = event.target.value;
    if (field === "status") orderSummaryStatus = event.target.value;
    orderSummaryPage = 1;
    renderSalesDesk();
    return;
  }
  if (event.target.dataset.orderSummarySort !== undefined) {
    orderSummarySort = event.target.value;
    orderSummaryPage = 1;
    renderSalesDesk();
    return;
  }
  if (event.target.dataset.costingAllFilter !== undefined) {
    costingAllSalesPerson = event.target.value;
    renderSalesDesk();
    return;
  }
  if (event.target.dataset.costingField || event.target.id === "costingPriceImport") {
    handleCostingChange(event);
    return;
  }
  if (event.target.dataset.suggestionList) {
    toggleSuggestionList(event.target);
  }
  if (event.target.dataset.salesLeadFilterField) {
    const key = event.target.dataset.salesLeadFilterField;
    salesLeadFilters[key] = event.target.value;
    renderSalesDesk();
    return;
  }
  if (event.target.dataset.salesOrderBookFilterField) {
    const key = event.target.dataset.salesOrderBookFilterField;
    salesOrderBookFilters[key] = event.target.value;
    if (key === "dateRange" && salesOrderBookFilters.dateRange !== "Custom Range") {
      salesOrderBookFilters.startDate = "";
      salesOrderBookFilters.endDate = "";
    }
    renderSalesDesk();
    return;
  }
  if (event.target.dataset.quoteFollowStatus) {
    updateQuotationFollowStatus(event.target.dataset.quoteFollowStatus, event.target.value);
    return;
  }
  if (event.target.dataset.manualFollowStatus) {
    updateManualFollowStatus(event.target.dataset.manualFollowStatus, event.target.value);
    return;
  }
  if (event.target.dataset.salesQuoteCombineRefnets !== undefined) {
    salesQuoteApplyRefnetCombine(event.target.checked);
    renderSalesDesk();
    return;
  }
  if (event.target.dataset.salesQuoteEnquiryInput !== undefined) {
    salesQuotationDraft.warranty = event.target.value;
    return;
  }
  updateSalesQuotationDraft(event, true);
}

function sanitizeSalesMoneyInput(value) {
  const parts = String(value || "").replace(/,/g, "").replace(/[^\d.]/g, "").split(".");
  if (parts.length === 1) return parts[0];
  return `${parts[0]}.${parts.slice(1).join("")}`;
}

function updateSalesQuoteSummaryValues() {
  if (!salesQuotationDraft) return;
  const itemSubtotal = salesQuotationDraft.items.reduce((sum, item) => sum + Number(item.qty || 0) * Number(item.unitPrice || 0), 0);
  const manualSubtotalText = String(salesQuotationDraft.manualSubtotal ?? "").trim();
  const subtotal = manualSubtotalText ? Number(manualSubtotalText.replace(/,/g, "")) || 0 : itemSubtotal;
  const discount = Number(String(salesQuotationDraft.discount || "").replace(/,/g, "")) || 0;
  const taxable = Math.max(0, subtotal - discount);
  const vat = taxable * 0.05;
  const total = taxable + vat;
  const vatEl = document.querySelector('[data-sales-summary="vat"]');
  const totalEl = document.querySelector('[data-sales-summary="total"]');
  if (vatEl) vatEl.textContent = salesMoney(vat);
  if (totalEl) totalEl.textContent = salesMoney(total);
}

function updateSalesQuotationDraft(event, shouldRender = false) {
  if (!salesQuotationDraft) return;
  const field = event.target.dataset.salesQuoteField;
  if (field) {
    salesQuotationDraft[field] = event.target.value;
    if (field === "customer") {
      const selected = (salesData().projects || []).find(project => project.id === salesQuotationDraft.salesProjectId);
      if (selected && norm(selected.customer) !== norm(salesQuotationDraft.customer)) {
        salesQuotationDraft.salesProjectId = "";
        salesQuotationDraft.project = "";
        const projectInput = document.querySelector("[data-sales-quote-project-input]");
        if (projectInput) projectInput.value = "";
      }
      renderSalesQuoteEnquiryOptions();
      renderSalesQuoteProjectOptions();
    }
    if (shouldRender) renderSalesDesk();
    return;
  }
  const index = event.target.dataset.salesQuoteLine;
  const lineField = event.target.dataset.field;
  if (index !== undefined && lineField) {
    const item = salesQuotationDraft.items[Number(index)];
    if (!item) return;
    const value = lineField === "description" && shouldRender
      ? normalizeSalesQuoteModelValue(event.target.value)
      : event.target.value;
    item[lineField] = ["qty", "unitPrice"].includes(lineField) ? Number(value || 0) : value;
    if (shouldRender) renderSalesDesk();
  }
}

function salesLeadAvailableQuotations(customer, enquiryId = "", enquiryNo = "") {
  const customerKey = norm(customer);
  if (!customerKey) return [];
  const leads = salesData().leads || [];
  const quotations=salesData().quotations || [];
  return quotationGroups.group(quotations).map(group=>group.latest).filter(quote => {
    const quoteNo = quote.no || quote.quotationNo || "";
    if (!quoteNo || norm(quote.customer) !== customerKey) return false;
    const claimedByAnother = leads.some(lead => lead.id !== enquiryId && lead.quoteNo
      && quotationGroups.key({no:lead.quoteNo}) === quotationGroups.key(quote));
    const linkedEnquiry = leads.find(lead => norm(lead.enquiryNo) === norm(quote.warranty));
    return !claimedByAnother && (!linkedEnquiry || linkedEnquiry.id === enquiryId || norm(linkedEnquiry.enquiryNo) === norm(enquiryNo));
  });
}

function salesLeadCustomerOrderBooks(customer) {
  const key = norm(customer);
  return key ? salesOrderBookRows().filter(order => order.id && order.orderNo && norm(order.customer) === key) : [];
}

function salesLeadOrderFromQuotation(quote, projects, orders) {
  if (!quote) return null;
  const matchingProjects = quote.salesProjectId
    ? projects.filter(project => project.id === quote.salesProjectId)
    : projects.filter(project => quote.project && norm(project.name) === norm(quote.project));
  const projectNumbers = new Set(matchingProjects.map(project => norm(salesProjectNo(project))).filter(Boolean));
  const projectOrderNumbers = new Set(matchingProjects.map(project => norm(project.orderBookNo)).filter(Boolean));
  const linked = orders.filter(order => projectNumbers.has(norm(order.projectNo)) || projectOrderNumbers.has(norm(order.orderNo)));
  if (linked.length === 1) return linked[0];
  if (linked.length > 1 || !quote.project) return null;
  const byName = orders.filter(order => norm(order.jobDescription) === norm(quote.project)
    && (!matchingProjects.length || !order.projectNo || projectNumbers.has(norm(order.projectNo))));
  return byName.length === 1 ? byName[0] : null;
}

function fillSalesLeadOrderDetails(modal, onlyBlank = false) {
  const field = key => modal.querySelector(`[data-sales-lead-field="${key}"]`);
  const customer = field("customer")?.value || "";
  const orderInput = field("orderBookNo");
  const orders = salesLeadCustomerOrderBooks(customer);
  const quoteNo = field("quoteNo")?.value.trim() || "";
  const quote = (salesData().quotations || []).find(item => norm(item.customer) === norm(customer)
    && norm(item.no || item.quotationNo) === norm(quoteNo));
  const projects = (salesData().projects || []).filter(item => norm(item.customer) === norm(customer));
  const suggestedOrder = salesLeadOrderFromQuotation(quote, projects, orders);
  const autoDisabled = field("orderAutoDisabled")?.value === "true";
  if (!autoDisabled && suggestedOrder && (!orderInput.value.trim() || orderInput.dataset.autoLinked === "true")) {
    orderInput.value = suggestedOrder.orderNo;
    orderInput.dataset.autoLinked = "true";
  } else if (orderInput.dataset.autoLinked === "true" && !suggestedOrder) {
    orderInput.value = "";
    orderInput.dataset.autoLinked = "false";
  }
  const order = orders.find(item => norm(item.orderNo) === norm(orderInput.value.trim()));
  const orderIdField = field("orderBookId");
  if (orderIdField) orderIdField.value = order?.id || "";
  const statusField = field("status");
  const previousStatusField = field("statusBeforeOrder");
  if (order) {
    if (!previousStatusField.value) {
      const currentStatus = statusField.value;
      previousStatusField.value = currentStatus === "Order Received"
        ? quote ? "Quote Sent" : "New Enquiry"
        : salesLeadStatuses().includes(currentStatus) ? currentStatus : "New Enquiry";
    }
    statusField.value = "Order Received";
  } else if (previousStatusField.value) {
    statusField.value = previousStatusField.value;
    previousStatusField.value = "";
  }
  statusField.disabled = !!order;

  const orderProject = order?.projectNo && projects.find(item => norm(salesProjectNo(item)) === norm(order.projectNo))
    || projects.find(item => order && norm(item.orderBookNo) === norm(order.orderNo));
  const quoteProject = quote?.salesProjectId && projects.find(item => item.id === quote.salesProjectId)
    || projects.find(item => quote?.project && norm(item.name) === norm(quote.project));
  const project = orderProject || quoteProject;
  const values = {
    projectName: project?.name || (order?.projectNo ? order.jobDescription : "") || quote?.project || "",
    projectNo: order?.projectNo || (project && salesProjectNo(project)) || "",
    selectionNo: quote?.dxSelectionNumber || quote?.selectionNo || order?.selectionNo || ""
  };
  for (const [key, value] of Object.entries(values)) {
    const input = field(key);
    if (input && value && (!onlyBlank || !input.value.trim())) input.value = value;
  }
}

function fillSalesLeadQuotationDetails(modal, enquiryId = "") {
  const quoteNo = modal.querySelector('[data-sales-lead-field="quoteNo"]')?.value.trim();
  const customer = modal.querySelector('[data-sales-lead-field="customer"]')?.value || "";
  const enquiryNo = modal.querySelector('[data-sales-lead-field="enquiryNo"]')?.value || "";
  const quote = quoteNo && salesLeadAvailableQuotations(customer, enquiryId, enquiryNo)
    .find(item => norm(item.no || item.quotationNo) === norm(quoteNo));
  if (!quote) {
    fillSalesLeadOrderDetails(modal);
    return;
  }
  if (norm(modal.dataset.lastOrderQuoteNo) !== norm(quoteNo)) {
    modal.querySelector('[data-sales-lead-field="orderAutoDisabled"]').value = "false";
    modal.dataset.lastOrderQuoteNo = quoteNo;
  }
  const subtotal = String(quote.manualSubtotal ?? "").trim();
  const itemSubtotal = (quote.items || []).reduce((sum, item) => sum + Number(item.qty || 0) * Number(item.unitPrice || 0), 0);
  const taxable = Math.max(0, (subtotal ? salesNumber(subtotal) : itemSubtotal) - Number(quote.discount || 0));
  const fields = {
    quoteNo: quote.no || quote.quotationNo || "",
    quotedDate: nativeDateValue(quote.date || quote.quotationDate),
    preparedBy: quote.salesperson || quote.salesPerson || quote.preparedBy || "",
    estimatedValue: Number.isFinite(Number(quote.amount)) ? Number(quote.amount) : Math.round(taxable * 1.05 * 100) / 100
  };
  Object.entries(fields).forEach(([key, value]) => {
    const input = modal.querySelector(`[data-sales-lead-field="${key}"]`);
    if (input) {
      input.value = value;
      if (key === "preparedBy") input.classList.toggle("is-linked", salesQuotePersonUsers().some(user => norm(user.name) === norm(value)));
    }
  });
  fillSalesLeadOrderDetails(modal);
}

function clearSalesLeadQuoteFields(modal) {
  for (const key of ["quotedDate", "preparedBy", "estimatedValue"]) {
    const input = modal.querySelector(`[data-sales-lead-field="${key}"]`);
    if (input) input.value = "";
    if (key === "preparedBy") input?.classList.remove("is-linked");
  }
}

function toggleSalesFloatingMenu(button) {
  const menu = button.closest(".row-menu")?.querySelector(".row-menu-list");
  if (!menu) return;
  const shouldOpen = menu.classList.contains("hidden");
  document.querySelectorAll(".row-menu-list").forEach(list => {
    if (list !== menu) list.classList.add("hidden");
  });
  if (!shouldOpen) {
    menu.classList.add("hidden");
    return;
  }
  menu.classList.remove("hidden");
  positionSalesFloatingMenu(button, menu);
}

function positionSalesFloatingMenu(button, menu) {
  const rect = button.getBoundingClientRect();
  const menuWidth = menu.offsetWidth || 160;
  const menuHeight = menu.offsetHeight || 180;
  const viewportPadding = 10;
  const gap = 6;
  const left = Math.min(
    window.innerWidth - menuWidth - viewportPadding,
    Math.max(viewportPadding, rect.right - menuWidth)
  );
  let top = rect.bottom + gap;
  if (top + menuHeight > window.innerHeight - viewportPadding) {
    top = Math.max(viewportPadding, rect.top - menuHeight - gap);
  }
  Object.assign(menu.style, {
    position: "fixed",
    left: `${left}px`,
    top: `${top}px`,
    right: "auto",
    zIndex: "5000"
  });
}

function applySalesQuotePreset(type) {
  if (!salesQuotationDraft) return;
  salesQuotationDraft.quoteType = type;
  if (type === "FAHU") {
    salesQuotationDraft.notes = quoteFahuNotes;
    salesQuotationDraft.terms = quoteFahuTerms;
  } else {
    salesQuotationDraft.notes = "";
    salesQuotationDraft.terms = quoteVrvTerms;
  }
  renderSalesDesk();
}

function salesQuoteItemHasRefnet(item = {}) {
  const description = String(item.description || "").toUpperCase();
  return salesQuoteRefnetModels.some(model => description.includes(model));
}

function salesQuoteCanShowRefnetToggle() {
  if (!salesQuotationDraft) return false;
  return !!salesQuotationDraft.combineRefnets || (salesQuotationDraft.items || []).some(salesQuoteItemHasRefnet) || (salesQuotationDraft.refnetOriginalItems || []).some(salesQuoteItemHasRefnet);
}

function salesQuoteApplyRefnetCombine(enabled) {
  if (!salesQuotationDraft) return;
  if (enabled) {
    if (salesQuotationDraft.combineRefnets) return;
    const originalItems = structuredClone(salesQuotationDraft.items || []);
    const refnetItems = originalItems.filter(salesQuoteItemHasRefnet);
    if (!refnetItems.length) return;
    const normalItems = originalItems.filter(item => !salesQuoteItemHasRefnet(item));
    const refnetTotal = refnetItems.reduce((sum, item) => sum + Number(item.qty || 0) * Number(item.unitPrice || 0), 0);
    salesQuotationDraft.refnetOriginalItems = originalItems;
    salesQuotationDraft.items = [
      ...normalItems,
      { description: "DAIKIN REFNETS", qty: 1, unit: "Lot", unitPrice: Number(refnetTotal.toFixed(2)) }
    ];
    salesQuotationDraft.combineRefnets = true;
    return;
  }
  if (!salesQuotationDraft.combineRefnets) return;
  if (Array.isArray(salesQuotationDraft.refnetOriginalItems) && salesQuotationDraft.refnetOriginalItems.length) {
    salesQuotationDraft.items = structuredClone(salesQuotationDraft.refnetOriginalItems);
  }
  delete salesQuotationDraft.refnetOriginalItems;
  salesQuotationDraft.combineRefnets = false;
}

function quoteDraftFromSource(source = {}) {
  const loginName = String(currentUser?.name || "").trim();
  const salesperson = source.salesperson || source.salesPerson || source.preparedBy || loginName;
  const matchingPerson = salesQuotePersonUsers().find(user => norm(user.name) === norm(salesperson));
  return {
    id: source.id || "",
    createdById:source.id?(source.createdById||""):(currentUser?.id||""),createdByName:source.id?(source.createdByName||""):(currentUser?.name||""),
    quotationNo: source.quotationNo || source.no || cleanNextSalesQuotationNo(),
    quotationDate: new Date().toLocaleDateString("en-GB").replace(/\//g, "-"),
    validity: "7 Days",
    salesperson,
    ownerId: source.ownerId || source.salesPersonId || matchingPerson?.id || "",
    customer: source.customer || "",
    project: source.project || "",
    salesProjectId: source.salesProjectId || "",
    location: source.location || "",
    paymentTerms: "CDC",
    deliveryTime: "To be discussed",
    warranty: source.enquiryNo || "",
    quoteType: source.quoteType || "VRV",
    notes: source.notes ?? "",
    terms: source.terms || quoteVrvTerms,
    items: Array.isArray(source.items) && source.items.length ? source.items : [{ description: "", qty: 1, unit: "Nos", unitPrice: 0 }],
    combineRefnets: !!source.combineRefnets,
    refnetOriginalItems: Array.isArray(source.refnetOriginalItems) ? structuredClone(source.refnetOriginalItems) : [],
    manualSubtotal: source.manualSubtotal || "",
    discount: 0,
    baseQuotationNo: source.baseQuotationNo || "",
    revisionNo: Number(source.revisionNo || 0) || 0,
    revision: source.revision || "Fresh Quote",
    sourceLeadId: source.sourceLeadId || "",
    sourceCostingSheetId: source.sourceCostingSheetId || "",
    ...(source.sourceDxWorkflowId ? { sourceDxWorkflowId: source.sourceDxWorkflowId, dxSelectionNumber: source.dxSelectionNumber || '', consultant: source.consultant || '', contractor: source.contractor || '', dxPricing: source.dxPricing || {} } : {}),
    status: "Draft"
  };
}

async function startSalesQuotationDraft(source = {}, triggerButton = null) {
  if (salesQuotationOpening) return;
  salesQuotationOpening = true;
  salesQuotationJustCreated = false;
  salesQuotationDraft = null;
  salesQuotationRevisionNoLock = "";
  salesQuotationDraft = quoteDraftFromSource(source);
  const draft = salesQuotationDraft;
  const displayedNo = draft.quotationNo;
  salesQuotationMode = "create";
  showSalesDesk("quotation");
  salesQuotationOpening = false;
  loadSalesCrm({ force: true }).then(() => {
    if (salesQuotationDraft !== draft || salesQuotationMode !== "create" || activeView !== "salesDesk" || salesDeskScreen !== "quotation") return;
    const input = document.querySelector('[data-sales-quote-field="quotationNo"]');
    if (input?.value !== displayedNo || draft.quotationNo !== displayedNo) return;
    draft.quotationNo = cleanNextSalesQuotationNo();
    input.value = draft.quotationNo;
  }).catch(error => toast(error.message || "Could not refresh the next quotation number"));
}

async function saveSalesQuotation(status = "Draft", triggerButton = null) {
  if (!salesQuotationDraft || salesQuotationSaving) return;
  const savedCustomer = requireSavedSalesCustomer(salesQuotationDraft.customer, "Quotation customer");
  if (!savedCustomer) return;
  if (canChooseSalesDocumentPerson() && !String(salesQuotationDraft.salesperson || "").trim())
    return toast("Enter a sales person before saving the quotation.");
  salesQuotationSaving = true;
  const originalButtonText = triggerButton?.textContent || "";
  if (triggerButton) {
    triggerButton.disabled = true;
    triggerButton.textContent = status === "Sent" ? "Creating..." : "Saving...";
  }
  const quotationNoInput = document.querySelector('[data-sales-quote-field="quotationNo"]');
  const visibleQuotationNo = String(quotationNoInput?.value || "").trim();
  const lockedRevisionNo = String(salesQuotationRevisionNoLock || "").trim();
  if (lockedRevisionNo && /-R\d+$/i.test(lockedRevisionNo) && !/-R\d+$/i.test(visibleQuotationNo)) {
    salesQuotationDraft.quotationNo = lockedRevisionNo;
  } else if (visibleQuotationNo) {
    salesQuotationDraft.quotationNo = visibleQuotationNo;
  }
  syncSalesQuotationRevisionFields(salesQuotationDraft);
  salesQuotationDraft.customer = savedCustomer.name;
  const requestedQuotationNo = String(salesQuotationDraft.quotationNo || "").trim();
  const quote = {
    ...salesQuotationDraft,
    no: requestedQuotationNo,
    quotationNo: requestedQuotationNo,
    date: formatSalesDateInput(salesQuotationDraft.quotationDate),
    quotationDate: formatSalesDateInput(salesQuotationDraft.quotationDate),
    status,
    requestedQuotationNo
  };
  try {
    const response = await api("/api/sales-crm/quotations?compact=1", { method: "POST", body: JSON.stringify(quote) });
    const quotations = [...(salesData().quotations || [])];
    const index = quotations.findIndex(item => item.id === response.savedItemId);
    if (index >= 0) quotations[index] = response.savedItem;
    else quotations.unshift(response.savedItem);
    const leads = [...(salesData().leads || [])];
    for (const changedLead of [...(response.unlinkedLeads || []), response.linkedLead].filter(Boolean)) {
      const leadIndex = leads.findIndex(item => item.id === changedLead.id);
      if (leadIndex >= 0) leads[leadIndex] = changedLead;
    }
    salesCrmState = { ...salesData(), quotations, leads, settings: { ...salesData().settings, nextQuotationNo: response.nextQuotationNo } };
    salesCrmLoadedAt = Date.now();
    const savedQuote = response.savedItem;
    markLeadQuoteSentFromQuotation(savedQuote).catch(error => console.warn(error));
    if (status === "Sent") {
      salesQuotationJustCreated = true;
      salesQuotationDraft = {
        ...structuredClone(savedQuote),
        quotationNo: savedQuote.no || savedQuote.quotationNo || requestedQuotationNo,
        quotationDate: savedQuote.date || salesQuotationDraft.quotationDate
      };
    } else {
      salesQuotationJustCreated = false;
      salesQuotationMode = "list";
      salesQuotationDraft = null;
    }
    salesQuotationRevisionNoLock = "";
    renderSalesDesk();
    toast(status === "Sent" ? "Quotation created" : "Quotation saved");
  } catch (error) {
    toast(error.message || "Could not save quotation");
    if (triggerButton) {
      triggerButton.disabled = false;
      triggerButton.textContent = originalButtonText;
    }
  } finally {
    salesQuotationSaving = false;
  }
}

async function markLeadQuoteSentFromQuotation(quote) {
  const latest=quotationGroups.group(salesData().quotations||[]).find(group=>group.key===quotationGroups.key(quote))?.latest;
  if(!latest || latest.id!==quote.id) return;
  const sourceLeadId = quote.sourceLeadId || "";
  if (!sourceLeadId) return;
  const lead = (salesData().leads || []).find(item => item.id === sourceLeadId);
  if (!lead || normalizeLeadStatus(lead.status) === "Quote Sent") return;
  salesCrmState = await api("/api/sales-crm/leads", {
    method: "POST",
    body: JSON.stringify({ ...lead, status: "Quote Sent", quoteNo: quote.no || quote.quotationNo || lead.quoteNo || "" })
  });
}

async function updateQuotationFollowStatus(quoteId, status) {
  const quote = salesData().quotations.find(item => item.id === quoteId);
  if (!quote) return;
  const savedStatus = status === "Quotation Sent" ? "Sent" : status;
  salesCrmState = await api("/api/sales-crm/quotations", { method: "POST", body: JSON.stringify({ ...quote, status: savedStatus }) });
  renderSalesDesk();
  toast("Follow-up status updated");
}

async function updateManualFollowStatus(itemId, status) {
  const followUp = salesData().followUps.find(item => item.id === itemId);
  if (!followUp) return;
  salesCrmState = await api("/api/sales-crm/followUps", {
    method: "POST",
    body: JSON.stringify({ ...followUp, status, due: status === "Confirmed" ? "Done" : followUp.due })
  });
  renderSalesDesk();
  toast("Follow-up status updated");
}

async function deleteLeadFollowUp(leadId, followIndex) {
  const raw = (salesData().leads || []).find(item => item.id === leadId);
  if (!raw) return;
  const index = Number(followIndex);
  if (!Number.isInteger(index) || index < 0) return;
  const normalized = normalizeSalesLead(raw);
  const followUps = [...(normalized.followUps || [])];
  if (!followUps[index]) return;
  if (!confirm("Delete this follow-up?")) return;
  followUps.splice(index, 1);
  const payload = {
    ...raw,
    followUps,
    followUp: followUps[0]?.date || "",
    nextFollowUpDate: followUps[0]?.date || "",
    followUpType: followUps[0]?.type || "",
    followUpNote: followUps[0]?.note || "",
    priority: followUps.length ? raw.priority || "Planned" : "",
    lastUpdated: todaySalesDateInput(),
    updatedBy: currentUser?.name || raw.salesPerson || ""
  };
  salesCrmState = await api("/api/sales-crm/leads", { method: "POST", body: JSON.stringify(payload) });
  salesLeadDetailId = leadId;
  renderSalesDesk();
  toast("Follow-up deleted");
}

function editSalesQuotation(quoteId) {
  const quote = findSalesQuotation(quoteId);
  if (!quote) return;
  salesQuotationJustCreated = false;
  salesQuotationRevisionNoLock = "";
  salesQuotationDraft = {
    ...structuredClone(quote),
    quotationNo: quote.no || "",
    quotationDate: quote.date || "",
    discount: quote.discount || 0,
    items: structuredClone(quote.items || [])
  };
  salesQuotationMode = "create";
  showSalesDesk("quotation");
}

async function deleteSalesItem(collection, itemId) {
  const key = `${collection}:${itemId}`;
  if (!itemId || pendingSalesDeletes.has(key) || !confirm("Delete this CRM record?")) return;
  pendingSalesDeletes.add(key);
  const rows = salesData()[collection] || [];
  const previousIndex = rows.findIndex(item => item.id === itemId);
  const previousItem = previousIndex >= 0 ? rows.splice(previousIndex, 1)[0] : null;
  if (previousItem && activeView === "salesDesk") renderSalesDesk();
  toast("Deleting...");
  try {
    salesCrmState = await api(`/api/sales-crm/${collection}/${encodeURIComponent(itemId)}`, { method: "DELETE" });
    if (activeView === "salesDesk") renderSalesDesk();
    toast("CRM record deleted");
  } catch (error) {
    const currentRows = salesData()[collection] || rows;
    if (previousItem && !currentRows.some(item => item.id === itemId)) currentRows.splice(Math.min(previousIndex, currentRows.length), 0, previousItem);
    if (previousItem && activeView === "salesDesk") renderSalesDesk();
    toast(`${error.message || "Could not delete this CRM record."} Retry from the action menu.`);
  } finally {
    pendingSalesDeletes.delete(key);
  }
}

async function completeSalesFollowUp(itemId) {
  const followUp = salesData().followUps.find(item => item.id === itemId);
  if (!followUp) return;
  salesCrmState = await api("/api/sales-crm/followUps", {
    method: "POST",
    body: JSON.stringify({ ...followUp, status: "Confirmed", due: "Done" })
  });
  renderSalesDesk();
  toast("Follow-up confirmed");
}

async function createCustomerFromLead(leadId) {
  const rawLead = salesData().leads.find(item => item.id === leadId);
  if (!rawLead) return;
  const lead = normalizeSalesLead(rawLead);
  const exists = salesData().customers.some(customer => norm(customer.name) === norm(lead.customer));
  if (exists && !confirm("Customer already exists. Create another customer record from this lead?")) return;
  salesCrmState = await api("/api/sales-crm/customers", {
    method: "POST",
    body: JSON.stringify({
      name: lead.customer || "",
      type: lead.scope || "Commercial",
      contact: lead.contactName || lead.customer || "",
      role: "",
      phone: lead.contactNumber || "",
      email: "",
      address: lead.location || lead.plotNo || "",
      detail: lead.projectDescription || "",
      trn: ""
    })
  });
  toast("Customer created from lead");
  showSalesDesk("customers");
}

async function createProjectFromLead(leadId) {
  const rawLead = salesData().leads.find(item => item.id === leadId);
  if (!rawLead) return;
  const lead = normalizeSalesLead(rawLead);
  const projectName = lead.projectDescription || lead.requirement || lead.enquiryNo || "New Project";
  const existing = (salesData().projects || []).find(project => (
    norm(project.name) === norm(projectName) &&
    norm(project.customer) === norm(lead.customer)
  ));
  if (existing) {
    toast("Project already exists in Active Projects");
    return showSalesDesk("projects");
  }
  salesCrmState = await api("/api/sales-crm/projects", {
    method: "POST",
    body: JSON.stringify({
      name: projectName,
      customer: lead.customer || "",
      location: lead.location || lead.plotNo || "",
      type: leadTypeFromProduct(lead),
      requirement: projectRequirementFromLead(lead),
      engineer: lead.salesPerson || "",
      status: projectStatusFromLead(lead.status),
      date: lead.receivedDate || todaySalesDateInput(),
      value: lead.estimatedValue ? String(lead.estimatedValue) : ""
    })
  });
  toast("Project created in Active Projects");
  showSalesDesk("projects");
}

async function createWorkflowFromLead(leadId) {
  const rawLead = salesData().leads.find(item => item.id === leadId);
  if (!rawLead) return;
  const lead = normalizeSalesLead(rawLead);
  const customer = findSalesCustomerByName(lead.customer);
  state = await api("/api/projects?draft=1", { method: "POST", body: "{}" });
  projectPersisted = false;
  projectTouched = false;
  if (!state.priceList.items.length) state.priceList.items = structuredClone(samplePriceItems);
  applyCompactLayout(true);
  state.details.customer = customer?.name || "";
  state.details.contactPerson = customer?.contact || lead.contactName || "";
  state.details.telNo = customer?.phone || lead.contactNumber || "";
  state.details.email = customer?.email || "";
  state.details.project = lead.projectDescription || lead.requirement || "";
  state.details.location = lead.location || lead.plotNo || customer?.address || "";
  state.details.model = state.details.model || "Daikin";
  state.title = state.details.project || state.details.customer || "Workflow";
  history.replaceState(null, "", location.pathname);
  showCanvas();
  render();
  requestAnimationFrame(zoomToFit);
  toast(customer ? "Workflow canvas created from enquiry" : "Workflow created. Select a saved customer to link customer details.");
}

function leadTypeFromProduct(lead) {
  const text = norm([lead.productType, lead.scope, lead.projectType, lead.projectDescription].filter(Boolean).join(" "));
  return text.includes("RESIDENTIAL") || text.includes("VILLA") || text.includes("APARTMENT") ? "Residential" : "Commercial";
}

function projectRequirementFromLead(lead) {
  return salesProductTypes().includes(lead.productType) ? lead.productType : "Other";
}

function projectStatusFromLead(status = "") {
  const text = norm(status);
  if (text.includes("COMPLETED")) return "Completed";
  if (text.includes("JOBINHAND") || text.includes("CONFIRMED")) return "Ongoing";
  if (text.includes("QUOTESENT")) return "Quotation Sent";
  if (text.includes("NEGOTIATION")) return "Negotiation";
  return "Site Visit Done";
}

async function openSalesLeadDrawer(itemId = "") {
  if (!itemId) {
    try {
      await loadSalesCrm({ force: true });
    } catch (error) {
      return toast(error.message || "Could not load the next enquiry number");
    }
  }
  const existingRaw = itemId ? (salesData().leads || []).find(item => item.id === itemId) : null;
  const existing = existingRaw ? normalizeSalesLead(existingRaw, (salesData().leads || []).indexOf(existingRaw)) : null;
  const item = existing || blankSalesLead();
  if (!String(item.salesPerson || "").trim()) item.salesPerson = String(currentUser?.name || "").trim();
  const modal = document.createElement("div");
  modal.className = "modal-backdrop sales-drawer-backdrop";
  modal.innerHTML = `
    <aside class="sales-lead-drawer">
      <div class="sales-lead-drawer-head">
        <div>
          <h2>${existing ? "Edit Enquiry" : "New Enquiry"}</h2>
          <p>Create a new enquiry and capture opportunity details.</p>
        </div>
        <button class="mini-button" data-close-sales-modal>X</button>
      </div>
      <div class="sales-lead-form">
        ${salesLeadFormSection(1, "Basic Details", [
          salesLeadField("enquiryNo", "Enquiry No", item.enquiryNo, "text", { required: true }),
          salesLeadField("receivedDate", "Date Enquiry Received", item.receivedDate || todaySalesDateInput(), "dateText", { required: true }),
          salesLeadField("salesPerson", "Sales Person", item.salesPerson, "list", { required: true, list: uniqueValues((salesData().leads || []).map((lead, index) => normalizeSalesLead(lead, index).salesPerson)) }),
          salesLeadField("customer", "Customer", item.customer, "customerPicker", { required: true, list: (salesData().customers || []).map(customer => customer.name) }),
          salesLeadField("projectDescription", "Project / Description", item.projectDescription, "textarea", { required: true })
        ])}
        ${salesLeadFormSection(2, "Project Parties", [
          salesLeadField("plotNo", "Location", item.plotNo),
          salesLeadField("client", "Client", item.client),
          salesLeadField("mainContractor", "Main Contractor", item.mainContractor),
          salesLeadField("consultant", "Consultant", item.consultant),
          salesLeadField("contactName", "Contact Name", item.contactName, "text", { required: true }),
          salesLeadField("contactNumber", "Contact Number", item.contactNumber, "text", { required: true })
        ])}
        ${salesLeadFormSection(3, "HVAC Scope", [
          salesLeadField("productType", "Product Type", item.productType, "select", { required: true, options: ["", ...salesProductTypes()] }),
          salesLeadField("scope", "Scope Notes", item.scope, "textarea")
        ])}
        ${salesLeadFormSection(4, "Quotation Details", [
          salesLeadField("quoteNo", "Quote No", item.quoteNo, "quotePicker"),
          salesLeadField("quotedDate", "Date Enquiry Quoted", item.quotedDate, "dateText"),
          salesLeadField("preparedBy", "Selection & Quote Prepared By", existing ? item.preparedBy : currentUser?.name || "", "preparedByPicker"),
          salesLeadField("estimatedValue", "Value (AED)", item.estimatedValue || "", "money"),
          salesLeadField("daikinPurchaseValue", "Daikin Purchase", item.daikinPurchaseValue || "", "money"),
          salesLeadField("finalizingMonth", "Tentative Finalizing Month", item.finalizingMonth)
        ])}
        ${salesLeadFormSection(5, "Follow-up", [
          salesLeadField("status", "Current Status", item.status, "select", { required: true, options: salesLeadStatuses() }),
          salesLeadField("followUpNote", "Follow-up Note", item.followUpNote),
          salesLeadField("nextFollowUpDate", "Next Follow-up Date", item.nextFollowUpDate, "dateText"),
          salesLeadField("followUpType", "Follow-up Type", item.followUpType, "select", { options: ["", ...salesFollowUpTypes()] }),
          salesLeadField("competitors", "Competitors", item.competitors, "textarea")
        ])}
        ${salesLeadFormSection(6, "Order Details", [
          salesLeadField("orderBookNo", "Order Book No", item.orderBookNo, "orderBookPicker"),
          salesLeadField("projectName", "Project Name", item.projectName),
          salesLeadField("projectNo", "Project No", item.projectNo),
          salesLeadField("selectionNo", "Selection No", item.selectionNo)
        ])}
        <input type="hidden" data-sales-lead-field="orderBookId" value="${escapeHtml(item.orderBookId || "")}">
        <input type="hidden" data-sales-lead-field="statusBeforeOrder" value="${escapeHtml(item.statusBeforeOrder || "")}">
        <input type="hidden" data-sales-lead-field="orderAutoDisabled" value="${item.orderAutoDisabled ? "true" : "false"}">
      </div>
      <div class="sales-lead-drawer-actions">
        <button class="ghost-button" data-close-sales-modal>Cancel</button>
        <button class="primary-button" id="saveSalesLeadBtn">${existing ? "Save Enquiry" : "Save / Create Enquiry"}</button>
      </div>
    </aside>
  `;
  document.body.appendChild(modal);
  setupSalesLeadCustomerPicker(modal, (salesData().customers || []).map(customer => customer.name));
  setupSalesLeadQuotePicker(modal, item.id);
  setupSalesLeadOrderBookPicker(modal);
  setupSalesLeadPreparedByPicker(modal);
  modal.querySelectorAll("[data-close-sales-modal]").forEach(button => button.addEventListener("click", () => modal.remove()));
  modal.querySelector("#saveSalesLeadBtn").addEventListener("click", async () => {
    fillSalesLeadOrderDetails(modal, true);
    const payload = collectSalesLeadPayload(modal, existingRaw || item);
    if (!payload.customer || !payload.projectDescription || !payload.enquiryNo) return alert("Customer, project description and enquiry number are required.");
    if (!salesLeadStatuses().includes(payload.status)) return alert("Select a current status from the updated list.");
    if (payload.orderBookNo && !payload.orderBookId) return alert("Select an Order Book No belonging to this customer.");
    const button = modal.querySelector("#saveSalesLeadBtn");
    if (button.disabled) return;
    const label = button.textContent;
    button.disabled = true;
    button.textContent = "Saving...";
    try {
      salesCrmState = await api("/api/sales-crm/leads", { method: "POST", body: JSON.stringify(payload) });
      const savedLead = (salesData().leads || []).find(lead => lead.id === salesCrmState.savedItemId) ||
        (salesData().leads || []).find(lead => payload.id && lead.id === payload.id) ||
        (salesData().leads || []).find(lead => norm(lead.enquiryNo) === norm(payload.enquiryNo));
      salesLeadDetailId = savedLead?.id || payload.id || salesLeadDetailId;
      modal.remove();
      renderSalesDesk();
      toast("Enquiry saved");
    } catch (error) {
      alert(error.message || "Could not save enquiry");
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });
}

function setupSalesLeadCustomerPicker(modal, customerNames) {
  const input = modal.querySelector('[data-sales-lead-field="customer"]');
  const options = modal.querySelector('[data-sales-lead-customer-options]');
  const toggle = modal.querySelector('[data-sales-lead-customer-toggle]');
  if (!input || !options) return;
  const names = uniqueValues(customerNames).sort((a, b) => a.localeCompare(b));
  let activeIndex = -1;
  const close = () => {
    options.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    activeIndex = -1;
  };
  const render = () => {
    const query = input.value.trim().toLocaleLowerCase();
    const matches = names.filter(name => name.toLocaleLowerCase().includes(query));
    options.innerHTML = matches.map((name, index) => `<button type="button" id="salesLeadCustomerOption${index}" role="option" data-sales-lead-customer-option="${escapeHtml(name)}" aria-selected="false">${escapeHtml(name)}</button>`).join("");
    options.hidden = !matches.length;
    input.setAttribute("aria-expanded", String(!options.hidden));
    input.removeAttribute("aria-activedescendant");
    activeIndex = -1;
  };
  const setActive = index => {
    const buttons = [...options.querySelectorAll('[role="option"]')];
    if (!buttons.length) return;
    activeIndex = (index + buttons.length) % buttons.length;
    buttons.forEach((button, position) => {
      button.classList.toggle("is-active", position === activeIndex);
      button.setAttribute("aria-selected", String(position === activeIndex));
    });
    input.setAttribute("aria-activedescendant", buttons[activeIndex].id);
    buttons[activeIndex].scrollIntoView({ block: "nearest" });
  };
  input.addEventListener("focus", render);
  input.addEventListener("input", render);
  input.addEventListener("keydown", event => {
    if (event.key === "Escape") { close(); return; }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (options.hidden) render();
      setActive(activeIndex < 0 ? event.key === "ArrowDown" ? 0 : options.children.length - 1 : activeIndex + (event.key === "ArrowDown" ? 1 : -1));
    }
    if (event.key === "Enter" && !options.hidden) {
      event.preventDefault();
      options.children[activeIndex < 0 ? 0 : activeIndex]?.click();
    }
  });
  input.addEventListener("blur", close);
  toggle?.addEventListener("mousedown", event => event.preventDefault());
  toggle?.addEventListener("click", () => {
    const wasOpen = !options.hidden;
    input.focus();
    if (wasOpen) close();
  });
  options.addEventListener("mousedown", event => event.preventDefault());
  options.addEventListener("click", event => {
    const option = event.target.closest('[data-sales-lead-customer-option]');
    if (!option) return;
    input.value = option.dataset.salesLeadCustomerOption;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    close();
  });
}

function setupSalesLeadQuotePicker(modal, enquiryId = "") {
  const input = modal.querySelector('[data-sales-lead-field="quoteNo"]');
  const options = modal.querySelector('[data-sales-lead-quote-options]');
  const toggle = modal.querySelector('[data-sales-lead-quote-toggle]');
  if (!input || !options) return;
  let activeIndex = -1;
  const close = () => {
    options.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    activeIndex = -1;
  };
  const render = () => {
    const customer = modal.querySelector('[data-sales-lead-field="customer"]')?.value || "";
    const enquiryNo = modal.querySelector('[data-sales-lead-field="enquiryNo"]')?.value || "";
    const query = input.value.trim().toLocaleLowerCase();
    const matches = salesLeadAvailableQuotations(customer, enquiryId, enquiryNo)
      .filter(quote => (quote.no || quote.quotationNo || "").toLocaleLowerCase().includes(query));
    options.innerHTML = matches.map((quote, index) => {
      const number = quote.no || quote.quotationNo;
      return `<button type="button" id="salesLeadQuoteOption${index}" role="option" data-sales-lead-quote-option="${escapeHtml(number)}" aria-selected="false">${escapeHtml(number)}</button>`;
    }).join("");
    options.hidden = document.activeElement !== input || !matches.length;
    input.setAttribute("aria-expanded", String(!options.hidden));
    input.removeAttribute("aria-activedescendant");
    activeIndex = -1;
  };
  const setActive = index => {
    const buttons = [...options.querySelectorAll('[role="option"]')];
    if (!buttons.length) return;
    activeIndex = (index + buttons.length) % buttons.length;
    buttons.forEach((button, position) => {
      button.classList.toggle("is-active", position === activeIndex);
      button.setAttribute("aria-selected", String(position === activeIndex));
    });
    input.setAttribute("aria-activedescendant", buttons[activeIndex].id);
    buttons[activeIndex].scrollIntoView({ block: "nearest" });
  };
  input.addEventListener("focus", render);
  input.addEventListener("input", () => {
    if (!input.value.trim()) {
      clearSalesLeadQuoteFields(modal);
      modal.dataset.lastOrderQuoteNo = "";
      fillSalesLeadOrderDetails(modal);
    }
    render();
  });
  input.addEventListener("change", () => fillSalesLeadQuotationDetails(modal, enquiryId));
  input.addEventListener("keydown", event => {
    if (event.key === "Escape") { close(); return; }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (options.hidden) render();
      setActive(activeIndex < 0 ? event.key === "ArrowDown" ? 0 : options.children.length - 1 : activeIndex + (event.key === "ArrowDown" ? 1 : -1));
    }
    if (event.key === "Enter" && !options.hidden) {
      event.preventDefault();
      options.children[activeIndex < 0 ? 0 : activeIndex]?.click();
    }
  });
  input.addEventListener("blur", close);
  for (const key of ["customer", "enquiryNo"]) {
    modal.querySelector(`[data-sales-lead-field="${key}"]`)?.addEventListener("input", render);
  }
  toggle?.addEventListener("mousedown", event => event.preventDefault());
  toggle?.addEventListener("click", () => {
    const wasOpen = !options.hidden;
    input.focus();
    if (wasOpen) close();
  });
  options.addEventListener("mousedown", event => event.preventDefault());
  options.addEventListener("click", event => {
    const option = event.target.closest('[data-sales-lead-quote-option]');
    if (!option) return;
    input.value = option.dataset.salesLeadQuoteOption;
    fillSalesLeadQuotationDetails(modal, enquiryId);
    close();
  });
}

function setupSalesLeadOrderBookPicker(modal) {
  const input = modal.querySelector('[data-sales-lead-field="orderBookNo"]');
  const options = modal.querySelector('[data-sales-lead-order-options]');
  const toggle = modal.querySelector('[data-sales-lead-order-toggle]');
  const customerInput = modal.querySelector('[data-sales-lead-field="customer"]');
  if (!input || !options) return;
  modal.dataset.lastOrderQuoteNo = modal.querySelector('[data-sales-lead-field="quoteNo"]')?.value.trim() || "";
  let activeIndex = -1;
  const close = () => {
    options.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    activeIndex = -1;
  };
  const render = () => {
    const orders = salesLeadCustomerOrderBooks(customerInput?.value);
    const selected = orders.find(order => norm(order.orderNo) === norm(input.value));
    const query = selected ? "" : input.value.trim().toLocaleLowerCase();
    const matches = orders.filter(order => order.orderNo.toLocaleLowerCase().includes(query)
      || String(order.jobDescription || order.projectNo || "").toLocaleLowerCase().includes(query));
    options.innerHTML = matches.map((order, index) => `<button type="button" id="salesLeadOrderOption${index}" role="option" data-sales-lead-order-option="${escapeHtml(order.id)}" aria-selected="false"><strong>${escapeHtml(order.orderNo)}</strong><small>${escapeHtml(order.jobDescription || order.projectNo || "")}</small></button>`).join("");
    options.hidden = document.activeElement !== input || !matches.length;
    input.setAttribute("aria-expanded", String(!options.hidden));
    input.removeAttribute("aria-activedescendant");
    activeIndex = -1;
  };
  const setActive = index => {
    const buttons = [...options.querySelectorAll('[role="option"]')];
    if (!buttons.length) return;
    activeIndex = (index + buttons.length) % buttons.length;
    buttons.forEach((button, position) => {
      button.classList.toggle("is-active", position === activeIndex);
      button.setAttribute("aria-selected", String(position === activeIndex));
    });
    input.setAttribute("aria-activedescendant", buttons[activeIndex].id);
    buttons[activeIndex].scrollIntoView({ block: "nearest" });
  };
  input.addEventListener("focus", render);
  input.addEventListener("input", () => {
    input.dataset.autoLinked = "false";
    modal.querySelector('[data-sales-lead-field="orderAutoDisabled"]').value = "true";
    fillSalesLeadOrderDetails(modal);
    render();
  });
  input.addEventListener("change", () => {
    if (salesLeadCustomerOrderBooks(customerInput?.value).some(order => norm(order.orderNo) === norm(input.value))) {
      modal.querySelector('[data-sales-lead-field="orderAutoDisabled"]').value = "false";
    }
    fillSalesLeadOrderDetails(modal);
  });
  input.addEventListener("keydown", event => {
    if (event.key === "Escape") { close(); return; }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (options.hidden) render();
      setActive(activeIndex < 0 ? event.key === "ArrowDown" ? 0 : options.children.length - 1 : activeIndex + (event.key === "ArrowDown" ? 1 : -1));
    }
    if (event.key === "Enter" && !options.hidden) {
      event.preventDefault();
      options.children[activeIndex < 0 ? 0 : activeIndex]?.click();
    }
  });
  input.addEventListener("blur", close);
  toggle?.addEventListener("mousedown", event => event.preventDefault());
  toggle?.addEventListener("click", () => {
    const wasOpen = !options.hidden;
    input.focus();
    if (wasOpen) close();
  });
  options.addEventListener("mousedown", event => event.preventDefault());
  options.addEventListener("click", event => {
    const option = event.target.closest('[data-sales-lead-order-option]');
    const order = salesLeadCustomerOrderBooks(customerInput?.value).find(item => item.id === option?.dataset.salesLeadOrderOption);
    if (!order) return;
    input.value = order.orderNo;
    input.dataset.autoLinked = "false";
    modal.querySelector('[data-sales-lead-field="orderAutoDisabled"]').value = "false";
    fillSalesLeadOrderDetails(modal);
    close();
  });
  customerInput?.addEventListener("input", () => {
    const linked = salesLeadCustomerOrderBooks(customerInput.value).some(order => norm(order.orderNo) === norm(input.value));
    if (!linked) {
      input.value = "";
      modal.querySelector('[data-sales-lead-field="orderBookId"]').value = "";
      input.dataset.autoLinked = "false";
      modal.querySelector('[data-sales-lead-field="orderAutoDisabled"]').value = "false";
      for (const key of ["projectName", "projectNo", "selectionNo"]) modal.querySelector(`[data-sales-lead-field="${key}"]`).value = "";
      fillSalesLeadOrderDetails(modal);
    }
    render();
  });
  fillSalesLeadOrderDetails(modal, true);
}

function setupSalesLeadPreparedByPicker(modal) {
  const input = modal.querySelector('[data-sales-lead-field="preparedBy"]');
  const options = modal.querySelector('[data-sales-lead-prepared-options]');
  if (!input || !options || input.readOnly) return;
  const users = salesQuotePersonUsers();
  const close = () => {
    options.hidden = true;
    input.setAttribute("aria-expanded", "false");
  };
  const render = () => {
    const matched = users.some(user => norm(user.name) === norm(input.value));
    input.classList.toggle("is-linked", matched);
    const query = matched ? "" : input.value.trim().toLocaleLowerCase();
    const matches = users.filter(user => user.name.toLocaleLowerCase().includes(query));
    options.innerHTML = matches.map(user => `<button type="button" role="option" data-sales-lead-prepared-option="${escapeHtml(user.name)}">${escapeHtml(user.name)}</button>`).join("");
    options.hidden = document.activeElement !== input || !matches.length;
    input.setAttribute("aria-expanded", String(!options.hidden));
  };
  input.addEventListener("focus", render);
  input.addEventListener("input", render);
  input.addEventListener("keydown", event => {
    if (event.key === "Escape") { close(); return; }
    if ((event.key === "Backspace" || event.key === "Delete") && input.classList.contains("is-linked")) {
      event.preventDefault();
      input.value = "";
      input.classList.remove("is-linked");
      render();
    }
  });
  input.addEventListener("blur", close);
  options.addEventListener("mousedown", event => event.preventDefault());
  options.addEventListener("click", event => {
    const option = event.target.closest('[data-sales-lead-prepared-option]');
    if (!option) return;
    input.value = option.dataset.salesLeadPreparedOption;
    input.classList.add("is-linked");
    close();
  });
}

function blankSalesLead() {
  return {
    id: "",
    salesPerson: currentUser?.name || "",
    sNo: String((salesData().leads || []).length + 1),
    customer: "",
    projectDescription: "",
    enquiryNo: nextSalesEnquiryNoDefault(),
    receivedDate: todaySalesDateInput(),
    productType: "",
    status: "New Enquiry",
    contactName: "",
    contactNumber: "",
    followUps: []
  };
}

function salesLeadFormSection(number, title, fields) {
  return `
    <section class="sales-lead-form-section${number === 6 ? " sales-lead-order-section" : ""}">
      <h3><span>${number}</span>${escapeHtml(title)}</h3>
      <div class="sales-lead-form-grid">${fields.join("")}</div>
    </section>
  `;
}

function salesLeadField(key, label, value = "", type = "text", options = {}) {
  const required = options.required ? `<b class="required-star">*</b>` : "";
  const attrs = `data-sales-lead-field="${escapeHtml(key)}"`;
  const labelHtml = `<span class="sales-lead-label-text">${escapeHtml(label)}${required}</span>`;
  if (type === "textarea") {
    return `<label class="${["projectDescription", "scope", "competitors"].includes(key) ? "span-two" : ""}">${labelHtml}<textarea ${attrs}>${escapeHtml(value || "")}</textarea></label>`;
  }
  if (type === "select") {
    const values = options.options || [];
    const selectedValue = key === "status" && norm(value) === "LOST" ? "Lost/Closed" : String(value || "");
    const needsSelection = key === "status" && !values.includes(selectedValue);
    return `<label>${labelHtml}<select ${attrs} ${options.required ? "required" : ""}>${needsSelection ? '<option value="" selected disabled>Select current status</option>' : ""}${values.map(option => `<option value="${escapeHtml(option)}" ${selectedValue === option ? "selected" : ""}>${escapeHtml(option || "Select")}</option>`).join("")}</select></label>`;
  }
  if (type === "customerPicker") {
    return `<div class="sales-lead-customer-field"><label for="salesLeadCustomer">${labelHtml}</label><div class="sales-lead-customer-control"><input id="salesLeadCustomer" ${attrs} value="${escapeHtml(value || "")}" placeholder="Search or select customer" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="salesLeadCustomerOptions" aria-expanded="false"><button type="button" data-sales-lead-customer-toggle aria-label="Show customers" tabindex="-1"><img src="/assets/maintenance-icons/chevron-down.svg" alt=""></button></div><div id="salesLeadCustomerOptions" class="sales-lead-customer-options" data-sales-lead-customer-options role="listbox" hidden></div></div>`;
  }
  if (type === "quotePicker") {
    return `<div class="sales-lead-customer-field sales-lead-quote-field"><label for="salesLeadQuoteNo">${labelHtml}</label><div class="sales-lead-customer-control"><input id="salesLeadQuoteNo" ${attrs} value="${escapeHtml(value || "")}" placeholder="Search or select quotation" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="salesLeadQuoteOptions" aria-expanded="false"><button type="button" data-sales-lead-quote-toggle aria-label="Show quotations" tabindex="-1"><img src="/assets/maintenance-icons/chevron-down.svg" alt=""></button></div><div id="salesLeadQuoteOptions" class="sales-lead-customer-options" data-sales-lead-quote-options role="listbox" hidden></div></div>`;
  }
  if (type === "orderBookPicker") {
    return `<div class="sales-lead-customer-field sales-lead-order-field"><label for="salesLeadOrderBookNo">${labelHtml}</label><div class="sales-lead-customer-control"><input id="salesLeadOrderBookNo" ${attrs} value="${escapeHtml(value || "")}" placeholder="Search customer order books" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="salesLeadOrderBookOptions" aria-expanded="false"><button type="button" data-sales-lead-order-toggle aria-label="Show order books" tabindex="-1"><img src="/assets/maintenance-icons/chevron-down.svg" alt=""></button></div><div id="salesLeadOrderBookOptions" class="sales-lead-customer-options" data-sales-lead-order-options role="listbox" hidden></div></div>`;
  }
  if (type === "preparedByPicker") {
    const linked = salesQuotePersonUsers().some(user => norm(user.name) === norm(value));
    return `<div class="sales-lead-customer-field sales-lead-prepared-field"><label for="salesLeadPreparedBy">${labelHtml}</label><div class="sales-lead-customer-control"><input id="salesLeadPreparedBy" ${attrs} class="${linked ? "is-linked" : ""}" value="${escapeHtml(value || "")}" placeholder="Select or type a login name" ${isStaffUser() ? "readonly" : 'autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="salesLeadPreparedOptions" aria-expanded="false"'}></div>${isStaffUser() ? "" : '<div id="salesLeadPreparedOptions" class="sales-lead-customer-options" data-sales-lead-prepared-options role="listbox" hidden></div>'}</div>`;
  }
  if (type === "list") {
    const listId = `lead-list-${key}-${Math.random().toString(36).slice(2)}`;
    const values = uniqueValues(options.list || []);
    return `<label>${labelHtml}<input ${attrs} list="${listId}" value="${escapeHtml(value || "")}"><datalist id="${listId}">${values.map(option => `<option value="${escapeHtml(option)}"></option>`).join("")}</datalist></label>`;
  }
  if (type === "dateText") {
    return `<label>${labelHtml}<input type="date" ${attrs} value="${nativeDateValue(value)}"></label>`;
  }
  if (type === "money") {
    return `<label>${labelHtml}<input ${attrs} inputmode="decimal" placeholder="AED" value="${escapeHtml(value ? String(value) : "")}"></label>`;
  }
  return `<label>${labelHtml}<input ${attrs} value="${escapeHtml(value || "")}"></label>`;
}

function collectSalesLeadPayload(modal, base = {}) {
  const payload = { ...base, id: base.id || "" };
  modal.querySelectorAll("[data-sales-lead-field]").forEach(field => {
    const key = field.dataset.salesLeadField;
    const value = field.value.trim();
    if (["receivedDate", "quotedDate", "nextFollowUpDate"].includes(key)) payload[key] = formatSalesDateInput(value);
    else if (["estimatedValue", "daikinPurchaseValue"].includes(key)) payload[key] = salesNumber(value);
    else payload[key] = value;
  });
  payload.orderAutoDisabled = payload.orderAutoDisabled === "true";
  payload.requirement = payload.projectDescription || payload.requirement || "";
  payload.projectType = payload.scope || payload.productType || "";
  payload.phone = payload.contactNumber || payload.phone || "";
  payload.followUp = payload.nextFollowUpDate || payload.followUp || "";
  payload.updatedBy = currentUser?.name || payload.salesPerson || "";
  payload.lastUpdated = todaySalesDateInput();
  payload.followUps = Array.isArray(base.followUps) ? base.followUps : [];
  if (payload.followUpNote || payload.nextFollowUpDate) {
    const duplicate = payload.followUps.some(item => norm(item.date) === norm(payload.nextFollowUpDate) && norm(item.note) === norm(payload.followUpNote));
    if (!duplicate) {
      payload.followUps = [{
        date: payload.nextFollowUpDate || todaySalesDateInput(),
        type: payload.followUpType || "Call",
        note: payload.followUpNote || "Follow-up planned",
        updatedBy: payload.updatedBy
      }, ...payload.followUps];
    }
  }
  return payload;
}

function todaySalesDateInput() {
  const now = new Date();
  return `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;
}

function openSalesLeadFollowUp(leadId) {
  const raw = (salesData().leads || []).find(item => item.id === leadId);
  if (!raw) return;
  const lead = normalizeSalesLead(raw);
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="modal sales-modal">
      <div class="inventory-topbar">
        <div><h2>Add Follow-up</h2><p class="inventory-muted">${escapeHtml(lead.enquiryNo)} - ${escapeHtml(lead.customer)}</p></div>
        <button class="mini-button" data-close-sales-modal>Close</button>
      </div>
      <div class="form-grid sales-modal-grid">
        <label>Date<input type="date" data-follow-field="date" value="${nativeDateValue(todaySalesDateInput())}"></label>
        <label>Type<select data-follow-field="type">${salesFollowUpTypes().map(type => `<option>${escapeHtml(type)}</option>`).join("")}</select></label>
        <label class="span-two">Note<textarea data-follow-field="note"></textarea></label>
        <label>Updated By<input data-follow-field="updatedBy" value="${escapeHtml(currentUser?.name || lead.salesPerson || "")}"></label>
      </div>
      <div class="inventory-actions">
        <button class="ghost-button" data-close-sales-modal>Cancel</button>
        <button class="primary-button" id="saveLeadFollowBtn">Save</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelectorAll("[data-close-sales-modal]").forEach(button => button.addEventListener("click", () => modal.remove()));
  modal.querySelector("#saveLeadFollowBtn").addEventListener("click", async () => {
    const followUp = {};
    modal.querySelectorAll("[data-follow-field]").forEach(field => {
      followUp[field.dataset.followField] = field.dataset.followField === "date" ? formatSalesDateInput(field.value) : field.value.trim();
    });
    if (!followUp.note) return alert("Follow-up note is required.");
    const payload = {
      ...raw,
      followUps: [followUp, ...(Array.isArray(raw.followUps) ? raw.followUps : [])],
      nextFollowUpDate: followUp.date,
      followUpType: followUp.type,
      followUpNote: followUp.note,
      status: raw.status || "Follow-up",
      lastUpdated: todaySalesDateInput(),
      updatedBy: followUp.updatedBy
    };
    salesCrmState = await api("/api/sales-crm/leads", { method: "POST", body: JSON.stringify(payload) });
    salesLeadDetailId = leadId;
    modal.remove();
    renderSalesDesk();
    toast("Follow-up added");
  });
}

function openSalesForm(collection, itemId = "") {
  if (collection === "leads") return openSalesLeadDrawer(itemId);
  if (collection === "projects") return openSalesProjectDrawer(itemId);
  const existing = itemId ? structuredClone((salesData()[collection] || []).find(item => item.id === itemId)) : null;
  const config = salesFormConfig(collection);
  const item = existing || config.blank();
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="modal sales-modal">
      <div class="inventory-topbar">
        <div>
          <h2>${existing ? "Edit" : "Add"} ${escapeHtml(config.title)}</h2>
          <p class="inventory-muted">Sales Desk CRM record.</p>
        </div>
        <button class="mini-button" data-close-sales-modal>Close</button>
      </div>
      <div class="form-grid sales-modal-grid">
        ${config.fields.map(field => salesFormField(field, item[field.key])).join("")}
      </div>
      <div class="inventory-actions">
        <button class="ghost-button" data-close-sales-modal>Cancel</button>
        <button class="primary-button" id="saveSalesFormBtn">Save</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelectorAll("[data-close-sales-modal]").forEach(button => button.addEventListener("click", () => modal.remove()));
  modal.querySelector("#saveSalesFormBtn").addEventListener("click", async () => {
    const button = modal.querySelector("#saveSalesFormBtn");
    if (button.disabled) return;
    const payload = { ...item };
    config.fields.forEach(field => {
      const el = modal.querySelector(`[data-sales-form-field="${field.key}"]`);
      const value = el ? el.value.trim() : "";
      payload[field.key] = field.type === "dateText" ? formatSalesDateInput(value) : field.type === "money" ? sanitizeSalesMoneyInput(value) : value;
    });
    if (!config.required(payload)) return alert(config.requiredMessage);
    button.disabled = true;
    button.textContent = "Saving...";
    try {
      salesCrmState = await api(`/api/sales-crm/${collection}`, { method: "POST", body: JSON.stringify(payload) });
      modal.remove();
      renderSalesDesk();
      toast(`${config.title} saved`);
    } catch (error) {
      toast(error.message || `${config.title} could not be saved. Please retry.`);
    } finally {
      if (button.isConnected) { button.disabled = false; button.textContent = "Save"; }
    }
  });
}

function salesFormField(field, value = "") {
  const common = `data-sales-form-field="${field.key}"`;
  if (field.type === "customerSelect") {
    const customers = salesData().customers || [];
    const names = [...new Set(customers.map(customer => customer.name).filter(Boolean))];
    if (value && !names.includes(value)) names.unshift(value);
    const listId = `salesCustomerList-${field.key}`;
    return `<label>${escapeHtml(field.label)}<input ${common} list="${listId}" placeholder="Type to search customer..." value="${escapeHtml(value || "")}"><datalist id="${listId}">${names.map(name => `<option value="${escapeHtml(name)}"></option>`).join("")}</datalist></label>`;
  }
  if (field.type === "select") {
    return `<label>${escapeHtml(field.label)}<select ${common}>${field.options.map(option => `<option ${String(value) === option ? "selected" : ""}>${escapeHtml(option)}</option>`).join("")}</select></label>`;
  }
  if (field.type === "textarea") {
    return `<label class="span-two">${escapeHtml(field.label)}<textarea ${common}>${escapeHtml(value || "")}</textarea></label>`;
  }
  if (field.type === "dateText") {
    return `<label>${escapeHtml(field.label)}<input type="date" ${common} value="${nativeDateValue(value)}"></label>`;
  }
  if (field.type === "money") {
    return `<label>${escapeHtml(field.label)}<input ${common} type="number" min="0" step="0.01" inputmode="decimal" placeholder="AED" value="${escapeHtml(sanitizeSalesMoneyInput(value || ""))}"></label>`;
  }
  return `<label>${escapeHtml(field.label)}<input ${common} value="${escapeHtml(value || "")}"></label>`;
}

function salesFormConfig(collection) {
  const configs = {
    leads: {
      title: "Enquiry",
      requiredMessage: "Customer name is required.",
      required: item => !!item.customer,
      blank: () => ({ enquiryNo: nextSalesEnquiryNoDefault(), customer: "", phone: "", requirement: "", projectType: "Villa Project", location: "", source: "WhatsApp", status: "New Lead", followUp: "", priority: "Planned" }),
      fields: [
        { key: "enquiryNo", label: "Enquiry No." },
        { key: "customer", label: "Customer / Contact" },
        { key: "phone", label: "Phone" },
        { key: "requirement", label: "Requirement" },
        { key: "projectType", label: "Project Type", type: "select", options: ["Villa Project", "Commercial", "Apartment", "Maintenance"] },
        { key: "location", label: "Location" },
        { key: "source", label: "Source", type: "select", options: ["WhatsApp", "Website", "Referral", "Phone", "Email"] },
        { key: "status", label: "Status", type: "select", options: ["New Lead", "Contacted", "Site Visit", "Quotation Needed", "Won", "Lost"] },
        { key: "followUp", label: "Follow-up Date", type: "dateText" },
        { key: "priority", label: "Priority", type: "select", options: ["Overdue", "Today", "Planned"] }
      ]
    },
    customers: {
      title: "Customer",
      requiredMessage: "Customer name is required.",
      required: item => !!item.name,
      blank: () => ({ name: "", type: "Commercial", contact: "", role: "", salesPerson: currentUser?.name || "", phone: "", email: "", address: "", detail: "", trn: "" }),
      fields: [
        { key: "name", label: "Customer / Company Name" },
        { key: "type", label: "Type", type: "select", options: ["Commercial", "Residential", "Maintenance", "Private"] },
        { key: "contact", label: "Contact Person" },
        { key: "salesPerson", label: "Sales Person" },
        { key: "phone", label: "Phone" },
        { key: "email", label: "Email" },
        { key: "detail", label: "Address Details" },
        { key: "trn", label: "TRN Number" }
      ]
    },
    projects: {
      title: "Project",
      requiredMessage: "Project name is required.",
      required: item => !!item.name,
      blank: () => ({ name: "", customer: "", location: "", type: "Commercial", requirement: "", engineer: "", status: "Site Visit Done", date: "", value: "" }),
      fields: [
        { key: "name", label: "Project Name" },
        { key: "customer", label: "Customer", type: "customerSelect" },
        { key: "location", label: "Location" },
        { key: "type", label: "Type", type: "select", options: ["Residential", "Commercial", "Industrial"] },
        { key: "requirement", label: "Product Type", type: "select", options: ["", ...salesProductTypes()] },
        { key: "engineer", label: "Assigned Engineer" },
        { key: "status", label: "Status", type: "select", options: ["Site Visit Done", "Quotation Sent", "Negotiation", "Ongoing", "Completed"] },
        { key: "date", label: "Date", type: "dateText" },
        { key: "value", label: "Value", type: "money" }
      ]
    },
    followUps: {
      title: "Follow-up",
      requiredMessage: "Customer name is required.",
      required: item => !!item.customer,
      blank: () => ({ customer: "", phone: "", project: "", quotation: "", date: "", due: "", status: "Quotation Sent" }),
      fields: [
        { key: "customer", label: "Customer" },
        { key: "phone", label: "Phone" },
        { key: "project", label: "Project" },
        { key: "quotation", label: "Quotation No." },
        { key: "date", label: "Date", type: "dateText" },
        { key: "due", label: "Due / Reminder" },
        { key: "status", label: "Status", type: "select", options: ["Quotation Sent", "Awaiting Response", "Negotiation", "Confirmed"] }
      ]
    }
  };
  return configs[collection];
}

function openSalesQuotationViewModal(quoteId) {
  const quote = findSalesQuotation(quoteId);
  if (!quote) return toast("Quotation not found");
  document.querySelectorAll(".row-menu-list").forEach(list => list.classList.add("hidden"));
  document.querySelector("#salesDeskRoot .quote-view-backdrop")?.remove();
  const detail = (label, value) => `<div><dt>${label}</dt><dd>${escapeHtml(value || "-")}</dd></div>`;
  const items = Array.isArray(quote.items) ? quote.items : [];
  const subtotalFromItems = items.reduce((sum, item) => sum + Number(item.qty || 0) * Number(item.unitPrice || 0), 0);
  const manualSubtotal = String(quote.manualSubtotal || "").replace(/,/g, "").trim();
  const subtotal = manualSubtotal ? Number(manualSubtotal) || 0 : subtotalFromItems;
  const discount = Number(quote.discount || 0);
  const afterDiscount = Math.max(0, subtotal - discount);
  const vat = afterDiscount * 0.05;
  const rows = items.map((item, index) => `<tr><td>${index + 1}</td><td>${escapeHtml(item.description || "-")}</td><td>${escapeHtml(item.qty ?? 0)}</td><td>${escapeHtml(item.unit || "Nos")}</td><td>${salesMoney(item.unitPrice)}</td><td>${salesMoney(Number(item.qty || 0) * Number(item.unitPrice || 0))}</td></tr>`).join("");
  const modal = document.createElement("div");
  modal.className = "pm-modal-backdrop pm-lpo-backdrop quote-view-backdrop";
  modal.innerHTML = `<section class="pm-modal pm-lpo-modal quote-view-modal" role="dialog" aria-modal="true" aria-labelledby="quoteViewModalTitle">
    <div class="pm-modal-head"><div><h2 id="quoteViewModalTitle">${escapeHtml(quote.no || quote.quotationNo || "Quotation")}</h2><p>${escapeHtml(formatInventoryDate(quote.date || quote.quotationDate) || "-")} · ${escapeHtml(quote.customer || "-")}</p></div><div class="pm-lpo-modal-head-actions">${salesBadge(quote.status || "Draft")}<button type="button" class="pm-close" data-quote-view-close aria-label="Close quotation details">×</button></div></div>
    <div class="pm-lpo-modal-body"><dl class="pm-lpo-details">${detail("Customer", quote.customer)}${detail("Project", quote.project)}${detail("Sales Person", quote.salesperson || quote.salesPerson || quote.preparedBy)}${detail("Enquiry No.", quote.enquiryNo || quote.warranty)}${detail("Validity", quote.validity)}${detail("Payment Terms", quote.paymentTerms)}${detail("Availability", quote.deliveryTime)}${detail("Subject", quote.subject || "Supply of Daikin AC Units")}${quote.revision ? detail("Revision", quotationRevisionLabel(quote)) : ""}</dl>
      <section class="pm-lpo-section"><h3>Items</h3><div class="pm-table-wrap"><table class="pm-table pm-lpo-items quote-view-items"><thead><tr><th>#</th><th>Description</th><th>Qty</th><th>Unit</th><th>Unit Price</th><th>Amount</th></tr></thead><tbody>${rows || `<tr><td colspan="6" class="pm-table-empty">No items.</td></tr>`}</tbody></table></div></section>
      <div class="pm-lpo-bottom"><div class="pm-lpo-extras">${quote.notes ? `<section class="pm-lpo-section"><h3>Notes</h3><p>${escapeHtml(quote.notes)}</p></section>` : ""}${quote.terms ? `<section class="pm-lpo-section"><h3>Terms &amp; Conditions</h3><p>${escapeHtml(quote.terms)}</p></section>` : ""}</div><dl class="pm-lpo-totals">${detail("Subtotal", salesMoney(subtotal))}${discount ? detail("Discount", salesMoney(discount)) : ""}${detail("VAT 5%", salesMoney(vat))}<div class="pm-lpo-grand"><dt>Grand Total</dt><dd>${salesMoney(afterDiscount + vat)}</dd></div></dl></div>
    </div><div class="pm-modal-actions"><button type="button" class="pm-secondary" data-quote-view-close>Close</button></div>
  </section>`;
  const close = () => {
    modal.remove();
    document.removeEventListener("keydown", onKeyDown);
  };
  const onKeyDown = event => { if (event.key === "Escape") close(); };
  modal.addEventListener("click", event => {
    if (event.target === modal || event.target.closest("[data-quote-view-close]")) close();
  });
  document.addEventListener("keydown", onKeyDown);
  document.querySelector("#salesDeskRoot").append(modal);
  modal.querySelector("[data-quote-view-close]")?.focus();
}

async function downloadSalesQuotationPdf(quoteId, variant = "bulk") {
  const quote = findSalesQuotation(quoteId);
  if (!quote) return;
  const response = await fetch("/api/sales-crm/quotations/pdf", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ quoteId: quote.id, variant })
  });
  if (!response.ok) return toast("Could not create quotation PDF");
  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") || "";
  const match = disposition.match(/filename="([^"]+)"/);
  downloadBlob(blob, match ? match[1] : `${safeFile(quote.no || "quotation")}.pdf`);
}

function nextQuotationRevisionNo(quote) {
  const quotations = salesData().quotations || [];
  const baseNo = quotationBaseNo(quote.baseQuotationNo || quote.no || quote.quotationNo || "");
  return quotations.reduce((max, item) => {
    const itemBaseNo = quotationBaseNo(item.baseQuotationNo || item.no || item.quotationNo || "");
    return itemBaseNo === baseNo ? Math.max(max, quotationRevisionNo(item)) : max;
  }, 0) + 1;
}

async function createSalesQuotationRevision(quoteId) {
  const currentQuote = findSalesQuotation(quoteId);
  if (!currentQuote) return;
  await loadSalesCrm({ force: true }).catch(error => console.warn(error));
  const quote = findSalesQuotation(quoteId) || currentQuote;
  if (!quote) return;
  const baseNo = quotationBaseNo(quote.baseQuotationNo || quote.no || quote.quotationNo || "");
  const revisionNo = nextQuotationRevisionNo(quote);
  const revisionQuoteNo = `${baseNo}-R${revisionNo}`;
  salesQuotationRevisionNoLock = revisionQuoteNo;
  salesQuotationDraft = {
    ...structuredClone(quote),
    id: "",
    no: revisionQuoteNo,
    quotationNo: revisionQuoteNo,
    baseQuotationNo: baseNo,
    revisionNo,
    revision: `Revision R${revisionNo}`,
    status: "Draft",
    sourceCostingSheetId: "",
    quotationDate: new Date().toLocaleDateString("en-GB").replace(/\//g, "-"),
    date: new Date().toLocaleDateString("en-GB").replace(/\//g, "-")
  };
  salesQuotationMode = "create";
  showSalesDesk("quotation");
  toast(`Revision ${revisionQuoteNo} ready to edit`);
}

function copySalesQuotation(quoteId) {
  return createSalesQuotationRevision(quoteId);
}

function salesQuotationOrderTotals(quote = {}) {
  const itemSubtotal = (quote.items || []).reduce((sum, item) => {
    const amount = salesNumber(item.amount);
    if (amount) return sum + amount;
    return sum + salesNumber(item.qty) * salesNumber(item.unitPrice);
  }, 0);
  const subtotal = salesNumber(quote.manualSubtotal || quote.subtotal || quote.totalBeforeVat) || itemSubtotal;
  const discount = salesNumber(quote.discount);
  let valueWithoutVat = Math.max(0, subtotal - discount);
  let vatAmount = salesNumber(quote.vatAmount || quote.vatTotal || quote.vat);
  let orderValue = salesNumber(quote.amount || quote.grandTotal || quote.netAmount || quote.total);
  if (!vatAmount && valueWithoutVat) vatAmount = valueWithoutVat * 0.05;
  if (!orderValue && valueWithoutVat) orderValue = valueWithoutVat + vatAmount;
  if (!valueWithoutVat && orderValue) {
    valueWithoutVat = orderValue / 1.05;
    vatAmount = orderValue - valueWithoutVat;
  }
  const roundMoney = value => Math.round(salesNumber(value) * 100) / 100;
  return {
    valueWithoutVat: roundMoney(valueWithoutVat),
    vatAmount: roundMoney(vatAmount),
    orderValue: roundMoney(orderValue)
  };
}

async function createOrderBookFromQuotation(quoteId) {
  try { await loadSalesCrm({ force:true }); }
  catch { return toast("Could not verify the approved quotation. Please try again."); }
  const selectedQuote = findSalesQuotation(quoteId);
  if (!selectedQuote) return toast("Quotation not found");
  const group=quotationGroups.group(salesData().quotations||[]).find(entry=>entry.versions.includes(selectedQuote));
  const quote=group?.approved;
  if (!quote) return toast("Approve a quotation version before creating an Order Book.");
  const customerName = String(quote.customer || quote.customerName || "").trim();
  const savedCustomer = findSalesCustomerByName(customerName);
  const totals = salesQuotationOrderTotals(quote);
  const orderId = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `order-${Date.now()}`;
  const order = {
    ...blankOrderBookOrder(),
    id: orderId,
    customer: savedCustomer?.name || customerName,
    jobDescription: quote.project || quote.projectName || quote.subject || "",
    location: quote.location || quote.projectLocation || savedCustomer?.defaultDeliveryLocation || savedCustomer?.address || "",
    contactPerson: quote.contactPerson || savedCustomer?.contactPerson || "",
    contactNumber: quote.phone || quote.tel || savedCustomer?.phone || "",
    salesPerson: quote.salesperson || quote.salesPerson || currentUser?.name || "",
    division: "Project/Inst",
    brand: "Daikin",
    valueWithoutVat: totals.valueWithoutVat,
    vatAmount: totals.vatAmount,
    orderValue: totals.orderValue,
    paymentReceived: 0,
    status: orderBookStatusFromPayment(totals.orderValue, 0),
    deliveryStatus: "Pending Delivery",
    remarks: "",
    quotationNo: quote.no || quote.quotationNo || "",
    timeline: [{
      date: todaySalesDateInput(),
      title: "Order Book Created",
      note: quote.no ? `Created from quotation ${quote.no}` : "Created from quotation."
    }]
  };
  try {
    salesCrmState = await api("/api/sales-crm/orderBook", { method: "POST", body: JSON.stringify({ ...order, createNew: true }) });
    const savedOrder = (salesData().orderBook || []).find(item => item.id === orderId) || (salesData().orderBook || []).find(item => item.orderNo === order.orderNo);
    salesOrderBookDetailId = savedOrder?.id || orderId;
    salesOrderBookTab = "all";
    toast("Order Book created from quotation");
    return showSalesDesk("orderBook");
  } catch (error) {
    console.error(error);
    return toast("Could not create Order Book");
  }
}

function splitQuotationModelDescription(item = {}) {
  const rawModel = String(item.model || item.modelNo || item.item || item.productCode || "").trim();
  const rawDescription = String(item.description || item.itemDescription || item.desc || item.name || "").trim();
  const combined = rawModel || rawDescription;
  const model = salesProjectModelNo(rawModel || combined);
  let description = rawDescription;
  if (description && model && norm(description).startsWith(norm(model))) {
    description = description.replace(new RegExp(`^\\s*${escapeRegExp(model)}\\s*-?\\s*`, "i"), "").trim();
  }
  if (!description && rawModel && rawDescription && norm(rawDescription) !== norm(rawModel)) {
    description = rawDescription;
  }
  return { model, description };
}

function quotationProjectNameForProject(quote = {}, quoteNo = "") {
  const candidates = [
    quote.project,
    quote.projectName,
    quote.jobDescription,
    quote.projectDescription,
    quote.enquiryProject
  ];
  const selected = candidates
    .map(value => String(value || "").trim())
    .find(value => value && norm(value) !== norm(quoteNo));
  return selected || "Quotation Project";
}

function quotationScopeForProject(quote = {}) {
  return String(quote.scope || quote.workDescription || quote.scopeOfWork || quote.projectScope || "").trim();
}

function salesProjectBoqFromQuotation(quote = {}) {
  const rows = Array.isArray(quote.items) ? quote.items : Array.isArray(quote.boq) ? quote.boq : Array.isArray(quote.boqRows) ? quote.boqRows : [];
  return rows.flatMap((item, index) => {
    const { model, description } = splitQuotationModelDescription(item);
    const qty = salesNumber(item.qty ?? item.quantity ?? item.Qty ?? item.qtyRequired);
    const deliveredQty = salesNumber(item.deliveredQty);
    const combinedModelText = String(item.model || item.modelNo || item.item || item.productCode || item.description || "").trim();
    const modelParts = combinedModelText.split(/\s+-\s+/).slice(0, 2).map(part => part.trim());
    const isModelCode = value => /^[a-z0-9][a-z0-9._/()]*$/i.test(value) && /\d/.test(value);
    const models = modelParts.length === 2 && modelParts.every(isModelCode)
      ? [...new Set(modelParts.map(salesProjectModelNo))]
      : [model];
    return models.map((boqModel, modelIndex) => ({
      id: `project-boq-${Date.now()}-${index}-${modelIndex}`,
      model: boqModel,
      description,
      qty,
      deliveredQty,
      pendingQty: qty - deliveredQty,
      stock: boqModel ? salesProjectStockQty(boqModel) : ""
    }));
  }).filter(row => row.model || row.description || row.qty || row.deliveredQty);
}

async function createProjectFromQuotation(quoteId) {
  const quote = findSalesQuotation(quoteId);
  if (!quote) return toast("Quotation not found");
  const quoteNo = String(quote.no || quote.quotationNo || quote.quoteNo || "").trim();
  const existing = (salesData().projects || []).find(project => {
    return project.id === quote.salesProjectId || project.sourceQuotationId === quote.id || (quoteNo && norm(project.quotationNo || project.quoteNo || "") === norm(quoteNo));
  });
  if (existing) {
    salesProjectDetailId = existing.id;
    toast("Project already exists for this quotation");
    return showSalesDesk("projects");
  }

  const customerName = String(quote.customer || quote.customerName || "").trim();
  const savedCustomer = findSalesCustomerByName(customerName);
  const projectNo = nextSalesProjectNo();
  const today = todaySalesDateInput();
  const boq = salesProjectBoqFromQuotation(quote);
  const projectName = quotationProjectNameForProject(quote, quoteNo);
  const project = {
    ...salesProjectBlank(),
    id: salesProjectNewId(),
    projectNo,
    projectId: projectNo,
    sourceQuotationId: quote.id,
    quotationNo: quoteNo,
    quoteNo,
    name: projectName,
    customer: savedCustomer?.name || customerName,
    location: quote.location || quote.projectLocation || savedCustomer?.defaultDeliveryLocation || savedCustomer?.address || "",
    category: quote.category || "Commercial",
    type: quote.category || "Commercial",
    productType: quote.productType || quote.type || "Other",
    engineer: quote.salesperson || quote.salesPerson || quote.preparedBy || currentUser?.name || "Admin User",
    status: "Ongoing",
    date: today,
    createdDate: today,
    scope: quotationScopeForProject(quote),
    boq,
    items: boq,
    value: salesNumber(quote.amount || quote.grandTotal || quote.netAmount || quote.total || quote.manualSubtotal || ""),
    deliveryHistory: []
  };
  try {
    salesCrmState = await api("/api/sales-crm/projects", { method: "POST", body: JSON.stringify(project) });
    const savedProject = (salesData().projects || []).find(item => item.id === project.id) || (salesData().projects || []).find(item => salesProjectNo(item) === projectNo);
    salesProjectDetailId = savedProject?.id || project.id;
    salesProjectFilter = "";
    toast("Project created from quotation");
    return showSalesDesk("projects");
  } catch (error) {
    console.error(error);
    return toast("Could not create project");
  }
}

function salesQuotationDocumentHtml(quote) {
  const itemSubtotal = (quote.items || []).reduce((sum, item) => sum + Number(item.qty || 0) * Number(item.unitPrice || 0), 0);
  const manualSubtotal = String(quote.manualSubtotal || "").trim();
  const subtotal = manualSubtotal ? Number(manualSubtotal.replace(/,/g, "")) || 0 : itemSubtotal;
  const discount = Number(quote.discount || 0);
  const taxable = Math.max(0, subtotal - discount);
  const vat = taxable * 0.05;
  return `<!doctype html><html><head><title>${escapeHtml(quote.no || "Quotation")}</title><style>
    body{font-family:Arial,sans-serif;color:#0b1c30;padding:36px} h1{color:#1b365d} table{width:100%;border-collapse:collapse;margin-top:18px} th,td{border:1px solid #cbd5e1;padding:9px;text-align:left} th{background:#1b365d;color:white}.summary{margin-left:auto;width:320px}.right{text-align:right}.muted{color:#64748b;white-space:pre-wrap}
  </style></head><body>
    <h1>Quotation</h1><p><strong>${escapeHtml(quote.no || "")}</strong> | ${escapeHtml(quote.date || "")}</p>
    <p><strong>Customer:</strong> ${escapeHtml(quote.customer || "")}<br><strong>Project:</strong> ${escapeHtml(quote.project || "")}<br><strong>Validity:</strong> ${escapeHtml(quote.validity || "")}</p>
    <table><thead><tr><th>#</th><th>Description</th><th>Qty</th><th>Unit</th><th>Unit Price</th><th>Total</th></tr></thead><tbody>
      ${(quote.items || []).map((item, index) => `<tr><td>${index + 1}</td><td>${escapeHtml(item.description || "")}</td><td>${item.qty || 0}</td><td>${escapeHtml(item.unit || "")}</td><td>${salesMoney(item.unitPrice || 0)}</td><td>${salesMoney(Number(item.qty || 0) * Number(item.unitPrice || 0))}</td></tr>`).join("")}
    </tbody></table>
    <table class="summary"><tr><td>Subtotal</td><td class="right">${salesMoney(subtotal)}</td></tr><tr><td>Discount</td><td class="right">${salesMoney(discount)}</td></tr><tr><td>VAT 5%</td><td class="right">${salesMoney(vat)}</td></tr><tr><th>Total</th><th class="right">${salesMoney(taxable + vat)}</th></tr></table>
    <p class="muted">${escapeHtml(quote.notes || "")}</p>
    ${quote.terms ? `<h3>Terms &amp; Conditions</h3><p class="muted">${escapeHtml(quote.terms)}</p>` : ""}
  </body></html>`;
}

function exportSalesCsv(collection) {
  const rows = salesData()[collection] || [];
  if (!rows.length) return toast("No records to export");
  const columns = Object.keys(rows[0]).filter(key => !["items", "invoices", "payments", "timeline", "po"].includes(key));
  if (collection === "customers" && !columns.includes("salesPerson")) columns.push("salesPerson");
  const csv = [
    columns.join(","),
    ...rows.map(row => columns.map(column => csvCell(row[column])).join(","))
  ].join("\n");
  downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), `sales-${collection}.csv`);
}

function csvCell(value) {
  const text = String(value ?? "").replace(/"/g, '""');
  return /[",\n]/.test(text) ? `"${text}"` : text;
}

async function loadPurchaseProjectNames() {
  try {
    purchaseProjectNames = await api("/api/purchase-orders/project-names");
  } catch (error) {
    console.warn("Could not load project names for purchase orders", error);
    purchaseProjectNames = null;
  }
}

async function loadPurchaseOrders(options = {}) {
  const force = !!options.force;
  if (!force && purchaseState && Date.now() - purchaseLoadedAt < viewDataRefreshMs) return purchaseState;
  if (purchaseLoadPromise) return purchaseLoadPromise;
  purchaseLoadPromise = api("/api/purchase-orders")
    .then(state => {
      if (options.canApply && !options.canApply()) return purchaseState;
      purchaseState = state;
      purchaseLoadedAt = Date.now();
      return state;
    })
    .finally(() => {
      purchaseLoadPromise = null;
    });
  return purchaseLoadPromise;
}

function refreshPurchaseOrdersInBackground(force = false) {
  if (!purchaseState || !force && Date.now() - purchaseLoadedAt < viewDataRefreshMs ||
    !window.appLiveRefreshIdle?.() ||
    document.querySelector("#purchaseOrdersRoot .modal-backdrop") ||
    document.activeElement?.closest?.("#purchaseOrdersRoot input, #purchaseOrdersRoot textarea, #purchaseOrdersRoot select")) return;
  const previous = purchaseState;
  loadPurchaseOrders({ force: true, canApply: () => window.appLiveRefreshIdle?.() })
    .then(() => {
      if (activeView === "purchaseOrders" && window.appLiveRefreshIdle?.() && !document.activeElement?.closest?.("#purchaseOrdersRoot input, #purchaseOrdersRoot textarea, #purchaseOrdersRoot select") &&
        JSON.stringify(previous) !== JSON.stringify(purchaseState)) window.appRenderLiveUpdate($("#purchaseOrdersRoot"), renderPurchaseOrders);
    })
    .catch(error => console.warn(error));
}

async function loadAreaCalculations(options = {}) {
  const force = !!options.force;
  if (!force && areaCalculationState && Date.now() - areaCalculationLoadedAt < viewDataRefreshMs) return areaCalculationState;
  if (areaCalculationLoadPromise) return areaCalculationLoadPromise;
  areaCalculationLoadPromise = api("/api/area-calculations")
    .then(state => {
      areaCalculationState = state;
      areaCalculationLoadedAt = Date.now();
      resumeAreaScanPollingFromState();
      return state;
    })
    .finally(() => {
      areaCalculationLoadPromise = null;
    });
  return areaCalculationLoadPromise;
}

function resumeAreaScanPollingFromState() {
  const jobs = runningAreaScanJobs();
  areaCalculationUploadLoading = jobs.length > 0;
  areaCalculationScanJobId = jobs[0]?.id || "";
  for (const job of jobs) startAreaScanPolling(job.id);
}

function refreshAreaCalculationsInBackground() {
  if (!areaCalculationState || Date.now() - areaCalculationLoadedAt < viewDataRefreshMs) return;
  loadAreaCalculations({ force: true })
    .then(() => {
      if (activeView === "areaCalculation") renderAreaCalculation();
    })
    .catch(error => console.warn(error));
}

function setCanvasActionsVisible(visible) {
  document.querySelector(".top-actions")?.classList.toggle("hidden", !visible);
}

function renderViewActions() {
  if(activeView !== "administration") { $("#administrationView")?.classList.add("hidden"); window.administration?.dismiss?.(); }
  if(activeView !== "administration" && location.pathname.startsWith("/administration")) history.replaceState({}, "", "/");
  $("#administrationBtn")?.classList.toggle("active", activeView === "administration");
  document.querySelector(".app-shell")?.classList.toggle("administration-mode", activeView === "administration");
  if (activeView !== 'cheques') $('#chequeManagementView')?.classList.add('hidden');
  $('#chequeManagementBtn')?.classList.toggle('active', activeView === 'cheques');
  const actions = $("#viewActions");
  if (!actions) return;
  document.querySelector(".topbar")?.classList.toggle("purchase-shell", activeView === "purchaseOrders");
  document.querySelector(".topbar")?.classList.toggle("purchase-form-shell", activeView === "purchaseOrders" && purchaseScreen === "form");
  const salesTopbar = salesDeskTopbarConfig();
  const inventoryTopbar = inventoryTopbarConfig();
  document.querySelector(".topbar")?.classList.toggle("quotation-shell", !!salesTopbar || !!inventoryTopbar || activeView === "areaCalculation");
  document.querySelector(".topbar")?.classList.toggle("inventory-shell", !!inventoryTopbar);
  document.querySelector(".topbar")?.classList.toggle("inventory-customer-shell", activeView === "inventory" && inventoryScreen === "customers");
  document.querySelector(".topbar")?.classList.toggle("stock-shell", !!inventoryTopbar && inventoryScreen === "stock");
  document.querySelector(".topbar")?.classList.toggle("supplier-dn-shell", activeView === "inventory" && ["supplier","supplierAll"].includes(inventoryScreen));
  document.querySelector(".topbar")?.classList.toggle("ool-shell", activeView === "inventory" && inventoryScreen === "ool");
  document.querySelector(".topbar")?.classList.toggle("inventory-dashboard-shell", !!inventoryTopbar && inventoryScreen === "dashboard");
  actions.classList.add("hidden");
  actions.innerHTML = "";
  if (activeView === 'cheques') {
    actions.classList.remove('hidden');
    actions.innerHTML = `${window.chequeManagement?.headerControls?.() || ''}<button class="primary-button" id="chequeNewTop">＋ New Cheque</button>`;
    window.chequeManagement?.bindHeader?.();
    $('#chequeNewTop').addEventListener('click', () => window.chequeManagement?.newCheque());
    return;
  }
  if (salesTopbar) {
    if (salesTopbar.search || salesTopbar.actions) {
      actions.classList.remove("hidden");
      actions.innerHTML = `
        ${salesTopbar.search ? `<label class="quotation-search">
          <span></span>
          <input data-sales-search value="${escapeHtml(salesDeskScreen === "costing" && costingMode === "prices" ? costingSearchQuery : salesSearchQuery)}" placeholder="${escapeHtml(salesTopbar.search)}">
        </label>` : ""}
        ${salesTopbar.actions}
      `;
      bindSalesTopbarActions();
    }
    return;
  }
  if (inventoryTopbar) {
    const stockHeader = inventoryScreen === "stock";
    actions.classList.remove("hidden");
    actions.innerHTML = `
      ${stockHeader ? "" : inventoryTopbar.beforeSearchActions || ""}
      <label class="quotation-search ${escapeHtml(inventoryTopbar.searchClass || "")}">
        <span></span>
        <input id="${escapeHtml(inventoryTopbar.searchId)}" data-inventory-top-search value="${escapeHtml(inventoryTopbar.searchValue || "")}" placeholder="${escapeHtml(inventoryTopbar.search)}">
      </label>
      ${stockHeader ? inventoryTopbar.beforeSearchActions || "" : ""}
      ${inventoryTopbar.actions}
    `;
    bindInventoryTopbarActions();
    return;
  }
  if (activeView === "purchaseOrders") {
    actions.classList.remove("hidden");
    actions.innerHTML = `
      <button class="ghost-button" id="headerPoListBtn">${purchaseScreen === "form" ? poIcon("document") : ""}<span>Purchase Orders</span></button>
      ${isStaffUser()&&!canEditSpecialSection('purchase')?'':`<button class="ghost-button" id="headerPoSuppliersBtn">${purchaseScreen === "form" ? poIcon("people") : ""}<span>Suppliers</span></button>`}
      ${!canEditPurchaseSupplier() ? "" : `<button class="primary-button" id="headerPoManualBtn">${purchaseScreen === "form" ? poIcon("plus") : ""}<span>Create PO</span></button>
      <button class="ghost-button" id="headerPoUploadBtn">${purchaseScreen === "form" ? poIcon("upload") : ""}<span>Upload</span></button>`}
    `;
    $("#headerPoListBtn").addEventListener("click", () => showPurchaseOrders("list"));
    $("#headerPoSuppliersBtn")?.addEventListener("click", () => showPurchaseOrders("suppliers"));
    $("#headerPoUploadBtn")?.addEventListener("click", () => uploadPurchaseQuotation());
    $("#headerPoManualBtn")?.addEventListener("click", () => {
      purchaseRevisionPoNoLock = "";
      purchaseDraft = newPurchaseDraft();
      applyNextPurchasePoNoToDraft(true);
      showPurchaseOrders("form");
    });
    return;
  }
  if (activeView === "areaCalculation") {
    actions.classList.remove("hidden");
    actions.innerHTML = `
      <button class="ghost-button area-top-button" id="headerAreaNewFileBtn">${poIcon("plus")}<span>New File</span></button>
      <button class="ghost-button area-top-button" id="headerAreaFilesBtn">${poIcon("folder")}<span>All Files</span></button>
      <button class="primary-button area-top-button" id="headerAreaUploadBtn" ${areaCalculationUploadLoading ? "disabled" : ""}>${poIcon("upload")}<span>${areaCalculationUploadLoading ? (areaCalculationScanJobId ? "Scanning..." : "Uploading...") : "Upload Drawing"}</span></button>
    `;
    $("#headerAreaNewFileBtn").addEventListener("click", () => {
      createNewAreaCalculationFile();
    });
    $("#headerAreaFilesBtn").addEventListener("click", () => {
      areaCalculationMode = "files";
      renderAreaCalculation();
    });
    $("#headerAreaUploadBtn").addEventListener("click", () => {
      if (!areaCalculationUploadLoading) $("#areaDrawingInput").click();
    });
    return;
  }
  if (activeView !== "inventory") return;
  if (["supplier", "supplierAll"].includes(inventoryScreen)) {
    actions.classList.remove("hidden");
    actions.innerHTML = `
      <button class="primary-button" id="headerSupplierDnBtn">Supplier DN</button>
      <button class="primary-button" id="headerUploadDnBtn">Upload DN</button>
    `;
    $("#headerSupplierDnBtn").addEventListener("click", () => {
      supplierAllPage = 1;
      showInventory("supplierAll");
    });
    $("#headerUploadDnBtn").addEventListener("click", () => uploadSupplierDn());
    return;
  }
  if (!["delivery", "customers"].includes(inventoryScreen)) return;
  actions.classList.remove("hidden");
  actions.innerHTML = `
    <button class="primary-button" id="headerAddCustomerBtn">Add Customer</button>
    <button class="primary-button" id="headerNewDeliveryBtn">Create Delivery Note</button>
    <button class="primary-button" id="headerCustomerListBtn">Customer List</button>
  `;
  $("#headerAddCustomerBtn").addEventListener("click", () => openCustomerModal());
  $("#headerNewDeliveryBtn").addEventListener("click", () => {
    openDeliveryModal();
  });
  $("#headerCustomerListBtn").addEventListener("click", () => showInventory("customers"));
}

function bindSalesTopbarActions() {
  const root = $("#viewActions");
  root.querySelectorAll("button").forEach(button => {
    button.addEventListener("click", handleSalesClick);
  });
  root.querySelectorAll("[data-sales-search]").forEach(input => {
    input.addEventListener("input", handleSalesInput);
    input.addEventListener("change", handleSalesChange);
  });
  root.querySelectorAll("#costingPriceImport").forEach(input => input.addEventListener("change", handleSalesChange));
}

function bindInventoryTopbarActions() {
  const topSearch = $("#viewActions [data-inventory-top-search]");
  topSearch?.addEventListener("input", handleInventoryInput);
  const deliveryMenu = $("#viewActions .delivery-top-menu");
  deliveryMenu?.addEventListener("focusout", event => {
    if (!deliveryMenu.contains(event.relatedTarget)) deliveryMenu.removeAttribute("open");
  });
  deliveryMenu?.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      deliveryMenu.removeAttribute("open");
      deliveryMenu.querySelector("summary")?.focus();
    }
  });
  document.querySelectorAll("#viewActions [data-inventory-top-action]").forEach(button => {
    button.addEventListener("click", () => {
      button.closest(".delivery-top-menu")?.removeAttribute("open");
      const action = button.dataset.inventoryTopAction;
      if (action === "upload-dn") return uploadSupplierDn();
      if (action === "supplier-all") {
        supplierAllPage = 1;
        return showInventory("supplierAll");
      }
      if (action === "supplier-latest") return showInventory("supplier");
      if (action === "add-customer") return openCustomerModal();
      if (action === "new-delivery") return openDeliveryModal();
      if (action === "customer-list") return showInventory("customers");
      if (action === "return-delivery") return showInventory("returns");
      if (action === "delivery-list") return showInventory("delivery");
      if (action === "new-return") return openReturnDeliveryModal();
      if (action === "save-stock") return openStockModelModal();
      if (action === "add-stock") return openStockModelModal("", "add");
    });
  });
}

const areaCalculationColumns = [
  ["item", "Item"],
  ["section", "Section"],
  ["type", "Type"],
  ["connection", "Connection"],
  ["w1", "W1 (mm)"],
  ["h1", "H1 (mm)"],
  ["w2", "W2 (mm)"],
  ["h2", "H2 (mm)"],
  ["qty", "Qty"],
  ["drawingLengthAngle", "Length / Angle"],
  ["offset", "Offset (mm)"],
  ["calculatedLength", "Calc. Length (mm)"],
  ["areaM2", "Area (m²)"],
  ["areaFt2", "Area (ft²)"],
  ["status", "Status"]
];

function renderAreaCalculation() {
  const root = $("#areaCalculationRoot");
  if (!areaCalculationState) {
    root.innerHTML = "";
    return;
  }
  root.innerHTML = areaCalculationMode === "files" ? areaCalculationFilesHtml() : areaCalculationDetailHtml();
}

function activeAreaCalculation() {
  return (areaCalculationState?.calculations || []).find(item => item.id === areaCalculationActiveId) || null;
}

function ensureActiveAreaCalculation() {
  let calc = activeAreaCalculation();
  if (calc) return calc;
  calc = {
    id: `area-${Date.now()}`,
    title: "",
    uploadIds: [],
    rows: [],
    totals: { totalItems: 0, totalM2: 0, totalFt2: 0 },
    message: "",
    splitLargeW1: false,
    sqftAedRate: 3.3,
    splitSqftAedRate: 5.5,
    isDraft: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  areaCalculationState = areaCalculationState || { calculations: [], uploads: [] };
  areaCalculationState.calculations.unshift(calc);
  areaCalculationActiveId = calc.id;
  return calc;
}

function createNewAreaCalculationFile() {
  areaCalculationState = areaCalculationState || { calculations: [], uploads: [] };
  const calc = {
    id: `area-${Date.now()}`,
    title: "",
    uploadIds: [],
    rows: [],
    totals: { totalItems: 0, totalM2: 0, totalFt2: 0 },
    message: "",
    splitLargeW1: false,
    sqftAedRate: 3.3,
    splitSqftAedRate: 5.5,
    showTagList: false,
    isDraft: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  areaCalculationState.calculations.unshift(calc);
  areaCalculationActiveId = calc.id;
  areaCalculationMode = "detail";
  renderAreaCalculation();
}

function areaCalculationDetailHtml() {
  const calc = activeAreaCalculation() || emptyAreaCalculationDraft();
  return `
    <div class="area-page">
      ${areaCalculationToolbarHtml(calc)}
      ${areaCalculationTableHtml(calc)}
    </div>
  `;
}

function areaCalculationToolbarHtml(calc) {
  return `
    <div class="area-control-row">
      <div class="area-title-controls">
        <label>Title:<input data-area-title value="${escapeHtml(calc?.title || "")}"></label>
        <label class="area-rate-field">SQFT/AED<input type="number" step="any" min="0" data-area-rate="sqftAedRate" value="${escapeHtml(areaDisplayRate(calc?.sqftAedRate, 3.3))}"></label>
      </div>
      <div class="area-control-actions">
        <button class="ghost-button area-toolbar-button area-split-toggle ${calc?.splitLargeW1 ? "active" : ""}" data-area-split-toggle aria-pressed="${calc?.splitLargeW1 ? "true" : "false"}"><span class="area-toggle-dot"></span><span>Split</span></button>
        <button class="ghost-button area-toolbar-button" data-area-add-row>${poIcon("plus")}<span>Add Row</span></button>
        <div class="area-tag-menu">
          <button class="ghost-button area-toolbar-button" data-area-tag-list>${poIcon("list")}<span>TagList</span>${poIcon("chevronDown")}</button>
          ${areaCalculationTagListHtml(calc)}
        </div>
        <button class="ghost-button area-toolbar-button" data-area-export>${poIcon("excel")}<span>Excel Export</span></button>
      </div>
    </div>
  `;
}

function emptyAreaCalculationDraft() {
  return {
    id: "",
    title: "",
    rows: [],
    totals: { totalItems: 0, totalM2: 0, totalFt2: 0 },
    message: "",
    sqftAedRate: 3.3,
    splitSqftAedRate: 5.5
  };
}

function runningAreaScanJobs() {
  return (areaCalculationState?.scanJobs || []).filter(job => job?.status === "running");
}

function areaCalculationScanningJob(calcId) {
  return runningAreaScanJobs().find(job => job.calculationId === calcId)
    || (areaCalculationUploadLoading && areaCalculationActiveId === calcId
      ? { id: areaCalculationScanJobId, status: "running", calculationId: calcId }
      : null);
}

function areaCalculationFilesHtml() {
  const calculations = (areaCalculationState?.calculations || []).filter(calc => !calc.isDraft && (calc.uploadIds || []).length);
  const fileCards = calculations.map(calc => {
    const scanJob = areaCalculationScanningJob(calc.id);
    const scanBadge = scanJob ? ` <span class="po-upload-spinner area-file-spinner" aria-label="Scanning"></span><span class="area-file-scan-text">Scanning...</span>` : "";
    return `
      <article class="area-file-card">
        <div>
          <h3 class="area-file-title">${escapeHtml(calc.title || "Untitled Area Calculation")}${scanBadge}</h3>
          <p>${calc.totals?.totalItems || 0} items · ${Number(calc.totals?.totalM2 || 0).toFixed(4)} m² · ${Number(calc.totals?.totalFt2 || 0).toFixed(2)} ft² · ${new Date(calc.updatedAt || calc.createdAt).toLocaleString()}</p>
        </div>
        <div class="area-file-actions">
          <button class="ghost-button" data-area-open="${escapeHtml(calc.id)}">Open</button>
          <button class="danger-button" data-area-delete="${escapeHtml(calc.id)}">Delete</button>
        </div>
      </article>
    `;
  }).join("");
  return `
    <div class="area-page">
      <div class="area-files-heading">
        <div><h2>All Files</h2><p>Saved duct area calculations by title.</p></div>
        <button class="ghost-button area-toolbar-button" data-area-back>${poIcon("document")}<span>Current Table</span></button>
      </div>
      <div class="area-files-list">
        ${fileCards || `<section class="area-empty"><h3>No saved files</h3><p>Upload a duct drawing to create a saved calculation.</p></section>`}
      </div>
    </div>
  `;
}

function areaCalculationTableHtml(calc) {
  const rows = calc.rows || [];
  const totals = areaRecalculateCalculation(calc).totals;
  if (calc.splitLargeW1) return areaCalculationSplitTablesHtml(calc, rows);
  return `
    <div class="area-table-shell">
      <div class="area-table-wrap">
        <table class="area-table">
          <thead><tr>${areaCalculationColumns.map(([, label]) => `<th>${escapeHtml(label)}</th>`).join("")}</tr></thead>
          <tbody>
            ${rows.map((row, index) => areaCalculationRowHtml(row, index)).join("") || areaCalculationBlankRowsHtml()}
          </tbody>
        </table>
      </div>
      <div class="area-row-delete-rail" aria-label="Delete rows">
        <span class="area-delete-rail-head"></span>
        ${rows.map((row, index) => `<button class="area-row-delete-button" data-area-delete-row="${index}" title="Delete row ${escapeHtml(row.item || index + 1)}">x</button>`).join("")}
      </div>
    </div>
    <div class="area-summary-bar">
      <span>Total Items: <strong>${totals.totalItems}</strong></span>
      <span>Grand Total:</span>
      <strong>${Number(totals.totalM2 || 0).toFixed(4)} m²</strong>
      <i></i>
      <strong>${Number(totals.totalFt2 || 0).toFixed(2)} ft²</strong>
    </div>
    ${calc.message ? `<p class="area-message">${escapeHtml(calc.message)}</p>` : ""}
  `;
}

function areaCalculationSplitTablesHtml(calc, rows = []) {
  const regularRows = [];
  const largeRows = [];
  rows.forEach((row, index) => {
    const item = { row, index };
    if (Number(row.w1 || 0) > 700) largeRows.push(item);
    else regularRows.push(item);
  });
  return `
    ${areaCalculationTableGroupHtml(regularRows)}
    ${areaCalculationTableGroupHtml(largeRows, "W1 Above 700 mm", calc)}
    ${calc.message ? `<p class="area-message">${escapeHtml(calc.message)}</p>` : ""}
  `;
}

function areaCalculationTableGroupHtml(items = [], title = "", calc = null) {
  const totals = areaTotalsFromRows(items.map(item => item.row));
  return `
    <section class="area-table-section">
      ${title ? `<div class="area-split-header"><div class="area-split-heading">${escapeHtml(title)}</div><label class="area-rate-field area-split-rate-field">SQFT/AED<input type="number" step="any" min="0" data-area-rate="splitSqftAedRate" value="${escapeHtml(areaDisplayRate(calc?.splitSqftAedRate, 5.5))}"></label></div>` : ""}
      <div class="area-table-shell">
        <div class="area-table-wrap">
          <table class="area-table">
            <thead><tr>${areaCalculationColumns.map(([, label]) => `<th>${escapeHtml(label)}</th>`).join("")}</tr></thead>
            <tbody>
              ${items.length ? items.map(({ row, index }) => areaCalculationRowHtml(row, index)).join("") : areaCalculationBlankRowsHtml()}
            </tbody>
          </table>
        </div>
        <div class="area-row-delete-rail" aria-label="Delete rows">
          <span class="area-delete-rail-head"></span>
          ${items.map(({ row, index }) => `<button class="area-row-delete-button" data-area-delete-row="${index}" title="Delete row ${escapeHtml(row.item || index + 1)}">x</button>`).join("")}
        </div>
      </div>
      ${areaSummaryBarHtml(totals)}
    </section>
  `;
}

function areaTotalsFromRows(rows = []) {
  const totalM2 = rows.reduce((sum, row) => sum + Number(row.areaM2 || 0), 0);
  const totalFt2 = rows.reduce((sum, row) => sum + Number(row.areaFt2 || 0), 0);
  return {
    totalItems: rows.length,
    totalM2: Number(totalM2.toFixed(4)),
    totalFt2: Number(totalFt2.toFixed(2))
  };
}

function areaSummaryBarHtml(totals = {}) {
  return `
    <div class="area-summary-bar">
      <span>Total Items: <strong>${totals.totalItems || 0}</strong></span>
      <span>Grand Total:</span>
      <strong>${Number(totals.totalM2 || 0).toFixed(4)} m²</strong>
      <i></i>
      <strong>${Number(totals.totalFt2 || 0).toFixed(2)} ft²</strong>
    </div>
  `;
}

function areaCalculationTagListHtml(calc) {
  if (!calc?.showTagList) return "";
  const uploads = (calc.uploadIds || [])
    .map((uploadId, index) => ({ upload: (areaCalculationState?.uploads || []).find(item => item.id === uploadId), index }))
    .filter(item => item.upload);
  return `
    <div class="area-tag-list">
      <div class="area-tag-list-title">Uploaded scan files</div>
      ${uploads.length ? uploads.map(({ upload, index }) => `
        <div class="area-tag-file">
          <span class="area-tag-pdf">${poIcon("document")}</span>
          <strong>${escapeHtml(upload.originalName || `TagList-${String(index + 1).padStart(2, "0")}.pdf`)}</strong>
          <a href="/api/area-calculations/uploads/${encodeURIComponent(upload.id)}" target="_blank" rel="noopener">${poIcon("view")}<span>View</span></a>
          <a href="/api/area-calculations/uploads/${encodeURIComponent(upload.id)}" download="${escapeHtml(upload.originalName || "drawing")}" rel="noopener">${poIcon("download")}<span>Download</span></a>
        </div>
      `).join("") : `<p>No uploaded drawings yet.</p>`}
    </div>
  `;
}

function areaCalculationBlankRowsHtml() {
  return Array.from({ length: 6 }, () => `
    <tr class="area-blank-row">
      ${areaCalculationColumns.map(() => `<td>&nbsp;</td>`).join("")}
    </tr>
  `).join("");
}

function areaCalculationRowHtml(row, index) {
  const status = row.status || "Clear";
  const reviewClass = status === "Review" ? "review" : status === "Missing Dim." ? "missing" : "";
  const input = (key, type = "text") => `<input ${type === "number" ? `type="number" step="any"` : `type="text"`} data-area-row="${index}" data-area-field="${key}" value="${escapeHtml(row[key] ?? "")}">`;
  return `
    <tr class="${reviewClass}" draggable="true" data-area-drag-row="${index}">
      <td>${input("item")}</td>
      <td>${input("section")}</td>
      <td>${input("type")}</td>
      <td>${input("connection")}</td>
      <td>${input("w1", "number")}</td>
      <td>${input("h1", "number")}</td>
      <td>${input("w2", "number")}</td>
      <td>${input("h2", "number")}</td>
      <td>${input("qty", "number")}</td>
      <td>${input("drawingLengthAngle")}</td>
      <td>${input("offset", "number")}</td>
      <td>${input("calculatedLength", "number")}</td>
      <td><span data-area-display="${index}:areaM2">${Number(row.areaM2 || 0).toFixed(4)}</span></td>
      <td><span data-area-display="${index}:areaFt2">${areaFt2Display(row)}</span></td>
      <td><span data-area-display="${index}:status">${areaStatusPill(status)}</span></td>
    </tr>
  `;
}

function areaStatusPill(status) {
  const key = String(status || "Clear").toLowerCase();
  const cls = key.includes("missing") ? "missing" : key.includes("review") ? "review" : "clear";
  return `<span class="area-status ${cls}">${escapeHtml(status || "Clear")}</span>`;
}

function areaFt2Display(row) {
  const value = Number(row?.areaFt2 || 0);
  return String(row?.type || "").toUpperCase() === "END" ? value.toFixed(6) : value.toFixed(2);
}

function renderPurchaseOrders() {
  const root = $("#purchaseOrdersRoot");
  if (!purchaseState) {
    root.innerHTML = "";
    return;
  }
  if (purchaseScreen === "list") root.innerHTML = purchaseOrderListHtml();
  else if (purchaseScreen === "suppliers") root.innerHTML = purchaseSupplierListHtml();
  else root.innerHTML = purchaseOrderFormPageHtml();
  if (isStaffUser() && !canEditSpecialSection('purchase') && purchaseScreen === "form"&&!canEditPurchaseSupplier(purchaseDraft?.supplierName)) {
    root.querySelectorAll("input, select, textarea, button").forEach(control => {
      if (control.id !== "poDownloadBtn") control.disabled = true;
    });
  }
  bindPurchaseEvents();
  refreshPurchaseSaveState();
}

function renderPurchaseOrdersKeepingInputFocus(inputId, value) {
  renderPurchaseOrders();
  requestAnimationFrame(() => {
    const nextInput = document.getElementById(inputId);
    if (!nextInput) return;
    nextInput.focus();
    const cursor = String(value || "").length;
    try {
      nextInput.setSelectionRange(cursor, cursor);
    } catch {}
  });
}

function purchaseOrderShell(inner) {
  return `
    <div class="po-page">
      ${inner}
    </div>
  `;
}

function purchaseOrderFormPageHtml() {
  purchaseDraft = purchaseDraft || newPurchaseDraft();
  applyNextPurchasePoNoToDraft();
  if (!String(purchaseDraft.purchaseRepresentative || "").trim()) purchaseDraft.purchaseRepresentative = String(currentUser?.name || "").trim();
  recalcPurchaseOrder(purchaseDraft);
  return purchaseOrderShell(`
    <div class="po-layout">
      <section class="inventory-card po-form-card">
        <div class="po-form-title-row">
          <h3><span class="po-form-title-icon" aria-hidden="true">${poIcon("document")}</span>${isStaffUser() ? "Purchase Order" : "New Purchase Order"}</h3>
          <label>LPO No.<input data-po-field="poNo" ${poInputAttrs("lpo-no")} value="${escapeHtml(purchaseDraft.poNo || "")}"></label>
        </div>
        ${purchaseOrderFormHtml(purchaseDraft)}
      </section>
      <aside class="po-summary-sidebar">
        <section class="inventory-card po-summary-card">
          <div class="po-summary-heading">
            <span class="po-summary-heading-icon" aria-hidden="true">${poIcon("document")}</span>
            <h3>Order Summary</h3>
          </div>
          ${purchaseSummaryHtml(purchaseDraft)}
        </section>
        ${purchaseAttachmentHtml(purchaseDraft)}
      </aside>
    </div>
  `);
}

function purchaseOrderListHtml() {
  const groups = purchaseOrderRevisionGroups();
  return purchaseOrderShell(`
    <section class="inventory-card po-register-card">
      <div class="po-list-header">
        <div>
          <h3>Purchase Orders</h3>
          <p class="inventory-muted">Saved drafts and created purchase orders.</p>
        </div>
        <input id="poSearchInput" type="search" placeholder="Search PO, supplier, quotation, project..." value="${escapeHtml(purchaseSearchQuery)}">
      </div>
      <table class="inventory-table inventory-list-table po-list-table">
        <colgroup>
          <col class="po-list-col-no">
          <col class="po-list-col-supplier">
          <col class="po-list-col-project">
          <col class="po-list-col-rep">
          <col class="po-list-col-total">
          <col class="po-list-col-status">
          <col class="po-list-col-action">
        </colgroup>
        <thead><tr><th>PO No. / Date</th><th>Supplier</th><th>Project Name</th><th>Purchase Rep</th><th>Grand Total</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          ${groups.map((group,index)=>{
            const expanded=purchaseExpandedGroups.get(group.key)??(purchaseExpandedGroups.size===0&&group.key===groups.find(entry=>entry.historyMatch)?.key);
            return purchaseOrderRevisionRow(group.latest,group,index,false,expanded)+(expanded?group.history.map(order=>purchaseOrderRevisionRow(order,group,index,true,expanded)).join(''):'');
          }).join('') || `<tr><td colspan="7">No purchase orders saved.</td></tr>`}
        </tbody>
      </table>
    </section>
  `);
}

function purchaseOrderRevisionGroups() {
  const orders=(purchaseState?.orders||[]).map(order=>({...order,no:order.poNo,baseQuotationNo:order.basePoNo,
    customer:order.supplierName,project:order.projectName,salesperson:order.purchaseRepresentative,
    items:(order.items||[]).map(item=>({...item,description:[item.description,item.modelNo].filter(Boolean).join(' ')}))}));
  return quotationGroups.filter(quotationGroups.group(orders),purchaseSearchQuery,'all');
}

function purchaseOrderRevisionRow(order,group,index,historical,expanded) {
  const expandable=!historical&&group.history.length>0;
  const label=historical?(purchasePoRevisionNo(order)?'Previous Revision':'Original'):'';
  return `<tr class="${historical?'po-history-row':'po-parent-row'} ${index%2?'is-alternate':''} ${expandable?'po-expandable-row':''}" data-po-version="${escapeHtml(order.id)}" ${expandable?`data-po-group="${escapeHtml(group.key)}" data-expanded="${expanded}" tabindex="0" aria-expanded="${expanded}" aria-label="${expanded?'Collapse':'Expand'} revisions for ${escapeHtml(order.poNo)}"`:''}>
    <td><strong>${escapeHtml(order.poNo||'Draft')}</strong><div class="po-version-meta"><span>${formatInventoryDate(order.poDate)}</span>${expandable?`<span>${group.history.length} ${group.history.length===1?'Revision':'Revisions'}</span>`:''}${label?`<span>${label}</span>`:''}${!historical&&group.historyMatch?'<span>History match</span>':''}</div></td>
    <td>${escapeHtml(order.supplierName||'-')}</td><td>${escapeHtml(order.projectName||'-')}</td><td>${escapeHtml(order.purchaseRepresentative||'-')}</td><td>${money(order.grandTotal)}</td><td>${statusPill(order.status)}</td><td>${purchaseOrderActionMenu(order)}</td>
  </tr>`;
}

function togglePurchaseRevisionGroup(row) {
  const expanded=row.dataset.expanded!=='true';
  purchaseExpandedGroups.clear();
  for(const group of purchaseOrderRevisionGroups()) purchaseExpandedGroups.set(group.key,false);
  purchaseExpandedGroups.set(row.dataset.poGroup,expanded);
  renderPurchaseOrders();
}

function handlePurchaseRevisionKeydown(event) {
  if(event.target.matches('[data-po-group]')&&['Enter',' '].includes(event.key)) {
    event.preventDefault();
    const key=event.target.dataset.poGroup;
    togglePurchaseRevisionGroup(event.target);
    Array.from(document.querySelectorAll('[data-po-group]')).find(row=>row.dataset.poGroup===key)?.focus();
  }
}

function purchaseSupplierListHtml() {
  const suppliers = purchaseFilteredSuppliers();
  return purchaseOrderShell(`
    <section class="inventory-card">
      <div class="po-list-header">
        <div>
          <h3>Suppliers</h3>
          <p class="inventory-muted">Manage supplier details used in Purchase Orders.</p>
        </div>
        <div class="inventory-search">
          <input id="poSupplierSearchInput" type="search" placeholder="Search supplier, TRN, phone..." value="${escapeHtml(purchaseSupplierSearchQuery)}">
          ${isStaffUser()&&!canEditSpecialSection('purchase') ? "" : `<button class="primary-button" id="poAddSupplierBtn">Create New Supplier</button>`}
        </div>
      </div>
      <table class="inventory-table po-supplier-table">
        <thead><tr><th>Supplier Name</th><th>TRN</th><th>Contact</th><th>Email</th><th>Payment Terms</th><th>Action</th></tr></thead>
        <tbody>
          ${suppliers.map(supplier => `<tr><td><strong>${escapeHtml(supplier.supplierName)}</strong><br><span class="inventory-muted">${escapeHtml(supplier.address || "")}</span></td><td>${escapeHtml(supplier.trn || "")}</td><td>${escapeHtml(supplier.contactPerson || "")}<br><span class="inventory-muted">${escapeHtml(supplier.phone || "")}</span></td><td>${escapeHtml(supplier.email || "")}</td><td>${escapeHtml(supplier.paymentTerms || "")}</td><td>${isStaffUser()&&!canEditSpecialSection('purchase') ? "" : rowMenu([{label:"Edit",action:"edit-po-supplier",id:supplier.id},{label:"Delete",action:"delete-po-supplier",id:supplier.id,danger:true}])}</td></tr>`).join("") || `<tr><td colspan="6">No suppliers added.</td></tr>`}
        </tbody>
      </table>
    </section>
  `);
}

function purchaseFilteredSuppliers() {
  const suppliers = purchaseState?.suppliers || [];
  const q = purchaseSupplierSearchQuery.trim().toLowerCase();
  if (!q) return suppliers;
  return suppliers.filter(supplier => [
    supplier.supplierName,
    supplier.address,
    supplier.trn,
    supplier.contactPerson,
    supplier.phone,
    supplier.email,
    supplier.paymentTerms
  ].join(" ").toLowerCase().includes(q));
}

function paymentTermFieldHtml(value, mode = "po") {
  return `<input list="poPaymentTermOptions" data-po-field="paymentTerms" ${poInputAttrs(`${mode}-payment-terms`)} value="${escapeHtml(value || "")}">`;
}

function supplierPaymentTermFieldHtml(value) {
  return `<input list="poSupplierPaymentOptions" data-po-supplier-payment value="${escapeHtml(value || "")}">`;
}

function poInputAttrs(field) {
  return `name="po-${escapeHtml(field)}" autocomplete="off" autocapitalize="off" spellcheck="false"`;
}

function purchaseFilteredOrders() {
  const orders = purchaseOrdersForDisplay(purchaseState?.orders || []);
  const q = purchaseSearchQuery.trim().toLowerCase();
  if (!q) return orders;
  return orders.filter(order => [
    order.poNo,
    order.supplierName,
    order.projectName,
    order.purchaseRepresentative,
    order.quotationNo,
    order.status,
    ...(order.items || []).flatMap(item => [item.description, item.modelNo])
  ].join(" ").toLowerCase().includes(q));
}

function purchasePoBaseNo(value = "") {
  return String(value || "").trim().replace(/-R\d+$/i, "");
}

function syncPurchaseRevisionFields(order = {}) {
  const poNo = String(order.poNo || "").trim();
  const revisionMatch = poNo.match(/-R(\d+)$/i);
  order.basePoNo = poNo ? purchasePoBaseNo(poNo) : "";
  order.revisionNo = revisionMatch ? Number(revisionMatch[1]) || 0 : 0;
  order.revision = order.revisionNo ? `Revision R${order.revisionNo}` : "";
  return order;
}

function purchasePoRevisionNo(order = {}) {
  const explicitRevision = Number(order.revisionNo);
  if (explicitRevision) return explicitRevision;
  const match = String(order.poNo || "").trim().match(/-R(\d+)$/i);
  return match ? Number(match[1]) || 0 : 0;
}

function nextPurchaseRevisionNo(order = {}) {
  const baseNo = purchasePoBaseNo(order.basePoNo || order.poNo || "");
  if (!baseNo) return 1;
  return (purchaseState?.orders || []).reduce((max, item) => {
    const itemBaseNo = purchasePoBaseNo(item.basePoNo || item.poNo || "");
    return itemBaseNo === baseNo ? Math.max(max, purchasePoRevisionNo(item)) : max;
  }, 0) + 1;
}

function purchaseOrdersForDisplay(orders = []) {
  const indexed = orders.map((order, index) => ({
    order,
    index,
    baseNo: purchasePoBaseNo(order.basePoNo || order.poNo || ""),
    revisionNo: purchasePoRevisionNo(order)
  }));
  const baseRank = new Map();
  indexed.forEach(item => {
    if (item.baseNo && item.revisionNo === 0 && !baseRank.has(item.baseNo)) baseRank.set(item.baseNo, item.index);
  });
  indexed.forEach(item => {
    if (item.baseNo && !baseRank.has(item.baseNo)) baseRank.set(item.baseNo, item.index);
  });
  return indexed
    .sort((a, b) => {
      const rankA = baseRank.has(a.baseNo) ? baseRank.get(a.baseNo) : a.index;
      const rankB = baseRank.has(b.baseNo) ? baseRank.get(b.baseNo) : b.index;
      return rankA - rankB || a.revisionNo - b.revisionNo || a.index - b.index;
    })
    .map(item => item.order);
}

function applyPurchaseSaveResult(result = {}) {
  if (result.state) {
    purchaseState = result.state;
    purchaseLoadedAt = Date.now();
    return;
  }
  purchaseState = purchaseState || { settings: {}, orders: [], suppliers: [], uploads: [] };
  if (result.settings) purchaseState.settings = { ...(purchaseState.settings || {}), ...result.settings };
  if (!result.order) return;
  purchaseState.orders = purchaseState.orders || [];
  const order = result.order;
  const existingIndex = purchaseState.orders.findIndex(item => item.id === order.id);
  if (existingIndex >= 0) purchaseState.orders[existingIndex] = order;
  else purchaseState.orders.unshift(order);
  purchaseLoadedAt = Date.now();
}

function createPurchaseOrderRevision(orderId) {
  const order = (purchaseState.orders || []).find(item => item.id === orderId);
  if (!order) return;
  const baseNo = purchasePoBaseNo(order.basePoNo || order.poNo || "");
  if (!baseNo) return toast("Cannot create revision without a PO number");
  const revisionNo = nextPurchaseRevisionNo(order);
  const revisionPoNo = `${baseNo}-R${revisionNo}`;
  purchaseRevisionPoNoLock = revisionPoNo;
  purchaseDraft = {
    ...structuredClone(order),
    id: "",
    poNo: revisionPoNo,
    basePoNo: baseNo,
    revisionNo,
    revision: `Revision R${revisionNo}`,
    status: "Draft",
    poDate: new Date().toLocaleDateString("en-GB").replace(/\//g, "-")
  };
  recalcPurchaseOrder(purchaseDraft);
  showPurchaseOrders("form");
  toast(`Revision ${revisionPoNo} ready to edit`);
}

function purchaseOrderFormHtml(po) {
  const suppliers = (purchaseState?.suppliers || []).filter(x=>canEditPurchaseSupplier(x.supplierName));
  return `
    <datalist id="poSupplierList">${suppliers.map(supplier => `<option value="${escapeHtml(supplier.supplierName)}"></option>`).join("")}</datalist>
    <datalist id="poPaymentTermOptions">${paymentTermOptions.map(option => `<option value="${escapeHtml(option)}"></option>`).join("")}</datalist>
    <div class="po-form-grid">
      <label>Supplier Name<input list="poSupplierList" data-po-field="supplierName" ${poInputAttrs("supplier-name")} value="${escapeHtml(po.supplierName)}"></label>
      <label>Reference No<input data-po-field="quotationNo" ${poInputAttrs("reference-no")} value="${escapeHtml(po.quotationNo)}"></label>
      <label>Purchase Representative<input data-po-field="purchaseRepresentative" ${poInputAttrs("purchase-representative")} value="${escapeHtml(po.purchaseRepresentative || currentUser?.name || "")}"></label>
      <label class="wide-field">Supplier Address<textarea data-po-field="supplierAddress" ${poInputAttrs("supplier-address")}>${escapeHtml(po.supplierAddress)}</textarea></label>
      <label>PO Date<input type="date" data-po-field="poDate" ${poInputAttrs("po-date")} value="${nativeDateValue(po.poDate)}"></label>
      <div class="po-project-field">
        <label for="poProjectInput">Project Name</label>
        <div class="po-project-picker">
          <div class="po-project-entry">
            ${purchaseProjectNamesFromValue(po.projectName).map((name, index) => `<span class="po-project-chip">${escapeHtml(name)}<button type="button" data-po-project-remove="${index}" aria-label="Remove ${escapeHtml(name)}">&times;</button></span>`).join("")}
            <input id="poProjectInput" data-po-project-input ${poInputAttrs("project-name")} role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="poProjectSuggestions" placeholder="${purchaseProjectNamesFromValue(po.projectName).length < 3 ? "Select or type a project" : "Up to 3 projects selected"}" ${purchaseProjectNamesFromValue(po.projectName).length >= 3 ? "disabled" : ""}>
          </div>
          <div id="poProjectSuggestions" class="po-project-suggestions hidden" role="listbox"></div>
        </div>
      </div>
      <label>TRN<input data-po-field="trn" ${poInputAttrs("trn")} value="${escapeHtml(po.trn)}"></label>
      <label>Payment Terms${paymentTermFieldHtml(po.paymentTerms, "po")}</label>
    </div>
    <div class="po-table-wrap">
    <table class="inventory-table po-item-table">
      <colgroup>
        <col class="po-col-index">
        <col class="po-col-description">
        <col class="po-col-qty">
        <col class="po-col-unit">
        <col class="po-col-vat">
        <col class="po-col-amount">
        <col class="po-col-action">
      </colgroup>
      <thead><tr><th>#</th><th>Item Description</th><th>Qty</th><th>Unit Price (AED)</th><th>VAT (%)</th><th>Amount (AED)</th><th>Action</th></tr></thead>
      <tbody>
        ${(po.items || []).map((item, index) => `
          <tr>
            <td>${index + 1}</td>
            <td><textarea rows="1" data-po-line="${index}" data-field="description" ${poInputAttrs(`item-description-${index}`)} placeholder="Enter item description...">${escapeHtml(item.description)}</textarea></td>
            <td><input type="number" min="0" data-po-line="${index}" data-field="qty" ${poInputAttrs(`qty-${index}`)} value="${Number(item.qty || 0)}"></td>
            <td><input type="number" min="0" step="0.01" data-po-line="${index}" data-field="unitPrice" ${poInputAttrs(`unit-price-${index}`)} value="${Number(item.unitPrice || 0)}"></td>
            <td><input type="number" min="0" step="0.01" data-po-line="${index}" data-field="vatPercent" ${poInputAttrs(`vat-percent-${index}`)} value="${purchaseVatPercent(item.vatPercent)}"></td>
            <td data-po-amount="${index}">${money(item.amount)}</td>
            <td><button type="button" class="danger-button po-delete-line" data-delete-po-line="${index}" aria-label="Delete item ${index + 1}" title="Delete item">${poIcon("trash")}</button></td>
          </tr>
        `).join("") || `<tr><td colspan="7">No items added.</td></tr>`}
      </tbody>
    </table>
    </div>
    <div class="inventory-actions po-table-actions"><button class="ghost-button" id="poAddItemBtn">${poIcon("plus")}<span>Add Item</span></button></div>
    <label class="po-notes-field">Notes<textarea data-po-field="notes" ${poInputAttrs("notes")}>${escapeHtml(po.notes)}</textarea></label>
  `;
}

function purchaseSummaryHtml(po) {
  const subtotalValue = String(po.manualSubtotal ?? "").trim() ? po.manualSubtotal : money(po.subtotal);
  return `
    <div class="po-summary-row po-subtotal-row"><span>Subtotal (AED)</span><input id="poSubtotalInput" type="text" inputmode="decimal" data-po-subtotal ${poInputAttrs("subtotal")} value="${escapeHtml(subtotalValue)}"></div>
    <div class="po-summary-row po-subtotal-row"><span>Discount (AED)</span><input id="poDiscountInput" type="text" inputmode="decimal" data-po-discount ${poInputAttrs("discount")} value="${escapeHtml(po.discount || "")}"></div>
    <div class="po-summary-row"><span>Total After Discount (AED)</span><strong id="poTotalAfterDiscount">${money(po.totalAfterDiscount)}</strong></div>
    <div class="po-summary-row"><span>VAT Total (AED)</span><strong id="poVatTotal">${money(po.vatTotal)}</strong></div>
    <div class="po-summary-row po-summary-total"><strong>Grand Total (AED)</strong><strong id="poGrandTotal">${money(po.grandTotal)}</strong></div>
    <div class="po-status-box"><span class="po-status-icon" aria-hidden="true">${poIcon("tag")}</span><span>Status</span>${statusPill(po.status || "Draft")}</div>
    <div class="inventory-actions po-summary-actions">
      ${!canEditPurchaseSupplier(po.supplierName) ? "" : `
        <button class="ghost-button" id="poSaveDraftBtn">${poIcon("save")}<span class="po-upload-spinner po-button-spinner hidden" aria-hidden="true"></span><span data-po-save-label>Save Draft</span></button>
        <button class="primary-button" id="poCreateBtn">${poIcon("clipboard")}<span class="po-upload-spinner po-button-spinner hidden" aria-hidden="true"></span><span data-po-save-label>Create Purchase Order</span></button>
      `}
      <button class="ghost-button" id="poDownloadBtn" ${purchaseDownloadPending ? 'disabled aria-busy="true"' : ''}>${poIcon("download")}<span data-po-download-label>${purchaseDownloadPending ? 'Downloading…' : 'Download PDF'}</span></button>
    </div>
  `;
}

function purchaseAttachmentHtml(po) {
  const upload = (purchaseState?.uploads || []).find(item => item.id === po.sourceUploadId);
  if (!upload) return "";
  const url = `/api/purchase-orders/uploads/${encodeURIComponent(upload.id)}`;
  return `
    <section class="po-attachment-card">
      <div class="po-attachment-title">Attachment</div>
      <div class="po-attachment-main">
        <span class="po-attachment-icon" aria-hidden="true">${poIcon("paperclip")}</span>
        <div class="po-attachment-copy">
          <strong>${escapeHtml(upload.originalName || "Uploaded file")}</strong>
          <span>${escapeHtml(fileExt(upload.originalName))} &bull; ${escapeHtml(prettyBytes(upload.size))}</span>
        </div>
        <button class="po-attachment-close" type="button" data-remove-po-attachment aria-label="Remove attachment">&times;</button>
      </div>
      <div class="po-attachment-actions">
        <a href="${url}" target="_blank" rel="noopener">View</a>
        <span aria-hidden="true">|</span>
        <a href="${url}" download="${escapeHtml(upload.originalName || "attachment")}">Download</a>
      </div>
    </section>
  `;
}

function poIcon(name) {
  const icons = {
    people: `<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M19 20h2v-2a6 6 0 0 0-4-5.5"/></svg>`,
    document: `<svg viewBox="0 0 24 24"><path d="M7 3h8l4 4v14H7z"/><path d="M15 3v5h5"/><path d="M10 12h6M10 16h4"/><path d="M16 18h4v4h-4z"/></svg>`,
    tag: `<svg viewBox="0 0 24 24"><path d="M4 12V5h7l9 9-7 7z"/><path d="M8.5 8.5h.01"/></svg>`,
    save: `<svg viewBox="0 0 24 24"><path d="M5 3h12l2 2v16H5z"/><path d="M8 3v7h8V3"/><path d="M8 21v-7h8v7"/></svg>`,
    clipboard: `<svg viewBox="0 0 24 24"><path d="M9 4h6l1 2h3v15H5V6h3z"/><path d="M9 4h6v4H9z"/><path d="M9 13h6M9 17h4"/></svg>`,
    download: `<svg viewBox="0 0 24 24"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 19h14"/></svg>`,
    paperclip: `<svg viewBox="0 0 24 24"><path d="M21 8.5 10.5 19a5 5 0 0 1-7-7L14 1.5a3.5 3.5 0 0 1 5 5L8.5 17a2 2 0 0 1-3-3L16 3.5"/></svg>`,
    list: `<svg viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/></svg>`,
    chevronDown: `<svg class="area-chevron-icon" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>`,
    plus: `<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>`,
    trash: `<svg viewBox="0 0 24 24"><path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 14h10l1-14"/><path d="M9 7V4h6v3"/></svg>`,
    folder: `<svg viewBox="0 0 24 24"><path d="M3 6h7l2 2h9v11H3z"/><path d="M3 10h18"/></svg>`,
    upload: `<svg viewBox="0 0 24 24"><path d="M12 17V5"/><path d="M7 10l5-5 5 5"/><path d="M5 19h14"/></svg>`,
    excel: `<svg viewBox="0 0 24 24"><path d="M5 4h10l4 4v12H5z"/><path d="M15 4v5h5"/><path d="m8 10 5 6M13 10l-5 6"/></svg>`,
    view: `<svg viewBox="0 0 24 24"><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>`,
    edit: `<svg viewBox="0 0 24 24"><path d="M4 20h4l11-11-4-4L4 16z"/><path d="m14 6 4 4"/></svg>`
  };
  return icons[name] || "";
}

function newPurchaseDraft() {
  const representativeName = String(currentUser?.name || "").trim();
  return {
    id: "",
    poNo: "",
    status: "Draft",
    supplierName: "",
    supplierAddress: "",
    trn: "",
    quotationNo: "",
    quotationDate: "",
    purchaseRepresentative: representativeName,
    poDate: new Date().toISOString().slice(0, 10),
    projectName: "",
    paymentTerms: "",
    manualSubtotal: "",
    discount: 0,
    notes: defaultPurchaseNotes,
    items: [newPurchaseItem()]
  };
}

function isLegacyPurchasePoNo(value) {
  return /^PO-\d{4}-\d+$/i.test(String(value || "").trim());
}

function applyNextPurchasePoNoToDraft(force = false) {
  if (!purchaseDraft || purchaseDraft.id) return;
  const nextPoNo = String(purchaseState?.settings?.nextPoNo || "").trim();
  if (!nextPoNo) return;
  const currentPoNo = String(purchaseDraft.poNo || "").trim();
  if (force || !currentPoNo || isLegacyPurchasePoNo(currentPoNo)) {
    purchaseDraft.poNo = nextPoNo;
  }
}

function newPurchaseItem() {
  return { id: String(Date.now() + Math.random()), description: "", modelNo: "", qty: 1, unitPrice: 0, vatPercent: 5, amount: 0 };
}

function recalcPurchaseOrder(po) {
  po.items = po.items || [];
  let subtotal = 0;
  let vatTotal = 0;
  for (const item of po.items) {
    item.vatPercent = purchaseVatPercent(item.vatPercent);
    const base = Number(item.qty || 0) * Number(item.unitPrice || 0);
    const vat = base * (item.vatPercent / 100);
    item.amount = base;
    subtotal += base;
    vatTotal += vat;
  }
  const hasManualSubtotal = String(po.manualSubtotal ?? "").trim() !== "";
  const finalSubtotal = hasManualSubtotal ? (Number(String(po.manualSubtotal).replace(/,/g, "")) || 0) : subtotal;
  const vatRate = subtotal > 0 ? vatTotal / subtotal : averageVatRate(po.items);
  const discount = Number(String(po.discount || "").replace(/,/g, "")) || 0;
  const totalAfterDiscount = finalSubtotal - discount;
  const taxable = Math.max(0, totalAfterDiscount);
  po.subtotal = finalSubtotal;
  po.discount = discount;
  po.totalAfterDiscount = totalAfterDiscount;
  po.vatTotal = taxable * vatRate;
  po.grandTotal = taxable + po.vatTotal;
  return po;
}

function purchaseVatPercent(value) {
  const rate = Number(value);
  return Number.isFinite(rate) && rate > 0 ? rate : 5;
}

function averageVatRate(items = []) {
  const rates = items.map(item => Number(item.vatPercent || 0)).filter(rate => Number.isFinite(rate) && rate > 0);
  const rate = rates.length ? rates.reduce((sum, item) => sum + item, 0) / rates.length : 5;
  return rate / 100;
}

function refreshPurchaseTotals() {
  if (!purchaseDraft) return;
  recalcPurchaseOrder(purchaseDraft);
  const subtotalInput = $("#poSubtotalInput");
  if (subtotalInput && String(purchaseDraft.manualSubtotal ?? "").trim() === "") subtotalInput.value = money(purchaseDraft.subtotal);
  const discountInput = $("#poDiscountInput");
  if (discountInput && document.activeElement !== discountInput) discountInput.value = purchaseDraft.discount || "";
  $("#poTotalAfterDiscount") && ($("#poTotalAfterDiscount").textContent = money(purchaseDraft.totalAfterDiscount));
  $("#poVatTotal") && ($("#poVatTotal").textContent = money(purchaseDraft.vatTotal));
  $("#poGrandTotal") && ($("#poGrandTotal").textContent = money(purchaseDraft.grandTotal));
  (purchaseDraft.items || []).forEach((item, index) => {
    const amountCell = document.querySelector(`[data-po-amount="${index}"]`);
    if (amountCell) amountCell.textContent = money(item.amount);
  });
}

function bindPurchaseEvents() {
  const supplierInput = document.querySelector('[data-po-field="supplierName"]');
  supplierInput?.addEventListener("change", () => applyPurchaseSupplierToDraft(supplierInput.value));
  const projectInput = document.querySelector('#poProjectInput');
  const projectPicker = projectInput?.closest('.po-project-picker');
  if (!projectInput || isStaffUser()&&!canEditSpecialSection('purchase')) return;
  projectInput.addEventListener('focus', () => updatePurchaseProjectSuggestions(projectInput));
  projectInput.addEventListener('keydown', event => {
    if (event.key === ',' || event.key === 'Enter') {
      event.preventDefault();
      commitPurchaseProjectInput(projectInput, true);
      return;
    }
    if (event.key === 'Escape') hidePurchaseProjectSuggestions(projectInput);
    if (event.key === 'ArrowDown') {
      const first = projectPicker.querySelector('.po-project-suggestions button');
      if (first) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  projectPicker.addEventListener('focusout', () => {
    setTimeout(() => {
      if (!projectPicker.contains(document.activeElement)) hidePurchaseProjectSuggestions(projectInput);
    }, 0);
  });
}

function purchaseProjectNamesFromValue(value) {
  return [...new Set(String(value || '').split(',').map(name => name.trim()).filter(Boolean))].slice(0, 3);
}

function commitPurchaseProjectInput(input, keepFocus) {
  const value = String(input?.value || '').trim().replace(/,+$/, '').trim();
  const projects = purchaseProjectNamesFromValue(purchaseDraft?.projectName);
  if (!value) return hidePurchaseProjectSuggestions(input);
  if (projects.length >= 3) {
    toast('Up to 3 projects can be added.');
    input.value = '';
    hidePurchaseProjectSuggestions(input);
    return;
  }
  if (!projects.some(name => name.toLowerCase() === value.toLowerCase())) projects.push(value);
  purchaseDraft.projectName = projects.join(', ');
  if (keepFocus) renderPurchaseOrdersKeepingInputFocus('poProjectInput', '');
  else renderPurchaseOrders();
}

function hidePurchaseProjectSuggestions(input) {
  input.setAttribute('aria-expanded', 'false');
  input.closest('.po-project-picker')?.querySelector('.po-project-suggestions')?.classList.add('hidden');
}

function updatePurchaseProjectSuggestions(input) {
  const list = input.closest('.po-project-picker')?.querySelector('.po-project-suggestions');
  if (!list) return;
  const query = input.value.trim().toLowerCase();
  const selected = new Set(purchaseProjectNamesFromValue(purchaseDraft?.projectName).map(name => name.toLowerCase()));
  const matches = purchaseProjectNamesFromValue(purchaseDraft?.projectName).length < 3
    ? (purchaseProjectNames || []).filter(name => !selected.has(name.toLowerCase()) && name.toLowerCase().includes(query)).slice(0, 8)
    : [];
  list.innerHTML = matches.map(name => `<button type="button" role="option" class="po-project-option" data-project-name="${escapeHtml(name)}">${escapeHtml(name)}</button>`).join('');
  list.classList.toggle('hidden', !matches.length);
  input.setAttribute('aria-expanded', matches.length ? 'true' : 'false');
  list.querySelectorAll('button').forEach(button => {
    button.addEventListener('pointerdown', event => event.preventDefault());
    button.addEventListener('click', () => {
      input.value = button.dataset.projectName;
      commitPurchaseProjectInput(input, true);
    });
    button.addEventListener('keydown', event => {
      const options = [...list.querySelectorAll('button')];
      const index = options.indexOf(button);
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        options[index + (event.key === 'ArrowDown' ? 1 : -1)]?.focus();
      } else if (event.key === 'Escape') {
        hidePurchaseProjectSuggestions(input);
        input.focus();
      }
    });
  });
}

function applyPurchaseSupplierToDraft(name) {
  if (!purchaseDraft) return;
  const supplier = (purchaseState?.suppliers || []).find(item => norm(item.supplierName) === norm(name));
  if (!supplier) return;
  purchaseDraft.supplierName = supplier.supplierName || "";
  purchaseDraft.supplierAddress = supplier.address || "";
  purchaseDraft.trn = supplier.trn || "";
  if (!purchaseDraft.paymentTerms) purchaseDraft.paymentTerms = supplier.paymentTerms || "";
  renderPurchaseOrders();
}

function openPurchaseSupplierModal(supplier = null) {
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="modal">
      <datalist id="poSupplierPaymentOptions">${paymentTermOptions.map(option => `<option value="${escapeHtml(option)}"></option>`).join("")}</datalist>
      <div class="inventory-topbar">
        <div>
          <h2>${supplier ? "Edit Supplier" : "Create New Supplier"}</h2>
          <p class="inventory-muted">Supplier details for Purchase Orders only.</p>
        </div>
        <button class="mini-button" data-close-po-supplier-modal>Close</button>
      </div>
      <div class="form-grid">
        <label>Supplier Name<input id="poSupplierName" value="${escapeHtml(supplier?.supplierName || "")}"></label>
        <label>TRN<input id="poSupplierTrn" value="${escapeHtml(supplier?.trn || "")}"></label>
        <label>Contact Person<input id="poSupplierContact" value="${escapeHtml(supplier?.contactPerson || "")}"></label>
        <label>Phone<input id="poSupplierPhone" value="${escapeHtml(supplier?.phone || "")}"></label>
        <label>Email<input id="poSupplierEmail" type="email" value="${escapeHtml(supplier?.email || "")}"></label>
        <label>Payment Terms${supplierPaymentTermFieldHtml(supplier?.paymentTerms || "")}</label>
        <label>Address<textarea id="poSupplierAddress">${escapeHtml(supplier?.address || "")}</textarea></label>
      </div>
      <div class="inventory-actions">
        <button class="ghost-button" data-close-po-supplier-modal>Cancel</button>
        <button class="primary-button" id="savePoSupplierBtn">Save Supplier</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelectorAll("[data-close-po-supplier-modal]").forEach(button => button.addEventListener("click", () => modal.remove()));
  modal.querySelector("#savePoSupplierBtn").addEventListener("click", () => savePurchaseSupplierFromModal(modal, supplier?.id || ""));
  modal.querySelector("#poSupplierName")?.focus();
}

async function savePurchaseSupplierFromModal(modal, supplierId) {
  const paymentField = modal.querySelector("[data-po-supplier-payment]");
  const supplier = {
    id: supplierId,
    supplierName: $("#poSupplierName").value.trim(),
    trn: $("#poSupplierTrn").value.trim(),
    contactPerson: $("#poSupplierContact").value.trim(),
    phone: $("#poSupplierPhone").value.trim(),
    email: $("#poSupplierEmail").value.trim(),
    paymentTerms: paymentField?.value?.trim() || "",
    address: $("#poSupplierAddress").value.trim()
  };
  if (!supplier.supplierName) return alert("Supplier Name is required.");
  purchaseState = await api("/api/purchase-orders/suppliers", { method: "POST", body: JSON.stringify(supplier) });
  modal.remove();
  renderPurchaseOrders();
  toast("Supplier saved");
}

async function deletePurchaseSupplier(supplierId) {
  if (!confirm("Delete this supplier?")) return;
  purchaseState = await api(`/api/purchase-orders/suppliers/${encodeURIComponent(supplierId)}`, { method: "DELETE" });
  renderPurchaseOrders();
  toast("Supplier deleted");
}

async function loadInventory(options = {}) {
  const force = !!options.force;
  if (!force && inventoryState && Date.now() - inventoryLoadedAt < viewDataRefreshMs) return inventoryState;
  if (inventoryLoadPromise) return inventoryLoadPromise;
  inventoryLoadPromise = api("/api/inventory")
    .then(state => {
      if (options.canApply && !options.canApply()) return inventoryState;
      inventoryState = state;
      inventoryLoadedAt = Date.now();
      return state;
    })
    .finally(() => {
      inventoryLoadPromise = null;
    });
  return inventoryLoadPromise;
}

function inventoryHasActiveEditor() {
  const editingField = document.activeElement?.closest?.("#inventoryView input, #inventoryView textarea, #inventoryView select, #inventoryView [contenteditable]");
  const editingModal = document.querySelector("#inventoryRoot .modal-backdrop, #inventoryRoot .stock-details-popover, #inventoryRoot .reserved-details-popover");
  return !!(editingField || editingModal || inventoryWritePending);
}

function refreshInventoryInBackground(force = false) {
  if (!inventoryState || !force && Date.now() - inventoryLoadedAt < viewDataRefreshMs || inventoryHasActiveEditor() || !window.appLiveRefreshIdle?.()) return;
  const previous = inventoryState;
  loadInventory({ force: true, canApply: () => !inventoryHasActiveEditor() && window.appLiveRefreshIdle?.() })
    .then(() => {
      if (JSON.stringify(previous) === JSON.stringify(inventoryState)) return;
      if (activeView === "inventory" && !inventoryHasActiveEditor() && window.appLiveRefreshIdle?.()) window.appRenderLiveUpdate($("#inventoryRoot"), renderInventory);
    })
    .catch(error => console.warn(error));
}

function fetchWorkflowList(query) {
  if (workflowListLoads.has(query)) return workflowListLoads.get(query);
  const epoch = workflowCacheEpoch;
  const pending = api(`/api/projects?q=${encodeURIComponent(query)}`).then(projects => {
    if (epoch === workflowCacheEpoch) workflowListCache.set(query, projects);
    return projects;
  }).finally(() => {
    if (workflowListLoads.get(query) === pending) workflowListLoads.delete(query);
  });
  workflowListLoads.set(query, pending);
  return pending;
}

async function loadProjectList() {
  const request = ++workflowListRequest;
  const query = $("#searchInput").value || "";
  renderWorkflowList(workflowListCache.get(query));
  let projects;
  try {
    projects = await fetchWorkflowList(query);
  } catch (error) {
    if (request !== workflowListRequest || activeView !== 'documents') return;
    throw error;
  }
  if (request !== workflowListRequest || activeView !== 'documents') return;
  renderWorkflowList(projects);
}

function renderWorkflowList(projects) {
  const list = $("#projectList");
  list.innerHTML = `<div class="workflow-table-wrap"><table class="workflow-table"><thead><tr><th>S.No</th><th>Selection No.</th><th>Project Name</th><th>Client / Consultant</th><th>Sales Person</th><th>Status</th><th>Actions</th></tr></thead><tbody>${projects?.map((project,index) => `
    <tr data-workflow-mode="${escapeHtml(project.workflowMode || 'vrv')}">
      <td>${index + 1}</td>
      <td><button type="button" class="workflow-selection-link" data-workflow-action="open" data-project-id="${escapeHtml(project.id)}">${escapeHtml(project.selectionNumber || (project.workflowMode === 'dx' ? 'DX Workflow' : project.workflowMode === 'vrv' ? 'VRV Workflow' : 'Workflow'))}</button><small>${project.createdAt ? escapeHtml(new Date(project.createdAt).toLocaleDateString()) : ''}</small></td>
      <td>${escapeHtml(project.project || project.title || "Untitled Project")}</td>
      <td><span class="workflow-client">${escapeHtml(project.customer || "—")}</span><small class="workflow-consultant">${escapeHtml(project.consultant || "—")}</small></td>
      <td class="workflow-sales-person">${escapeHtml(project.salesPerson || project.preparedBy || "—")}</td>
      <td><span class="workflow-status ${project.quotationDone ? 'done' : 'pending'}">${project.quotationDone ? 'Quotation Done' : 'Quotation Pending'}</span></td>
      <td><div class="project-card-actions">
        <button class="workflow-menu-button" type="button" data-workflow-menu="${project.id}" aria-label="Workflow actions"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg></button>
        <div class="workflow-row-menu hidden" data-workflow-menu-panel="${project.id}">
          <button type="button" data-workflow-action="open" data-project-id="${project.id}">Open</button>
          <button type="button" data-workflow-action="clone" data-project-id="${project.id}">Clone</button>
          <button type="button" class="danger-menu-item" data-workflow-action="delete" data-project-id="${project.id}">Delete</button>
        </div>
      </div></td>
    </tr>
  `).join("") || `<tr><td colspan="7" class="pipeline-empty">${projects ? "No saved workflows found." : "Loading workflows..."}</td></tr>`}</tbody></table></div>`;
  list.onclick = handleWorkflowListClick;
  list.onpointerover = event => {
    const link = event.target.closest('[data-workflow-action="open"]');
    const id = link?.dataset.projectId;
    if (id && !workflowProjectCache.has(id)) fetchWorkflowProject(id).catch(() => {});
  };
  list.onfocusin = event => {
    const link = event.target.closest('[data-workflow-action="open"]');
    const id = link?.dataset.projectId;
    if (id && !workflowProjectCache.has(id)) fetchWorkflowProject(id).catch(() => {});
  };
  document.removeEventListener("click", closeWorkflowMenus);
  document.addEventListener("click", closeWorkflowMenus);
}

async function deleteProject(projectId) {
  if (!confirm("Delete this project canvas? This cannot be undone.")) return;
  ++workflowListRequest;
  workflowListCache.clear();
  const row = [...document.querySelectorAll('#projectList [data-workflow-action="open"]')]
    .find(button => button.dataset.projectId === projectId)?.closest('tr');
  row?.remove();
  try {
    await api(`/api/projects/${projectId}`, { method: "DELETE" });
    workflowProjectCache.delete(projectId);
    if (state && state.id === projectId) state = null;
    toast("Project deleted");
  } catch (error) {
    toast(error.message || 'Could not delete workflow');
  } finally {
    loadProjectList().catch(error => toast(error.message || 'Could not refresh workflows'));
  }
}

function closeWorkflowMenus() {
  document.querySelectorAll(".workflow-row-menu").forEach(menu => menu.classList.add("hidden"));
}

async function handleWorkflowListClick(event) {
  const menuButton = event.target.closest("[data-workflow-menu]");
  if (menuButton) {
    event.stopPropagation();
    const panel = document.querySelector(`[data-workflow-menu-panel="${CSS.escape(menuButton.dataset.workflowMenu)}"]`);
    const wasOpen = panel && !panel.classList.contains("hidden");
    closeWorkflowMenus();
    if (panel && !wasOpen) {
      const rect = menuButton.getBoundingClientRect();
      panel.style.position = "fixed";
      panel.style.top = `${rect.bottom + 6}px`;
      panel.style.right = `${Math.max(8, window.innerWidth - rect.right)}px`;
      panel.classList.remove("hidden");
    }
    return;
  }

  const actionButton = event.target.closest("[data-workflow-action]");
  if (!actionButton) return;
  event.stopPropagation();
  closeWorkflowMenus();
  const projectId = actionButton.dataset.projectId;
  if (actionButton.dataset.workflowAction === "open") return loadProject(projectId,actionButton.closest('tr')?.dataset.workflowMode || '');
  if (actionButton.dataset.workflowAction === "delete") return deleteProject(projectId);
  if (actionButton.dataset.workflowAction === "clone") return cloneProject(projectId);
}

async function cloneProject(projectId) {
  const original = await api(`/api/projects/${projectId}`);
  const draft = await api("/api/projects?draft=1", { method: "POST", body: "{}" });
  const baseTitle = original.details?.project || original.title || "Untitled Project";
  const clone = structuredClone(original);
  clone.id = draft.id;
  clone.createdAt = draft.createdAt;
  clone.updatedAt = draft.updatedAt;
  clone.visible = true;
  clone.title = `${baseTitle} (Copy)`;
  clone.ownerId = currentUser?.id || '';
  clone.salesPerson = currentUser?.name || '';
  clone.createdById = currentUser?.id || '';
  clone.createdByName = currentUser?.name || '';
  clone.details = { ...(clone.details || {}), preparedBy: currentUser?.name || '', project: `${baseTitle} (Copy)` };
  clone.quotation = draft.quotation || clone.quotation;
  clone.uploads = [];
  clone.nodes = (clone.nodes || []).map(node => ({
    ...node,
    data: node.data && node.data.uploadId ? { ...node.data, uploadId: "", fileName: "", fileSize: 0 } : node.data
  }));
  await api(`/api/projects/${clone.id}`, { method: "PUT", body: JSON.stringify(clone) });
  await loadProjectList();
  toast("Workflow cloned");
}

function scheduleWorkflowRender(options = {}) {
  const shouldFit = !!options.fit;
  if (workflowRenderRequest) cancelAnimationFrame(workflowRenderRequest);
  workflowRenderRequest = requestAnimationFrame(() => {
    workflowRenderRequest = 0;
    if (activeView !== "canvas" || !state) return;
    render();
    // Both workflow modes now use full-width step pages instead of a zoomed node canvas.
  });
}

function render() {
  canvas.classList.toggle("dx-workspace", isDxWorkflow());
  if (isDxWorkflow()) return renderDxWorkspace();
  return renderVrvWorkspace();
  captureWorkflowNodeSizes();
  captureWorkflowTableScrollState();
  if (state.tables?.costing?.rows?.length) {
    recalcCosting();
    recalcBoq();
  }
  setWorkflowTitle(state.details.project || workflowTitleFallback());
  $("#projectMeta").textContent = state.details.project || "Internal project";
  canvas.innerHTML = "";
  state.nodes.filter(node => isDxWorkflow() || !["costing-table", "quotation", "costingTable"].includes(node.id) && !["costingTable", "quotation"].includes(node.type)).forEach(renderNode);
  sizeWorkflowCanvasToNodes();
  applyCanvasZoom();
  restoreWorkflowTableScrollState();
}

function captureWorkflowTableScrollState() {
  if (!canvas) return;
  canvas.querySelectorAll(".node[data-node-id] .table-scroll").forEach(scroll => {
    const nodeId = scroll.closest(".node")?.dataset.nodeId;
    if (!nodeId) return;
    workflowTableScrollState[nodeId] = {
      left: scroll.scrollLeft,
      top: scroll.scrollTop
    };
  });
}

function captureWorkflowNodeSizes() {
  if (!canvas || !state?.nodes) return;
  canvas.querySelectorAll(".node[data-node-id]").forEach(el => {
    const node = state.nodes.find(item => item.id === el.dataset.nodeId);
    if (node) persistWorkflowNodeSize(el, node);
  });
}

function persistWorkflowNodeSize(el, node, options = {}) {
  if (!tableKeys[node.type]) return false;
  const rect = el.getBoundingClientRect();
  const minSize = workflowNodeDefaultSize(node.id) || [0, 0];
  const width = Math.max(minSize[0], Math.round(rect.width / canvasZoom));
  const measuredHeight = Math.round(rect.height / canvasZoom);
  const height = Math.max(minSize[1], measuredHeight);
  const changed = Math.abs((node.width || 0) - width) > 2 || Math.abs((node.height || 0) - height) > 2;
  if (!changed) return false;
  node.width = width;
  node.height = height;
  if (options.userSized) node.userSized = true;
  if (options.save) {
    projectTouched = true;
    debounceSaveProject();
  }
  return true;
}

function restoreWorkflowTableScrollState() {
  requestAnimationFrame(() => {
    Object.entries(workflowTableScrollState).forEach(([nodeId, pos]) => {
      const scroll = canvas.querySelector(`.node[data-node-id="${CSS.escape(nodeId)}"] .table-scroll`);
      if (!scroll) return;
      scroll.scrollLeft = pos.left || 0;
      scroll.scrollTop = pos.top || 0;
    });
  });
}

function applyCompactLayout(force) {
  const version = isDxWorkflow() ? "dx-workflow-v1" : "screenshot-v5";
  if (!force && state.layoutVersion === version) return;
  const positions = isDxWorkflow() ? { ...dxWorkflowPositions } : {
    details: [0, 0],
    "thermal-upload": [180, 255],
    "vrv-upload": [640, 250],
    "thermal-table": [55, 520],
    "boq-table": [970, 430],
    "vrv-schedule": [170, 770]
  };
  state.nodes.forEach(node => {
    if (positions[node.id]) {
      node.x = positions[node.id][0];
      node.y = positions[node.id][1];
      applyDefaultNodeSize(node, true);
    }
  });
  state.layoutVersion = version;
}

function autoLayoutWorkflow() {
  const positions = isDxWorkflow() ? { ...dxWorkflowPositions } : {
    details: [0, 0],
    "thermal-upload": [180, 255],
    "vrv-upload": [640, 250],
    "thermal-table": [55, 520],
    "boq-table": [970, 430],
    "vrv-schedule": [170, 770]
  };
  const thermalRows = state.tables.thermal.rows.length;
  const boqRows = state.tables.boq.rows.length;
  const vrvRows = state.tables.vrvSchedule.rows.length;
  const thermalHeight = tableAutoHeight("thermal", thermalRows);
  const boqHeight = tableAutoHeight("boq", boqRows);
  const vrvHeight = tableAutoHeight("vrvSchedule", vrvRows);

  if (isDxWorkflow()) {
    const target = dxScheduleTargetPosition({ thermalHeight });
    positions["vrv-schedule"] = [target.x, target.y];
  }
  state.nodes.forEach(node => {
    if (positions[node.id] && !node.locked) {
      if (!node.userMoved) {
        node.x = positions[node.id][0];
        node.y = positions[node.id][1];
      }
      if (!node.userSized) applyAutoNodeSize(node, { thermalHeight, boqHeight, vrvHeight });
    }
  });
  canvas.style.width = isDxWorkflow() ? "1420px" : "1800px";
  canvas.style.height = `${positions["vrv-schedule"][1] + vrvHeight + 180}px`;
  sizeWorkflowCanvasToNodes();
}

function dxScheduleTargetPosition({ thermalHeight } = {}) {
  const exportNode = state?.nodes?.find(node => node.id === "thermal-table");
  const fallbackHeight = thermalHeight ?? tableAutoHeight("thermal", state?.tables?.thermal?.rows?.length || 0);
  const exportX = Number(exportNode?.x ?? dxWorkflowPositions["thermal-table"][0]);
  const exportY = Number(exportNode?.y ?? dxWorkflowPositions["thermal-table"][1]);
  const exportHeight = workflowLayoutNodeHeight(exportNode, fallbackHeight);
  const scheduleOffsetX = dxWorkflowPositions["vrv-schedule"][0] - dxWorkflowPositions["thermal-table"][0];
  return {
    x: Math.max(0, exportX + scheduleOffsetX),
    y: Math.max(dxWorkflowPositions["vrv-schedule"][1], exportY + exportHeight + 26)
  };
}

function sizeWorkflowCanvasToNodes() {
  if (!canvas || !state?.nodes?.length) return;
  const width = Math.max(
    isDxWorkflow() ? 1420 : 1800,
    ...state.nodes.map(node => Math.ceil((node.x || 0) + (node.width || workflowNodeDefaultSize(node.id)?.[0] || 260) + 80))
  );
  const height = Math.max(
    760,
    ...state.nodes.map(node => Math.ceil((node.y || 0) + (node.height || workflowNodeDefaultSize(node.id)?.[1] || 160) + 120))
  );
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
}

function tableAutoHeight(key, rowCount) {
  const rows = Math.max(0, rowCount);
  if (isDxWorkflow() && key === "thermal") return Math.max(205, Math.min(500, 104 + rows * 28 + 54));
  if (isDxWorkflow() && key === "vrvSchedule") return Math.max(230, Math.min(340, 104 + rows * 28 + 54));
  if (key === "costing") return 185;
  if (key === "boq") return Math.max(190, 104 + rows * 28 + 74);
  if (key === "thermal") return Math.max(205, 104 + rows * 28 + 54);
  if (key === "vrvSchedule") return Math.max(230, 104 + rows * 28 + 54);
  return 240;
}

function workflowLayoutNodeHeight(node, fallbackHeight) {
  if (!node) return fallbackHeight;
  if (node.userSized) return Number(node.height || fallbackHeight);
  return fallbackHeight;
}

function applyAutoNodeSize(node, heights) {
  const sizes = {
    "thermal-table": [isDxWorkflow() ? 640 : 520, heights.thermalHeight],
    "costing-table": [280, heights.costingHeight],
    "boq-table": [650, heights.boqHeight],
    "vrv-schedule": [isDxWorkflow() ? 1180 : 1550, heights.vrvHeight]
  };
  if (sizes[node.id]) {
    if (node.id === "costing-table") {
      node.width = sizes[node.id][0];
      node.height = sizes[node.id][1];
      return;
    }
    node.width = Math.max(node.width || 0, sizes[node.id][0]);
    node.height = isDxWorkflow()
      ? Math.max(workflowNodeDefaultSize(node.id)?.[1] || 0, sizes[node.id][1])
      : Math.max(node.height || 0, sizes[node.id][1]);
  }
}

function applyDefaultNodeSize(node, reset = false) {
  const size = workflowNodeDefaultSize(node.id);
  if (size) {
    node.width = reset ? size[0] : node.width || size[0];
    node.height = reset ? size[1] : node.height || size[1];
  }
}

function workflowNodeDefaultSize(nodeId) {
  const sizes = {
    "thermal-table": [isDxWorkflow() ? dxWorkflowDefaultSizes["thermal-table"][0] : 520, dxWorkflowDefaultSizes["thermal-table"][1]],
    "costing-table": [280, 185],
    "boq-table": [650, 190],
    "vrv-schedule": [isDxWorkflow() ? dxWorkflowDefaultSizes["vrv-schedule"][0] : 1550, dxWorkflowDefaultSizes["vrv-schedule"][1]]
  };
  return sizes[nodeId] || null;
}

function setZoom(next) {
  const minZoom = isDxWorkflow() ? 0.32 : 0.45;
  canvasZoom = Math.min(1.35, Math.max(minZoom, next));
  applyCanvasZoom();
}

function applyCanvasZoom() {
  if (isDxWorkflow()) return;
  canvas.style.transformOrigin = "0 0";
  canvas.style.transform = `scale(${canvasZoom})`;
  canvas.style.marginRight = `${Math.max(0, canvas.offsetWidth * (canvasZoom - 1))}px`;
  canvas.style.marginBottom = `${Math.max(0, canvas.offsetHeight * (canvasZoom - 1))}px`;
}

function zoomToFit() {
  const wrap = $("#canvasView");
  if (!wrap) return;
  const bounds = workflowCanvasFitBounds();
  const availableWidth = Math.max(600, wrap.clientWidth - 36);
  const availableHeight = Math.max(420, wrap.clientHeight - 36);
  const widthScale = availableWidth / bounds.width;
  const heightScale = availableHeight / bounds.height;
  const minZoom = isDxWorkflow() ? 0.32 : 0.45;
  setZoom(Math.min(0.9, Math.max(minZoom, Math.min(widthScale, heightScale))));
  wrap.scrollTo({ left: 0, top: 0, behavior: "smooth" });
}

function workflowCanvasFitBounds() {
  if (!state?.nodes?.length) {
    return { width: isDxWorkflow() ? 1420 : 1900, height: 760 };
  }
  const maxRight = Math.max(
    isDxWorkflow() ? 1420 : 1900,
    ...state.nodes.map(node => (node.x || 0) + (node.width || workflowNodeDefaultSize(node.id)?.[0] || 260) + 80)
  );
  const maxBottom = Math.max(
    760,
    ...state.nodes.map(node => (node.y || 0) + (node.height || workflowNodeDefaultSize(node.id)?.[1] || 160) + 80)
  );
  return { width: maxRight, height: maxBottom };
}

function renderNode(node) {
  const template = $("#nodeTemplate").content.firstElementChild.cloneNode(true);
  template.dataset.nodeId = node.id;
  template.classList.toggle("locked", !!node.locked);
  const minSize = workflowNodeDefaultSize(node.id);
  if (minSize) {
    node.width = Math.max(node.width || 0, minSize[0]);
    node.height = Math.max(node.height || 0, minSize[1]);
  }
  template.style.left = `${node.x}px`;
  template.style.top = `${node.y}px`;
  if (node.width) template.style.width = `${node.width}px`;
  if (node.height) template.style.height = `${node.height}px`;
  template.querySelector("h2").textContent = node.title;
  template.querySelector(".node-body").appendChild(nodeBody(node));
  if (["projectDetails"].includes(node.type)) template.classList.add("details-node");
  if (["thermalUpload", "vrvUpload", "file"].includes(node.type)) template.classList.add("upload-node");
  if (node.type === "costingTable") template.classList.add("workflow-costing-node");
  if (["thermalTable", "boqTable"].includes(node.type)) template.classList.add("table-node");
  if (node.type === "vrvSchedule") template.classList.add("wide-node");
  if (tableKeys[node.type] && node.type !== "costingTable") template.classList.add("resizable-node");
  if (node.locked) template.style.resize = "none";
  if (node.type === "quotation") template.classList.add("quotation-node");
  bindNode(template, node);
  bindResizeObserver(template, node);
  canvas.appendChild(template);
}

function bindResizeObserver(el, node) {
  if (!tableKeys[node.type]) return;
  const observer = new ResizeObserver(entries => {
    const rect = entries[0].contentRect;
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    if (el.dataset.userResizing !== "1") return;
    if (Math.abs((node.width || 0) - width) > 2 || Math.abs((node.height || 0) - height) > 2) {
      node.width = width;
      node.height = height;
      node.userSized = true;
      debounceSaveProject();
    }
  });
  observer.observe(el);
}

function workflowTableFittedHeight(el) {
  const header = el.querySelector(".node-header");
  const body = el.querySelector(".node-body");
  const table = el.querySelector(".table-scroll table");
  if (!header || !body || !table) return 0;
  const bodyStyle = getComputedStyle(body);
  const bodyPadding = parseFloat(bodyStyle.paddingTop || 0) + parseFloat(bodyStyle.paddingBottom || 0);
  const scrollHeight = Math.max(70, Math.ceil(table.offsetHeight + 18));
  const summaryHeight = workflowOuterHeight(el.querySelector(".summary"));
  const badgeHeight = workflowOuterHeight(el.querySelector(".excel-badge"));
  const minHeight = workflowNodeDefaultSize(el.dataset.nodeId)?.[1] || 0;
  return Math.max(minHeight, Math.ceil(header.offsetHeight + bodyPadding + scrollHeight + summaryHeight + badgeHeight + 4));
}

function clampWorkflowTableNode(el, node) {
  return;
}

function workflowOuterHeight(el) {
  if (!el) return 0;
  const style = getComputedStyle(el);
  return el.offsetHeight + parseFloat(style.marginTop || 0) + parseFloat(style.marginBottom || 0);
}

function bindNode(el, node) {
  const header = el.querySelector(".node-header");
  if (tableKeys[node.type]) {
    el.addEventListener("pointerdown", event => {
      projectTouched = true;
      const rect = el.getBoundingClientRect();
      const resizeZone = 22;
      const nearResizeHandle = event.clientX >= rect.right - resizeZone && event.clientY >= rect.bottom - resizeZone;
      if (nearResizeHandle) {
        el.dataset.userResizing = "1";
        const stopResizeTracking = () => {
          persistWorkflowNodeSize(el, node, { save: true, userSized: true });
          delete el.dataset.userResizing;
          window.removeEventListener("pointerup", stopResizeTracking);
          window.removeEventListener("pointercancel", stopResizeTracking);
          window.removeEventListener("mouseup", stopResizeTracking);
        };
        window.addEventListener("pointerup", stopResizeTracking);
        window.addEventListener("pointercancel", stopResizeTracking);
        window.addEventListener("mouseup", stopResizeTracking);
      }
    });
  }
  header.addEventListener("pointerdown", event => {
    if (node.locked || event.target.closest("button")) return;
    drag = { node, el, sx: event.clientX, sy: event.clientY, ox: node.x, oy: node.y };
    header.setPointerCapture(event.pointerId);
  });
  header.addEventListener("pointermove", event => {
    if (!drag || drag.node.id !== node.id) return;
    node.x = Math.max(0, drag.ox + (event.clientX - drag.sx) / canvasZoom);
    node.y = Math.max(0, drag.oy + (event.clientY - drag.sy) / canvasZoom);
    el.style.left = `${node.x}px`;
    el.style.top = `${node.y}px`;
  });
  header.addEventListener("pointerup", () => {
    if (drag && drag.node.id === node.id) {
      if (Math.abs((node.x || 0) - drag.ox) > 1 || Math.abs((node.y || 0) - drag.oy) > 1) {
        node.userMoved = true;
        if (isDxWorkflow() && node.id === "vrv-schedule") node.autoFollowExport = false;
      }
      drag = null;
      saveProject();
    }
  });

  const menu = el.querySelector(".node-menu");
  el.querySelector(".menu-button").addEventListener("click", event => {
    event.stopPropagation();
    menu.innerHTML = menuItems(node);
    menu.classList.toggle("hidden");
    bindMenu(menu, node);
  });
}

function menuItems(node) {
  const lockedText = node.locked ? "Unlock" : "Lock";
  const isVisibleTable = tableKeys[node.type] && node.type !== "costingTable";
  const download = isVisibleTable ? `<button data-action="download">Download Excel</button>` : "";
  const quotationDownload = node.type === "quotation" ? `<button data-action="download-doc">Download Word</button>` : "";
  const regen = isVisibleTable ? `<button data-action="regenerate">Regenerate</button>` : "";
  const preview = node.type === "file" || node.type.includes("Upload") ? `<button data-action="preview">Preview File</button>` : "";
  const uploadDownload = ["thermalUpload", "vrvUpload"].includes(node.type) && node.data?.uploadId ? `<button data-action="download-upload">Download File</button>` : "";
  const clearChat = node.type === "thermalUpload" ? `<button data-action="clear-thermal-chat">Clear Chat</button>` : "";
  const deleteUpload = node.data && node.data.uploadId ? `<button class="danger" data-action="delete-upload">Delete Uploaded File</button>` : "";
  const del = tableKeys[node.type] || node.type === "file" ? `<button class="danger" data-action="delete">Delete</button>` : "";
  return `<button data-action="lock">${lockedText}</button>${download}${quotationDownload}${regen}${preview}${uploadDownload}${clearChat}${deleteUpload}${del}`;
}

function bindMenu(menu, node) {
  menu.querySelectorAll("button").forEach(button => {
    button.addEventListener("click", async () => {
      const action = button.dataset.action;
      menu.classList.add("hidden");
      if (action === "lock") {
        node.locked = !node.locked;
        render();
        saveProject();
      }
      if (action === "download") downloadTable(tableKeys[node.type]);
      if (action === "regenerate") regenerate(node.type);
      if (action === "delete") deleteNodeData(node);
      if (action === "delete-upload") deleteUploadedFile(node);
      if (action === "preview") previewUpload(node);
      if (action === "download-upload") downloadUploadedFile(node);
      if (action === "clear-thermal-chat") clearThermalChat();
      if (action === "download-doc") downloadQuotation();
      if (action === "download-pdf") openQuotationPrint();
    });
  });
}

function nodeBody(node) {
  if (node.type === "projectDetails") return detailsBody();
  if (node.type === "thermalUpload") return thermalUploadBody(node);
  if (node.type === "vrvUpload") return vrvUploadBody(node);
  if (node.type === "costingTable") return workflowCostingButtonBody();
  if (tableKeys[node.type]) return tableBody(tableKeys[node.type], node);
  if (node.type === "quotation") return quotationBody();
  if (node.type === "file") return fileBody(node);
  return document.createElement("div");
}

function detailsBody() {
  const wrap = document.createElement("div");
  wrap.className = "details-grid";
  if (!state.details.model) state.details.model = "Daikin";
  if (!state.details.preparedBy && currentUser?.name) state.details.preparedBy = currentUser.name;
  const fields = [
    ["customer", "Customer"], ["contactPerson", "Contact Person"], ["telNo", "Tel. No"],
    ["email", "Email"], ["project", "Project"], ["date", "Date"],
    ["location", "Location"], ["model", "Model"], ["preparedBy", "Prepared By"]
  ];
  fields.forEach(([key, label]) => {
    const field = document.createElement("label");
    field.textContent = label;
    const input = document.createElement("input");
    input.type = key === "date" ? "date" : "text";
    input.dataset.detailKey = key;
    if (key === "customer") {
      input.setAttribute("list", "workflowCustomerList");
      input.placeholder = "Type to search customer";
    }
    if (key === "project") {
      input.setAttribute("list", "workflowProjectList");
      input.placeholder = "Type to search project";
    }
    input.value = key === "date" ? nativeDateValue(state.details[key]) : state.details[key] || "";
    input.addEventListener("input", () => {
      if (key === "customer") {
        if (!input.value.trim()) {
          setWorkflowDetail("customer", "", wrap);
          setWorkflowDetail("contactPerson", "", wrap);
          setWorkflowDetail("telNo", "", wrap);
          setWorkflowDetail("email", "", wrap);
          setWorkflowDetail("project", "", wrap);
          setWorkflowDetail("location", "", wrap);
          updateWorkflowProjectList(wrap);
          scheduleProjectSave();
          return;
        }
        if (findWorkflowCustomer(input.value)) {
          applyWorkflowCustomer(input.value, wrap);
          scheduleProjectSave();
        }
        return;
      }
      state.details[key] = input.value;
      if (key === "project") applyWorkflowProject(input.value, wrap);
      if (key === "project") {
        state.title = input.value || "Untitled Project";
        setWorkflowTitle(state.title);
      }
      scheduleProjectSave();
    });
    if (key === "customer") {
      input.addEventListener("change", () => validateWorkflowCustomerSelection(input.value, wrap));
      input.addEventListener("blur", () => validateWorkflowCustomerSelection(input.value, wrap));
    }
    field.appendChild(input);
    wrap.appendChild(field);
  });
  wrap.appendChild(workflowDatalist("workflowCustomerList", workflowCustomerNames()));
  wrap.appendChild(workflowDatalist("workflowProjectList", workflowProjectsForCustomer(state.details.customer)));
  return wrap;
}

function workflowDatalist(id, values) {
  const list = document.createElement("datalist");
  list.id = id;
  [...new Set(values.filter(Boolean))].forEach(value => {
    const option = document.createElement("option");
    option.value = value;
    list.appendChild(option);
  });
  return list;
}

function workflowCustomerNames() {
  return uniqueValues((salesData().customers || []).map(customer => customer.name));
}

function workflowProjectsForCustomer(customerName = "") {
  const customerKey = norm(customerName);
  return uniqueValues((salesData().projects || [])
    .filter(project => !customerKey || norm(project.customer) === customerKey)
    .map(project => project.name)
    .filter(Boolean));
}

function findWorkflowCustomer(customerName) {
  const key = norm(customerName);
  if (!key) return null;
  return (salesData().customers || []).find(item => norm(item.name) === key) || null;
}

function findWorkflowProject(projectName) {
  const key = norm(projectName);
  if (!key) return null;
  const customerKey = norm(state.details.customer);
  return (salesData().projects || []).find(item =>
    norm(item.name) === key && (!customerKey || norm(item.customer) === customerKey)
  ) || null;
}

function updateWorkflowProjectList(wrap) {
  const list = wrap.querySelector("#workflowProjectList");
  if (!list) return;
  list.innerHTML = "";
  workflowProjectsForCustomer(state.details.customer).forEach(value => {
    const option = document.createElement("option");
    option.value = value;
    list.appendChild(option);
  });
}

function applyWorkflowCustomer(customerName, wrap) {
  const customer = findWorkflowCustomer(customerName);
  if (!customer) return;
  setWorkflowDetail("customer", customer.name, wrap);
  setWorkflowDetail("contactPerson", customer.contact || "", wrap);
  setWorkflowDetail("telNo", customer.phone || "", wrap);
  setWorkflowDetail("email", customer.email || "", wrap);
  const allowedProjects = workflowProjectsForCustomer(customer.name).map(norm);
  if (state.details.project && !allowedProjects.includes(norm(state.details.project))) {
    setWorkflowDetail("project", "", wrap);
    setWorkflowDetail("location", "", wrap);
  }
  updateWorkflowProjectList(wrap);
}

function validateWorkflowCustomerSelection(customerName, wrap) {
  if (!String(customerName || "").trim()) return;
  if (findWorkflowCustomer(customerName)) {
    applyWorkflowCustomer(customerName, wrap);
    return;
  }
  setWorkflowDetail("customer", "", wrap);
  setWorkflowDetail("contactPerson", "", wrap);
  setWorkflowDetail("telNo", "", wrap);
  setWorkflowDetail("email", "", wrap);
  setWorkflowDetail("project", "", wrap);
  setWorkflowDetail("location", "", wrap);
  updateWorkflowProjectList(wrap);
  toast("Select a customer from the customer database.");
}

function applyWorkflowProject(projectName, wrap) {
  const project = findWorkflowProject(projectName);
  if (!project) return;
  setWorkflowDetail("project", project.name, wrap);
  setWorkflowDetail("location", project.location || "", wrap);
  setWorkflowDetail("model", state.details.model || "Daikin", wrap);
  if (project.customer) applyWorkflowCustomer(project.customer, wrap);
}

function setWorkflowDetail(key, value, wrap) {
  state.details[key] = value || "";
  const input = wrap.querySelector(`[data-detail-key="${key}"]`);
  if (input && input.value !== state.details[key]) input.value = state.details[key];
  if (key === "project") {
    state.title = state.details.project || "Untitled Project";
    setWorkflowTitle(state.title);
  }
}

function uploadCard(title, upload) {
  const card = document.createElement("div");
  card.className = `upload-card${upload ? " has-file" : ""}`;
  card.innerHTML = `<div><div class="pdf-icon"></div><strong class="${upload ? "upload-file-name" : ""}">${escapeHtml(upload ? upload.originalName : "No file uploaded")}</strong><span>${upload ? prettyBytes(upload.size) : "Click Upload"}</span></div>`;
  return card;
}

function thermalUploadBody(node) {
  const wrap = document.createElement("div");
  const upload = findUpload(node.data.uploadId);
  const card = uploadCard("Thermal_Sheet.pdf", upload);
  card.addEventListener("click", () => chooseUpload(node.id));
  wrap.appendChild(card);
  const actions = div("node-actions");
  actions.innerHTML = `<button data-action="chat">Open Chat</button>`;
  wrap.appendChild(actions);
  actions.querySelector('[data-action="chat"]').addEventListener("click", openThermalChat);
  return wrap;
}

function vrvUploadBody(node) {
  const wrap = document.createElement("div");
  const upload = findUpload(node.data.uploadId);
  const card = uploadCard("VRV_Selection_Report.pdf", upload);
  card.addEventListener("click", () => chooseUpload(node.id));
  wrap.appendChild(card);
  const actions = div("node-actions");
  actions.innerHTML = `<button data-action="sample">Build Tables</button>`;
  wrap.appendChild(actions);
  actions.querySelector('[data-action="sample"]').addEventListener("click", () => buildVrvTablesFromNode(node));
  return wrap;
}

async function buildVrvTablesFromNode(node) {
  const uploadId = node?.data?.uploadId;
  if (uploadId) {
    await extractVrvUpload(uploadId);
    render();
    saveProject();
    return;
  }
  await generateWorkflow();
}

function tableBody(key, node) {
  const table = state.tables[key];
  const wrap = document.createElement("div");
  wrap.className = "workflow-table-wrap";
  if (!table) {
    wrap.innerHTML = `<div class="upload-card"><div><strong>${node.title} unavailable</strong></div></div>`;
    return wrap;
  }
  if (key === "costing") recalcCosting();
  const scroll = div("table-scroll");
  const isDxSchedule = key === "vrvSchedule" && isDxWorkflow();
  const dxHeader = isDxSchedule ? dxScheduleTableHeader() : "";
  const dxColgroup = isDxSchedule ? dxScheduleTableColgroup(table.columns) : "";
  const html = [
    `<table${isDxSchedule ? " class=\"dx-selection-table\"" : ""}>`,
    dxColgroup,
    isDxSchedule
      ? dxHeader
      : `<thead><tr>${table.columns.map((column, index) => `<th>${key === "costing" && index === 0 ? `<button class="row-add-button" title="Add row" data-add-row="${key}">+</button>` : ""}${escapeHtml(column)}</th>`).join("")}</tr></thead>`,
    "<tbody>",
    table.rows.length
      ? table.rows.map((row, rowIndex) => {
        const editable = !node.locked && !isGeneratedTableRow(row);
        return `<tr class="${tableRowClass(row)}">${table.columns.map((column, colIndex) => {
          const review = tableCellNeedsReview(row, column);
          const title = review ? ` title="${escapeHtml(review.reason || "Needs review")}${review.first || review.second ? escapeHtml(`. First read: ${review.first || "-"}; second read: ${review.second || "-"}`) : ""}"` : "";
          return `<td class="${review ? "needs-review-cell" : ""}"${title} contenteditable="${editable}" data-table="${key}" data-row="${rowIndex}" data-col="${escapeHtml(column)}">${escapeHtml(row[column])}${key === "costing" && editable && colIndex === table.columns.length - 1 ? `<button class="row-delete-button" title="Delete row" data-delete-row="${rowIndex}">-</button>` : ""}</td>`;
        }).join("")}</tr>`;
      }).join("")
      : `<tr>${table.columns.map(() => `<td class="empty-cell"></td>`).join("")}</tr>`,
    "</tbody></table>"
  ].join("");
  scroll.innerHTML = html;
  wrap.appendChild(scroll);
  if (key === "costing" || key === "boq") wrap.appendChild(summaryBody(key));
  const badge = div("excel-badge");
  badge.textContent = "X";
  wrap.appendChild(badge);
  scroll.querySelectorAll("[contenteditable='true']").forEach(cell => {
    cell.addEventListener("blur", () => {
      const t = state.tables[cell.dataset.table];
      const row = t.rows[Number(cell.dataset.row)];
      row[cell.dataset.col] = cell.textContent.trim();
      clearTableCellReview(row, cell.dataset.col);
      if (cell.dataset.table === "costing") {
        if (cell.dataset.col === "Model") {
          row["Final Price (AED)"] = "";
          row["Increased Final Price (AED)"] = "";
          row["Amount (AED)"] = "";
        }
        recalcCosting();
        buildBoqFromCosting();
      }
      if (cell.dataset.table === "boq") recalcBoq();
      if (cell.dataset.table === "thermal") buildWorkflowScheduleFromThermal();
      if (cell.dataset.table === "vrvSchedule" && !isDxWorkflow()) {
        fillVrvScheduleLookups();
        rebuildVrvScheduleTotals();
      }
      if (cell.dataset.table === "vrvSchedule" && isDxWorkflow()) {
        const specifiedColumns = new Set(["Ref", "Type", "Location", "TKw", "SKw", "L/S"]);
        if (specifiedColumns.has(cell.dataset.col)) applyDxProposal(row);
      }
      if (cell.dataset.table === "costing") {
        preserveTableSizes = true;
        autoLayoutWorkflow();
        preserveTableSizes = false;
      }
      render();
      saveProject();
    });
  });
  scroll.querySelectorAll("[data-add-row]").forEach(button => {
    button.addEventListener("click", event => {
      event.stopPropagation();
      addCostingRow();
    });
  });
  scroll.querySelectorAll("[data-delete-row]").forEach(button => {
    button.addEventListener("click", event => {
      event.stopPropagation();
      deleteCostingRow(Number(button.dataset.deleteRow));
    });
  });
  return wrap;
}

function dxScheduleTableColgroup(columns) {
  const widths = {
    "Ref": 96,
    "Type": 104,
    "Location": 218,
    "TKw": 68,
    "SKw": 68,
    "L/S": 68,
    "Model ( Indoor / Outdoor )": 212,
    "Qty": 58,
    "NOMINAL TR": 86,
    "Proposed Type": 96,
    "Refrigerant": 92,
    "Indoor Temperature": 74,
    "Outdoor Temperature": 76,
    "TC": 58,
    "SC": 58,
    "AFR L/S": 66,
    "SPEED": 68,
    "Actual Power Input": 80,
    "ESMA Power Input": 80,
    "COP (W/W)": 70,
    "ESP": 60,
    "Power Supply": 96,
    "Indoor H (mm)": 70,
    "Indoor W (mm)": 70,
    "Indoor D (mm)": 70,
    "Outdoor H (mm)": 72,
    "Outdoor W (mm)": 72,
    "Outdoor D (mm)": 72,
    "Indoor Weight (kg)": 82,
    "Outdoor Weight (kg)": 84
  };
  return `<colgroup>${columns.map(column => `<col style="width:${widths[column] || 80}px">`).join("")}</colgroup>`;
}

function dxScheduleTableHeader() {
  return `<thead>
    <tr class="dx-selection-group-row">
      <th class="dx-specified" colspan="6">SPECIFIED</th>
      <th class="dx-proposed" colspan="24">PROPOSED</th>
    </tr>
    <tr class="dx-selection-divider-row"><th colspan="30" aria-hidden="true"></th></tr>
    <tr class="dx-selection-header-row">
      <th class="dx-specified" rowspan="2">Ref</th>
      <th class="dx-specified" rowspan="2">Type</th>
      <th class="dx-specified" rowspan="2">Location</th>
      <th class="dx-specified" rowspan="2">TKw</th>
      <th class="dx-specified" rowspan="2">SKw</th>
      <th class="dx-specified" rowspan="2">L/S</th>
      <th class="dx-proposed" rowspan="2">Model ( Indoor / Outdoor )</th>
      <th class="dx-proposed" rowspan="2">Qty</th>
      <th class="dx-proposed" rowspan="2">NOMINAL TR</th>
      <th class="dx-proposed" rowspan="2">Type</th>
      <th class="dx-proposed" rowspan="2">Refrigerant</th>
      <th class="dx-proposed" colspan="2">Temperature</th>
      <th class="dx-proposed" colspan="2">Capacity (KW)</th>
      <th class="dx-proposed">AFR</th>
      <th class="dx-proposed" rowspan="2">SPEED</th>
      <th class="dx-proposed" colspan="2">Power Input, KW</th>
      <th class="dx-proposed">COP</th>
      <th class="dx-proposed" rowspan="2">ESP</th>
      <th class="dx-proposed" rowspan="2">Power Supply</th>
      <th class="dx-proposed" colspan="3">Dimensions Indoor, mm</th>
      <th class="dx-proposed" colspan="3">Dimensions Outdoor, mm</th>
      <th class="dx-proposed" colspan="2">Weight</th>
    </tr>
    <tr class="dx-selection-subheader-row">
      <th class="dx-proposed">Indoor</th>
      <th class="dx-proposed">Outdoor</th>
      <th class="dx-proposed">TC</th>
      <th class="dx-proposed">SC</th>
      <th class="dx-proposed">L/S</th>
      <th class="dx-proposed">Actual</th>
      <th class="dx-proposed">ESMA</th>
      <th class="dx-proposed">W/W</th>
      <th class="dx-proposed">H</th>
      <th class="dx-proposed">W</th>
      <th class="dx-proposed">D</th>
      <th class="dx-proposed">H</th>
      <th class="dx-proposed">W</th>
      <th class="dx-proposed">D</th>
      <th class="dx-proposed">Indoor kg</th>
      <th class="dx-proposed">Outdoor kg</th>
    </tr>
  </thead>`;
}

function tableCellNeedsReview(row, column) {
  return row?.__reviewCells?.[column] || null;
}

function clearTableCellReview(row, column) {
  if (!row?.__reviewCells?.[column]) return;
  delete row.__reviewCells[column];
  if (!Object.keys(row.__reviewCells).length) delete row.__reviewCells;
}

function isEmptyRow(row) {
  return Object.entries(row || {})
    .filter(([key]) => !key.startsWith("__"))
    .every(([, value]) => String(value ?? "").trim() === "");
}

function isGeneratedTableRow(row) {
  return Boolean(row?.__rowType);
}

function tableRowClass(row) {
  if (row?.__rowType === "total") return "total-row";
  if (row?.__rowType === "separator" || isEmptyRow(row)) return "separator-row";
  return "";
}

function addCostingRow() {
  const columns = state.tables.costing.columns;
  const row = Object.fromEntries(columns.map(column => [column, ""]));
  row["S.No"] = state.tables.costing.rows.length + 1;
  row.Qty = 1;
  state.tables.costing.rows.push(row);
  recalcCosting();
  buildBoqFromCosting();
  preserveTableSizes = true;
  autoLayoutWorkflow();
  preserveTableSizes = false;
  render();
  saveProject();
}

function deleteCostingRow(index) {
  if (index < 0 || index >= state.tables.costing.rows.length) return;
  state.tables.costing.rows.splice(index, 1);
  recalcCosting();
  buildBoqFromCosting();
  preserveTableSizes = true;
  autoLayoutWorkflow();
  preserveTableSizes = false;
  render();
  saveProject();
}

function summaryBody(key) {
  const box = div("summary");
  const summary = state.tables[key].summary || {};
  const rows = key === "costing"
    ? [
        ["Total Amount", money(summary.totalAmount)]
      ]
    : [
        ["Total", money(summary.total)],
        ["VAT 5%", money(summary.vat)],
        ["Net Amount", money(summary.netAmount)]
      ];
  box.innerHTML = rows.map(([k, v]) => `<strong>${k}</strong><span>${v}</span>`).join("");
  return box;
}

function workflowCostingButtonBody() {
  const wrap = document.createElement("div");
  const count = workflowCostingSourceRows().length || state.tables.costing.rows.length || 0;
  wrap.innerHTML = `
    <button class="upload-card workflow-costing-button" id="workflowOpenCostingBtn" type="button">
      <div>
        <div class="workflow-costing-icon">AED</div>
        <strong>Costing Sheet</strong>
        <span>${count ? `${count} extracted item${count === 1 ? "" : "s"}` : "Open Sales Desk Costing"}</span>
      </div>
    </button>
  `;
  wrap.querySelector("#workflowOpenCostingBtn").addEventListener("click", openWorkflowCostingSheet);
  return wrap;
}

function workflowCostingSourceRows() {
  const materialRows = state.extracted?.vrv?.materialRows || [];
  if (materialRows.length) return materialRows.map(row => ({ model: row.model, qty: row.qty }));
  return (state.tables.costing.rows || [])
    .filter(row => row.Model)
    .map(row => ({ model: row.Model, qty: row.Qty }));
}

function findWorkflowCostingSheet(sheets = []) {
  const projectKey = norm(state.details?.project || state.title || "");
  const customerKey = norm(state.details?.customer || "");
  return sheets.find(sheet => sheet.sourceWorkflowProjectId === state.id)
    || sheets.find(sheet => {
      if (!sheet.isSaved || !projectKey) return false;
      const sheetProject = norm(sheet.project || sheet.title || "");
      if (sheetProject !== projectKey) return false;
      return !customerKey || !sheet.customer || norm(sheet.customer) === customerKey;
    })
    || null;
}

async function openWorkflowCostingSheet() {
  await loadCosting({ force: true }).catch(error => toast(error.message || "Unable to load Sales Desk Price List"));
  const sourceRows = workflowCostingSourceRows();
  if (!sourceRows.length) return toast("Build tables from the VRV Selection Report first.");
  const existing = findWorkflowCostingSheet(costingState?.sheets || []);
  const sheet = existing || newCostingSheet();
  sheet.sourceWorkflowProjectId = state.id;
  if (!existing) {
    costingState = costingState || { priceItems: [], sheets: [], customers: [], projects: [], stockModels: [] };
    costingState.sheets.unshift(sheet);
  }
  if (!sheet.isSaved) {
    sheet.customer = state.details.customer || sheet.customer || "";
    sheet.project = state.details.project || state.title || sheet.project || "";
    sheet.title = sheet.project || "Costing Sheet";
    sheet.enquiryNo = state.details.enquiryNo || sheet.enquiryNo || "";
    sheet.rows = sourceRows.map(row => costingRowWithPrice({
      id: costingId(),
      model: row.model || "",
      qty: Math.max(1, costingNumber(row.qty || 1)),
      listPrice: 0,
      multiplier: 1,
      costPrice: 0,
      finalPrice: 0,
      increasedFinalPrice: 0,
      sellingPrice: 0,
      priceSource: "Price List"
    }, sheet));
  }
  costingActiveSheetId = sheet.id;
  costingHistoryOpen = false;
  costingProjectSaved = !!sheet.isSaved;
  costingMode = "sheet";
  showSalesDesk("costing");
}

function quotationBody() {
  const wrap = document.createElement("div");
  wrap.innerHTML = `
    <button class="upload-card workflow-quote-button" id="workflowCreateQuoteBtn" type="button" style="height:150px;width:100%;cursor:pointer">
      <div><div class="pdf-icon download-icon"></div><strong>Create Quotation</strong><span>Open Sales Desk</span></div>
    </button>
  `;
  wrap.querySelector("#workflowCreateQuoteBtn").addEventListener("click", createSalesQuotationFromWorkflow);
  return wrap;
}

async function createSalesQuotationFromWorkflow() {
  if (!state) return;
  const customerName = state.details.customer || "";
  if (customerName) {
    if (!salesCrmState) await loadSalesCrm();
    const existingCustomer = (salesData().customers || []).find(item => norm(item.name) === norm(customerName));
    salesCrmState = await api("/api/sales-crm/customers", {
      method: "POST",
      body: JSON.stringify({
        id: existingCustomer?.id || "",
        name: customerName,
        contact: existingCustomer?.contact || state.details.contactPerson || "",
        phone: existingCustomer?.phone || state.details.telNo || "",
        email: existingCustomer?.email || state.details.email || "",
        address: existingCustomer?.address || state.details.location || "",
        detail: existingCustomer?.detail || state.details.project || "",
        type: existingCustomer?.type || "Commercial"
      })
    });
  } else if (!salesCrmState) {
    await loadSalesCrm();
  }
  salesQuotationDraft = quoteDraftFromSource({
    customer: customerName,
    project: state.details.project || "",
    location: state.details.location || "",
    enquiryNo: state.details.enquiryNo || "",
    items: workflowBoqQuoteItems(),
    manualSubtotal: money(state.tables.boq.summary?.total || state.tables.costing.summary?.totalAmount || 0)
  });
  salesQuotationRevisionNoLock = "";
  salesQuotationMode = "create";
  showSalesDesk("quotation");
  toast("Quotation draft prepared from workflow");
}

function workflowBoqQuoteItems() {
  if (!isDxWorkflow() && state.tables.costing?.rows?.length) {
    return state.tables.costing.rows.filter(row => row.Model && Number(row.Qty) > 0).map(row => ({
      description: (state.tables.boq.rows || []).find(item => Number(item['S.No']) === Number(row['S.No']))?.Description || row.Model,
      qty: Number(row.Qty), unit: 'Nos', unitPrice: Number(row['Increased Final Price (AED)'] || 0)
    }));
  }
  const boqRows = state.tables.boq.rows || [];
  if (!boqRows.length) return [{ description: "", qty: 1, unit: "Nos", unitPrice: 0 }];
  return boqRows.map(row => {
    const qty = Number(row.Qty || 0) || 1;
    return {
      description: row.Description || "",
      qty,
      unit: "Nos",
      unitPrice: 0
    };
  });
}

function renderInventory() {
  if (inventoryScreen === "ool") { document.querySelector("#pageTitle").textContent="Inventory › OOL List"; document.querySelector("#projectMeta").textContent="Daikin-held materials, delivery requests and confirmations"; document.querySelector("#viewActions").innerHTML=""; window.OOL.mount(document.querySelector("#inventoryRoot")); return; }
  const root = $("#inventoryRoot");
  if (!inventoryState) {
    root.innerHTML = "";
    return;
  }
  renderViewActions();
  let content = "";
  if (inventoryScreen === "supplier") content = supplierDnViewHtml();
  else if (inventoryScreen === "supplierAll") content = supplierDnAllViewHtml();
  else if (inventoryScreen === "delivery") content = deliveryNoteViewHtml();
  else if (inventoryScreen === "returns") content = returnDeliveryNotesHtml();
  else if (inventoryScreen === "customers") content = customerListViewHtml();
  else if (inventoryScreen === "stock") content = stockViewHtml();
  else content = inventoryDashboardHtml();
  root.innerHTML = inventoryTopbarConfig() ? `<div class="inventory-topbar-moved ${["supplier","supplierAll"].includes(inventoryScreen)?"supplier-dn-page":""}">${content}</div>` : content;
  bindInventoryEvents();
  refreshDeliveryDownloadState();
}

function renderInventoryLoading() {
  renderPageSkeleton('inventoryRoot', 'Inventory');
}

function renderInventoryLoadError() {
  const root = $("#inventoryRoot");
  root.innerHTML = `<section class="inventory-card"><div class="inventory-loading-state inventory-load-error" role="alert"><span>Inventory data could not be loaded.</span><button class="ghost-button" data-retry-inventory>Retry</button></div></section>`;
  root.querySelector("[data-retry-inventory]")?.addEventListener("click", () => showInventory(inventoryScreen));
}

function inventoryDashboardHtml() {
  const d = inventoryState.dashboard;
  const totalReservedQty = (d.stock || []).reduce((sum, item) => sum + Number(item.reservedQty || 0), 0);
  const totalFreeStock = (d.stock || []).reduce((sum, item) => sum + Number(item.freeStock ?? (Number(item.qty || 0) - Number(item.reservedQty || 0))), 0);
  const movements = d.movements || [...(d.recentIn || []), ...(d.recentOut || [])];
  const recentActivity = [
    ...dashboardRecentTransactions(movements.filter(item => Number(item.quantity || 0) > 0), "in").map(item => ({ ...item, direction: "in" })),
    ...dashboardRecentTransactions(movements.filter(item => Number(item.quantity || 0) < 0), "out").map(item => ({ ...item, direction: "out" }))
  ].sort((a, b) => {
    const dateA = Date.parse(parseInventoryDate(a.date) || "") || 0;
    const dateB = Date.parse(parseInventoryDate(b.date) || "") || 0;
    return dateB - dateA || (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);
  }).slice(0, 5);
  return `
    <div class="inventory-dashboard">
    <div class="inventory-topbar">
      <div class="inventory-title"><h2>Inventory Dashboard</h2><p>Simple AC unit stock summary.</p></div>
      <div class="inventory-search"><input id="inventorySearch" placeholder="Search model, description, or DN..."><button class="primary-button" data-go-inventory="supplier">Upload DN</button></div>
    </div>
    <div class="kpi-grid inventory-dashboard-kpis">
      <div class="kpi-card inventory-dashboard-kpi blue"><span class="inventory-kpi-icon"><img src="/assets/package.svg" alt=""></span><div><span>Total Models</span><strong>${d.totalModels}</strong><span>Different AC Models</span></div></div>
      <div class="kpi-card inventory-dashboard-kpi green"><span class="inventory-kpi-icon"><img src="/assets/database.svg" alt=""></span><div><span>Total Stock Units</span><strong>${d.totalStockUnits}</strong><span>All AC Units in Stock</span></div></div>
      <div class="kpi-card inventory-dashboard-kpi orange"><span class="inventory-kpi-icon"><img src="/assets/lock-keyhole.svg" alt=""></span><div><span>Total Reserved Qty</span><strong>${totalReservedQty}</strong><span>All Reserved Units</span></div></div>
      <div class="kpi-card inventory-dashboard-kpi purple"><span class="inventory-kpi-icon"><img src="/assets/package-check.svg" alt=""></span><div><span>Total Free Stock</span><strong>${totalFreeStock}</strong><span>Free Stock After Reserved</span></div></div>
    </div>
    <div class="inventory-dashboard-layout">
      <section class="inventory-card inventory-list-card inventory-dashboard-overview">
        <div class="inventory-dashboard-section-title"><span class="inventory-dashboard-heading-icon blue"><img src="/assets/chart-no-axes-column.svg" alt=""></span><h3>Stock Overview</h3></div>
        <table class="inventory-table inventory-list-table dashboard-stock-table"><thead><tr><th>Model No.</th><th>Warehouse Qty</th><th>Reserved Qty</th><th>Free Stock</th></tr></thead><tbody>
          ${dashboardStockOverviewRowsHtml()}
        </tbody></table>
      </section>
      <div class="inventory-dashboard-activity">
        <section class="inventory-card inventory-dashboard-timeline"><div class="inventory-dashboard-section-title"><span class="inventory-dashboard-heading-icon blue"><img src="/assets/chart-no-axes-column.svg" alt=""></span><h3>Recent Stock Activity</h3></div><div class="inventory-activity-list">${recentActivity.map(item => dashboardRecentTransactionHtml(item, item.direction)).join("") || `<p class="inventory-muted inventory-activity-empty">No stock activity yet.</p>`}</div></section>
      </div>
    </div>
    </div>
  `;
}

function dashboardRecentTransactions(movements, direction) {
  const records = direction === "in"
    ? (inventoryState.supplierDns || []).filter(item => norm(item.status) === "CONFIRMED")
    : (inventoryState.deliveryNotes || []).filter(item => ["ISSUED", "DELIVERED"].includes(norm(item.status)));
  const seen = new Set();
  return movements.map(movement => {
    const referenceNo = String(movement.referenceNo || "").trim();
    const recordReference = item => direction === "in" ? item.supplierDnNo : item.dnNo;
    const recordDate = item => direction === "in" ? item.uploadedDate : item.date;
    const matching = referenceNo ? records.filter(item => norm(recordReference(item)) === norm(referenceNo)) : [];
    const record = matching.find(item => String(recordDate(item) || "") === String(movement.date || "")) || matching[0];
    const key = record?.id || `${referenceNo}|${movement.date}|${movement.modelNo}`;
    if (seen.has(key)) return null;
    seen.add(key);
    const lines = (record?.lines || []).map(line => ({
      modelNo: line.modelNo || line.model || "",
      qty: Number(direction === "in" ? line.finalQty || 0 : line.qtyGoingOut || 0)
    })).filter(line => line.modelNo && line.qty > 0);
    return {
      referenceNo: recordReference(record || {}) || referenceNo,
      date: record ? recordDate(record) || movement.date : movement.date,
      createdAt: record?.createdAt || movement.createdAt || "",
      customerName: direction === "out" ? record?.customerName || "" : "",
      lines: lines.length ? lines : [{ modelNo: movement.modelNo || "", qty: Math.abs(Number(movement.quantity || 0)) }]
    };
  }).filter(Boolean);
}

function dashboardRecentTransactionHtml(item, direction) {
  return `<article class="inventory-activity-item stock-${direction}"><div class="inventory-activity-meta"><div class="inventory-activity-identity"><span class="inventory-activity-type">Stock ${direction === "in" ? "In" : "Out"}</span><strong>${escapeHtml(item.referenceNo || (direction === "in" ? "Stock In" : "Delivery Note"))}</strong></div><time>${escapeHtml(formatInventoryDate(item.date))}</time></div>${item.customerName ? `<div class="inventory-activity-customer">${escapeHtml(item.customerName)}</div>` : ""}<div class="inventory-activity-models">${item.lines.map(line => `<div class="inventory-activity-model"><span>${escapeHtml(line.modelNo)}</span><b>${line.qty} pcs</b></div>`).join("")}</div></article>`;
}

function dashboardStockOverviewRowsHtml() {
  const query = norm(inventoryDashboardSearchQuery);
  const overviewStock = (inventoryState?.dashboard?.stock || []).filter(item => {
    const warehouseQty = Number(item.qty || 0);
    const reservedQty = Number(item.reservedQty || 0);
    const freeStock = Number(item.freeStock ?? (warehouseQty - reservedQty));
    const rowText = norm(`${item.modelNo || ""} ${item.description || ""}`);
    if (query) return rowText.includes(query);
    return warehouseQty !== 0 || reservedQty !== 0 || freeStock !== 0;
  });
  return overviewStock.map(item => {
    const reservedQty = Number(item.reservedQty || 0);
    const freeStock = Number(item.freeStock ?? (Number(item.qty || 0) - reservedQty));
    return `<tr><td><strong>${escapeHtml(item.modelNo)}</strong>${item.description ? `<span class="dashboard-model-description">${escapeHtml(item.description)}</span>` : ""}</td><td><span class="inventory-dashboard-qty ${Number(item.qty || 0) > 0 ? "positive" : "neutral"}">${item.qty}</span></td><td><span class="inventory-dashboard-qty ${reservedQty > 0 ? "reserved" : "neutral"}">${reservedQty}</span></td><td><span class="inventory-dashboard-qty ${freeStock > 0 ? "positive" : "empty"}">${freeStock}</span></td></tr>`;
  }).join("") || `<tr><td colspan="4">${query ? "No matching models found." : "No stock yet."}</td></tr>`;
}

function refreshDashboardStockOverview() {
  const body = document.querySelector(".dashboard-stock-table tbody");
  if (body) body.innerHTML = dashboardStockOverviewRowsHtml();
}

function supplierDnViewHtml() {
  const dns = inventoryState.supplierDns || [];
  const list = supplierDnListState(false);
  const active = activeSupplierDnId ? dns.find(dn => dn.id === activeSupplierDnId) : null;
  return `
    <div class="inventory-topbar">
      <div class="inventory-title"><h2>Supplier DN</h2><p>Latest 5 stock-in records and upload verification.</p></div>
      <div class="inventory-search"><input id="supplierSearchInput" value="${escapeHtml(supplierSearchQuery)}" placeholder="Search DN No, Project Name, Model No"></div>
    </div>
    <div class="inventory-card inventory-list-card">
      <div class="inventory-list-heading"><h3><span class="supplier-heading-icon"><img src="/assets/maintenance-icons/clipboard-list.svg" alt=""></span>Supplier DNs</h3><span data-supplier-dn-count>${list.countLabel}</span></div>
      <table class="inventory-table inventory-list-table supplier-dn-table"><thead><tr><th>Date</th><th>Details</th><th>Models</th><th>Total Qty</th><th>Status</th><th>Action</th></tr></thead><tbody data-supplier-dn-rows>
        ${supplierDnRows(list.rows)}
      </tbody></table>
      <div data-supplier-dn-pagination>${list.pagination}</div>
    </div>
    ${supplierVerificationDismissed ? "" : `<div class="inventory-card supplier-verification-card">
      <div class="supplier-verification-bar">
        <h3 class="supplier-verification-heading"><span class="supplier-heading-icon"><img src="/assets/maintenance-icons/shield-check.svg" alt=""></span>Verification Details</h3>
        <button class="supplier-verification-close" type="button" id="closeSupplierVerificationBtn" aria-label="Close verification details" title="Close verification details"><img src="/assets/maintenance-icons/x.svg" alt=""></button>
      </div>
      ${active ? supplierVerificationHtml(active) : `<label class="upload-zone" id="supplierUploadZone">Upload DN<br><span class="inventory-muted">AI/OCR detects model and quantity.</span></label>`}
    </div>`}
  `;
}

function supplierDnAllViewHtml() {
  const list = supplierDnListState(true);
  return `
    <div class="inventory-topbar">
      <div class="inventory-title"><h2>Supplier DN</h2><p>All uploaded and manual stock entries.</p></div>
      <div class="inventory-search"><input id="supplierAllSearchInput" value="${escapeHtml(supplierSearchQuery)}" placeholder="Search DN No, Project Name, Model No"></div>
    </div>
    <div class="inventory-card inventory-list-card">
      <div class="inventory-list-heading"><h3><span class="supplier-heading-icon"><img src="/assets/maintenance-icons/clipboard-list.svg" alt=""></span>All Supplier DNs</h3><span data-supplier-dn-count>${list.countLabel}</span></div>
      <table class="inventory-table inventory-list-table supplier-dn-all-table"><thead><tr><th>Date</th><th>Details</th><th>Models</th><th>Total Qty</th><th>Status</th><th>Action</th></tr></thead><tbody data-supplier-dn-rows>
        ${supplierDnRows(list.rows)}
      </tbody></table>
      <div data-supplier-dn-pagination>${list.pagination}</div>
    </div>
  `;
}

function supplierDnListState(allRecords) {
  const dns = inventoryState?.supplierDns || [];
  const query = supplierSearchQuery.trim().toLowerCase();
  const matches = query ? dns.filter(dn => [
    dn.supplierDnNo, dn.projectName, dn.supplierName, supplierDnModels(dn),
    ...(dn.lines || []).map(line => line.description || "")
  ].some(value => String(value || "").toLowerCase().includes(query))) : dns;
  if (!allRecords && !query) {
    const rows = matches.slice(0, 5);
    return { rows, countLabel: `${rows.length} recent record${rows.length === 1 ? "" : "s"}`, pagination: "" };
  }
  const pageSize = 50;
  supplierAllPage = Math.min(Math.max(1, supplierAllPage), Math.max(1, Math.ceil(matches.length / pageSize)));
  const rows = matches.slice((supplierAllPage - 1) * pageSize, supplierAllPage * pageSize);
  const countLabel = query
    ? `${matches.length} matching record${matches.length === 1 ? "" : "s"}`
    : `${matches.length} record${matches.length === 1 ? "" : "s"} in this view`;
  return { rows, countLabel, pagination: supplierDnPagination(matches.length, pageSize, supplierAllPage) };
}

function refreshSupplierDnSearchResults() {
  const root = $("#inventoryRoot");
  const list = supplierDnListState(inventoryScreen === "supplierAll");
  const count = root.querySelector("[data-supplier-dn-count]");
  const body = root.querySelector("[data-supplier-dn-rows]");
  const pagination = root.querySelector("[data-supplier-dn-pagination]");
  if (count) count.textContent = list.countLabel;
  if (body) body.innerHTML = supplierDnRows(list.rows);
  if (pagination) pagination.innerHTML = list.pagination;
}

function supplierDnRows(dns) {
  return dns.map(dn => {
    const supplierDnNo = String(dn.supplierDnNo || "").trim();
    const projectName = String(dn.projectName || "").trim();
    const details = dn.isManualAdjustment
      ? supplierDnNo || "-"
      : [supplierDnNo, projectName].filter(Boolean).join(" - ") || "-";
    const models = supplierDnModels(dn);
    const modelsClass = models.length > 140 ? " compact" : models.length > 80 ? " condensed" : "";
    const detailsHtml = dn.uploadId
      ? `<a class="supplier-dn-upload-link" href="/api/inventory/uploads/${encodeURIComponent(dn.uploadId)}" download><strong>${escapeHtml(details)}</strong></a>`
      : `<strong>${escapeHtml(details)}</strong>`;
    const actions = supplierDnConfirmPending.has(dn.id) ? [] : supplierDnMenuItems(dn);
    const statusHtml = supplierDnConfirmPending.has(dn.id)
      ? `<span class="supplier-dn-confirming-pill" role="status"><span class="po-upload-spinner" aria-hidden="true"></span>Confirming...</span>`
      : statusPill(dn.status);
    return `<tr><td>${formatInventoryDate(dn.uploadedDate)}</td><td>${detailsHtml}</td><td class="supplier-dn-models-cell${modelsClass}">${escapeHtml(models)}</td><td>${sumSupplierQty(dn)}</td><td>${statusHtml}</td><td>${actions.length ? rowMenu(actions) : "-"}</td></tr>`;
  }).join("") || `<tr><td colspan="6">${supplierSearchQuery.trim() ? "No matching Supplier DNs found." : "No Supplier DN uploaded."}</td></tr>`;
}

function supplierDnModels(dn) {
  const models = [...new Set((dn?.lines || []).map(line => String(line.modelNo || "").trim()).filter(Boolean))];
  return models.join(", ") || "-";
}

function supplierDnPagination(total, pageSize, currentPage) {
  const totalPages = Math.ceil(total / pageSize);
  if (totalPages <= 1) return "";
  return `
    <div class="table-pagination">
      <span>Showing ${((currentPage - 1) * pageSize) + 1} to ${Math.min(currentPage * pageSize, total)} of ${total} entries</span>
      <div>
        ${Array.from({ length: totalPages }, (_, index) => {
          const page = index + 1;
          return `<button class="mini-button ${page === currentPage ? "active-page" : ""}" data-supplier-page="${page}">${page}</button>`;
        }).join("")}
      </div>
    </div>
  `;
}

function supplierDnMenuItems(dn) {
  if (dn.isManualAdjustment && !isCurrentAdmin()) return [];
  const items = [];
  items.push({ label: "Edit", action: "edit-supplier", id: dn.id });
  items.push({ label: "Cancel", action: "cancel-supplier", id: dn.id, danger: true });
  if (isCurrentAdmin()) items.push({ label: "Delete", action: "delete-supplier", id: dn.id, danger: true });
  return items;
}

function supplierVerificationHtml(dn) {
  return `
    <div class="form-grid">
      <label>Date<input type="date" data-supplier-field="uploadedDate" value="${nativeDateValue(dn.uploadedDate || "")}"></label>
      <label>Project Name<input data-supplier-field="projectName" value="${escapeHtml(dn.projectName || "")}"></label>
      <label>Supplier Name<input data-supplier-field="supplierName" value="${escapeHtml(dn.supplierName || "")}"></label>
      <label>Supplier DN No.<input data-supplier-field="supplierDnNo" value="${escapeHtml(dn.supplierDnNo || "")}"></label>
    </div>
    ${dn.duplicateWarning ? `<p class="pill orange">Duplicate Supplier DN No. warning</p>` : ""}
    <datalist id="supplierModelList">${(inventoryState.dashboard?.stock || inventoryState.models || []).map(item => `<option value="${escapeHtml(item.modelNo)}">${escapeHtml(item.description || "")}</option>`).join("")}</datalist>
    <div class="supplier-verification-table-wrap"><table class="inventory-table supplier-verification-table"><colgroup><col style="width:15%"><col style="width:30%"><col style="width:7%"><col style="width:13%"><col style="width:8%"><col style="width:27%"></colgroup><thead><tr><th>Model No.</th><th>Description</th><th>Detected Qty</th><th>SD Document</th><th>Final Qty</th><th>Status</th></tr></thead><tbody>
      ${(dn.lines || []).map((line, index) => `<tr><td><input data-suggestion-list="supplierModelList" data-supplier-line="${index}" data-field="modelNo" value="${escapeHtml(line.modelNo)}"></td><td class="supplier-description-cell" contenteditable="true" data-supplier-line="${index}" data-field="description">${escapeHtml(line.description)}</td><td>${line.detectedQty}</td><td><input data-supplier-line="${index}" data-field="sdDocument" value="${escapeHtml(line.sdDocument || "")}" placeholder="Sales Order no."></td><td><input type="number" min="0" data-supplier-line="${index}" data-field="finalQty" value="${line.finalQty}"></td><td class="supplier-verification-status-cell" data-supplier-status="${index}">${supplierLineStatusHtml(line,index)}</td></tr>`).join("") || `<tr><td colspan="6">No detected rows. Add manually.</td></tr>`}
    </tbody></table></div>
    <div class="inventory-actions"><button class="ghost-button" id="addSupplierLineBtn">Add Row</button><button class="ghost-button" id="saveSupplierDnBtn">Save Review</button><button class="danger-button" id="cancelSupplierDnBtn">Cancel DN</button><button class="primary-button" id="confirmSupplierDnBtn">Confirm Stock In</button></div>
  `;
}

function returnDeliveryNotesHtml() {
  const notes = inventoryState.returnDeliveryNotes || [];
  return `<div class="inventory-card inventory-list-card return-notes-card">
    <div class="inventory-list-heading"><h3>All Return Delivery Notes</h3><span>${notes.length} return${notes.length === 1 ? "" : "s"}</span></div>
    <div class="return-list-scroll"><table class="inventory-table inventory-list-table return-list-table">
      <colgroup><col class="return-col-rdn"><col class="return-col-original"><col class="return-col-customer"><col class="return-col-qty"><col class="return-col-status"><col class="return-col-action"></colgroup>
      <thead><tr><th>RDN No.</th><th>Original DN</th><th>Customer / Project</th><th>Returned</th><th>Status</th><th>Action</th></tr></thead>
      <tbody>${notes.map(note => `<tr><td><strong>${escapeHtml(note.rdnNo)}</strong><span class="inventory-muted delivery-list-secondary">${escapeHtml(formatInventoryDate(note.date))}</span></td><td>${escapeHtml(note.deliveryNoteNo || "—")}</td><td><strong>${escapeHtml(note.customerName || "—")}</strong><span class="inventory-muted delivery-list-secondary">${escapeHtml(note.projectName || "—")}</span></td><td>${(note.lines || []).reduce((sum, line) => sum + Number(line.qty || 0), 0)}</td><td>${statusPill(note.status)}</td><td>${rowMenu([{ label: "View", action: "view-return", id: note.id }, ...((note.status === "Draft" && (isCurrentAdmin() || note.createdById === currentUser?.id) || note.status === "Confirmed" && isCurrentAdmin()) ? [{ label: "Edit", action: "edit-return", id: note.id }] : []), { label: "Download", action: "download-return", id: note.id }, ...(note.status === "Draft" ? [{ label: "Delete", action: "delete-return", id: note.id, danger: true }] : []) ], true, "Return actions")}</td></tr>`).join("") || `<tr><td colspan="6">No Return Delivery Notes yet.</td></tr>`}</tbody>
    </table></div>
  </div>`;
}

function nextReturnDeliveryNoForDisplay() {
  const highest = (inventoryState?.returnDeliveryNotes || []).reduce((max, note) =>
    Math.max(max, Number(String(note.rdnNo || "").match(/^RDN-(\d+)$/i)?.[1] || 0)), 0);
  return `RDN-${String(highest + 1).padStart(4, "0")}`;
}

function returnSourceOptions(selected = "", customerName = "") {
  const customerKey = value => String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();
  return (inventoryState.deliveryNotes || []).filter(note => ["ISSUED", "DELIVERED"].includes(norm(note.status))
    && (!customerKey(customerName) || customerKey(note.customerName) === customerKey(customerName)))
    .map(note => `<option value="${escapeHtml(note.id)}" ${note.id === selected ? "selected" : ""}>${escapeHtml(note.dnNo)} · ${escapeHtml(note.customerName || "—")} · ${escapeHtml(note.projectName || "—")}</option>`).join("");
}

function refreshReturnSourceOptions(modal) {
  const sourceInput = modal.querySelector('#returnSource');
  const selected = sourceInput.value;
  sourceInput.innerHTML = '<option value="">Select Delivery Note</option>'
    + returnSourceOptions(selected, modal.querySelector('#returnCustomer').value);
  // A previously selected source outside this customer's options must not persist.
  sourceInput.value = [...sourceInput.options].some(option => option.value === selected) ? selected : '';
}

function returnStockModels() {
  const models = new Map();
  for (const model of [...(inventoryState.dashboard?.stock || []), ...(inventoryState.models || [])]) {
    if (model.modelNo) models.set(norm(model.modelNo), model);
  }
  return [...models.values()].sort((a, b) => String(a.modelNo).localeCompare(String(b.modelNo)));
}

function returnLineRows(source, draft) {
  const prior = (inventoryState.returnDeliveryNotes || []).filter(note => note.deliveryNoteId === source.id && note.id !== draft?.id && note.status === "Confirmed");
  const models = new Map();
  for (const line of source.lines || []) {
    const key = norm(line.modelNo);
    const item = models.get(key) || { modelNo: line.modelNo, description: line.description || "", delivered: 0 };
    item.delivered += Number(line.qtyGoingOut || 0);
    models.set(key, item);
  }
  return [...models.values()].map((item, index) => {
    const returned = prior.flatMap(note => note.lines || []).filter(line => norm(line.modelNo) === norm(item.modelNo)).reduce((sum, line) => sum + Number(line.qty || 0), 0);
    const remaining = Math.max(0, item.delivered - returned);
    const saved = (draft?.lines || []).find(line => norm(line.modelNo) === norm(item.modelNo));
    return `<tr><td><strong>${escapeHtml(item.modelNo)}</strong></td><td>${escapeHtml(item.description || "—")}</td><td title="${returned} already returned; ${remaining} available to return">${item.delivered}</td><td><input type="number" min="0" max="${remaining}" step="1" data-return-qty="${index}" data-model="${escapeHtml(item.modelNo)}" title="${remaining} remaining to return" value="${Number(saved?.qty || 0)}"></td></tr>`;
  }).join("");
}

function returnManualLineRow(line = {}, index = 0, locked = false) {
  const models = returnStockModels();
  const selected = models.find(model => norm(model.modelNo) === norm(line.modelNo));
  return `<tr><td><input type="text" data-return-model="${index}" list="returnStockModels" autocomplete="off" aria-label="Search stock model" placeholder="Type model to search" value="${escapeHtml(selected?.modelNo || line.modelNo || "")}" ${locked ? "disabled" : ""}></td><td><span data-return-description="${index}">${escapeHtml(selected?.description || line.description || "—")}</span></td><td><input type="number" min="0" step="1" data-return-qty="${index}" value="${Number(line.qty || 0)}" ${locked ? "disabled" : ""}></td><td><button type="button" class="return-remove-line" data-remove-return-line="${index}" aria-label="Remove model" ${locked ? "disabled" : ""}>×</button></td></tr>`;
}

function openReturnDeliveryModal(note = null, mode = note ? "view" : "edit") {
  document.querySelector("[data-return-modal]")?.remove();
  const editable = !note || mode === "edit" && (note.status === "Draft" || note.status === "Confirmed" && isCurrentAdmin());
  const sourceId = note?.deliveryNoteId || "";
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.dataset.returnModal = "true";
  modal.dataset.returnId = note?.id || "";
  modal.innerHTML = `<div class="modal delivery-note-modal return-delivery-modal"><div class="inventory-topbar"><div class="delivery-modal-heading"><span class="delivery-modal-title-icon"><img src="/assets/maintenance-icons/package.svg" alt=""></span><div><h2>${note ? escapeHtml(note.rdnNo) : "Create Return Delivery Note"}</h2><p class="inventory-muted">Record items received back at the warehouse.</p></div></div><button class="mini-button delivery-close-button" data-close-return aria-label="Close">×</button></div><div class="return-modal-content"><section class="delivery-section"><h3>Return Information</h3><div class="form-grid delivery-form-grid"><label>Original Delivery Note *<select id="returnSource" ${note ? "disabled" : ""}><option value="">Select Delivery Note</option>${returnSourceOptions(sourceId)}</select></label><label>Return Date *<input type="date" id="returnDate" value="${escapeHtml(note?.date || new Date().toISOString().slice(0, 10))}" ${note?.status !== "Draft" && note ? "disabled" : ""}></label></div><div id="returnSourceDetails"></div></section><section class="delivery-section"><h3>Returned Items</h3><p class="inventory-muted">Only usable units add to available warehouse stock when confirmed.</p><div class="delivery-line-scroll"><table class="inventory-table return-line-table"><thead><tr><th>Model / Description</th><th>Delivered</th><th>Previously Returned</th><th>Can Return</th><th>Returned Qty</th><th>Usable Qty</th></tr></thead><tbody id="returnLines"></tbody></table></div></section><label class="return-notes-label">Notes<textarea id="returnNotes" ${note?.status !== "Draft" && note ? "disabled" : ""}>${escapeHtml(note?.notes || "")}</textarea></label><div class="inventory-actions delivery-modal-footer">${note?.status === "Draft" ? `<button class="danger-button" data-delete-return>Delete Draft</button>` : ""}${note?.status === "Confirmed" && isCurrentAdmin() ? `<button class="danger-button" data-cancel-return>Cancel Return</button>` : ""}${!note || note.status === "Draft" ? `<button class="ghost-button" data-save-return="Draft">Save Draft</button>${isCurrentAdmin() ? `<button class="primary-button" data-save-return="Confirmed">Confirm Stock In</button>` : ""}` : ""}</div></div></div>`;
  document.body.appendChild(modal);
  modal.querySelector(".return-modal-content .delivery-section h3").insertAdjacentHTML("beforeend", ` <span class="return-number-label">- <strong>${escapeHtml(note?.rdnNo || nextReturnDeliveryNoForDisplay())}</strong></span>`);
  modal.querySelector("#returnDate").disabled = !!note && (note.status !== "Draft" || !editable);
  if (note && !editable) modal.querySelector(".delivery-modal-footer").innerHTML = "";
  if (note?.status === "Confirmed" && editable) modal.querySelector(".delivery-modal-footer").innerHTML = '<button class="primary-button" data-save-return="Confirmed">Save Changes</button>';
  modal.querySelector("#returnNotes").disabled = !editable;
  modal.querySelector("#returnSource").closest("label").firstChild.textContent = "Original Delivery Note (optional)";
  const customerNames = [...new Set([...(inventoryState.customers || []).map(customer => customer.customerName || customer.name || ""), ...(inventoryState.deliveryNotes || []).map(delivery => delivery.customerName || ""), note?.customerName || ""].filter(Boolean))].sort((a, b) => a.localeCompare(b));
  modal.querySelector(".delivery-form-grid").insertAdjacentHTML("beforeend", `<label>Customer Name *<select id="returnCustomer"><option value="">Select customer</option>${customerNames.map(name => `<option value="${escapeHtml(name)}" ${name === note?.customerName ? "selected" : ""}>${escapeHtml(name)}</option>`).join("")}</select></label><label>Project Name<input id="returnProject" value="${escapeHtml(note?.projectName || "")}" ${note?.status !== "Draft" && note ? "readonly" : ""}></label>`);
  modal.querySelector(".return-line-table").insertAdjacentHTML("afterend", `<datalist id="returnStockModels">${returnStockModels().map(model => `<option value="${escapeHtml(model.modelNo)}" label="${escapeHtml(model.description || "")}"></option>`).join("")}</datalist><div class="inventory-actions delivery-add-row"><button type="button" class="ghost-button return-add-row" data-add-return-line><img src="/assets/maintenance-icons/plus.svg" alt="">Add Row</button></div>`);
  modal.querySelector(".return-modal-content .delivery-section:nth-child(2) > p").textContent = "Returned quantities add to warehouse stock when confirmed.";
  if (note) {
    const download = document.createElement("button");
    download.type = "button";
    download.className = "ghost-button";
    download.dataset.downloadReturn = "";
    download.textContent = "Download PDF";
    modal.querySelector(".delivery-modal-footer").prepend(download);
  }
  if (note?.status === "Confirmed" && editable) {
    const saveAsDraft = document.createElement("button");
    saveAsDraft.type = "button";
    saveAsDraft.className = "ghost-button";
    saveAsDraft.dataset.saveReturn = "Draft";
    saveAsDraft.textContent = "Save as Draft";
    modal.querySelector(".delivery-modal-footer").prepend(saveAsDraft);
  }
  const updateSource = () => {
    const source = (inventoryState.deliveryNotes || []).find(item => item.id === modal.querySelector("#returnSource")?.value);
    const customerInput = modal.querySelector("#returnCustomer");
    const projectInput = modal.querySelector("#returnProject");
    if (source) { customerInput.value = source.customerName || ""; projectInput.value = source.projectName || ""; }
    customerInput.disabled = !!source || !editable;
    projectInput.readOnly = !!source || !editable;
    refreshReturnSourceOptions(modal);
    modal.querySelector("#returnSourceDetails").innerHTML = "";
    modal.querySelector(".return-line-table").classList.toggle("is-linked", !!source);
    modal.querySelector(".return-line-table thead").innerHTML = source ? "<tr><th>Model</th><th>Description</th><th>Delivered</th><th>Return Qty</th></tr>" : "<tr><th>Model</th><th>Description</th><th>Returned Quantity</th><th>Action</th></tr>";
    modal.querySelector("#returnLines").innerHTML = source ? returnLineRows(source, note) : (note?.lines?.length ? note.lines : [{}]).map((line, index) => returnManualLineRow(line, index, !editable)).join("");
    modal.querySelector("[data-add-return-line]").hidden = !!source || !editable;
    if (!editable) modal.querySelectorAll("#returnLines input, #returnLines select").forEach(input => input.disabled = true);
  };
  updateSource();
  modal.querySelector("#returnSource").addEventListener("change", updateSource);
  modal.querySelector("#returnCustomer").addEventListener("change", () => {
    const sourceInput = modal.querySelector("#returnSource");
    const previous = sourceInput.value;
    refreshReturnSourceOptions(modal);
    if (sourceInput.value !== previous) updateSource();
  });
  modal.addEventListener("input", event => {
    if (event.target.dataset.returnModel === undefined) return;
    const model = returnStockModels().find(item => norm(item.modelNo) === norm(event.target.value));
    modal.querySelector(`[data-return-description="${event.target.dataset.returnModel}"]`).textContent = model?.description || "—";
  });
  modal.addEventListener("click", async event => {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    if (button.dataset.closeReturn !== undefined) { modal.remove(); return; }
    if (button.dataset.addReturnLine !== undefined) {
      const indexes = [...modal.querySelectorAll("[data-return-qty]")].map(input => Number(input.dataset.returnQty));
      modal.querySelector("#returnLines").insertAdjacentHTML("beforeend", returnManualLineRow({}, Math.max(-1, ...indexes) + 1));
      return;
    }
    if (button.dataset.removeReturnLine !== undefined) {
      button.closest("tr").remove();
      return;
    }
    if (button.dataset.downloadReturn !== undefined) {
      try {
        const blob = await api(`/api/inventory/return-delivery-notes/${encodeURIComponent(note.id)}/pdf`);
        downloadBlob(blob, `${safeFile(note.rdnNo)}.pdf`);
      } catch (error) { toast(error.message || "Return Delivery Note PDF download failed."); }
      return;
    }
    if (button.dataset.saveReturn) {
      const source = (inventoryState.deliveryNotes || []).find(item => item.id === modal.querySelector("#returnSource").value);
      if (!source && !modal.querySelector("#returnCustomer").value.trim()) return alert("Select a customer.");
      const qtyInputs = [...modal.querySelectorAll("[data-return-qty]")];
      const lines = qtyInputs.map(input => {
        const modelNo = input.dataset.model || modal.querySelector(`[data-return-model="${input.dataset.returnQty}"]`)?.value || "";
        const qty = Number(input.value);
        const previous = (note?.lines || []).find(line => norm(line.modelNo) === norm(modelNo) && Number(line.qty) === qty);
        return { modelNo, qty, usableQty: previous ? Number(previous.usableQty) : qty };
      }).filter(line => line.qty > 0);
      if (!lines.length || lines.some(line => !returnStockModels().some(model => norm(model.modelNo) === norm(line.modelNo)) || !Number.isInteger(line.qty))) return alert("Select a listed stock model and enter a valid returned quantity.");
      button.disabled = true; button.textContent = "Saving...";
      try {
        inventoryState = await api("/api/inventory/return-delivery-notes", { method: "POST", body: JSON.stringify({ id: note?.id || "", deliveryNoteId: source?.id || "", customerName: modal.querySelector("#returnCustomer").value.trim(), projectName: modal.querySelector("#returnProject").value.trim(), date: modal.querySelector("#returnDate").value, status: button.dataset.saveReturn, notes: modal.querySelector("#returnNotes").value, lines }) });
        modal.remove(); renderInventory();
      } catch (error) { button.disabled = false; button.textContent = note?.status === "Confirmed" ? button.dataset.saveReturn === "Draft" ? "Save as Draft" : "Save Changes" : button.dataset.saveReturn === "Draft" ? "Save Draft" : "Confirm Stock In"; toast(error.message); }
      return;
    }
    if (button.dataset.deleteReturn !== undefined || button.dataset.cancelReturn !== undefined) {
      const cancelling = button.dataset.cancelReturn !== undefined;
      if (!confirm(cancelling ? "Cancel this return and reverse its stock movement?" : "Delete this return draft?")) return;
      button.disabled = true;
      try {
        inventoryState = await api(`/api/inventory/return-delivery-notes/${encodeURIComponent(note.id)}${cancelling ? "/cancel" : ""}`, { method: cancelling ? "POST" : "DELETE", ...(cancelling ? { body: "{}" } : {}) });
        modal.remove(); renderInventory();
      } catch (error) { button.disabled = false; toast(error.message); }
    }
  });
}

function deliveryNoteViewHtml() {
  const notes = inventoryState.deliveryNotes || [];
  const pageSize = 30;
  const totalPages = Math.max(1, Math.ceil(notes.length / pageSize));
  deliveryListPage = Math.min(Math.max(1, deliveryListPage), totalPages);
  const search = deliverySearchQuery.trim().toLowerCase();
  const visibleNotes = search
    ? notes.filter(note => deliveryNoteSearchText(note).includes(search))
    : notes.slice((deliveryListPage - 1) * pageSize, deliveryListPage * pageSize);
  return `
    <div>
      <div class="inventory-topbar"><div class="inventory-title"><h2>Outbound Delivery Note</h2><p>Create, manage, and track outbound delivery notes.</p></div><div class="inventory-search"><input id="deliverySearchInput" placeholder="Search delivery note..." value="${escapeHtml(deliverySearchQuery)}"></div></div>
      <div class="inventory-card inventory-list-card">
        <div class="inventory-list-heading">
          <h3>All Delivery Notes</h3>
          <span>${notes.length} note${notes.length === 1 ? "" : "s"} in this view</span>
        </div>
        <table class="inventory-table inventory-list-table delivery-list-table"><thead><tr><th>DN No.</th><th>Customer / Project</th><th>Delivery Location</th><th>Total Qty</th><th>Status</th><th>Action</th></tr></thead><tbody>
          ${deliveryNoteRows(visibleNotes)}
        </tbody></table>
        <div id="deliveryPagination">${deliveryNotePagination(notes.length, pageSize, deliveryListPage, search, visibleNotes.length)}</div>
      </div>
    </div>
  `;
}

function deliveryNoteRows(notes) {
  return notes.map(note => {
    const customerName = String(note.customerName || "").trim() || "—";
    const projectName = String(note.projectName || "").trim() || "—";
    const deliveryLocation = String(note.deliveryLocation || "").trim() || "—";
    const contactPerson = String(note.contactPerson || "").trim() || "—";
    const menuItems = [
      { label: "View", action: "view-delivery", id: note.id },
      { label: "Edit", action: "edit-delivery", id: note.id },
      ...(deliveryNotePdfAvailable(note) ? [{ label: "Download", action: "download-delivery", id: note.id }] : []),
      { label: "Cancel", action: "cancel-delivery", id: note.id, danger: true }
    ];
    if (norm(note.status) === "DRAFT") {
      menuItems.push({ label: "Delete", action: "delete-delivery", id: note.id, danger: true });
    }
    return `<tr class="${note.__pending ? "delivery-list-pending" : ""}"><td><strong class="delivery-list-primary">${escapeHtml(note.dnNo || "—")}</strong><span class="inventory-muted delivery-list-secondary">${escapeHtml(formatInventoryDate(note.date))}</span></td><td><strong class="delivery-list-primary">${escapeHtml(customerName)}</strong><span class="inventory-muted delivery-list-secondary">${escapeHtml(projectName)}</span></td><td><span class="delivery-list-primary">${escapeHtml(deliveryLocation)}</span><span class="inventory-muted delivery-list-secondary">Contact: ${escapeHtml(contactPerson)}</span></td><td>${sumDeliveryQty(note)}</td><td>${note.__pending ? `<span class="delivery-pending-pill" role="status"><span class="po-upload-spinner" aria-hidden="true"></span>${escapeHtml(note.__pendingLabel)}</span>` : statusPill(deliveryNoteStatusLabel(note.status))}</td><td>${note.__pending ? "—" : rowMenu(menuItems)}</td></tr>`;
  }).join("") || `<tr><td colspan="6">No delivery notes yet.</td></tr>`;
}

function deliveryNoteStatusLabel(status = "") {
  return norm(status) === "issued" ? "Delivered" : status;
}

function deliveryNotePagination(total, pageSize, currentPage, search, visibleCount) {
  if (search) {
    return `<div class="table-pagination"><span>Showing ${visibleCount} search result${visibleCount === 1 ? "" : "s"}</span></div>`;
  }
  const totalPages = Math.ceil(total / pageSize);
  if (totalPages <= 1) return "";
  return `
    <div class="table-pagination">
      <span>Showing ${((currentPage - 1) * pageSize) + 1} to ${Math.min(currentPage * pageSize, total)} of ${total} entries</span>
      <div>
        ${Array.from({ length: totalPages }, (_, index) => {
          const page = index + 1;
          return `<button class="mini-button ${page === currentPage ? "active-page" : ""}" data-delivery-page="${page}">${page}</button>`;
        }).join("")}
      </div>
    </div>
  `;
}

function deliveryNoteSearchText(note) {
  return [
    note.dnNo,
    note.customerName,
    note.projectName,
    note.deliveryLocation,
    note.contactPerson,
    note.date,
    formatInventoryDate(note.date),
    note.status,
    ...(note.lines || []).flatMap(line => [line.modelNo, line.description, line.qtyGoingOut])
  ].join(" ").toLowerCase();
}

function refreshDeliveryNoteList() {
  const notes = inventoryState.deliveryNotes || [];
  const pageSize = 30;
  const totalPages = Math.max(1, Math.ceil(notes.length / pageSize));
  deliveryListPage = Math.min(Math.max(1, deliveryListPage), totalPages);
  const search = deliverySearchQuery.trim().toLowerCase();
  const visibleNotes = search
    ? notes.filter(note => deliveryNoteSearchText(note).includes(search))
    : notes.slice((deliveryListPage - 1) * pageSize, deliveryListPage * pageSize);
  const body = document.querySelector(".delivery-list-table tbody");
  const pagination = $("#deliveryPagination");
  if (body) body.innerHTML = deliveryNoteRows(visibleNotes);
  if (pagination) pagination.innerHTML = deliveryNotePagination(notes.length, pageSize, deliveryListPage, search, visibleNotes.length);
}

function customerListViewHtml() {
  const customers = inventoryState.customers || [];
  return `
    <div class="inventory-topbar">
      <div class="inventory-title"><h2>Customer List</h2><p>Manage customers used in outbound Delivery Notes.</p></div>
    </div>
    <div class="inventory-card">
      <table class="inventory-table inventory-customer-table"><thead><tr><th>Customer Name</th><th>Contact Person</th><th>Phone</th><th>Email</th><th>Default Delivery Location</th><th>Action</th></tr></thead><tbody>
        ${customers.map(customer => `<tr><td><strong>${escapeHtml(customer.customerName)}</strong></td><td>${escapeHtml(customer.contactPerson || "")}</td><td>${escapeHtml(customer.phone || "")}</td><td>${escapeHtml(customer.email || "")}</td><td>${escapeHtml(customer.defaultDeliveryLocation || "")}</td><td>${rowMenu([{label:"Edit",action:"edit-customer",id:customer.id},{label:"Delete",action:"delete-customer",id:customer.id,danger:true}])}</td></tr>`).join("") || `<tr><td colspan="6">No customers added.</td></tr>`}
      </tbody></table>
    </div>
  `;
}

function deliveryStockItem(modelNo) {
  return (inventoryState?.dashboard?.stock || []).find(item => norm(item.modelNo) === norm(modelNo));
}

function deliveryReservationRows(stockItem) {
  const rows = (stockItem?.reservations || []).map(entry => ({
    customerName: entry.customerName || "",
    projectName: entry.projectName || "",
    qty: Math.max(0, Number(entry.qty || 0))
  })).filter(entry => entry.qty > 0);
  const unassignedQty = Math.max(0, Number(stockItem?.reservedQty || 0) - rows.reduce((sum, entry) => sum + entry.qty, 0));
  if (unassignedQty) rows.push({ customerName: "", projectName: "", qty: unassignedQty });
  return rows;
}

function reservationPopoverHtml(stockItem) {
  const rows = deliveryReservationRows(stockItem);
  return `
    <div class="delivery-reservation-heading">
      <span class="delivery-reservation-lock"><img src="/assets/maintenance-icons/shield-check.svg" alt=""></span>
      <div><strong>Reserved Quantity (${Number(stockItem.reservedQty || 0)})</strong><p>This quantity is reserved for the following customer(s) and project(s).</p></div>
      <button type="button" data-close-reservation-popover aria-label="Close reservation details" title="Close"><img src="/assets/maintenance-icons/x.svg" alt=""></button>
    </div>
    <div class="delivery-reservation-list"><table><thead><tr><th>#</th><th>Customer Name</th><th>Project Name</th><th>Qty</th></tr></thead><tbody>
      ${rows.map((entry, index) => `<tr><td>${index + 1}</td><td>${escapeHtml(entry.customerName || "Unassigned")}</td><td>${escapeHtml(entry.projectName || "Manual reservation")}</td><td>${entry.qty}</td></tr>`).join("")}
    </tbody><tfoot><tr><td colspan="3">Total Reserved</td><td>${Number(stockItem.reservedQty || 0)}</td></tr></tfoot></table></div>
  `;
}

function deliveryAllowedQty(stockItem, customerName, noteId = "") {
  if (!stockItem) return 0;
  const existing = (inventoryState?.deliveryNotes || []).find(note => note.id === noteId && ["ISSUED", "DELIVERED"].includes(norm(note.status)));
  const restoredQty = (existing?.lines || []).reduce((sum, line) => sum + (norm(line.modelNo) === norm(stockItem.modelNo) ? Number(line.qtyGoingOut || 0) : 0), 0);
  const ownedQty = deliveryReservationRows(stockItem).reduce((sum, entry) => sum + (entry.customerName && norm(entry.customerName) === norm(customerName) ? entry.qty : 0), 0);
  return Math.max(0, Number(stockItem.qty || 0) + restoredQty - Math.max(0, Number(stockItem.reservedQty || 0) - ownedQty));
}

function deliveryFormHtml(dn) {
  const customers = inventoryState.customers || [];
  const stock = inventoryState.dashboard.stock || [];
  return `
    <section class="delivery-section delivery-information">
      <h3><span class="delivery-section-icon"><img src="/assets/maintenance-icons/file-text.svg" alt=""></span>Delivery Information</h3>
      <div class="form-grid delivery-form-grid">
        <label><span>DN No. <span class="delivery-required">*</span></span><input id="dnNoInput" value="${escapeHtml(dn.dnNo)}"></label>
        <label><span>Date <span class="delivery-required">*</span></span><span class="delivery-field-control"><img src="/assets/maintenance-icons/calendar-days.svg" alt=""><input type="date" id="dnDateInput" value="${nativeDateValue(dn.date)}"></span></label>
        <label><span>Customer Name <span class="delivery-required">*</span></span><span class="delivery-field-control"><img src="/assets/maintenance-icons/building-2.svg" alt=""><input id="customerNameInput" list="customerList" value="${escapeHtml(dn.customerName)}"></span></label>
        <label>Contact Person<span class="delivery-field-control"><img src="/assets/maintenance-icons/user-round.svg" alt=""><input id="contactInput" value="${escapeHtml(dn.contactPerson)}" placeholder="Enter contact person"></span></label>
        <label>Phone<span class="delivery-field-control"><img src="/assets/maintenance-icons/phone.svg" alt=""><input id="phoneInput" value="${escapeHtml(dn.phone)}" placeholder="Enter phone number"></span></label>
        <label>Delivery Location<span class="delivery-field-control"><img src="/assets/maintenance-icons/map-pin.svg" alt=""><input id="locationInput" value="${escapeHtml(dn.deliveryLocation)}" placeholder="Enter delivery location"></span></label>
        <label class="delivery-project-picker">Project Name<span class="delivery-field-control"><img src="/assets/maintenance-icons/building-2.svg" alt=""><input id="projectInput" placeholder="Type/select active project" value="${escapeHtml(dn.projectName)}" autocomplete="off"></span><span class="delivery-project-options" data-delivery-project-options="name" hidden></span></label>
        <label class="delivery-project-picker"><span class="delivery-project-no-label">Project No.<button type="button" id="loadProjectBoqBtn" class="delivery-load-boq" title="Load pending BOQ items" aria-label="Load pending BOQ items" ${dn.projectNo ? "" : "hidden"}><img src="/assets/maintenance-icons/clipboard-list.svg" alt=""></button></span><span class="delivery-field-control"><img src="/assets/maintenance-icons/building-2.svg" alt=""><input id="deliveryProjectNoInput" placeholder="Select or enter project no." value="${escapeHtml(dn.projectNo || "")}" autocomplete="off"></span><span class="delivery-project-options" data-delivery-project-options="number" hidden></span></label>
      </div>
    </section>
    <datalist id="customerList">${customers.map(c => `<option value="${escapeHtml(c.customerName)}"></option>`).join("")}</datalist>
    <datalist id="modelList">${stock.map(item => `<option value="${escapeHtml(item.modelNo)}">${escapeHtml(item.description)}</option>`).join("")}</datalist>
    <section class="delivery-section delivery-items-section">
    <h3><span class="delivery-section-icon"><img src="/assets/maintenance-icons/clipboard-list.svg" alt=""></span>Item Details</h3>
    <div class="delivery-line-scroll"><table class="inventory-table delivery-line-table">
      <colgroup>
        <col class="delivery-col-model">
        <col class="delivery-col-description">
        <col class="delivery-col-available">
        <col class="delivery-col-reserved">
        <col class="delivery-col-qty">
        <col class="delivery-col-action">
      </colgroup>
      <thead><tr><th>MODEL NO.</th><th>DESCRIPTION</th><th>STOCK</th><th>RESERVED</th><th>QTY</th><th><span class="sr-only">Remove</span></th></tr></thead><tbody>
      ${(dn.lines || []).map((line, index) => {
        const stockItem = deliveryStockItem(line.modelNo);
        const reservedQty = Number(stockItem?.reservedQty || 0);
        const allowedQty = deliveryAllowedQty(stockItem, dn.customerName, dn.id);
        return `<tr><td><input data-suggestion-list="modelList" data-delivery-model-line="${index}" value="${escapeHtml(line.modelNo)}"></td><td>${escapeHtml(line.description)}</td><td><span class="delivery-stock-value">${Number(stockItem?.qty ?? line.availableQty)}</span></td><td>${reservedQty ? `<button type="button" class="delivery-reserved-value" data-delivery-reservation-line="${index}" title="View reservation details" aria-label="View reservations for ${escapeHtml(line.modelNo)}">${reservedQty}</button>` : `<span class="delivery-reserved-value">0</span>`}</td><td><input type="number" min="1" max="${allowedQty}" data-delivery-line="${index}" title="${allowedQty} unit(s) available for this customer" value="${line.qtyGoingOut}"></td><td><button class="danger-button delivery-remove-line" data-remove-delivery-line="${index}" title="Remove row" aria-label="Remove row"><img src="/assets/maintenance-icons/x.svg" alt=""></button></td></tr>`;
      }).join("") || `<tr><td colspan="6" class="delivery-empty-line">No items added.</td></tr>`}
    </tbody></table></div>
    <div class="inventory-actions delivery-add-row"><button class="ghost-button" id="addDeliveryLineBtn"><img src="/assets/maintenance-icons/plus.svg" alt="">Add Row</button></div>
    </section>
    <div class="inventory-actions delivery-modal-footer">${deliveryNotePdfAvailable(dn) ? `<button class="ghost-button" id="downloadDraftPdfBtn"><img src="/assets/maintenance-icons/download.svg" alt=""><span data-delivery-download-label>Download PDF</span></button>` : ""}<button class="ghost-button" id="saveDraftBtn"><img src="/assets/maintenance-icons/save.svg" alt="">Save Draft</button><button class="primary-button" id="issueDeliveryBtn"><img src="/assets/maintenance-icons/check.svg" alt="">Create Delivery Note</button></div>
  `;
}

function deliveryNotePdfAvailable(note) {
  return !!note?.id && ["ISSUED", "DELIVERED"].includes(norm(note.status));
}

function openDeliveryModal(note = null) {
  if (deliverySavePending) return toast("Delivery Note is still being saved.");
  document.querySelector("[data-delivery-modal]")?.remove();
  deliveryDraft = note ? structuredClone(note) : newDeliveryDraft();
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.dataset.deliveryModal = "true";
  modal.innerHTML = `
    <div class="modal delivery-note-modal">
      <div class="inventory-topbar">
        <div class="delivery-modal-heading"><span class="delivery-modal-title-icon"><img src="/assets/maintenance-icons/file-text.svg" alt=""></span><div><h2>${note ? "Edit Delivery Note" : "Create Delivery Note"} ${deliveryDownloadIndicatorHtml()}</h2><p class="inventory-muted">Create and issue outbound delivery notes.</p></div></div>
        <button class="mini-button delivery-close-button" data-close-delivery-modal title="Close" aria-label="Close"><img src="/assets/maintenance-icons/x.svg" alt=""></button>
      </div>
      <div data-delivery-modal-body>
        ${deliveryFormHtml(deliveryDraft)}
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.addEventListener("click", handleDeliveryModalClick);
  modal.addEventListener("input", handleDeliveryModalInput);
  modal.addEventListener("change", handleDeliveryModalChange);
  modal.addEventListener("keydown", handleDeliveryModalKeydown);
  refreshDeliveryDownloadState();
  modal.addEventListener("focusin", event => {
    if (["projectInput", "deliveryProjectNoInput"].includes(event.target.id)) showDeliveryProjectOptions(event.target);
  });
  modal.querySelector(".delivery-note-modal").addEventListener("scroll", () => modal.querySelector(".delivery-reservation-popover")?.remove());
  modal.querySelector("#dnNoInput")?.focus();
  loadSalesCrm()
    .then(() => {
      if (modal.isConnected) updateDeliveryProjectList(modal.querySelector("#customerNameInput")?.value || "");
    })
    .catch(error => console.warn("Could not load Sales Desk projects", error));
}

function openDeliveryNoteViewModal(noteId) {
  const note = inventoryState.deliveryNotes.find(item => item.id === noteId);
  if (!note) return toast("Delivery note not found");
  document.querySelector("[data-delivery-view-modal]")?.remove();

  const detail = (label, value) => `<div><dt>${label}</dt><dd>${escapeHtml(String(value || "—"))}</dd></div>`;
  const lines = (note.lines || []).map((line, index) => `<tr><td>${index + 1}</td><td>${escapeHtml(line.modelNo || "—")}</td><td>${escapeHtml(line.description || "—")}</td><td>${escapeHtml(String(line.qtyGoingOut ?? 0))}</td></tr>`).join("");
  const modal = document.createElement("div");
  modal.className = "pm-modal-backdrop pm-lpo-backdrop";
  modal.dataset.deliveryViewModal = "true";
  modal.innerHTML = `
    <section class="pm-modal pm-lpo-modal delivery-view-modal" role="dialog" aria-modal="true" aria-labelledby="deliveryViewModalTitle">
      <div class="pm-modal-head">
        <div><h2 id="deliveryViewModalTitle">Delivery Note ${escapeHtml(note.dnNo || "")} ${deliveryDownloadIndicatorHtml()}</h2><p>${escapeHtml(formatInventoryDate(note.date) || "—")} · ${escapeHtml(note.projectName || note.customerName || "—")}</p></div>
        <div class="pm-lpo-modal-head-actions">${statusPill(deliveryNoteStatusLabel(note.status))}<button type="button" class="pm-close delivery-view-close" data-close-delivery-view aria-label="Close delivery note details"><img src="/assets/maintenance-icons/x.svg" alt=""></button></div>
      </div>
      <div class="pm-lpo-modal-body">
        <dl class="pm-lpo-details">${detail("Customer", note.customerName)}${detail("Project", note.projectName)}${note.projectNo ? detail("Project No.", note.projectNo) : ""}${detail("Contact Person", note.contactPerson)}${detail("Phone", note.phone)}${detail("Delivery Location", note.deliveryLocation)}</dl>
        <section class="pm-lpo-section"><div class="delivery-view-section-head"><h3>Item Details</h3><span>${(note.lines || []).length} item${(note.lines || []).length === 1 ? "" : "s"}</span></div><div class="pm-table-wrap"><table class="pm-table delivery-view-items"><thead><tr><th>#</th><th>Model No.</th><th>Description</th><th>Qty</th></tr></thead><tbody>${lines || `<tr><td colspan="4" class="pm-table-empty">No items.</td></tr>`}</tbody></table></div><div class="delivery-view-total"><span>Total Quantity</span><strong>${escapeHtml(String(sumDeliveryQty(note)))}</strong></div></section>
      </div>
      <div class="pm-modal-actions">${deliveryNotePdfAvailable(note) ? `<button type="button" class="pm-secondary delivery-view-download" data-download-delivery-view><img src="/assets/maintenance-icons/download.svg" alt=""><span data-delivery-download-label>Download PDF</span></button>` : ""}<button type="button" class="pm-secondary" data-close-delivery-view>Close</button></div>
    </section>`;
  document.body.appendChild(modal);
  modal.addEventListener("click", event => {
    if (event.target.closest("[data-download-delivery-view]")) return downloadDeliveryPdf(note);
    if (event.target === modal || event.target.closest("[data-close-delivery-view]")) modal.remove();
  });
  modal.addEventListener("keydown", event => {
    if (event.key === "Escape") modal.remove();
  });
  modal.querySelector("[data-close-delivery-view]")?.focus();
  refreshDeliveryDownloadState();
}

function closeDeliveryModal() {
  document.querySelector("[data-delivery-modal]")?.remove();
}

function refreshDeliveryModalForm() {
  const body = document.querySelector("[data-delivery-modal-body]");
  if (!body) return renderInventory();
  body.innerHTML = deliveryFormHtml(deliveryDraft);
  refreshDeliveryDownloadState();
}

function showDeliveryReservationPopover(lineIndex, trigger) {
  const modal = document.querySelector(".delivery-note-modal");
  const stockItem = deliveryStockItem(deliveryDraft?.lines?.[lineIndex]?.modelNo);
  if (!modal || !stockItem) return;
  modal.querySelector(".delivery-reservation-popover")?.remove();
  const popover = document.createElement("div");
  popover.className = "delivery-reservation-popover";
  popover.dataset.deliveryReservationLine = String(lineIndex);
  popover.setAttribute("role", "dialog");
  popover.setAttribute("aria-label", `Reservations for ${stockItem.modelNo}`);
  popover.innerHTML = reservationPopoverHtml(stockItem);
  modal.appendChild(popover);
  const anchor = trigger.getBoundingClientRect();
  const width = popover.offsetWidth;
  const height = popover.offsetHeight;
  const below = anchor.top - height - 12 < 12;
  popover.classList.toggle("delivery-reservation-below", below);
  popover.style.left = `${Math.max(12, Math.min(window.innerWidth - width - 12, anchor.left + anchor.width / 2 - width / 2))}px`;
  popover.style.top = `${below ? Math.min(window.innerHeight - height - 12, anchor.bottom + 12) : anchor.top - height - 12}px`;
}

function updateDeliveryQuantityLimits() {
  const customerName = document.querySelector("#customerNameInput")?.value || "";
  document.querySelectorAll(".delivery-note-modal [data-delivery-line]").forEach(input => {
    const line = deliveryDraft?.lines?.[Number(input.dataset.deliveryLine)];
    const allowedQty = deliveryAllowedQty(deliveryStockItem(line?.modelNo), customerName, deliveryDraft?.id);
    input.max = String(allowedQty);
    input.title = `${allowedQty} unit(s) available for this customer`;
  });
}

function handleDeliveryModalClick(event) {
  const projectOption = event.target.closest("[data-delivery-project-option]");
  if (projectOption) {
    const project = deliveryProjectsForCustomerRecords($("#customerNameInput")?.value || "").find(item => norm(salesProjectNo(item)) === norm(projectOption.dataset.deliveryProjectOption));
    if (project) {
      $("#projectInput").value = project.name || "";
      $("#deliveryProjectNoInput").value = salesProjectNo(project) || "";
      $("#loadProjectBoqBtn").hidden = false;
    }
    document.querySelectorAll(".delivery-project-options").forEach(panel => panel.hidden = true);
    return;
  }
  if (!event.target.closest(".delivery-project-picker")) document.querySelectorAll(".delivery-project-options").forEach(panel => panel.hidden = true);
  if (event.target.closest("[data-close-reservation-popover]")) {
    event.target.closest(".delivery-reservation-popover")?.remove();
    return;
  }
  const reservationTrigger = event.target.closest("[data-delivery-reservation-line]");
  if (reservationTrigger) {
    const openPopover = document.querySelector(".delivery-reservation-popover");
    if (openPopover?.dataset.deliveryReservationLine === reservationTrigger.dataset.deliveryReservationLine) {
      openPopover.remove();
      return;
    }
    return showDeliveryReservationPopover(Number(reservationTrigger.dataset.deliveryReservationLine), reservationTrigger);
  }
  if (!event.target.closest(".delivery-reservation-popover")) document.querySelector(".delivery-reservation-popover")?.remove();
  const target = event.target.closest("button");
  if (!target) {
    if (event.target.dataset.deliveryModal) closeDeliveryModal();
    return;
  }
  if (target.dataset.closeDeliveryModal !== undefined) return closeDeliveryModal();
  if (target.id === "addDeliveryLineBtn") return addDeliveryLine();
  if (target.id === "loadProjectBoqBtn") return fillDeliveryFromProjectNo($("#deliveryProjectNoInput")?.value || "");
  if (target.dataset.removeDeliveryLine) {
    deliveryDraft = collectDeliveryDraft(deliveryDraft.status || "Draft");
    deliveryDraft.lines.splice(Number(target.dataset.removeDeliveryLine), 1);
    return refreshDeliveryModalForm();
  }
  if (target.id === "saveDraftBtn") return saveDelivery("Draft");
  if (target.id === "issueDeliveryBtn") return saveDelivery("Delivered");
  if (target.id === "downloadDraftPdfBtn") return downloadDeliveryPdf((inventoryState.deliveryNotes || []).find(note => note.id === deliveryDraft.id) || deliveryDraft);
}

function handleDeliveryModalInput(event) {
  const input = event.target;
  if (input.dataset.suggestionList) {
    toggleSuggestionList(input);
  }
  if (input.id === "customerNameInput") {
    updateDeliveryProjectList(input.value);
    updateDeliveryQuantityLimits();
  }
  if (input.id === "deliveryProjectNoInput") {
    const button = $("#loadProjectBoqBtn");
    if (button) button.hidden = !input.value.trim();
    const project = deliveryProjectsForCustomerRecords($("#customerNameInput")?.value || "").find(item => norm(salesProjectNo(item)) === norm(input.value));
    if (project) $("#projectInput").value = project.name || "";
    showDeliveryProjectOptions(input);
  }
  if (input.id === "projectInput") {
    showDeliveryProjectOptions(input);
    const project = deliveryProjectsForCustomerRecords($("#customerNameInput")?.value || "").find(item => norm(item.name) === norm(input.value));
    if (project) {
      $("#deliveryProjectNoInput").value = salesProjectNo(project) || "";
      $("#loadProjectBoqBtn").hidden = !salesProjectNo(project);
    }
  }
  if (input.dataset.deliveryLine) {
    const line = deliveryDraft.lines[Number(input.dataset.deliveryLine)];
    if (!line) return;
    line.qtyGoingOut = Math.min(Number(input.value || 0), Number(input.max || 0));
    input.value = line.qtyGoingOut;
  }
}

function handleDeliveryModalChange(event) {
  const input = event.target;
  if (input.dataset.suggestionList) {
    toggleSuggestionList(input);
  }
  if (input.id === "customerNameInput") return fillCustomerDetails();
  if (input.id === "projectInput") {
    const project = deliveryProjectsForCustomerRecords($("#customerNameInput")?.value || "").find(item => norm(item.name) === norm(input.value));
    if (project) {
      $("#deliveryProjectNoInput").value = salesProjectNo(project) || "";
      $("#loadProjectBoqBtn").hidden = !salesProjectNo(project);
    }
  }
  if (input.dataset.deliveryModelLine) return updateDeliveryLineModel(Number(input.dataset.deliveryModelLine), input.value);
}

function handleDeliveryModalKeydown(event) {
  if (event.key === "Escape" && event.target.closest(".delivery-note-modal")?.querySelector(".delivery-reservation-popover")) {
    event.target.closest(".delivery-note-modal").querySelector(".delivery-reservation-popover").remove();
    return;
  }
  if (event.key !== "Enter" || event.target.id !== "deliveryProjectNoInput") return;
  event.preventDefault();
  $("#loadProjectBoqBtn")?.focus();
}

function stockViewHtml() {
  const stock = inventoryState.dashboard.stock || [];
  const canManageStock = isCurrentAdmin();
  return `
    <div class="inventory-topbar">
      <div class="inventory-title"><h2>Stock</h2><p>Manage AC unit model master and view full stock details.</p></div>
      <div class="inventory-search"><input id="stockSearchInput" placeholder="Search model or description"></div>
    </div>
    <div class="inventory-card inventory-list-card stock-full-card">
      <div class="stock-card-heading">
        <div class="stock-card-icon"><img src="/assets/stock-air-vent.svg" alt=""></div>
        <div class="stock-card-heading-copy"><div class="stock-card-title"><h3>Full Stock Details</h3><span>${stock.length} model${stock.length === 1 ? "" : "s"}</span></div><p>Complete list of AC unit models with current stock, reserved quantity and available stock.</p></div>
      </div>
      <div class="stock-table-frame"><table class="inventory-table inventory-list-table stock-details-table${canManageStock ? "" : " stock-readonly-table"}"><thead><tr><th>#</th><th>Model No.</th><th>Description</th><th><span class="stock-th-label"><img src="/assets/chart-column-increasing.svg" alt="">Current Qty</span></th><th><span class="stock-th-label"><img src="/assets/maintenance-icons/clock-3.svg" alt="">Reserved Qty</span></th><th><span class="stock-th-label"><img src="/assets/maintenance-icons/circle-check.svg" alt="">Free Stock</span></th>${canManageStock ? "<th>Action</th>" : ""}</tr></thead><tbody>
        ${stock.map(item => {
          const reservedQty = Number(item.reservedQty || 0);
          const freeStock = Number(item.qty || 0) - reservedQty;
          const actions = [
            ...[{ label: "Edit", action: "edit-stock-model", id: item.modelNo }, { label: "Reserve", action: "reserve-stock-model", id: item.modelNo }],
            { label: "Return", action: "return-stock-model", id: item.modelNo },
            { label: "Delete", action: "delete-stock-model", id: item.modelNo, danger: true }
          ];
          return `<tr><td class="stock-row-number"></td><td><strong>${escapeHtml(item.modelNo)}</strong></td><td class="stock-description-cell">${escapeHtml(item.description)}</td><td><button type="button" class="stock-qty-tag stock-qty-trigger ${Number(item.qty || 0) > 0 ? "positive" : "neutral"}" data-stock-model="${escapeHtml(item.modelNo)}" aria-label="View stock details for ${escapeHtml(item.modelNo)}">${item.qty}</button></td><td>${reservedQty > 0 ? `<button type="button" class="stock-qty-tag stock-reserved-trigger reserved" data-stock-reservation-model="${escapeHtml(item.modelNo)}" aria-label="View reservations for ${escapeHtml(item.modelNo)}">${reservedQty}</button>` : `<span class="stock-qty-tag neutral">0</span>`}</td><td><span class="stock-qty-tag ${freeStock > 0 ? "positive" : "empty"}">${freeStock}</span></td>${canManageStock ? `<td>${rowMenu(actions)}</td>` : ""}</tr>`;
        }).join("") || `<tr><td colspan="${canManageStock ? 7 : 6}">No models yet.</td></tr>`}
      </tbody></table></div>
      <div class="stock-table-footer"><span data-stock-count>Showing ${stock.length ? 1 : 0} to ${stock.length} of ${stock.length} models</span></div>
    </div>
  `;
}

function stockModelModalHtml(mode = "edit") {
  const stock = inventoryState.dashboard.stock || [];
  const stockModelOptions = Array.from(
    new Map([...(inventoryState.models || []), ...stock].filter(item => item?.modelNo).map(item => [norm(item.modelNo), item])).values()
  );
  const isReturn = mode === "return";
  const isAdd = mode === "add";
  const modelOptions = `<datalist id="stockModelOptions">
    ${stockModelOptions.map(item => `<option value="${escapeHtml(item.modelNo)}">${escapeHtml(item.description || item.brand || item.type || "")}</option>`).join("")}
  </datalist>`;
  const descriptionField = isReturn ? "" : `<label>Description<input id="stockDescription"></label>`;
  const reasonField = isAdd ? `<label>Reason<select id="stockReason"><option value="new-stock">New Stock</option><option value="return">Return</option>${isCurrentAdmin() ? `<option value="adjustment">Adjustment</option>` : ""}</select></label>` : "";
  const brandField = isAdd || isReturn ? "" : `<label>Brand<input id="stockBrand" value="Daikin"></label>`;
  return `
    <div class="modal stock-model-modal">
      <div class="inventory-topbar">
        <div><h2>${isAdd ? "New Stock / Return" : isReturn ? "Return to Warehouse" : "Stock Adjustment / Edit Model"}</h2><p class="inventory-muted">${isAdd ? "Add new stock or record a returned quantity." : isReturn ? "Record returned quantity for this model." : "Update model details and current available stock."}</p></div>
        <button class="mini-button" data-close-stock-modal>Close</button>
      </div>
      <div class="form-grid">
        <label>Model No.<input id="stockModelNo" list="stockModelOptions"></label>
        ${modelOptions}
        ${descriptionField}
        ${brandField}
        <label>${isReturn ? "Returned Qty" : "Quantity"}<input id="stockQuantity" type="number" min="0" value="0"></label>
        ${reasonField}
      </div>
      <p class="inventory-muted">${isAdd ? "Enter 0 to register a model without adding stock. A positive quantity adds stock to the warehouse." : isReturn ? "Returned qty adds stock back to the warehouse and appears as Return in Supplier DN." : "Quantity sets the current available stock using a manual inventory adjustment."}</p>
      <div class="inventory-actions">${isAdd ? `<button class="ghost-button" id="clearStockModelBtn">Clear</button><button class="primary-button" id="saveStockModelBtn2">Add to Stock</button>` : isReturn ? `<button class="ghost-button" id="clearStockModelBtn">Clear</button><button class="primary-button" id="saveStockReturnBtn">Save Return</button>` : `<button class="danger-button" id="deleteStockModelBtn">Delete Model</button><button class="ghost-button" id="clearStockModelBtn">Clear</button><button class="primary-button" id="saveStockModelBtn2">Save Model</button>`}</div>
    </div>
  `;
}

function openStockModelModal(modelNo = "", mode = "edit") {
  if (!isCurrentAdmin()) return;
  document.querySelector("[data-stock-model-modal]")?.remove();
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.dataset.stockModelModal = "true";
  modal.dataset.stockMode = mode;
  modal.innerHTML = stockModelModalHtml(mode);
  $("#inventoryRoot")?.appendChild(modal);
  if (modelNo) fillStockModelForm(modelNo);
  else clearStockModelForm();
  if (mode === "return") $("#stockQuantity").value = 0;
  modal.querySelector("#stockModelNo")?.focus();
}

function closeStockModelModal() {
  document.querySelector("[data-stock-model-modal]")?.remove();
}

function openStockReserveModal(modelNo) {
  if (!isCurrentAdmin()) return;
  const info = findStockModelInfo(modelNo);
  if (!info) return;
  const stock = (inventoryState.dashboard?.stock || []).find(item => norm(item.modelNo) === norm(modelNo));
  const manualQty = Number((inventoryState.models || []).find(item => norm(item.modelNo) === norm(modelNo))?.reservedQty || 0);
  const projectQty = Math.max(0, Number(stock?.reservedQty || 0) - manualQty);
  const maxManual = Math.max(0, Number(stock?.qty || 0) - projectQty);
  document.querySelector("[data-stock-reserve-modal]")?.remove();
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.dataset.stockReserveModal = modelNo;
  modal.innerHTML = `<div class="modal stock-reserve-modal">
    <div class="inventory-topbar"><div><h2>Reserve Stock</h2><p class="inventory-muted">${escapeHtml(modelNo)} - ${escapeHtml(info.description)}</p></div><button class="mini-button" data-close-stock-reserve>Close</button></div>
    <div class="stock-reserve-summary"><span>Current Qty <strong>${Number(stock?.qty || 0)}</strong></span><span>Project Reserved <strong>${projectQty}</strong></span><span>Available for Manual Reserve <strong>${maxManual}</strong></span></div>
    <label>Manual Reserved Qty<input id="stockManualReserveQty" type="number" min="0" max="${maxManual}" step="1" value="${manualQty}"></label>
    <div class="inventory-actions"><button class="ghost-button" data-close-stock-reserve>Cancel</button><button class="primary-button" id="saveStockReserveBtn">Save Reserve</button></div>
  </div>`;
  $("#inventoryRoot")?.appendChild(modal);
  modal.querySelector("#stockManualReserveQty")?.focus();
}

async function saveStockReservation() {
  const modal = document.querySelector("[data-stock-reserve-modal]");
  if (!modal || !isCurrentAdmin()) return;
  const input = modal.querySelector("#stockManualReserveQty");
  const reservedQty = Number(input.value);
  if (input.value === "" || !Number.isInteger(reservedQty) || reservedQty < 0 || reservedQty > Number(input.max)) return alert(`Enter a whole number from 0 to ${input.max}.`);
  try {
    inventoryState = await api("/api/inventory/models/reserve", { method: "POST", body: JSON.stringify({ modelNo: modal.dataset.stockReserveModal, reservedQty }) });
    modal.remove();
    renderInventory();
    toast("Reservation saved");
  } catch (error) {
    toast(error.message || "Reservation could not be saved.");
  }
}

function bindInventoryEvents() {
  bindDeliveryResizer();
}

async function runInventoryWrite(button, work, busyLabel = "Saving...") {
  if (inventoryWritePending) return;
  inventoryWritePending = true;
  const originalHtml = button?.innerHTML;
  if (button) {
    button.disabled = true;
    button.textContent = busyLabel;
  }
  try {
    await work();
  } catch (error) {
    toast(error.message || "Inventory change could not be saved.");
  } finally {
    inventoryWritePending = false;
    if (button?.isConnected) {
      button.disabled = false;
      button.innerHTML = originalHtml;
    }
  }
}

function rowMenu(items, vertical = false, actionLabel = "Order actions") {
  return `<div class="row-menu"><button class="menu-button inventory-menu-button${vertical ? " order-book-action-button" : ""}" data-row-menu ${vertical ? `title="${escapeHtml(actionLabel)}" aria-label="${escapeHtml(actionLabel)}"` : ""}>${vertical ? '<img src="/assets/dx-icons/ellipsis-vertical.svg" alt="">' : "..."}</button><div class="row-menu-list hidden">${items.map(item => `<button class="${item.danger ? "danger" : ""}" data-menu-action="${item.action}" data-menu-id="${escapeHtml(item.id)}">${escapeHtml(item.label)}</button>`).join("")}</div></div>`;
}

function handleInventoryClick(event) {
  const target = event.target.closest("button, .upload-zone");
  if (!target || !$("#inventoryRoot").contains(target)) return;
  if (target.dataset.rowMenu !== undefined) {
    const menu = target.closest(".row-menu").querySelector(".row-menu-list");
    document.querySelectorAll(".row-menu-list").forEach(list => {
      if (list !== menu) list.classList.add("hidden");
    });
    menu.classList.toggle("hidden");
    return;
  }
  if (target.dataset.menuAction) return handleInventoryMenuAction(target.dataset.menuAction, target.dataset.menuId);
  if (target.dataset.openReturn) return openReturnDeliveryModal((inventoryState.returnDeliveryNotes || []).find(note => note.id === target.dataset.openReturn));
  if (target.dataset.goInventory) return showInventory(target.dataset.goInventory);
  if (target.dataset.stockModel) return openStockDetailsPopup(target, target.dataset.stockModel);
  if (target.dataset.stockReservationModel) return showStockReservationPopover(target, target.dataset.stockReservationModel);
  if (target.dataset.supplierPage) {
    supplierAllPage = Number(target.dataset.supplierPage);
    return renderInventory();
  }
  if (target.dataset.deliveryPage) {
    deliveryListPage = Number(target.dataset.deliveryPage);
    return refreshDeliveryNoteList();
  }
  if (target.id === "supplierUploadZone") return uploadSupplierDn();
  if (target.id === "closeSupplierVerificationBtn") {
    activeSupplierDnId = "";
    supplierVerificationDismissed = true;
    return renderInventory();
  }
  if (target.dataset.selectSupplier) {
    activeSupplierDnId = target.dataset.selectSupplier;
    supplierVerificationDismissed = false;
    return renderInventory();
  }
  if (target.dataset.removeSupplierLine) {
    const dn = activeSupplierDn();
    dn?.lines?.splice(Number(target.dataset.removeSupplierLine), 1);
    return renderInventory();
  }
  if (target.id === "addSupplierLineBtn") {
    const dn = activeSupplierDn();
    dn.lines.push({ id: String(Date.now()), modelNo: "", description: "", detectedQty: 0, finalQty: 0, status: "Check Needed" });
    return renderInventory();
  }
  if (target.id === "saveSupplierDnBtn") return runInventoryWrite(target, saveActiveSupplierDn);
  if (target.id === "confirmSupplierDnBtn") return runInventoryWrite(target, confirmActiveSupplierDn, "Confirming...");
  if (target.id === "cancelSupplierDnBtn") return cancelActiveSupplierDn();
  if (target.id === "newDeliveryBtn") {
    return openDeliveryModal();
  }
  if (target.id === "addCustomerBtn") return openCustomerModal();
  if (target.dataset.editDelivery) {
    const note = inventoryState.deliveryNotes.find(item => item.id === target.dataset.editDelivery);
    return openDeliveryModal(note);
  }
  if (target.dataset.downloadDelivery) {
    const note = inventoryState.deliveryNotes.find(item => item.id === target.dataset.downloadDelivery);
    return downloadDeliveryPdf(note);
  }
  if (target.dataset.cancelDelivery) return cancelDeliveryNote(target.dataset.cancelDelivery);
  if (target.id === "addDeliveryLineBtn") return addDeliveryLine();
  if (target.dataset.removeDeliveryLine) {
    deliveryDraft.lines.splice(Number(target.dataset.removeDeliveryLine), 1);
    return renderInventory();
  }
  if (target.id === "saveDraftBtn") return runInventoryWrite(target, () => saveDelivery("Draft"));
  if (target.id === "issueDeliveryBtn") return runInventoryWrite(target, () => saveDelivery("Delivered"), "Creating...");
  if (target.id === "downloadDraftPdfBtn") return downloadDeliveryPdf(collectDeliveryDraft("Draft"));
  if (target.id === "saveStockModelBtn") return openStockModelModal();
  if (target.id === "saveStockModelBtn2") return runInventoryWrite(target, saveStockModel);
  if (target.id === "saveStockReserveBtn") return runInventoryWrite(target, saveStockReservation);
  if (target.dataset.closeStockReserve !== undefined) return target.closest("[data-stock-reserve-modal]")?.remove();
  if (target.id === "saveStockReturnBtn") return runInventoryWrite(target, saveStockReturn);
  if (target.id === "deleteStockModelBtn") return deleteStockModel();
  if (target.id === "clearStockModelBtn") return clearStockModelForm();
  if (target.dataset.closeStockModal !== undefined) return closeStockModelModal();
  if (target.dataset.editStockModel) return openStockModelModal(target.dataset.editStockModel);
}

function areaValue(value) {
  if (value === null || value === undefined || value === "") return 0;
  return Number(String(value).replace(/,/g, "").replace(/[^\d.-]/g, "")) || 0;
}

function areaDrawingLength(value) {
  const text = String(value || "").replace(/,/g, " ");
  if (areaRadiusOnlyText(text)) return 0;
  const explicit = text.match(/(?:L|LEN|LENGTH)\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (explicit) return Number(explicit[1]) || 0;
  const suffix = text.match(/\b(\d+(?:\.\d+)?)\s*(?:L|LEN|LENGTH)\b/i);
  if (suffix) return Number(suffix[1]) || 0;
  const metric = text.match(/\b(\d+(?:\.\d+)?)\s*(?:MM|MTR|M)\b/i);
  if (metric) {
    const amount = Number(metric[1]) || 0;
    return /(?:MTR|M)\b/i.test(metric[0]) && !/MM\b/i.test(metric[0]) ? amount * 1000 : amount;
  }
  const plain = text.match(/(^|[^\d.])(\d{2,5})(?:\.\d+)?(?=$|[^\d.])/);
  return plain ? Number(plain[2]) || 0 : 0;
}

function areaRadiusOnlyText(value) {
  const text = String(value || "").trim();
  if (!text) return false;
  if (/\bR\s*=?\s*\d+(?:\.\d+)?\b/i.test(text)) return !/\b(?:L|LEN|LENGTH|MM|MTR)\b/i.test(text);
  if (/\b\d+(?:\.\d+)?\s*R\b/i.test(text)) return !/\b(?:L|LEN|LENGTH|MM|MTR)\b/i.test(text);
  return false;
}

function areaNormalizeType(value) {
  const text = String(value || "OTHER").trim().toUpperCase();
  if (/^SHOE\s*NEC?K?|^SHOENEC|^SHOE/i.test(text)) return "SHOENECK";
  if (/^RED|REDUC/i.test(text)) return "RED";
  if (/^STR|STRAIGHT/i.test(text)) return "STR";
  if (/^ELB|ELBOW/i.test(text)) return "ELB";
  if (/^END|END\s*CAP/i.test(text)) return "END";
  if (/^OFF|OFFSET/i.test(text)) return "OFF";
  if (/^Y[\s-]*PIECE|^Y[\s-]*BRANCH/i.test(text)) return "Y Piece";
  return text || "OTHER";
}

function areaNormalizeRow(row = {}, index = 0) {
  const type = areaNormalizeType(row.type || "OTHER");
  const drawingLengthAngle = String(row.drawingLengthAngle || "").trim();
  const next = {
    id: row.id || `area-row-${Date.now()}-${index}`,
    item: String(row.item ?? index + 1),
    section: String(row.section || ""),
    type,
    connection: String(row.connection || ""),
    w1: areaValue(row.w1),
    h1: areaValue(row.h1),
    w2: areaValue(row.w2),
    h2: areaValue(row.h2),
    qty: areaValue(row.qty) || 1,
    drawingLengthAngle,
    offset: areaValue(row.offset) || 20,
    calculatedLength: areaValue(row.calculatedLength),
    areaM2: areaValue(row.areaM2),
    areaFt2: areaValue(row.areaFt2),
    status: String(row.status || ""),
    remarks: String(row.remarks || ""),
    calculatedLengthManual: Boolean(row.calculatedLengthManual)
  };
  if (["STR", "ELB", "END", "BEND", "SHOENECK", "SHOE NECK", "OFF", "OFFSET"].includes(next.type)) {
    if (!next.w2) next.w2 = next.w1;
    if (!next.h2) next.h2 = next.h1;
  }
  if (next.type === "SHOENECK" && next.w1 && next.w2 === next.w1) {
    next.w2 = next.w1 + 100;
  }
  const missingDims = !next.w1 || !next.h1 || !next.w2 || !next.h2;
  const isEnd = next.type === "END" || /end\s*cap/i.test(drawingLengthAngle);
  const isYPiece = /^Y[\s-]*PIECE$/i.test(next.type);
  const isElbow = next.type === "ELB" || next.type === "BEND" || /elb|elbow|90\s*[°deg]|45\s*[°deg]/i.test(drawingLengthAngle);
  const isTwo45 = /45\s*[°deg].*(x|×|\*)\s*2|2\s*(nos|pcs)?.*45\s*[°deg]/i.test(drawingLengthAngle);
  const is45 = /45\s*[°deg]/i.test(drawingLengthAngle);
  const is90 = /90\s*[°deg]/i.test(drawingLengthAngle);
  const isRadiusOnly = areaRadiusOnlyText(drawingLengthAngle);
  const drawingLength = areaDrawingLength(drawingLengthAngle);
  if (isEnd) {
    next.offset = 20;
    next.drawingLengthAngle = drawingLength ? next.drawingLengthAngle : "50L";
    if (!next.calculatedLengthManual) next.calculatedLength = 70;
  } else if (isYPiece && (isRadiusOnly || !drawingLength)) {
    if (!next.calculatedLengthManual) next.calculatedLength = 1500;
  } else if (isElbow && (is90 || isTwo45 || isRadiusOnly || !drawingLength)) {
    if (!next.calculatedLengthManual) next.calculatedLength = is45 && !isTwo45 && !is90 ? 500 : 1000;
  } else if (drawingLength) {
    if (!next.calculatedLengthManual) next.calculatedLength = drawingLength + next.offset;
  }
  if (missingDims || !next.calculatedLength) {
    next.areaM2 = 0;
    next.areaFt2 = 0;
    next.status = missingDims ? "Missing Dim." : "Review";
  } else {
    const computed = areaFabricationArea(next);
    next.areaM2 = computed.areaM2;
    next.areaFt2 = computed.areaFt2;
    if (!next.status || !["Review", "Missing Dim."].includes(next.status)) next.status = next.remarks ? "Review" : "Clear";
  }
  return next;
}

function areaFabricationArea(row) {
  const perimeter = (areaValue(row.w1) + 20) + (areaValue(row.h1) + 20) + (areaValue(row.w2) + 20) + (areaValue(row.h2) + 20);
  const areaM2 = Number(((perimeter * areaValue(row.calculatedLength) * (areaValue(row.qty) || 1)) / 1000000).toFixed(4));
  return {
    areaM2,
    areaFt2: Number((areaM2 * 10.764).toFixed(6))
  };
}

function areaDisplayRate(value, fallback = 3.3) {
  const rate = areaValue(value);
  return String(rate || fallback);
}

function areaEndcapParentKey(row = {}) {
  if (areaNormalizeType(row.type || "") !== "END") return "";
  const rawItem = String(row.item || "").trim();
  return rawItem
    .replace(/\bend\s*cap\b|\bendcap\b|\bend\b/ig, "")
    .replace(/[-_\s]+$/g, "")
    .replace(/[^a-z0-9]+/ig, "")
    .toUpperCase() || rawItem.replace(/[^a-z0-9]+/ig, "").toUpperCase();
}

function areaDedupeEndcapRows(rows = []) {
  const seen = new Set();
  return rows.filter(row => {
    const parentKey = areaEndcapParentKey(row);
    if (!parentKey) return true;
    if (seen.has(parentKey)) return false;
    seen.add(parentKey);
    return true;
  });
}

function areaRecalculateCalculation(calc) {
  calc.rows = areaDedupeEndcapRows(calc.rows || []).map(areaNormalizeRow);
  const totalM2 = calc.rows.reduce((sum, row) => sum + Number(row.areaM2 || 0), 0);
  const totalFt2 = calc.rows.reduce((sum, row) => sum + Number(row.areaFt2 || 0), 0);
  calc.totals = {
    totalItems: calc.rows.length,
    totalM2: Number(totalM2.toFixed(4)),
    totalFt2: Number(totalFt2.toFixed(2))
  };
  return calc;
}

function scheduleAreaCalculationSave() {
  clearTimeout(areaCalculationSaveTimer);
  areaCalculationSaveTimer = setTimeout(saveActiveAreaCalculation, 450);
}

async function saveActiveAreaCalculation() {
  const calc = activeAreaCalculation();
  if (!calc) return;
  if (calc.isDraft || !(calc.uploadIds || []).length) return;
  areaRecalculateCalculation(calc);
  areaCalculationState = await api("/api/area-calculations", { method: "POST", body: JSON.stringify(calc) });
  areaCalculationLoadedAt = Date.now();
}

function handleAreaCalculationClick(event) {
  const target = event.target.closest("button");
  if (!target || !$("#areaCalculationRoot").contains(target)) return;
  if (target.dataset.areaUpload !== undefined) return $("#areaDrawingInput").click();
  if (target.dataset.areaFiles !== undefined) {
    areaCalculationMode = "files";
    return renderAreaCalculation();
  }
  if (target.dataset.areaBack !== undefined) {
    areaCalculationMode = "detail";
    return renderAreaCalculation();
  }
  if (target.dataset.areaOpen) {
    areaCalculationActiveId = target.dataset.areaOpen;
    areaCalculationMode = "detail";
    return renderAreaCalculation();
  }
  if (target.dataset.areaDelete) return deleteAreaCalculation(target.dataset.areaDelete);
  if (target.dataset.areaSplitToggle !== undefined) return toggleAreaCalculationSplit();
  if (target.dataset.areaAddRow !== undefined) return addAreaCalculationRow();
  if (target.dataset.areaTagList !== undefined) return toggleAreaCalculationTagList();
  if (target.dataset.areaDeleteRow !== undefined) return deleteAreaCalculationRow(Number(target.dataset.areaDeleteRow));
  if (target.dataset.areaExport !== undefined) return exportAreaCalculationExcel();
}

function handleAreaCalculationInput(event) {
  const calc = ensureActiveAreaCalculation();
  if (event.target.dataset.areaTitle !== undefined) {
    calc.title = event.target.value;
    scheduleAreaCalculationSave();
    return;
  }
  if (event.target.dataset.areaRate) {
    calc[event.target.dataset.areaRate] = areaValue(event.target.value);
    scheduleAreaCalculationSave();
    return;
  }
  const rowIndex = event.target.dataset.areaRow;
  const field = event.target.dataset.areaField;
  if (rowIndex === undefined || !field) return;
  const row = calc.rows[Number(rowIndex)];
  if (!row) return;
  row[field] = event.target.value;
  if (field === "calculatedLength") {
    row.calculatedLengthManual = true;
  } else if (["type", "drawingLengthAngle", "offset"].includes(field)) {
    row.calculatedLengthManual = false;
  }
  const next = areaNormalizeRow(row, Number(rowIndex));
  calc.rows[Number(rowIndex)] = next;
  areaRecalculateCalculation(calc);
  if (calc.splitLargeW1) {
    if (field === "w1") renderAreaCalculation();
    else {
      refreshAreaRowDisplays(Number(rowIndex), next, calc.totals);
      refreshAreaSplitSummaries(calc);
    }
    scheduleAreaCalculationSave();
    return;
  }
  refreshAreaRowDisplays(Number(rowIndex), next, calc.totals);
  scheduleAreaCalculationSave();
}

function handleAreaCalculationDragStart(event) {
  const row = event.target.closest("[data-area-drag-row]");
  if (!row || !$("#areaCalculationRoot").contains(row)) return;
  if (event.target.closest("input, button, a, textarea, select")) {
    event.preventDefault();
    return;
  }
  areaCalculationDraggedRowIndex = Number(row.dataset.areaDragRow);
  row.classList.add("area-row-dragging");
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", String(areaCalculationDraggedRowIndex));
}

function handleAreaCalculationDragOver(event) {
  const row = event.target.closest("[data-area-drag-row]");
  if (areaCalculationDraggedRowIndex === null || !row) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "move";
  const rect = row.getBoundingClientRect();
  const isAfter = event.clientY > rect.top + rect.height / 2;
  clearAreaCalculationDropMarkers(row);
  row.classList.toggle("area-row-drop-before", !isAfter);
  row.classList.toggle("area-row-drop-after", isAfter);
}

function handleAreaCalculationDragLeave(event) {
  const row = event.target.closest("[data-area-drag-row]");
  if (!row || row.contains(event.relatedTarget)) return;
  row.classList.remove("area-row-drop-before", "area-row-drop-after");
}

function handleAreaCalculationDrop(event) {
  const row = event.target.closest("[data-area-drag-row]");
  if (areaCalculationDraggedRowIndex === null || !row) return;
  event.preventDefault();
  const calc = activeAreaCalculation();
  if (!calc?.rows?.length) return clearAreaCalculationDragState();
  const fromIndex = areaCalculationDraggedRowIndex;
  const targetIndex = Number(row.dataset.areaDragRow);
  const rect = row.getBoundingClientRect();
  let insertIndex = targetIndex + (event.clientY > rect.top + rect.height / 2 ? 1 : 0);
  if (fromIndex < insertIndex) insertIndex -= 1;
  if (fromIndex !== insertIndex && fromIndex >= 0 && fromIndex < calc.rows.length) {
    const [moved] = calc.rows.splice(fromIndex, 1);
    calc.rows.splice(Math.max(0, Math.min(insertIndex, calc.rows.length)), 0, moved);
    areaRecalculateCalculation(calc);
    renderAreaCalculation();
    scheduleAreaCalculationSave();
  }
  clearAreaCalculationDragState();
}

function clearAreaCalculationDropMarkers(except = null) {
  document.querySelectorAll(".area-row-drop-before, .area-row-drop-after").forEach(row => {
    if (row !== except) row.classList.remove("area-row-drop-before", "area-row-drop-after");
  });
}

function clearAreaCalculationDragState() {
  areaCalculationDraggedRowIndex = null;
  document.querySelectorAll(".area-row-dragging, .area-row-drop-before, .area-row-drop-after").forEach(row => {
    row.classList.remove("area-row-dragging", "area-row-drop-before", "area-row-drop-after");
  });
}

function refreshAreaRowDisplays(index, row, totals) {
  ["type", "w2", "h2", "offset", "calculatedLength"].forEach(field => {
    const input = document.querySelector(`[data-area-row="${index}"][data-area-field="${field}"]`);
    if (input && document.activeElement !== input) input.value = row[field] ?? "";
  });
  const m2 = document.querySelector(`[data-area-display="${index}:areaM2"]`);
  const ft2 = document.querySelector(`[data-area-display="${index}:areaFt2"]`);
  const status = document.querySelector(`[data-area-display="${index}:status"]`);
  if (m2) m2.textContent = Number(row.areaM2 || 0).toFixed(4);
  if (ft2) ft2.textContent = areaFt2Display(row);
  if (status) status.innerHTML = areaStatusPill(row.status);
  const summary = document.querySelector(".area-summary-bar");
  if (summary) {
    summary.innerHTML = `<span>Total Items: <strong>${totals.totalItems}</strong></span><span>Grand Total:</span><strong>${Number(totals.totalM2 || 0).toFixed(4)} m²</strong><i></i><strong>${Number(totals.totalFt2 || 0).toFixed(2)} ft²</strong>`;
  }
}

function refreshAreaSplitSummaries(calc) {
  const rows = calc?.rows || [];
  const regularRows = rows.filter(row => Number(row.w1 || 0) <= 700);
  const largeRows = rows.filter(row => Number(row.w1 || 0) > 700);
  const summaries = document.querySelectorAll(".area-table-section .area-summary-bar");
  [regularRows, largeRows].forEach((groupRows, index) => {
    const summary = summaries[index];
    if (summary) summary.outerHTML = areaSummaryBarHtml(areaTotalsFromRows(groupRows));
  });
}

async function uploadAreaDrawing() {
  const input = $("#areaDrawingInput");
  const files = Array.from(input.files || []);
  if (!files.length) return;
  areaCalculationUploadLoading = true;
  refreshAreaTitleSpinner();
  renderAreaCalculation();
  try {
    const form = new FormData();
    files.forEach(file => form.append("file", file));
    const active = ensureActiveAreaCalculation();
    form.append("title", active?.title || files[0].name.replace(/\.[^.]+$/, ""));
    if (!active.isDraft) form.append("calculationId", active.id || "");
    const response = await api("/api/area-calculations/upload", { method: "POST", body: form });
    areaCalculationState = response;
    areaCalculationActiveId = response.activeCalculationId || response.calculations?.[0]?.id || "";
    areaCalculationMode = "detail";
    renderAreaCalculation();
    if (response.scanPending && response.scanJobId) {
      areaCalculationScanJobId = response.scanJobId;
      refreshAreaTitleSpinner();
      renderAreaCalculation();
      toast("Drawing uploaded. Scanning pages...");
      startAreaScanPolling(response.scanJobId);
    } else {
      areaCalculationScanJobId = "";
      areaCalculationUploadLoading = false;
      toast("Area calculation ready");
    }
  } catch (error) {
    areaCalculationScanJobId = "";
    areaCalculationUploadLoading = false;
    toast(error.message || "Drawing upload failed");
  } finally {
    refreshAreaTitleSpinner();
    input.value = "";
    renderAreaCalculation();
  }
}

function startAreaScanPolling(scanJobId) {
  if (!scanJobId || areaCalculationPollingJobs.has(scanJobId)) return;
  areaCalculationPollingJobs.add(scanJobId);
  pollAreaCalculationScanJob(scanJobId);
}

async function pollAreaCalculationScanJob(scanJobId, attempt = 0) {
  try {
    const response = await api(`/api/area-calculations/scan-jobs/${encodeURIComponent(scanJobId)}`, { method: "POST" });
    const status = response.scanJob?.status || "";
    areaCalculationState = response;
    areaCalculationActiveId = response.activeCalculationId || areaCalculationActiveId || response.calculations?.[0]?.id || "";
    areaCalculationMode = "detail";
    areaCalculationUploadLoading = status === "running";
    areaCalculationScanJobId = status === "running" ? scanJobId : "";
    renderAreaCalculation();
    if (status === "running" && attempt < 180) {
      setTimeout(() => pollAreaCalculationScanJob(scanJobId, attempt + 1), 2500);
      return;
    }
    areaCalculationPollingJobs.delete(scanJobId);
    areaCalculationUploadLoading = false;
    areaCalculationScanJobId = "";
    refreshAreaTitleSpinner();
    renderAreaCalculation();
    if (status === "complete") toast("Area scan complete");
    else if (status === "empty") toast(response.scanJob?.message || "Drawing scanned, but no rows were detected");
    else if (status === "error") toast(response.scanJob?.error || "Area scan failed");
  } catch (error) {
    if (attempt < 20) {
      setTimeout(() => pollAreaCalculationScanJob(scanJobId, attempt + 1), 3000);
      return;
    }
    areaCalculationPollingJobs.delete(scanJobId);
    areaCalculationUploadLoading = false;
    areaCalculationScanJobId = "";
    refreshAreaTitleSpinner();
    renderAreaCalculation();
    toast(error.message || "Could not check area scan status");
  }
}

function toggleAreaCalculationTagList() {
  const calc = ensureActiveAreaCalculation();
  calc.showTagList = !calc.showTagList;
  renderAreaCalculation();
}

function toggleAreaCalculationSplit() {
  const calc = ensureActiveAreaCalculation();
  calc.splitLargeW1 = !calc.splitLargeW1;
  areaRecalculateCalculation(calc);
  renderAreaCalculation();
  scheduleAreaCalculationSave();
}

function addAreaCalculationRow() {
  const calc = ensureActiveAreaCalculation();
  const rows = calc.rows || [];
  const lastItemNumber = rows.reduce((max, row) => {
    const value = Number(String(row.item || "").match(/\d+/)?.[0] || 0);
    return Math.max(max, value);
  }, 0);
  calc.rows = rows;
  calc.rows.push(areaNormalizeRow({
    item: String(lastItemNumber + 1 || rows.length + 1),
    section: rows.at(-1)?.section || "",
    type: "",
    connection: "",
    qty: 1,
    offset: 20,
    status: "Review",
    remarks: "Manual row"
  }, rows.length));
  areaRecalculateCalculation(calc);
  renderAreaCalculation();
  scheduleAreaCalculationSave();
  requestAnimationFrame(() => {
    const next = document.querySelector(`[data-area-row="${calc.rows.length - 1}"][data-area-field="section"]`);
    next?.focus();
  });
}

function deleteAreaCalculationRow(rowIndex) {
  const calc = activeAreaCalculation();
  if (!calc || !calc.rows?.[rowIndex]) return;
  calc.rows.splice(rowIndex, 1);
  areaRecalculateCalculation(calc);
  renderAreaCalculation();
  scheduleAreaCalculationSave();
}

async function deleteAreaCalculation(calculationId) {
  if (!confirm("Delete this area calculation file?")) return;
  areaCalculationState = await api(`/api/area-calculations/${encodeURIComponent(calculationId)}`, { method: "DELETE" });
  if (areaCalculationActiveId === calculationId) areaCalculationActiveId = areaCalculationState.calculations?.[0]?.id || "";
  renderAreaCalculation();
  toast("Area calculation deleted");
}

function exportAreaCalculationExcel() {
  const calc = activeAreaCalculation();
  if (!calc) return toast("No area calculation to export");
  areaRecalculateCalculation(calc);
  const areaBlob = buildAreaCalculationWorkbookBlob(calc);
  downloadBlob(areaBlob, `${safeFile(calc.title || "Area Calculation")}.xlsx`);
  return;
  const columns = areaCalculationColumns.map(([, label]) => label);
  const rows = (calc.rows || []).map(row => ({
    "Item": row.item,
    "Section": row.section,
    "Type": row.type,
    "Connection": row.connection,
    "W1 (mm)": row.w1,
    "H1 (mm)": row.h1,
    "W2 (mm)": row.w2,
    "H2 (mm)": row.h2,
    "Qty": row.qty,
    "Length / Angle": row.drawingLengthAngle,
    "Offset (mm)": row.offset,
    "Calc. Length (mm)": row.calculatedLength,
    "Area (m²)": Number(row.areaM2 || 0).toFixed(4),
    "Area (ft²)": String(row.type || "").toUpperCase() === "END" ? Number(row.areaFt2 || 0).toFixed(6) : Number(row.areaFt2 || 0).toFixed(2),
    "Status": row.status
  }));
  const blob = buildTableWorkbookBlob({
    title: calc.title || "Area Calculation",
    columns,
    rows,
    summaryRows: [
      { label: "Total Items", value: calc.totals.totalItems },
      { label: "Grand Total m²", value: Number(calc.totals.totalM2 || 0).toFixed(4) },
      { label: "Grand Total ft²", value: Number(calc.totals.totalFt2 || 0).toFixed(2) }
    ]
  });
  downloadBlob(blob, `${safeFile(calc.title || "Area Calculation")}.xlsx`);
}

function handlePurchaseClick(event) {
  const revisionRow=event.target.closest('[data-po-group]');
  if(revisionRow&&$("#purchaseOrdersRoot").contains(revisionRow)&&!event.target.closest('button,a,input,select,textarea,.row-menu')) {
    togglePurchaseRevisionGroup(revisionRow);
    return;
  }
  if (event.target.matches(".po-lpo-backdrop")) return closePurchaseOrderViewModal();
  const target = event.target.closest("button");
  if (!target || !$("#purchaseOrdersRoot").contains(target)) return;
  if (target.dataset.poViewClose !== undefined) return closePurchaseOrderViewModal();
  if (target.dataset.poProjectRemove !== undefined) {
    const projects = purchaseProjectNamesFromValue(purchaseDraft?.projectName);
    projects.splice(Number(target.dataset.poProjectRemove), 1);
    purchaseDraft.projectName = projects.join(', ');
    return renderPurchaseOrders();
  }
  if (target.dataset.rowMenu !== undefined) {
    const menu = target.closest(".row-menu").querySelector(".row-menu-list");
    document.querySelectorAll(".row-menu-list").forEach(list => {
      if (list !== menu) list.classList.add("hidden");
    });
    menu.classList.toggle("hidden");
    return;
  }
  if (target.dataset.menuAction) return handlePurchaseMenuAction(target.dataset.menuAction, target.dataset.menuId);
  if (target.id === "poAddSupplierBtn") return openPurchaseSupplierModal();
  if (target.id === "poAddItemBtn") {
    purchaseDraft.items.push(newPurchaseItem());
    return renderPurchaseOrders();
  }
  if (target.dataset.deletePoLine) {
    purchaseDraft.items.splice(Number(target.dataset.deletePoLine), 1);
    if (!purchaseDraft.items.length) purchaseDraft.items.push(newPurchaseItem());
    recalcPurchaseOrder(purchaseDraft);
    return renderPurchaseOrders();
  }
  if (target.dataset.removePoAttachment !== undefined) return removePurchaseAttachment();
  if (target.id === "poSaveDraftBtn") return savePurchaseDraft(false);
  if (target.id === "poCreateBtn") return savePurchaseDraft(true);
  if (target.id === "poDownloadBtn") return downloadPurchasePdf(purchaseDraft);
}

function removePurchaseAttachment() {
  if (!purchaseDraft) return;
  purchaseDraft.sourceUploadId = "";
  const savedOrder = (purchaseState?.orders || []).find(order => order.id && order.id === purchaseDraft.id);
  if (savedOrder) savedOrder.sourceUploadId = "";
  renderPurchaseOrders();
  toast("Attachment removed");
}

function handlePurchaseMenuAction(action, idValue) {
  document.querySelectorAll(".row-menu-list").forEach(list => list.classList.add("hidden"));
  if (action === "view-po") return openPurchaseOrderViewModal(idValue);
  if (action === "edit-po") {
    if (!canEditPurchaseSupplier((purchaseState.orders||[]).find(x=>x.id===idValue)?.supplierName)) return;
    const order = (purchaseState.orders || []).find(item => item.id === idValue);
    if (!order) return;
    purchaseRevisionPoNoLock = "";
    purchaseDraft = structuredClone(order);
    return showPurchaseOrders("form");
  }
  if (action === "revision-po") return createPurchaseOrderRevision(idValue);
  if (action === "download-po") {
    const order = (purchaseState.orders || []).find(item => item.id === idValue);
    if (order) return downloadPurchasePdf(order);
  }
  if (action === "delete-po") return deletePurchaseOrder(idValue);
  if (action === "edit-po-supplier") {
    const supplier = (purchaseState.suppliers || []).find(item => item.id === idValue);
    if (supplier) return openPurchaseSupplierModal(supplier);
  }
  if (action === "ool-oc") return openPurchaseOrderConfirmation(idValue);
  if (action === "delete-po-supplier") return deletePurchaseSupplier(idValue);
}

let purchaseOcOpening=null;
function openPurchaseOrderConfirmation(orderId) {
  if(purchaseOcOpening)return purchaseOcOpening;
  if(!window.OOL?.openPurchaseOC)return toast('Refresh this page to load order confirmations.');
  const order=(purchaseState?.orders||[]).find(order=>order.id===orderId),userId=currentUser?.id;
  if(!order)return toast('Purchase Order not found. Refresh the list and try again.');
  const spinner=document.createElement('span');spinner.className='po-upload-spinner po-title-spinner';spinner.setAttribute('role','status');spinner.setAttribute('aria-label','Opening order confirmation');
  document.querySelector('#pageTitle')?.append(spinner);
  purchaseOcOpening=(async()=>{
    try{
      await window.OOL.openPurchaseOC(orderId,order.poNo,result=>{
        if(currentUser?.id!==userId)return;
        const current=(purchaseState?.orders||[]).find(item=>item.id===orderId);
        if(!current)return;
        const key=value=>String(value||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
        const lines=(result.lines||[]).filter(line=>line.poId===orderId||key(line.poNo)===key(order.poNo));
        current.hasOC=lines.some(line=>line.confirmedQty>0);
        current.canEditOC=lines.some(line=>line.orderQty>0&&(line.confirmedQty<line.orderQty||line.available>0));
        if(activeView==='purchaseOrders'&&purchaseScreen==='list')renderPurchaseOrders();
      });
      if(currentUser?.id===userId)closePurchaseOrderViewModal();
    }catch(error){if(currentUser?.id===userId)toast(error.message||'Could not open order confirmation. Please try again.');}
    finally{spinner.remove();purchaseOcOpening=null;}
  })();
  return purchaseOcOpening;
}

function purchaseOrderActionMenu(order) {
  const items = [{ label: "View", action: "view-po", id: order.id }];
  if (order.canEditOC!==false && String(order.supplierName||'').toUpperCase().replace(/[^A-Z0-9]/g,'') === "DAIKINAIRCONDITIONINGLLC") items.push({label:order.hasOC?"Edit OC":"Add OC",action:"ool-oc",id:order.id});
  if (canEditPurchaseSupplier(order.supplierName)) items.push({ label: "Edit", action: "edit-po", id: order.id }, { label: "Revision", action: "revision-po", id: order.id });
  items.push({ label: "Download", action: "download-po", id: order.id });
  if (!isStaffUser()||canEditSpecialSection('purchase')) items.push({ label: "Delete", action: "delete-po", id: order.id, danger: true });
  return rowMenu(items);
}

function openPurchaseOrderViewModal(orderId) {
  const order = (purchaseState?.orders || []).find(item => item.id === orderId);
  if (!order) return toast("Purchase order not found");
  const detail = (label, value) => `<div><dt>${label}</dt><dd>${escapeHtml(value || "-")}</dd></div>`;
  const itemRows = (order.items || []).map((item, index) => `<tr><td>${index + 1}</td><td><strong>${escapeHtml(item.description || "-")}</strong>${item.modelNo ? `<small>Model: ${escapeHtml(item.modelNo)}</small>` : ""}</td><td>${escapeHtml(item.qty ?? 0)}</td><td>${money(item.unitPrice)}</td><td>${escapeHtml(item.vatPercent ?? 0)}%</td><td>${money(item.amount || Number(item.qty || 0) * Number(item.unitPrice || 0))}</td></tr>`).join("");
  const upload = (purchaseState.uploads || []).find(item => item.id === order.sourceUploadId);
  const attachmentUrl = upload ? `/api/purchase-orders/uploads/${encodeURIComponent(upload.id)}` : "";
  const statusClass = String(order.status || "Draft").toLowerCase().replace(/[^a-z]+/g, "-");
  const modal = `<div class="pm-modal-backdrop pm-lpo-backdrop po-lpo-backdrop"><section class="pm-modal pm-lpo-modal" role="dialog" aria-modal="true" aria-labelledby="poViewModalTitle"><div class="pm-modal-head"><div><h2 id="poViewModalTitle">${escapeHtml(order.poNo || "Purchase Order")}</h2><p>${formatInventoryDate(order.poDate)} · ${escapeHtml(order.projectName || "-")}</p></div><div class="pm-lpo-modal-head-actions"><span class="pm-pill ${statusClass}">${escapeHtml(order.status || "Draft")}</span><button type="button" class="pm-close" data-po-view-close aria-label="Close purchase order details">×</button></div></div><div class="pm-lpo-modal-body"><dl class="pm-lpo-details">${detail("Supplier", order.supplierName)}${detail("Supplier Address", order.supplierAddress)}${detail("Supplier TRN", order.trn)}${detail("Project", order.projectName)}${detail("Purchase Representative", order.purchaseRepresentative)}${detail("Reference No.", order.quotationNo)}${order.quotationDate ? detail("Reference Date", formatInventoryDate(order.quotationDate)) : ""}${detail("Payment Terms", order.paymentTerms)}${order.deliveryTerms ? detail("Delivery Terms", order.deliveryTerms) : ""}${order.revision ? detail("Revision", order.revision) : ""}</dl><section class="pm-lpo-section"><h3>Items</h3><div class="pm-table-wrap"><table class="pm-table pm-lpo-items"><thead><tr><th>#</th><th>Description</th><th>Qty</th><th>Unit Price</th><th>VAT</th><th>Amount</th></tr></thead><tbody>${itemRows || `<tr><td colspan="6" class="pm-table-empty">No items.</td></tr>`}</tbody></table></div></section><div class="pm-lpo-bottom"><div class="pm-lpo-extras">${order.notes ? `<section class="pm-lpo-section"><h3>Notes</h3><p>${escapeHtml(order.notes)}</p></section>` : ""}${upload ? `<section class="pm-lpo-section"><h3>Source Attachment</h3><a href="${attachmentUrl}" target="_blank" rel="noopener">${escapeHtml(upload.originalName || "View attachment")}</a></section>` : ""}</div><dl class="pm-lpo-totals">${detail("Subtotal", money(order.subtotal))}${detail("Discount", money(order.discount))}${detail("After Discount", money(order.totalAfterDiscount))}${detail("VAT", money(order.vatTotal))}<div class="pm-lpo-grand"><dt>Grand Total</dt><dd>${money(order.grandTotal)}</dd></div></dl></div></div><div class="pm-modal-actions"><button type="button" class="pm-secondary" data-po-view-close>Close</button></div></section></div>`;
  $("#purchaseOrdersRoot").insertAdjacentHTML("beforeend", modal);
  $("#purchaseOrdersRoot .po-lpo-backdrop [data-po-view-close]")?.focus();
}

function closePurchaseOrderViewModal() {
  $("#purchaseOrdersRoot .po-lpo-backdrop")?.remove();
}

window.openPurchaseOrder = async orderId => {
  try {
    await showPurchaseOrders("list");
    await loadPurchaseOrders({ force: true });
    if (!(purchaseState?.orders || []).some(order => order.id === orderId)) return toast("Purchase order not found");
    return handlePurchaseMenuAction("edit-po", orderId);
  } catch (error) {
    toast(error.message || "Could not open purchase order");
  }
};

function handlePurchaseInput(event) {
  const input = event.target;
  if (input.id === "poSearchInput") {
    purchaseSearchQuery = input.value;
    return renderPurchaseOrdersKeepingInputFocus("poSearchInput", purchaseSearchQuery);
  }
  if (input.id === "poSupplierSearchInput") {
    purchaseSupplierSearchQuery = input.value;
    return renderPurchaseOrdersKeepingInputFocus("poSupplierSearchInput", purchaseSupplierSearchQuery);
  }
  if (!purchaseDraft) return;
  if (input.dataset.poPaymentCustomInline !== undefined) {
    purchaseDraft.paymentTerms = input.value;
    return;
  }
  if (input.dataset.poSubtotal !== undefined) {
    purchaseDraft.manualSubtotal = input.value;
    refreshPurchaseTotals();
    return;
  }
  if (input.dataset.poDiscount !== undefined) {
    input.value = decimalInputValue(input.value);
    purchaseDraft.discount = input.value;
    refreshPurchaseTotals();
    return;
  }
  if (input.dataset.poField) {
    const key = input.dataset.poField;
    if (key === 'projectName') {
      if (input.value.split(',').length > 3) {
        input.value = purchaseDraft.projectName || '';
        toast('Select up to 3 projects.');
        return;
      }
      purchaseDraft.projectName = input.value;
      updatePurchaseProjectSuggestions(input);
      return;
    }
    purchaseDraft[key] = key.toLowerCase().includes("date") ? parseInventoryDate(input.value) : input.value;
    return;
  }
  if (input.dataset.poProjectInput !== undefined) {
    updatePurchaseProjectSuggestions(input);
    return;
  }
  if (input.dataset.poLine) {
    const line = purchaseDraft.items[Number(input.dataset.poLine)];
    if (!line) return;
    const field = input.dataset.field;
    line[field] = ["qty", "unitPrice", "vatPercent"].includes(field) ? Number(input.value || 0) : input.value;
    refreshPurchaseTotals();
  }
}

function decimalInputValue(value) {
  const text = String(value || "").replace(/,/g, "").replace(/[^\d.]/g, "");
  const [whole, ...rest] = text.split(".");
  return rest.length ? `${whole}.${rest.join("")}` : whole;
}

async function uploadPurchaseQuotation() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".pdf,.doc,.docx,.png,.jpg,.jpeg";
  input.addEventListener("change", async () => {
    if (!input.files[0]) return;
    const form = new FormData();
    form.append("file", input.files[0]);
    purchaseUploadLoading = true;
    refreshPurchaseTitleSpinner();
    try {
      toast("Scanning quotation...");
      const result = await api("/api/purchase-orders/upload-quotation", { method: "POST", body: form });
      purchaseDraft = { ...newPurchaseDraft(), ...(result.order || {}) };
      if (!String(purchaseDraft.purchaseRepresentative || "").trim()) purchaseDraft.purchaseRepresentative = String(currentUser?.name || "").trim();
      purchaseDraft.notes = defaultPurchaseNotes;
      if (!purchaseDraft.items || !purchaseDraft.items.length) purchaseDraft.items = [newPurchaseItem()];
      recalcPurchaseOrder(purchaseDraft);
      purchaseScreen = "form";
      await loadPurchaseOrders();
      renderPurchaseOrders();
      toast(result.message || "Quotation scanned. Review and edit the PO form.");
    } catch (error) {
      toast(error.message || "Quotation upload failed");
    } finally {
      purchaseUploadLoading = false;
      refreshPurchaseTitleSpinner();
    }
  });
  input.value = "";
  input.click();
}

async function savePurchaseDraft(createOfficial) {
  if (purchaseSaveMode) return;
  if (!purchaseDraft.supplierName.trim()) return alert("Supplier Name is required.");
  const projects = purchaseProjectNamesFromValue(purchaseDraft.projectName);
  const pendingProject = String(document.querySelector('#poProjectInput')?.value || '').trim();
  if (pendingProject && !projects.some(name => name.toLowerCase() === pendingProject.toLowerCase())) {
    if (projects.length >= 3) return alert('Select up to 3 projects.');
    projects.push(pendingProject);
  }
  if (projects.length > 3) return alert('Select up to 3 projects.');
  purchaseDraft.projectName = projects.join(', ');
  purchaseDraft.items = (purchaseDraft.items || []).filter(item => item.description || item.modelNo || Number(item.qty || 0) || Number(item.unitPrice || 0));
  if (!purchaseDraft.items.length) return alert("Add at least one item.");
  const visiblePoNoInput = document.querySelector('[data-po-field="poNo"]');
  const visiblePoNo = visiblePoNoInput ? visiblePoNoInput.value.trim() : "";
  const lockedRevisionPoNo = String(purchaseRevisionPoNoLock || "").trim();
  if (lockedRevisionPoNo && /-R\d+$/i.test(lockedRevisionPoNo) && !/-R\d+$/i.test(visiblePoNo)) {
    purchaseDraft.poNo = lockedRevisionPoNo;
  } else if (visiblePoNo) {
    purchaseDraft.poNo = visiblePoNo;
  }
  const previousStatus = purchaseDraft.status || "Draft";
  purchaseDraft.status = createOfficial ? "Created" : "Draft";
  syncPurchaseRevisionFields(purchaseDraft);
  recalcPurchaseOrder(purchaseDraft);
  purchaseSaveMode = createOfficial ? "create" : "draft";
  refreshPurchaseSaveState();
  try {
    const requestedPoNo = String(purchaseDraft.poNo || "").trim();
    const result = await api("/api/purchase-orders", {
      method: "POST",
      body: JSON.stringify({ order: purchaseDraft, createOfficial, requestedPoNo })
    });
    applyPurchaseSaveResult(result);
    purchaseDraft = result.order;
    if (requestedPoNo && purchaseDraft && norm(purchaseDraft.poNo) !== norm(requestedPoNo)) {
      purchaseDraft.poNo = requestedPoNo;
      syncPurchaseRevisionFields(purchaseDraft);
    }
    if (requestedPoNo && purchaseState?.orders?.length) {
      const savedIndex = purchaseState.orders.findIndex(order => order.id === purchaseDraft?.id);
      if (savedIndex >= 0) {
        purchaseState.orders[savedIndex].poNo = requestedPoNo;
        syncPurchaseRevisionFields(purchaseState.orders[savedIndex]);
      }
    }
    if (createOfficial) purchaseRevisionPoNoLock = "";
    renderPurchaseOrders();
    toast(createOfficial ? "Purchase Order created" : "Draft saved");
  } catch (error) {
    purchaseDraft.status = previousStatus;
    renderPurchaseOrders();
    toast(error.message || "Purchase Order save failed.");
  } finally {
    purchaseSaveMode = "";
    refreshPurchaseSaveState();
  }
}

async function deletePurchaseOrder(orderId) {
  if (!confirm("Delete this Purchase Order?")) return;
  purchaseState = await api(`/api/purchase-orders/${encodeURIComponent(orderId)}`, { method: "DELETE" });
  if (purchaseDraft?.id === orderId) purchaseDraft = newPurchaseDraft();
  renderPurchaseOrders();
  toast("Purchase Order deleted");
}

async function downloadPurchasePdf(order) {
  if (purchaseDownloadPending) return;
  if (!order || order.status !== "Created" || !order.poNo) {
    return alert("Create the Purchase Order first, then download PDF.");
  }
  purchaseDownloadPending = true;
  refreshPurchaseDownloadState();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);
  try {
    const blob = await api("/api/purchase-orders/pdf", { method: "POST", body: JSON.stringify({ order }), signal: controller.signal });
    downloadBlob(blob, `${safeFile(`${order.poNo}-${order.supplierName || "Supplier"}`)}.pdf`);
  } catch (error) {
    toast(error.name === 'AbortError' ? 'Purchase Order download timed out. Please try again.' : error.message || "Purchase Order PDF download failed.");
  } finally {
    clearTimeout(timeout);
    purchaseDownloadPending = false;
    refreshPurchaseDownloadState();
  }
}

function handleInventoryMenuAction(action, idValue) {
  document.querySelectorAll(".row-menu-list").forEach(list => list.classList.add("hidden"));
  if (action === "view-supplier") {
    activeSupplierDnId = "";
    return renderInventory();
  }
  if (action === "edit-supplier" || action === "select-supplier") {
    activeSupplierDnId = idValue;
    supplierVerificationDismissed = false;
    if (inventoryScreen === "supplierAll") return showInventory("supplier");
    return renderInventory();
  }
  if (action === "cancel-supplier") {
    activeSupplierDnId = idValue;
    return cancelActiveSupplierDn();
  }
  if (action === "delete-supplier") return deleteSupplierDn(idValue);
  if (action === "view-delivery") return openDeliveryNoteViewModal(idValue);
  if (action === "edit-delivery") {
    const note = inventoryState.deliveryNotes.find(item => item.id === idValue);
    return openDeliveryModal(note);
  }
  if (action === "download-delivery") {
    const note = inventoryState.deliveryNotes.find(item => item.id === idValue);
    return downloadDeliveryPdf(note);
  }
  if (action === "cancel-delivery") return cancelDeliveryNote(idValue);
  if (action === "delete-delivery") return deleteDeliveryNote(idValue);
  if (["view-return", "edit-return", "download-return", "delete-return"].includes(action)) {
    const note = (inventoryState.returnDeliveryNotes || []).find(item => item.id === idValue);
    if (!note) return;
    if (action === "view-return") return openReturnDeliveryModal(note, "view");
    if (action === "edit-return") return openReturnDeliveryModal(note, "edit");
    if (action === "download-return") return api(`/api/inventory/return-delivery-notes/${encodeURIComponent(note.id)}/pdf`).then(blob => downloadBlob(blob, `${safeFile(note.rdnNo)}.pdf`)).catch(error => toast(error.message || "Return Delivery Note PDF download failed."));
    if (note.status !== "Draft" || !confirm(`Delete draft ${note.rdnNo}?`)) return;
    return api(`/api/inventory/return-delivery-notes/${encodeURIComponent(note.id)}`, { method: "DELETE" }).then(next => { inventoryState = next; renderInventory(); }).catch(error => toast(error.message || "Return draft could not be deleted."));
  }
  if (action === "edit-customer") {
    const customer = inventoryState.customers.find(item => item.id === idValue);
    return openCustomerModal(customer);
  }
  if (action === "delete-customer") return deleteCustomer(idValue);
  if (action === "edit-stock-model") return openStockModelModal(idValue);
  if (action === "reserve-stock-model") return openStockReserveModal(idValue);
  if (action === "return-stock-model") return openStockModelModal(idValue, "return");
  if (action === "delete-stock-model") {
    return deleteStockModel(idValue);
  }
}

function handleInventoryInput(event) {
  const input = event.target;
  if (input.dataset.suggestionList) {
    toggleSuggestionList(input);
  }
  if (input.id === "inventorySearch") {
    inventoryDashboardSearchQuery = input.value;
    return refreshDashboardStockOverview();
  }
  if (input.id === "stockSearchInput") return filterInventoryTable(input.value);
  if (input.id === "stockModelNo") return autofillStockModelFields(input.value);
  if (input.id === "deliverySearchInput") {
    deliverySearchQuery = input.value;
    deliveryListPage = 1;
    return refreshDeliveryNoteList();
  }
  if (input.id === "returnSearchInput") {
    returnSearchQuery = input.value;
    return filterScopedTable(".return-list-table", input.value);
  }
  if (input.id === "supplierSearchInput" || input.id === "supplierAllSearchInput") {
    supplierSearchQuery = input.value;
    supplierAllPage = 1;
    return refreshSupplierDnSearchResults();
  }
  if (input.dataset.supplierField) {
    const dn = activeSupplierDn();
    if (dn) dn[input.dataset.supplierField] = input.dataset.supplierField === "uploadedDate" ? parseInventoryDate(input.value) : input.value;
  }
  if (input.dataset.supplierLine) {
    const dn = activeSupplierDn();
    const line = dn?.lines?.[Number(input.dataset.supplierLine)];
    if (!line) return;
    line[input.dataset.field] = input.dataset.field.includes("Qty") ? Number(input.value || 0) : input.textContent || input.value;
    if (input.dataset.field === "modelNo") {
      line.modelNo = String(input.value || "").trim().toUpperCase();
      const stockInfo = findStockModelInfo(line.modelNo);
      if (stockInfo) {
        line.modelNo = stockInfo.modelNo || line.modelNo;
        input.value = line.modelNo;
        line.description = stockInfo.description || line.description || "";
        line.status = "Detected";
        const row = input.closest("tr");
        const descriptionCell = row?.querySelector('[data-field="description"]');
        if (descriptionCell) descriptionCell.textContent = line.description;
      } else {
        line.status = line.modelNo ? "Not in Stock" : "Check Needed";
      }
      refreshSupplierLineStatus(input.dataset.supplierLine, line.status);
    }
    if (input.dataset.field === "finalQty") line.status = Number(line.finalQty) === Number(line.detectedQty) ? "Ready" : "Edited";
    refreshSupplierLineStatus(input.dataset.supplierLine,line.status);
  }
  if (input.dataset.deliveryLine) {
    const line = deliveryDraft.lines[Number(input.dataset.deliveryLine)];
    if (!line) return;
    line.qtyGoingOut = Math.min(Number(input.value || 0), Number(line.availableQty || 0));
    input.value = line.qtyGoingOut;
  }
  if (input.dataset.deliveryModelLine) {
    updateDeliveryLineModel(Number(input.dataset.deliveryModelLine), input.value);
  }
}

function sdReferenceKey(value){const text=String(value??'').trim().toUpperCase();return /^\d+$/.test(text)?text.replace(/^0+(?=\d)/,''):text;}

function oolMatchDetailHtml(modelNo,sdDocument) {
  const normalize=value=>String(value||'').trim().toUpperCase();
  const model=normalize(modelNo),sd=sdReferenceKey(sdDocument),references=inventoryState?.oolRequestMatches;
  const requests=Array.isArray(references)&&model&&sd?references.filter(x=>normalize(x.model)===model&&sdReferenceKey(x.sd)===sd):[];
  const oc=requests.length?[]:(inventoryState?.oolOrderMatches||[]).filter(x=>model&&sd&&normalize(x.model)===model&&sdReferenceKey(x.sd)===sd);
  const matches=requests.length?requests:oc,isOC=!requests.length&&oc.length>0;
  const qtyText=x=>Number.isFinite(x.remainingQty)?` · OOL Qty: ${x.remainingQty}`:'';
  const textFor=x=>`Match with ${isOC?'OC ':''}${x.sor||'OOL'}${x.poNo?' ('+x.poNo+')':''}${qtyText(x)}${x.sor?'':' — SOR not recorded'}`;
  const message=!Array.isArray(references)?'OOL match unavailable':matches.length?matches.map(textFor).join('; '):'Do Not Match OOL';
  const warning=isOC?'Order not in Delivery Request. ':'';
  const detail=matches.length?matches.map(x=>`<span>Match with ${isOC?'<strong class="ool-match-oc">OC</strong> ':''}<strong>${escapeHtml(x.sor||'OOL')}${isOC&&x.poNo?` (${escapeHtml(x.poNo)})`:''}</strong>${!isOC&&x.poNo?` (${escapeHtml(x.poNo)})`:''}${qtyText(x)?`<strong class="ool-match-qty">${escapeHtml(qtyText(x))}</strong>`:''}${x.sor?'':' — SOR not recorded'}</span>`).join(''):escapeHtml(message);
  return `<small class="supplier-ool-match ${matches.length?'is-match':'is-unmatched'}" title="${escapeHtml(message)}">${escapeHtml(warning)}${detail}</small>`;
}

function supplierLineStatusHtml(line,index) {
  return `${statusPill(line.status)}${oolMatchDetailHtml(line.modelNo,line.sdDocument)}<button type="button" class="supplier-line-delete" data-remove-supplier-line="${index}" aria-label="Remove ${escapeHtml(line.modelNo||'material')}" title="Remove row">×</button>`;
}

function refreshSupplierLineStatus(index, status) {
  const cell = document.querySelector(`[data-supplier-status="${CSS.escape(String(index))}"]`);
  const line=activeSupplierDn()?.lines?.[Number(index)];
  if (cell&&line) cell.innerHTML = supplierLineStatusHtml({...line,status},index);
}

function bindDeliveryResizer() {
  const split = $("#deliverySplit");
  const resizer = $("#deliverySplitResizer");
  if (!split || !resizer) return;
  deliveryPanelWidth = clampDeliveryPanelWidth(deliveryPanelWidth, split);
  split.style.setProperty("--delivery-panel-width", `${deliveryPanelWidth}px`);
  resizer.addEventListener("pointerdown", event => {
    startDeliveryResize(event.clientX);
    event.preventDefault();
  });
  resizer.addEventListener("mousedown", event => {
    startDeliveryResize(event.clientX);
    event.preventDefault();
  });
}

function startDeliveryResize(clientX) {
  deliveryResize = { startX: clientX, startWidth: deliveryPanelWidth };
  document.body.classList.add("resizing-delivery");
}

function handleDeliveryResizeMove(event) {
  if (!deliveryResize) return;
  const split = $("#deliverySplit");
  if (!split) return;
  const nextWidth = deliveryResize.startWidth - (event.clientX - deliveryResize.startX);
  deliveryPanelWidth = clampDeliveryPanelWidth(nextWidth, split);
  split.style.setProperty("--delivery-panel-width", `${deliveryPanelWidth}px`);
  event.preventDefault();
}

function stopDeliveryResize() {
  if (!deliveryResize) return;
  deliveryResize = null;
  document.body.classList.remove("resizing-delivery");
  localStorage.setItem("deliveryPanelWidth", String(Math.round(deliveryPanelWidth)));
}

function clampDeliveryPanelWidth(width, split = $("#deliverySplit")) {
  const minRight = 380;
  const minLeft = 360;
  const dividerAndGaps = 36;
  const available = split?.clientWidth || window.innerWidth;
  const maxRight = Math.max(minRight, available - minLeft - dividerAndGaps);
  return Math.max(minRight, Math.min(maxRight, Number(width || 430)));
}

function activeSupplierDn() {
  return inventoryState.supplierDns.find(dn => dn.id === activeSupplierDnId) || inventoryState.supplierDns[0];
}

async function uploadSupplierDn() {
  if (supplierDnUploadLoading) return;
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".pdf,.png,.jpg,.jpeg";
  input.addEventListener("change", async () => {
    if (!input.files[0]) return;
    const form = new FormData();
    form.append("file", input.files[0]);
    supplierDnUploadLoading = true;
    refreshSupplierDnTitleSpinner();
    const uploadButtons = document.querySelectorAll('#viewActions [data-inventory-top-action="upload-dn"]');
    uploadButtons.forEach(button => { button.disabled = true; });
    try {
      const result = await api("/api/inventory/supplier-dns/upload", { method: "POST", body: form });
      inventoryState = result;
      activeSupplierDnId = result.activeSupplierDnId;
      supplierVerificationDismissed = false;
      inventoryScreen = "supplier";
      renderInventory();
    } catch (error) {
      toast(error.message || "Supplier DN upload failed");
    } finally {
      supplierDnUploadLoading = false;
      refreshSupplierDnTitleSpinner();
      uploadButtons.forEach(button => { if (button.isConnected) button.disabled = false; });
    }
  });
  input.click();
}

async function saveActiveSupplierDn() {
  const dn = activeSupplierDn();
  inventoryState = await api("/api/inventory/supplier-dns", { method: "POST", body: JSON.stringify(dn) });
  activeSupplierDnId = dn.id;
  renderInventory();
  toast(inventoryState.oolAutoAllocation?.allocatedQty ? "Supplier DN saved and OOL updated" : "Supplier DN saved");
  if(inventoryState.oolAutoAllocation?.warnings?.length)toast(inventoryState.oolAutoAllocation.warnings.join(' '));
  if (inventoryState.oolAutoAllocation?.reviewRequired) window.OOL.reviewReceipt("supplier:"+dn.id);
}

async function confirmActiveSupplierDn() {
  const dn = activeSupplierDn();
  if (!dn || supplierDnConfirmPending.has(dn.id)) return;
  const missing = dn.lines.filter(line => !inventoryState.models.some(model => norm(model.modelNo) === norm(line.modelNo)));
  if (missing.length && !confirm(`${missing.length} model(s) are not in Model Master. Add them and confirm stock?`)) return;
  const submittedDn = structuredClone(dn);
  supplierDnConfirmPending.add(dn.id);
  activeSupplierDnId = "";
  supplierVerificationDismissed = true;
  renderInventory();
  refreshSupplierDnTitleSpinner();
  try {
    const result = await api(`/api/inventory/supplier-dns/${encodeURIComponent(dn.id)}/confirm`, {
      method: "POST", body: JSON.stringify(submittedDn)
    });
    inventoryState = result;
    supplierDnConfirmPending.delete(dn.id);
    if (activeView === "inventory") renderInventory();
    toast(result.oolAutoAllocation?.allocatedQty ? "Stock and OOL updated" : "Stock updated");
    if(result.oolAutoAllocation?.warnings?.length)toast(result.oolAutoAllocation.warnings.join(' '));
    if (result.oolAutoAllocation?.reviewRequired) window.OOL.reviewReceipt("supplier:" + dn.id);
  } catch (error) {
    supplierDnConfirmPending.delete(dn.id);
    if (activeView === "inventory" && ["supplier", "supplierAll"].includes(inventoryScreen) && !activeSupplierDnId) {
      activeSupplierDnId = dn.id;
      supplierVerificationDismissed = false;
      renderInventory();
    }
    throw error;
  } finally {
    refreshSupplierDnTitleSpinner();
  }
}

async function cancelActiveSupplierDn() {
  const dn = activeSupplierDn();
  if (!dn || !confirm("Cancel this Supplier DN and reverse its stock effect?")) return;
  inventoryState = await api(`/api/inventory/supplier-dns/${dn.id}/cancel`, { method: "POST", body: "{}" });
  activeSupplierDnId = "";
  renderInventory();
}

async function deleteSupplierDn(supplierDnId) {
  if (!isCurrentAdmin()) return toast("Only Admin can delete a Supplier DN.");
  if (!confirm("Delete this Supplier DN? This removes the record.")) return;
  inventoryState = await api(`/api/inventory/supplier-dns/${supplierDnId}`, { method: "DELETE" });
  if (activeSupplierDnId === supplierDnId) activeSupplierDnId = "";
  renderInventory();
  toast("Supplier DN deleted");
}

function newDeliveryDraft() {
  return {
    id: "",
    dnNo: inventoryState?.settings?.nextDeliveryNo || "DN-2057",
    date: new Date().toISOString().slice(0, 10),
    customerName: "",
    contactPerson: "",
    phone: "",
    deliveryLocation: "",
    projectNo: "",
    projectName: "",
    status: "Draft",
    lines: [blankDeliveryLine()]
  };
}

function blankDeliveryLine() {
  return { id: String(Date.now() + Math.random()), modelNo: "", description: "", availableQty: 0, qtyGoingOut: 1 };
}

function collectDeliveryDraft(status) {
  const lines = (deliveryDraft.lines || []).filter(line => line.modelNo);
  return {
    ...deliveryDraft,
    dnNo: $("#dnNoInput")?.value || deliveryDraft.dnNo,
    date: parseInventoryDate($("#dnDateInput")?.value || deliveryDraft.date),
    projectNo: $("#deliveryProjectNoInput")?.value.trim() || deliveryDraft.projectNo || "",
    customerName: $("#customerNameInput")?.value || deliveryDraft.customerName,
    contactPerson: $("#contactInput")?.value ?? deliveryDraft.contactPerson,
    phone: $("#phoneInput")?.value ?? deliveryDraft.phone,
    deliveryLocation: $("#locationInput")?.value || deliveryDraft.deliveryLocation,
    projectName: $("#projectInput")?.value || deliveryDraft.projectName,
    lines,
    status
  };
}

function collectDeliveryHeaderDraft(status) {
  return {
    ...deliveryDraft,
    dnNo: $("#dnNoInput")?.value || deliveryDraft.dnNo,
    date: parseInventoryDate($("#dnDateInput")?.value || deliveryDraft.date),
    projectNo: $("#deliveryProjectNoInput")?.value.trim() || deliveryDraft.projectNo || "",
    customerName: $("#customerNameInput")?.value || deliveryDraft.customerName,
    contactPerson: $("#contactInput")?.value ?? deliveryDraft.contactPerson,
    phone: $("#phoneInput")?.value ?? deliveryDraft.phone,
    deliveryLocation: $("#locationInput")?.value || deliveryDraft.deliveryLocation,
    projectName: $("#projectInput")?.value || deliveryDraft.projectName,
    lines: deliveryDraft.lines || [],
    status
  };
}

function fillCustomerDetails() {
  const name = $("#customerNameInput").value;
  const customer = inventoryState.customers.find(c => c.customerName === name);
  updateDeliveryProjectList(name);
  if (!customer) {
    if (name && confirm("Customer not found. Add New Customer?")) {
      api("/api/inventory/customers", { method: "POST", body: JSON.stringify({ customerName: name }) }).then(next => {
        inventoryState = next;
        renderInventory();
      });
    }
    return;
  }
  $("#contactInput").value = customer.contactPerson || "";
  $("#phoneInput").value = customer.phone || "";
  $("#locationInput").value = "";
  const projectInput = $("#projectInput");
  if (projectInput) projectInput.value = "";
}

function deliveryProjectsForCustomer(customerName = "") {
  const customerKey = norm(customerName);
  if (!customerKey) return [];
  return uniqueValues(deliveryProjectsForCustomerRecords(customerName).map(project => project.name).filter(Boolean));
}

function deliveryProjectsForCustomerRecords(customerName = "") {
  const customerKey = norm(customerName);
  if (!customerKey) return [];
  return (salesData().projects || []).filter(project => norm(project.customer) === customerKey &&
    salesProjectBoqRows(project).some(row => {
      const model = salesProjectModelNo(row.model || row.modelNo || row.description || row.boqDescription || "");
      const ordered = Number(row.qty || row.quantity || row.totalQty || 0) || 0;
      return model && ordered > salesProjectBoqDeliveredQty(project, row);
    }));
}

function findDeliveryProjectByNo(projectNo = "") {
  const target = norm(projectNo);
  if (!target) return null;
  return (salesData().projects || []).find(project => norm(salesProjectNo(project)) === target) || null;
}

function deliveryLineFromProjectBoq(row = {}, project = {}) {
  const rawModel = row.model || row.modelNo || row.description || row.boqDescription || "";
  const modelNo = salesProjectModelNo(rawModel);
  const stockInfo = salesProjectModelInfo(modelNo);
  const orderedQty = Number(row.qty || row.quantity || row.totalQty || 0) || 0;
  const recordedDeliveredQty = Number(row.deliveredQty || row.delivered || 0) || 0;
  const historyDeliveredQty = modelNo ? salesProjectDeliveredQty(project, modelNo) : 0;
  const deliveredQty = Math.max(recordedDeliveredQty, historyDeliveredQty);
  const pendingQty = Math.max(orderedQty - deliveredQty, 0);
  return {
    id: String(Date.now() + Math.random()),
    modelNo,
    description: stockInfo?.description || row.description || row.boqDescription || "",
    availableQty: salesProjectStockQty(modelNo),
    qtyGoingOut: pendingQty
  };
}

function fillDeliveryFromProjectNo(projectNo = "") {
  deliveryDraft = collectDeliveryDraft(deliveryDraft.status || "Draft");
  const project = findDeliveryProjectByNo(projectNo);
  if (!project) {
    toast("Project No. not found");
    return;
  }
  const customer = (inventoryState.customers || []).find(item => norm(item.customerName) === norm(project.customer));
  const boqLines = salesProjectBoqRows(project)
    .map(row => deliveryLineFromProjectBoq(row, project))
    .filter(line => line.modelNo && Number(line.qtyGoingOut || 0) > 0);
  deliveryDraft = {
    ...deliveryDraft,
    projectNo: salesProjectNo(project),
    customerName: project.customer || deliveryDraft.customerName,
    contactPerson: project.contactName || project.contactPerson || customer?.contactPerson || deliveryDraft.contactPerson || "",
    phone: project.contactNumber || project.phone || customer?.phone || deliveryDraft.phone || "",
    deliveryLocation: project.location || customer?.defaultDeliveryLocation || deliveryDraft.deliveryLocation || "",
    projectName: project.name || deliveryDraft.projectName,
    lines: boqLines.length ? boqLines : [blankDeliveryLine()]
  };
  const projectNoInput = $("#deliveryProjectNoInput");
  if (projectNoInput) projectNoInput.value = deliveryDraft.projectNo;
  refreshDeliveryModalForm();
  toast("Project details filled");
}

function updateDeliveryProjectList(customerName = "") {
  document.querySelectorAll(".delivery-project-options").forEach(panel => panel.hidden = true);
}

function showDeliveryProjectOptions(input) {
  const byName = input.id === "projectInput";
  const panel = document.querySelector(`[data-delivery-project-options="${byName ? "name" : "number"}"]`);
  if (!panel) return;
  document.querySelectorAll(".delivery-project-options").forEach(other => { if (other !== panel) other.hidden = true; });
  const query = norm(input.value);
  const projects = deliveryProjectsForCustomerRecords($("#customerNameInput")?.value || "")
    .filter(project => !query || norm(byName ? project.name : salesProjectNo(project)).includes(query));
  panel.innerHTML = projects.map(project => `<button type="button" data-delivery-project-option="${escapeHtml(salesProjectNo(project))}"><strong>${escapeHtml(byName ? project.name : salesProjectNo(project))}</strong><small>${escapeHtml(byName ? salesProjectNo(project) : project.name)}</small></button>`).join("");
  panel.hidden = !projects.length;
}

function openCustomerModal(customer = null) {
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="modal">
      <div class="inventory-topbar">
        <div><h2>${customer ? "Edit Customer" : "Add Customer"}</h2><p class="inventory-muted">Create a customer for Delivery Notes.</p></div>
        <button class="mini-button" data-close-customer-modal>Close</button>
      </div>
      <div class="form-grid">
        <label>Customer Name<input id="newCustomerName" value="${escapeHtml(customer?.customerName || "")}"></label>
        <label>Contact Person<input id="newCustomerContact" value="${escapeHtml(customer?.contactPerson || "")}"></label>
        <label>Phone<input id="newCustomerPhone" value="${escapeHtml(customer?.phone || "")}"></label>
        <label>Email<input id="newCustomerEmail" type="email" value="${escapeHtml(customer?.email || "")}"></label>
        <label>Address<input id="newCustomerAddress" value="${escapeHtml(customer?.address || "")}"></label>
        <label>Default Delivery Location<input id="newCustomerLocation" value="${escapeHtml(customer?.defaultDeliveryLocation || "")}"></label>
      </div>
      <div class="inventory-actions">
        <button class="ghost-button" data-close-customer-modal>Cancel</button>
        <button class="primary-button" id="saveCustomerBtn">Save Customer</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelectorAll("[data-close-customer-modal]").forEach(button => {
    button.addEventListener("click", () => modal.remove());
  });
  modal.querySelector("#saveCustomerBtn").addEventListener("click", event => runInventoryWrite(event.currentTarget, () => saveCustomerFromModal(modal, customer?.id || "")));
}

async function saveCustomerFromModal(modal, customerId = "") {
  const payload = {
    id: customerId,
    customerName: modal.querySelector("#newCustomerName")?.value.trim(),
    contactPerson: modal.querySelector("#newCustomerContact")?.value.trim(),
    phone: modal.querySelector("#newCustomerPhone")?.value.trim(),
    email: modal.querySelector("#newCustomerEmail")?.value.trim(),
    address: modal.querySelector("#newCustomerAddress")?.value.trim(),
    defaultDeliveryLocation: modal.querySelector("#newCustomerLocation")?.value.trim()
  };
  if (!payload.customerName) return alert("Customer Name is required.");
  if (inventoryScreen === "delivery" && deliveryDraft) deliveryDraft = collectDeliveryDraft(deliveryDraft.status || "Draft");
  inventoryState = await api("/api/inventory/customers", { method: "POST", body: JSON.stringify(payload) });
  if (inventoryScreen === "delivery" && deliveryDraft && !deliveryDraft.customerName) {
    deliveryDraft.customerName = payload.customerName;
    deliveryDraft.contactPerson = payload.contactPerson || "";
    deliveryDraft.phone = payload.phone || "";
    deliveryDraft.deliveryLocation = payload.defaultDeliveryLocation || "";
  }
  modal.remove();
  renderInventory();
  toast("Customer saved");
}

async function deleteCustomer(customerId) {
  const customer = inventoryState.customers.find(item => item.id === customerId);
  if (!customer) return;
  if (!confirm(`Delete customer ${customer.customerName}?`)) return;
  try {
    inventoryState = await api(`/api/inventory/customers/${encodeURIComponent(customerId)}`, { method: "DELETE" });
    renderInventory();
    toast("Customer deleted");
  } catch (error) {
    alert(error.message || "Could not delete this customer.");
  }
}

function addDeliveryLine() {
  deliveryDraft = collectDeliveryDraft(deliveryDraft.status || "Draft");
  deliveryDraft.lines.push(blankDeliveryLine());
  refreshDeliveryModalForm();
}

function updateDeliveryLineModel(index, value) {
  deliveryDraft = collectDeliveryHeaderDraft(deliveryDraft.status || "Draft");
  const line = deliveryDraft?.lines?.[index];
  if (!line) return;
  const typedModel = value.trim().toUpperCase();
  const stock = inventoryState.dashboard.stock.find(item => norm(item.modelNo) === norm(typedModel));
  line.modelNo = typedModel;
  if (!stock) {
    line.description = "";
    line.availableQty = 0;
    line.qtyGoingOut = Math.max(1, Number(line.qtyGoingOut || 1));
    return;
  }
  line.modelNo = stock.modelNo;
  line.description = stock.description || "";
  line.availableQty = Number(stock.qty || 0);
  line.qtyGoingOut = Math.min(Math.max(1, Number(line.qtyGoingOut || 1)), line.availableQty);
  refreshDeliveryModalForm();
}

async function saveDelivery(status) {
  if (deliverySavePending) return;
  const note = collectDeliveryDraft(status);
  note.lines = note.lines.filter(line => line.modelNo && Number(line.qtyGoingOut || 0) > 0);
  if (!note.customerName) return alert("Customer name is required.");
  if (!note.lines.length) return alert("Add at least one model.");
  const overQtyLine = note.lines.find(line => Number(line.qtyGoingOut || 0) > Number(line.availableQty || 0));
  if (overQtyLine) return alert(`Qty Going Out cannot be more than Available Qty for ${overQtyLine.modelNo}.`);
  if (status !== "Draft") {
    const requestedByModel = new Map();
    for (const line of note.lines) {
      const key = norm(line.modelNo);
      requestedByModel.set(key, (requestedByModel.get(key) || 0) + Number(line.qtyGoingOut || 0));
      const allowedQty = deliveryAllowedQty(deliveryStockItem(line.modelNo), note.customerName, note.id);
      if (requestedByModel.get(key) > allowedQty) return alert(`Only ${allowedQty} unit(s) of ${line.modelNo} are available for ${note.customerName}; remaining stock is reserved for other customers.`);
    }
  }
  const previousNotes = inventoryState.deliveryNotes || [];
  const previousNote = previousNotes.find(item => item.id && item.id === note.id);
  const pendingId = note.id || `pending-delivery-${Date.now()}`;
  deliverySavePending = true;
  inventoryWritePending = true;
  inventoryState.deliveryNotes = [
    { ...note, id: pendingId, __pending: true, __pendingLabel: status === "Delivered" ? "Creating..." : "Saving..." },
    ...previousNotes.filter(item => item.id !== pendingId)
  ];
  deliveryDraft = newDeliveryDraft();
  deliverySearchQuery = "";
  deliveryListPage = 1;
  closeDeliveryModal();
  renderInventory();
  try {
    inventoryState = await api("/api/inventory/delivery-notes", { method: "POST", body: JSON.stringify(note) });
    inventoryLoadedAt = Date.now();
    deliveryDraft = newDeliveryDraft();
    renderInventory();
    toast(status === "Delivered" ? "Delivery Note delivered and stock reduced" : "Draft saved");
  } catch (error) {
    inventoryState.deliveryNotes = previousNotes;
    deliveryDraft = { ...note, status: previousNote?.status || "Draft" };
    deliverySavePending = false;
    inventoryWritePending = false;
    renderInventory();
    openDeliveryModal(deliveryDraft);
    toast(error.message || "Delivery Note could not be saved. Please retry.");
  } finally {
    deliverySavePending = false;
    inventoryWritePending = false;
  }
}

async function cancelDeliveryNote(deliveryNoteId) {
  if (!confirm("Cancel this Delivery Note? If issued, stock will be returned.")) return;
  inventoryState = await api(`/api/inventory/delivery-notes/${deliveryNoteId}/cancel`, { method: "POST", body: "{}" });
  renderInventory();
}

async function deleteDeliveryNote(deliveryNoteId) {
  const note = (inventoryState.deliveryNotes || []).find(item => item.id === deliveryNoteId);
  if (!note || norm(note.status) !== "DRAFT") {
    toast("Only draft Delivery Notes can be deleted.");
    return;
  }
  if (!confirm("Delete this Delivery Note? This removes the record.")) return;
  inventoryState = await api(`/api/inventory/delivery-notes/${deliveryNoteId}`, { method: "DELETE" });
  deliveryDraft = newDeliveryDraft();
  renderInventory();
  toast("Delivery Note deleted");
}

function deliveryDownloadIndicatorHtml() {
  return `<span class="po-upload-spinner delivery-download-indicator ${deliveryDownloadPending ? '' : 'hidden'}" role="status" aria-label="Downloading Delivery Note PDF"></span>`;
}

function refreshDeliveryDownloadState() {
  document.querySelectorAll('.delivery-download-indicator').forEach(indicator => indicator.classList.toggle('hidden', !deliveryDownloadPending));
  document.querySelectorAll('#downloadDraftPdfBtn, [data-download-delivery-view], [data-menu-action="download-delivery"]').forEach(button => {
    button.disabled = deliveryDownloadPending;
    button.setAttribute('aria-busy', String(deliveryDownloadPending));
    const label = button.querySelector('[data-delivery-download-label]');
    if (label) label.textContent = deliveryDownloadPending ? 'Downloading…' : 'Download PDF';
    else if (button.dataset.menuAction === 'download-delivery') button.textContent = deliveryDownloadPending ? 'Downloading…' : 'Download';
  });
}

async function downloadDeliveryPdf(note) {
  if (deliveryDownloadPending || !note) return;
  deliveryDownloadPending = true;
  refreshDeliveryDownloadState();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);
  try {
    const blob = await api("/api/inventory/delivery-note-pdf", { method: "POST", body: JSON.stringify({ deliveryNote: note }), signal: controller.signal });
    downloadBlob(blob, `${safeFile(note.dnNo || "delivery-note")}.pdf`);
  } catch (error) {
    toast(error.name === 'AbortError' ? 'Delivery Note download timed out. Please try again.' : error.message || "Delivery Note PDF download failed.");
  } finally {
    clearTimeout(timeout);
    deliveryDownloadPending = false;
    refreshDeliveryDownloadState();
  }
}

function showStockReservationPopover(anchor, modelNo) {
  const existing = document.querySelector("[data-stock-reservation-popup]");
  existing?.querySelector("[data-close-reservation-popover]")?.click();
  if (existing?.dataset.modelNo === modelNo) return;
  const stockItem = deliveryStockItem(modelNo);
  if (!stockItem || Number(stockItem.reservedQty || 0) <= 0) return;
  const popover = document.createElement("div");
  popover.className = "delivery-reservation-popover stock-reservation-popover";
  popover.dataset.stockReservationPopup = "";
  popover.dataset.modelNo = modelNo;
  popover.setAttribute("role", "dialog");
  popover.setAttribute("aria-label", `Reservations for ${modelNo}`);
  popover.innerHTML = reservationPopoverHtml(stockItem);
  document.body.appendChild(popover);
  const position = event => {
    if (event?.target && popover.contains(event.target)) return;
    if (!anchor.isConnected) return close();
    const rect = anchor.getBoundingClientRect();
    const width = popover.offsetWidth;
    const height = popover.offsetHeight;
    const below = rect.top - height - 12 < 12;
    const left = Math.max(12, Math.min(window.innerWidth - width - 12, rect.left + rect.width / 2 - width / 2));
    popover.classList.toggle("delivery-reservation-below", below);
    popover.style.left = `${left}px`;
    popover.style.top = `${Math.max(12, Math.min(window.innerHeight - height - 12, below ? rect.bottom + 12 : rect.top - height - 12))}px`;
    popover.style.setProperty("--stock-reserved-arrow-x", `${Math.max(16, Math.min(width - 16, rect.left + rect.width / 2 - left))}px`);
  };
  const onOutside = event => { if (!popover.contains(event.target) && !anchor.contains(event.target)) close(); };
  const onKey = event => { if (event.key === "Escape") close(); };
  const close = () => {
    popover.remove();
    document.removeEventListener("pointerdown", onOutside, true);
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("scroll", position, true);
    window.removeEventListener("resize", position);
  };
  popover.querySelector("[data-close-reservation-popover]").addEventListener("click", close);
  document.addEventListener("pointerdown", onOutside, true);
  document.addEventListener("keydown", onKey);
  document.addEventListener("scroll", position, true);
  window.addEventListener("resize", position);
  position();
}

function openStockDetailsPopup(anchor, modelNo) {
  const existing = document.querySelector("[data-stock-details-popup]");
  existing?.querySelector(".stock-popup-close")?.click();
  if (existing?.dataset.modelNo === modelNo) return;
  const stock = (inventoryState.dashboard?.stock || []).find(item => norm(item.modelNo) === norm(modelNo));
  if (!stock) return;
  const lots = (inventoryState.dashboard?.lots || [])
    .filter(lot => norm(lot.modelNo) === norm(modelNo))
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const popup = document.createElement("section");
  popup.className = "stock-details-popup";
  popup.dataset.stockDetailsPopup = "";
  popup.dataset.modelNo = modelNo;
  popup.setAttribute("role", "dialog");
  popup.setAttribute("aria-label", `Stock details for ${modelNo}`);
  popup.innerHTML = `
    <div class="stock-popup-header">
      <span class="stock-popup-icon"><img src="/assets/package.svg" alt=""></span>
      <div class="stock-popup-heading"><h3>Stock Details</h3><p>${escapeHtml(stock.modelNo)}${stock.description ? ` · ${escapeHtml(stock.description)}` : ""}</p></div>
      <button type="button" class="stock-popup-close" aria-label="Close stock details"><img src="/assets/maintenance-icons/x.svg" alt=""></button>
    </div>
    <div class="stock-popup-table-wrap"><table class="stock-popup-table"><thead><tr><th>Received Date</th><th>Source</th><th>Received Qty</th><th>Delivered Qty</th><th>Available Qty</th></tr></thead><tbody>
      ${lots.map(lot => {
        const source = lot.isManualAdjustment ? "Manual Stock Entry" : lot.isReturn ? "Stock Return" : lot.supplierDnNo || "Supplier Delivery";
        return `<tr><td>${escapeHtml(formatInventoryDate(lot.date))}</td><td><strong>${escapeHtml(source)}</strong>${!lot.isManualAdjustment && lot.projectName ? `<small>${escapeHtml(lot.projectName)}</small>` : ""}</td><td>${Number(lot.receivedQty || 0)}</td><td>${Number(lot.deliveredQty || 0)}</td><td class="stock-popup-available">${Number(lot.availableQty || 0)}</td></tr>`;
      }).join("") || `<tr><td colspan="5" class="stock-popup-empty">No receipt history for this model.</td></tr>`}
    </tbody></table></div>
    <div class="stock-popup-total"><span>Total Available</span><strong>${Number(stock.qty || 0)}</strong></div>
  `;
  document.body.appendChild(popup);
  const position = () => {
    if (!popup.isConnected || !anchor.isConnected) return close();
    const rect = anchor.getBoundingClientRect();
    const margin = 12;
    const width = popup.offsetWidth;
    const left = Math.max(margin, Math.min(rect.left + rect.width / 2 - width / 2, window.innerWidth - width - margin));
    const tableWrap = popup.querySelector(".stock-popup-table-wrap");
    tableWrap.style.maxHeight = "";
    const availableBelow = window.innerHeight - rect.bottom - margin - 12;
    const availableAbove = rect.top - margin - 12;
    const placeBelow = popup.offsetHeight <= availableBelow || (popup.offsetHeight > availableAbove && availableBelow >= availableAbove);
    const available = placeBelow ? availableBelow : availableAbove;
    const fixedHeight = popup.offsetHeight - tableWrap.offsetHeight;
    tableWrap.style.maxHeight = `${Math.max(40, Math.min(340, available - fixedHeight))}px`;
    popup.style.left = `${left}px`;
    popup.style.top = `${Math.max(margin, Math.min(window.innerHeight - popup.offsetHeight - margin, placeBelow ? rect.bottom + 12 : rect.top - popup.offsetHeight - 12))}px`;
    popup.classList.toggle("stock-popup-above", !placeBelow);
    popup.style.setProperty("--stock-popup-arrow-x", `${Math.max(16, Math.min(width - 16, rect.left + rect.width / 2 - left))}px`);
  };
  const onOutside = event => { if (!popup.contains(event.target) && !anchor.contains(event.target)) close(); };
  const onKey = event => { if (event.key === "Escape") close(); };
  const close = () => {
    popup.remove();
    document.removeEventListener("pointerdown", onOutside, true);
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("scroll", position, true);
    window.removeEventListener("resize", position);
  };
  popup.querySelector(".stock-popup-close").addEventListener("click", close);
  document.addEventListener("pointerdown", onOutside, true);
  document.addEventListener("keydown", onKey);
  document.addEventListener("scroll", position, true);
  window.addEventListener("resize", position);
  position();
}

function findStockModelInfo(modelNo) {
  const key = norm(modelNo);
  if (!key) return null;
  const model = (inventoryState.models || []).find(item => norm(item.modelNo) === key);
  const stock = (inventoryState.dashboard?.stock || []).find(item => norm(item.modelNo) === key);
  if (!model && !stock) return null;
  return {
    modelNo: model?.modelNo || stock?.modelNo || "",
    description: model?.description || stock?.description || "",
    brand: model?.brand || stock?.brand || "Daikin",
    reservedQty: Number(stock?.reservedQty ?? model?.reservedQty ?? 0),
    quantity: stock?.qty || 0
  };
}

function autofillStockModelFields(modelNo) {
  const info = findStockModelInfo(modelNo);
  if (!info) return;
  const description = $("#stockDescription");
  const brand = $("#stockBrand");
  if (description) description.value = info.description || "";
  if (brand) brand.value = info.brand || "Daikin";
}

function fillStockModelForm(modelNo) {
  const info = findStockModelInfo(modelNo) || {};
  $("#stockModelNo").value = info.modelNo || "";
  const description = $("#stockDescription");
  const brand = $("#stockBrand");
  if (description) description.value = info.description || "";
  if (brand) brand.value = info.brand || "Daikin";
  $("#stockQuantity").value = info.quantity || 0;
}

function clearStockModelForm() {
  ["stockModelNo", "stockDescription"].forEach(id => {
    const el = $(`#${id}`);
    if (el) el.value = "";
  });
  const brand = $("#stockBrand");
  const quantity = $("#stockQuantity");
  if (brand) brand.value = "Daikin";
  if (quantity) quantity.value = 0;
  const reason = $("#stockReason");
  if (reason) reason.value = "new-stock";
}

async function saveStockModel() {
  const isAdd = document.querySelector("[data-stock-model-modal]")?.dataset.stockMode === "add";
  const reason = isAdd ? $("#stockReason")?.value || "new-stock" : "adjustment";
  if ((!isAdd || reason === "adjustment") && !isCurrentAdmin()) return;
  const isReturn = isAdd && reason === "return";
  const payload = {
    modelNo: $("#stockModelNo")?.value.trim().toUpperCase(),
    description: $("#stockDescription")?.value.trim(),
    brand: $("#stockBrand")?.value.trim() || "Daikin",
    ...(isReturn
      ? { returnQuantity: Number($("#stockQuantity")?.value || 0), reason: "return" }
      : { quantity: Number($("#stockQuantity")?.value || 0), reason })
  };
  if (!payload.modelNo) return alert("Model No. is required.");
  if (isAdd && !payload.description) return alert("Description is required.");
  const stockQuantity = isReturn ? payload.returnQuantity : payload.quantity;
  if (isReturn && !(stockQuantity > 0)) return alert("Returned Qty must be greater than 0.");
  inventoryState = await api("/api/inventory/models", { method: "POST", body: JSON.stringify(payload) });
  renderInventory();
  toast(isReturn ? "Return added to warehouse" : isAdd ? "Stock added" : "Model saved");
}

async function saveStockReturn() {
  if (!isCurrentAdmin()) return;
  const payload = {
    modelNo: $("#stockModelNo")?.value.trim().toUpperCase(),
    returnQuantity: Number($("#stockQuantity")?.value || 0)
  };
  if (!payload.modelNo) return alert("Model No. is required.");
  if (!(payload.returnQuantity > 0)) return alert("Returned Qty must be greater than 0.");
  try {
    inventoryState = await api("/api/inventory/models", { method: "POST", body: JSON.stringify(payload) });
    closeStockModelModal();
    renderInventory();
    toast("Return added to warehouse");
  } catch (error) {
    toast(error.message || "Return could not be saved.");
  }
}

async function deleteStockModel(modelNoValue = "") {
  if (!isCurrentAdmin()) return;
  const modelNo = (modelNoValue || $("#stockModelNo")?.value || "").trim().toUpperCase();
  if (!modelNo) return alert("Select a model to delete.");
  if (!confirm(`Delete model ${modelNo}? Manual stock entries for this model will also be removed.`)) return;
  inventoryState = await api(`/api/inventory/models/${encodeURIComponent(modelNo)}`, { method: "DELETE" });
  clearStockModelForm();
  closeStockModelModal();
  renderInventory();
  toast("Model deleted");
}

function filterInventoryTable(query) {
  const q = String(query || "").toLowerCase();
  let visible = 0;
  document.querySelectorAll(".inventory-table tbody tr").forEach(row => {
    row.style.display = row.innerText.toLowerCase().includes(q) ? "" : "none";
    if (row.style.display !== "none") visible += 1;
  });
  const count = document.querySelector("[data-stock-count]");
  if (count) {
    const total = inventoryState.dashboard.stock.length;
    count.textContent = `Showing ${visible && total ? 1 : 0} to ${total ? Math.min(visible, total) : 0} of ${total} models`;
  }
}

function filterScopedTable(selector, query) {
  const q = String(query || "").toLowerCase();
  document.querySelectorAll(`${selector} tbody tr`).forEach(row => {
    row.style.display = row.innerText.toLowerCase().includes(q) ? "" : "none";
  });
}

function statusPill(status) {
  const s = status || "Draft";
  const label = String(s).toLowerCase() === "detected" ? "Detected" : s;
  const color = label === "Confirmed" || label === "Issued" || label === "Delivered" || label === "Ready" || label === "Detected" || label === "Created" ? "green" : label === "Cancelled" || label === "Not in Stock" ? "red" : label === "Review Needed" || label === "Check Needed" ? "orange" : "gray";
  return `<span class="pill ${color}">${escapeHtml(label)}</span>`;
}

function sumSupplierQty(dn) {
  return (dn.lines || []).reduce((sum, line) => sum + Number(line.finalQty || 0), 0);
}

function sumDeliveryQty(dn) {
  return (dn.lines || []).reduce((sum, line) => sum + Number(line.qtyGoingOut || 0), 0);
}

function formatInventoryDate(value) {
  const text = String(value || "").trim();
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[3]}-${iso[2]}-${iso[1]}`;
  const dmy = text.match(/^(\d{2})[-/](\d{2})[-/](\d{4})/);
  if (dmy) return `${dmy[1]}-${dmy[2]}-${dmy[3]}`;
  return escapeHtml(text);
}

function parseInventoryDate(value) {
  const text = String(value || "").trim();
  const dmy = text.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  return text;
}

function fileBody(node) {
  const wrap = document.createElement("div");
  const upload = findUpload(node.data.uploadId);
  wrap.appendChild(uploadCard("Supporting_File.pdf", upload));
  const actions = div("node-actions");
  actions.innerHTML = `<button data-action="upload">Upload</button><button data-action="preview">Preview</button>`;
  wrap.appendChild(actions);
  actions.querySelector('[data-action="upload"]').addEventListener("click", () => chooseUpload(node.id));
  actions.querySelector('[data-action="preview"]').addEventListener("click", () => previewUpload(node));
  return wrap;
}

async function openThermalChat() {
  syncThermalChatSelection();
  $("#chatPanel").classList.remove("hidden");
  $("#chatLog").innerHTML = "";
  if (state.thermalChatMessages && state.thermalChatMessages.length) {
    renderThermalChatMessages();
    ensureThermalExtractionChoicePrompt();
    return;
  }
  const uploadIds = thermalUploadIds();
  if (!uploadIds.length) {
    addChat("Upload the thermal sheet PDF or a zoomed screenshot here.");
    return;
  }
  uploadIds.forEach(uploadId => {
    const upload = findUpload(uploadId);
    if (upload) addChatFile(upload);
  });
  askThermalExtractionChoice();
}

function ensureThermalExtractionChoicePrompt() {
  if (thermalChatSelection.requested) return;
  if (!thermalUploadIds().length) return;
  const hasPrompt = (state.thermalChatMessages || []).some(message =>
    message.kind === "text" && /what do you want to extract/i.test(message.text || "")
  );
  if (!hasPrompt) askThermalExtractionChoice();
}

function renderThermalChatMessages() {
  $("#chatLog").innerHTML = "";
  (state.thermalChatMessages || []).forEach(message => {
    if (message.kind === "file") {
      renderChatFile(message.name, message.size);
    } else {
      renderChatBubble(message.text, message.role || "assistant");
    }
  });
}

function renderChatBubble(message, role = "assistant") {
  const bubble = div("bubble");
  bubble.classList.add(role === "user" ? "bubble-user" : "bubble-assistant");
  bubble.textContent = message;
  $("#chatLog").appendChild(bubble);
  $("#chatLog").scrollTop = $("#chatLog").scrollHeight;
}

function addChat(message, role = "assistant") {
  renderChatBubble(message, role);
  if (state) {
    state.thermalChatMessages = state.thermalChatMessages || [];
    state.thermalChatMessages.push({ kind: "text", role, text: message });
    scheduleProjectSave();
  }
}

function addChatFile(upload) {
  renderChatFile(upload.originalName, upload.size);
  if (state) {
    state.thermalChatMessages = state.thermalChatMessages || [];
    state.thermalChatMessages.push({ kind: "file", name: upload.originalName, size: upload.size });
    scheduleProjectSave();
  }
}

function renderChatFile(name, size) {
  const bubble = div("bubble");
  bubble.classList.add("bubble-file");
  bubble.innerHTML = `<strong>${escapeHtml(name)}</strong><br>${prettyBytes(size)} uploaded`;
  $("#chatLog").appendChild(bubble);
  $("#chatLog").scrollTop = $("#chatLog").scrollHeight;
}

function clearThermalChat() {
  if (!state) return;
  state.thermalChatMessages = [];
  state.thermalPendingUploadIds = [];
  state.thermalChatSelection = {
    mode: "regular",
    capacitySource: "Calculated AC Load",
    familyModel: "",
    customInstruction: "",
    requested: false,
    appendResults: false
  };
  syncThermalChatSelection();
  if (!$("#chatPanel").classList.contains("hidden")) {
    $("#chatLog").innerHTML = "";
    const uploadIds = thermalUploadIds();
    if (uploadIds.length) {
      uploadIds.forEach(uploadId => {
        const upload = findUpload(uploadId);
        if (upload) addChatFile(upload);
      });
      askThermalExtractionChoice();
    } else {
      addChat("Upload the thermal sheet PDF or a zoomed screenshot here.");
    }
  }
  saveProject();
}

function clearThermalTable(resetColumns = false) {
  if (!state?.tables?.thermal) return;
  if (resetColumns || !state.tables.thermal.columns?.length) {
    state.tables.thermal.columns = workflowThermalColumns();
  }
  state.tables.thermal.rows = [];
  buildWorkflowScheduleFromThermal();
  autoLayoutWorkflow();
  render();
  saveProject();
}

function syncThermalChatSelection() {
  const saved = state?.thermalChatSelection || {};
  thermalChatSelection = {
    mode: saved.mode || thermalChatSelection.mode || "regular",
    capacitySource: saved.capacitySource || thermalChatSelection.capacitySource || "Calculated AC Load",
    familyModel: saved.familyModel || thermalChatSelection.familyModel || "",
    customInstruction: saved.customInstruction || thermalChatSelection.customInstruction || "",
    requested: !!saved.requested || !!thermalChatSelection.requested,
    appendResults: !!saved.appendResults || !!thermalChatSelection.appendResults
  };
  if (state) state.thermalChatSelection = { ...thermalChatSelection };
}

function thermalSelectionLabel() {
  if (isDxWorkflow()) return "DX thermal columns: Unit Ref, Type, Location, TKw, SKw, L/S";
  if (thermalChatSelection.mode === "custom") return `custom extraction: ${thermalChatSelection.customInstruction}`;
  return thermalChatSelection.familyModel
    ? `${thermalChatSelection.capacitySource}, model ${thermalChatSelection.familyModel}`
    : `${thermalChatSelection.capacitySource}, no model specified`;
}

async function sendThermalChatReply() {
  const input = $("#thermalChatReplyInput");
  const text = input.value.trim();
  if (!text) return;
  addChat(text, "user");
  const parsed = parseThermalChatReply(text);
  if (parsed.clearTable) {
    input.value = "";
    clearThermalTable(parsed.resetFlow);
    if (parsed.resetFlow) {
      thermalChatSelection = {
        ...thermalChatSelection,
        mode: "regular",
        customInstruction: "",
        requested: false,
        appendResults: false
      };
      if (state) {
        state.thermalChatSelection = { ...thermalChatSelection };
        scheduleProjectSave();
      }
      addChat("Export File table cleared. We can generate from the beginning now. What do you want to extract?");
      askThermalExtractionChoice();
    } else {
      addChat("Export File table cleared.");
    }
    return;
  }
  if (parsed.feedbackOnly) {
    input.value = "";
    addChat("Understood. Tell me what is wrong or what should change, for example: use First Selection, add Air Flow Rate, or upload a clearer screenshot and say verify again.");
    return;
  }
  if (parsed.append && !parsed.customInstruction && thermalChatSelection.requested) {
    thermalChatSelection = { ...thermalChatSelection, appendResults: true, requested: true };
    if (state) {
      state.thermalChatSelection = { ...thermalChatSelection };
      scheduleProjectSave();
    }
    input.value = "";
    const pendingIds = state?.thermalPendingUploadIds || [];
    if (pendingIds.length) {
      addChat("Ok. I will extract the newly uploaded screenshot part(s) and add the rows below the existing Export File table.");
      await extractThermalFromChat({ uploadIds: pendingIds });
      state.thermalPendingUploadIds = [];
      saveProject();
    } else {
      addChat("Ok. Upload the next screenshot part(s), and I will extract them and add the rows below the existing Export File table.");
    }
    return;
  }
  if (parsed.mode === "custom") {
    thermalChatSelection = {
      ...thermalChatSelection,
      mode: "custom",
      customInstruction: parsed.customInstruction,
      requested: true,
      appendResults: !!parsed.append
    };
    if (state) {
      state.thermalChatSelection = { ...thermalChatSelection };
      scheduleProjectSave();
    }
    input.value = "";
    addChat(parsed.append ? "Ok. Reading the file now and adding the extracted rows below the current table." : "Ok. Reading the file now and placing the extracted table in the Export File table.");
    await extractThermalFromChat();
    return;
  }
  if (parsed.mode === "regular") {
    thermalChatSelection.mode = "regular";
  }
  if (parsed.mode === "regular" && parsed.useDefaultRegular) {
    thermalChatSelection = {
      ...thermalChatSelection,
      mode: "regular",
      capacitySource: parsed.capacitySource || thermalChatSelection.capacitySource || "Calculated AC Load",
      familyModel: "",
      requested: true,
      appendResults: !!parsed.append
    };
    if (state) {
      state.thermalChatSelection = { ...thermalChatSelection };
      scheduleProjectSave();
    }
    input.value = "";
    addChat(isDxWorkflow()
      ? "Ok. I will extract the default DX columns into the Export File table."
      : `Ok, I will use the fixed VRV Export File template with ${thermalSelectionLabel()}.`);
    await extractThermalFromChat();
    return;
  }
  if (parsed.regenerate && thermalChatSelection.requested) {
    thermalChatSelection = { ...thermalChatSelection, appendResults: !!parsed.append };
    if (state) {
      state.thermalChatSelection = { ...thermalChatSelection };
      scheduleProjectSave();
    }
    input.value = "";
    addChat(`Ok, I will verify/regenerate using ${thermalSelectionLabel()}.`);
    const pendingIds = state?.thermalPendingUploadIds || [];
    await extractThermalFromChat({ uploadIds: pendingIds.length ? pendingIds : undefined });
    if (pendingIds.length) {
      state.thermalPendingUploadIds = [];
      saveProject();
    }
    return;
  }
  if (parsed.mode === "regular" && !parsed.capacitySource && !parsed.familyModel) {
    addChat("Ok, we will use the regular VRV export template. Which capacity source should I use? If you want a model/family, mention it explicitly.");
    input.value = "";
    return;
  }
  if (!parsed.capacitySource && !parsed.familyModel && parsed.mode !== "regular") {
    addChat("Tell me what to extract. For the fixed Export File format, reply: VRV export template. For custom columns, reply: extract columns Indoor, Room, Air Flow Rate.");
    return;
  }
  thermalChatSelection = {
    ...thermalChatSelection,
    mode: "regular",
    capacitySource: parsed.capacitySource || thermalChatSelection.capacitySource,
    familyModel: parsed.familyModel || ((parsed.regenerate || parsed.append) ? thermalChatSelection.familyModel : ""),
    requested: true,
    appendResults: !!parsed.append
  };
  if (state) {
    state.thermalChatSelection = { ...thermalChatSelection };
    scheduleProjectSave();
  }
  input.value = "";
  addChat(parsed.append ? `Ok, I will use ${thermalSelectionLabel()} and add the extracted rows below the current table.` : `Ok, I will use the regular VRV template with ${thermalSelectionLabel()}. Reading the file now.`);
  await extractThermalFromChat();
}

function parseThermalChatReply(text) {
  const lower = text.toLowerCase();
  const clearTable = /\b(clear|empty|remove|delete)\b.*\b(table|export file|export)\b|\b(clear table|empty table)\b/.test(lower);
  const resetFlow = /\b(start over|from first|from beginning|generate from first|fresh|restart)\b/.test(lower);
  if (clearTable || resetFlow) return { clearTable: true, resetFlow };
  if (isDxWorkflow()) {
    const wantsDxDefault = isDxDefaultThermalInstruction(text);
    const explicitSpecific = /\b(specific|particular|selected|only)\b.*\b(column|columns|field|fields)\b/.test(lower);
    if (wantsDxDefault && !explicitSpecific) {
      return {
        mode: "regular",
        capacitySource: "Calculated AC Load",
        familyModel: "",
        regenerate: /\b(regenerate|verify|recheck|check again|rerun|retry)\b/.test(lower),
        append: /\b(continue|append|add below|below|next screenshot|next page|remaining|rest)\b/.test(lower),
        useDefaultRegular: true
      };
    }
  }
  const explicitCustom = /\b(custom|specific|particular|selected|only)\b.*\b(column|columns|table|field|fields)\b|\b(column|columns|field|fields)\b/.test(lower);
  const wantsRegular = !explicitCustom && /\bvrv\b|regular template|thermal template|export template|export file template|export file|fixed template/.test(lower);
  const feedbackOnly = /\b(wrong|mistake|incorrect|not correct|bad extraction|error)\b/.test(lower) &&
    !/\b(extract|regenerate|verify|recheck|check again|rerun|retry|use|add|include|column|columns|first|second|calculated|continue|append)\b/.test(lower);
  if (feedbackOnly) return { feedbackOnly: true };
  const wantsRegenerate = /\b(regenerate|verify|recheck|check again|rerun|retry)\b/.test(lower);
  const wantsAppend = /\b(continue|append|add below|below|next screenshot|next page|remaining|rest)\b/.test(lower);
  const wantsCustom = explicitCustom;
  if (wantsCustom) {
    return {
      mode: "custom",
      customInstruction: wantsAppend ? `${text}. Continue from the newly uploaded screenshot(s) and append the extracted rows below the existing table.` : text,
      append: wantsAppend
    };
  }
  let capacitySource = "";
  if (lower.includes("first")) capacitySource = "First Selection";
  else if (lower.includes("second")) capacitySource = "Second Selection";
  else if (lower.includes("calculated") || lower.includes("ac load")) capacitySource = "Calculated AC Load";

  const modelByLabel = text.match(/\b(?:model|family)\s*(?:is|:|-)?\s*([a-z0-9-]+)/i);
  const modelByCode = text.match(/\b(FX[A-Z0-9-]*(?:-[A-Z0-9]+)?|[A-Z]{2,}\d{2,}[A-Z0-9-]*)\b/i);
  const familyModel = (modelByLabel?.[1] || modelByCode?.[1] || "").trim().toUpperCase();
  return {
    mode: wantsRegular || wantsRegenerate || wantsAppend ? "regular" : "",
    capacitySource,
    familyModel,
    regenerate: wantsRegenerate,
    append: wantsAppend,
    useDefaultRegular: wantsRegular && !capacitySource && !familyModel
  };
}

async function uploadThermalFromChat() {
  const input = $("#thermalFileInput");
  const files = Array.from(input.files || []);
  if (!files.length) return;
  workflowUploadLoading = true;
  refreshWorkflowTitleSpinner();
  try {
    await ensureProjectSaved({ hidden: true });
    const uploaded = [];
    for (const file of files) {
      const form = new FormData();
      const isFirst = !thermalUploadIds().length && !uploaded.length;
      form.append("nodeId", isFirst ? "thermal-upload" : "thermal-screenshot");
      form.append("file", file);
      const upload = await api(`/api/projects/${state.id}/uploads`, { method: "POST", body: form });
      uploaded.push(upload);
    }
    const project = await api(`/api/projects/${state.id}`);
    state.uploads = project.uploads;
    state.nodes = project.nodes;
    state.thermalChatUploadIds = [...new Set([...(state.thermalChatUploadIds || []), ...uploaded.map(upload => upload.id)])];
    state.thermalPendingUploadIds = uploaded.map(upload => upload.id);
    uploaded.forEach(addChatFile);
    if (thermalChatSelection.requested) {
      if (thermalChatSelection.appendResults) {
        addChat(`${uploaded.length > 1 ? "Files added" : "Screenshot/file added"}. Should I extract these new screenshot(s) and add the rows below? Reply: continue.`);
      } else {
        addChat(`${uploaded.length > 1 ? "Files added" : "Screenshot/file added"}. Should I verify the table again using these screenshot(s)? Reply: verify again.`);
      }
    } else {
      askThermalExtractionChoice();
    }
    render();
    saveProject();
  } catch (error) {
    addChat(error.message || "File upload failed. Please try again.");
    toast(error.message || "File upload failed");
  } finally {
    workflowUploadLoading = false;
    refreshWorkflowTitleSpinner();
    input.value = "";
  }
}

function askThermalExtractionChoice() {
  addChat("What do you want to extract?");
  if (isDxWorkflow()) {
    addChat("For DX Workflow, I will extract only: Unit Ref, Type, Location, TKw, SKw, and L/S.");
    addChat("Rows without TKw, SKw, and L/S values will be skipped.");
    return;
  }
  addChat("For the regular VRV export, reply like: VRV first selection. Mention a model only if you want it filled.");
  addChat("For any other table, tell me the table or columns, for example: extract columns Indoor, Room, Air Flow Rate.");
}

async function extractThermalFromChat(options = {}) {
  if (!thermalUploadIds().length) {
    addChat("Please upload a thermal sheet PDF or screenshot first.");
    return;
  }
  syncThermalChatSelection();
  if (!isDxWorkflow() && thermalChatSelection.mode === "custom" && !thermalChatSelection.customInstruction) {
    addChat("Please tell me which table or columns to extract before clicking Extract Table.");
    return;
  }
  addChat(`Selected ${thermalSelectionLabel()}.`);
  addChat("Extracting values into the Export File table...");
  let extracted;
  let extractedRowsFilled = false;
  workflowUploadLoading = true;
  refreshWorkflowTitleSpinner();
  try {
    const selectedUploadIds = options.uploadIds || thermalUploadIds();
    extracted = isDxWorkflow()
      ? await scanThermal(false, { uploadIds: selectedUploadIds })
      : await scanThermal(false, { uploadIds: selectedUploadIds });
  } catch (error) {
    addChat(error?.message || "Extraction request failed. Please try again.");
    toast(error?.message || "Extraction request failed");
    return;
  } finally {
    workflowUploadLoading = false;
    refreshWorkflowTitleSpinner();
  }
  applyThermalScanOptions(extracted);
  if (extracted.rows && extracted.rows.length) {
    const thermalRows = isDxWorkflow()
      ? normalizeDxThermalRows(applyExtractionReviewCells(extracted.rows, extracted.reviewCells))
      : applyExtractionReviewCells(extracted.rows, extracted.reviewCells);
    extractedRowsFilled = thermalRows.some(row => Object.entries(row).some(([key,value]) => !key.startsWith('__') && String(value ?? '').trim()));
    state.tables.thermal.columns = workflowThermalColumns();
    state.tables.thermal.rows = thermalChatSelection.appendResults
      ? [...(state.tables.thermal.rows || []), ...thermalRows]
      : thermalRows;
    buildWorkflowScheduleFromThermal();
    normalizeDxScheduleAfterExtraction();
    autoLayoutWorkflow();
    addChat(extracted.message || "Preview table is ready in the Export File table. Please verify and edit there before downloading Excel.");
    if (extracted.unclearFields && extracted.unclearFields.length) {
      addChat(`Unable to read clearly: ${extracted.unclearFields.join(", ")}. Upload a higher-resolution or zoomed screenshot.`);
    }
  } else if (extracted.customColumns && extracted.customRows && extracted.customColumns.length) {
    let nextRows = applyExtractionReviewCells(extracted.customRows.map(row => {
      const next = {};
      extracted.customColumns.forEach((column, index) => {
        next[column] = Array.isArray(row) ? (row[index] || "") : (row[column] || "");
      });
      return next;
    }), extracted.customReviewCells);
    const existingColumns = state.tables.thermal.columns || [];
    if (isDxWorkflow()) nextRows = normalizeDxThermalRows(nextRows);
    extractedRowsFilled = nextRows.some(row => Object.entries(row).some(([key,value]) => !key.startsWith('__') && String(value ?? '').trim()));
    state.tables.thermal.columns = isDxWorkflow()
      ? workflowThermalColumns()
      : thermalChatSelection.appendResults && existingColumns.length
      ? existingColumns
      : extracted.customColumns;
    state.tables.thermal.rows = thermalChatSelection.appendResults
      ? [...(state.tables.thermal.rows || []), ...nextRows]
      : nextRows;
    buildWorkflowScheduleFromThermal();
    normalizeDxScheduleAfterExtraction();
    autoLayoutWorkflow();
    addChat(extracted.message || "Custom table extraction is ready in the Export File table.");
    if (extracted.unclearFields && extracted.unclearFields.length) {
      addChat(`Unable to read clearly: ${extracted.unclearFields.join(", ")}. Upload a zoomed screenshot of those parts and I will read it again.`);
    }
  } else {
    addChat(extracted.message || "No rows were extracted. Upload a clearer screenshot and try again.");
  }
  if (extractedRowsFilled) {
    if (isDxWorkflow()) { state.dx ||= {}; state.dx.lastExtracted = new Date().toISOString(); }
    else { state.vrv ||= {}; state.vrv.lastExtracted = new Date().toISOString(); }
  }
  render();
  saveProject();
}

async function scanDxThermalUploadsSequentially(uploadIds = []) {
  const ids = [...new Set(uploadIds.filter(Boolean))];
  const merged = {
    status: "ok",
    rows: [],
    customColumns: workflowThermalColumns(),
    customRows: [],
    unclearFields: [],
    customReviewCells: {},
    message: ""
  };
  for (const uploadId of ids) {
    try {
      const result = await scanThermal(false, { uploadIds: [uploadId] });
      const rowOffset = merged.customRows.length;
      let resultRows = Array.isArray(result.customRows) ? result.customRows : [];
      if (!resultRows.length && Array.isArray(result.rows) && result.rows.length) {
        resultRows = normalizeDxThermalRows(applyExtractionReviewCells(result.rows, result.reviewCells))
          .map(row => workflowThermalColumns(workflowMode()).map(column => row[column] || ""));
      }
      if (Array.isArray(result.customColumns) && result.customColumns.length) {
        merged.customColumns = result.customColumns;
      }
      merged.customRows.push(...resultRows);
      Object.entries(result.customReviewCells || {}).forEach(([key, review]) => {
        const row = Number(review?.row);
        const nextReview = {
          ...review,
          row: Number.isFinite(row) ? row + rowOffset : review?.row
        };
        merged.customReviewCells[`${key}-${uploadId}`] = nextReview;
      });
      for (const field of result.unclearFields || []) {
        if (!merged.unclearFields.includes(field)) merged.unclearFields.push(field);
      }
      if (result.status && result.status !== "ok") merged.status = result.status;
    } catch (error) {
      const upload = findUpload(uploadId);
      const label = upload?.originalName || "Uploaded file";
      const message = `${label}: ${error?.message || "extraction failed"}`;
      if (!merged.unclearFields.includes(message)) merged.unclearFields.push(message);
      merged.status = "needs_verification";
    }
  }
  merged.message = merged.customRows.length
    ? "DX thermal values were extracted into the Export File table."
    : "No DX thermal rows were detected. Upload a clearer screenshot and try again.";
  return merged;
}

function applyExtractionReviewCells(rows = [], reviewCells = {}) {
  const nextRows = rows.map(row => ({ ...row }));
  Object.values(reviewCells || {}).forEach(review => {
    const rowIndex = Number(review.row);
    const column = review.column;
    if (!Number.isFinite(rowIndex) || !column || !nextRows[rowIndex]) return;
    nextRows[rowIndex].__reviewCells = {
      ...(nextRows[rowIndex].__reviewCells || {}),
      [column]: {
        reason: review.reason || "Needs review",
        first: review.first || "",
        second: review.second || ""
      }
    };
  });
  return nextRows;
}

async function scanThermal(previewOnly, overrides = {}) {
  const selection = { ...thermalChatSelection, ...overrides };
  const dxMode = isDxWorkflow();
  const dxDefaultExtraction = dxMode && (selection.mode !== "custom" || isDxDefaultThermalInstruction(selection.customInstruction));
  return api(`/api/projects/${state.id}/extract/thermal-vision`, {
    method: "POST",
    body: JSON.stringify({
      uploadIds: selection.uploadIds || thermalUploadIds(),
      mode: dxMode ? (dxDefaultExtraction ? "regular" : "custom") : selection.mode,
      capacitySource: selection.capacitySource,
      familyModel: selection.familyModel,
      workflowMode: workflowMode(),
      customInstruction: dxMode ? (dxDefaultExtraction ? "" : dxThermalExtractionInstruction()) : selection.customInstruction,
      customExtraction: dxMode
        ? !dxDefaultExtraction
        : (selection.customExtraction !== undefined ? selection.customExtraction : selection.mode === "custom"),
      previewOnly
    })
  });
}

function isDxDefaultThermalInstruction(text = "") {
  const lower = String(text || "").toLowerCase();
  if (/\bdx\b|\bdx workflow\b/.test(lower)) return true;
  if (!/\bextract\b/.test(lower)) return false;
  const asksDefaultDxColumns =
    /(unit|units|reference|ref)/.test(lower) &&
    /(total|tkw|t\s*kw)/.test(lower) &&
    /(sensible|skw|s\s*kw)/.test(lower) &&
    /(flow|l\/s|l\s*\/\s*s|air flow)/.test(lower);
  return asksDefaultDxColumns;
}

function dxThermalExtractionInstruction() {
  return [
    "Extract only these columns and return them in exactly this order: Unit Ref, Type, Location, TKw, SKw, L/S.",
    "Unit Ref is the Units Reference / No. or Ref column.",
    "Type is the AC System and Type child column named Type.",
    "Location is the Location column.",
    "TKw is Calculated AC Load Total kW. SKw is Calculated AC Load Sensible kW. L/S is Calculated AC Load Flow Rate L/s.",
    "If the visible headers say Total, Sensible, and Flow Rate under Calculated AC Load, map them to TKw, SKw, and L/S.",
    "Include only equipment rows where TKw, SKw, and L/S are all clearly visible.",
    "Ignore section headings, floor headings, outdoor rows, blank rows, and rows where any of TKw, SKw, or L/S is empty.",
    "If a cell is unclear, keep the best first read and mark that cell for review instead of guessing."
  ].join(" ");
}

function applyThermalScanOptions(result) {
  if (thermalChatSelection.mode === "custom") return;
  if (result.capacitySources && result.capacitySources.length) {
    const current = thermalChatSelection.capacitySource;
    if (!result.capacitySources.includes(current)) {
      thermalChatSelection.capacitySource = result.capacitySources[0];
      if (state) state.thermalChatSelection = { ...thermalChatSelection };
    }
    addChat(`Detected source options: ${result.capacitySources.join(", ")}. Reply with the one you want to use.`);
  }
}

function thermalUploadIds() {
  const nodeUploadId = state.nodes.find(node => node.id === "thermal-upload")?.data?.uploadId;
  return [...new Set([nodeUploadId, ...(state.thermalChatUploadIds || [])].filter(Boolean))];
}

async function chooseUpload(nodeId) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".pdf,.doc,.docx,.xlsx,.xls,.png,.jpg,.jpeg";
  input.addEventListener("change", async () => {
    if (!input.files[0]) return;
    const selectedFile = input.files[0];
    const showWorkflowSpinner = nodeId === "thermal-upload" || nodeId === "vrv-upload";
    if (showWorkflowSpinner) {
      workflowUploadLoading = true;
      refreshWorkflowTitleSpinner();
    }
    try {
      await ensureProjectSaved({ hidden: true });
      const form = new FormData();
      form.append("nodeId", nodeId);
      const uploadFile = await workflowUploadFileForNode(nodeId, selectedFile);
      const upload = uploadFile.size > 2 * 1024 * 1024 && nodeId === "vrv-upload"
        ? await uploadWorkflowFileInChunks(state.id, nodeId, uploadFile)
        : await (async () => {
          form.append("file", uploadFile, uploadFile.name || selectedFile.name);
          return api(`/api/projects/${state.id}/uploads`, { method: "POST", body: form });
        })();
      const project = await api(`/api/projects/${state.id}`);
      state.uploads = project.uploads;
      state.nodes = project.nodes;
      if (nodeId === "vrv-upload" && !state.details.project) {
        state.details.project = projectNameFromFile(upload.originalName);
        state.title = state.details.project;
      }
      if (nodeId === "vrv-upload" && !state.vrv) {
        await extractVrvUpload(upload.id);
      }
      render();
      saveProject();
      toast("File uploaded");
    } catch (error) {
      toast(error.message || "File upload failed");
    } finally {
      if (showWorkflowSpinner) {
        workflowUploadLoading = false;
        refreshWorkflowTitleSpinner();
      }
    }
  });
  input.value = "";
  input.click();
}

async function uploadWorkflowFileInChunks(projectId, nodeId, file) {
  const chunkSize = 2 * 1024 * 1024;
  const uploadId = typeof crypto?.randomUUID === "function"
    ? crypto.randomUUID()
    : `upload-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const totalChunks = Math.ceil(file.size / chunkSize);
  toast("Uploading large VRV report in secure chunks...");
  for (let index = 0; index < totalChunks; index += 1) {
    const start = index * chunkSize;
    const chunk = file.slice(start, Math.min(file.size, start + chunkSize));
    const response = await fetch(`/api/projects/${encodeURIComponent(projectId)}/upload-chunk`, {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/octet-stream",
        "X-Upload-Id": uploadId,
        "X-Chunk-Index": String(index),
        "X-Chunk-Total": String(totalChunks),
        "X-Node-Id": nodeId,
        "X-File-Name": encodeURIComponent(file.name || "vrv-selection-report"),
        "X-File-Mime": file.type || "application/octet-stream"
      },
      body: chunk
    });
    if (!response.ok) {
      const text = await response.text();
      throw new Error(text || "Large VRV report upload failed.");
    }
  }
  return api(`/api/projects/${encodeURIComponent(projectId)}/upload-chunk/finalize`, {
    method: "POST",
    body: JSON.stringify({
      uploadId,
      nodeId,
      originalName: file.name || "vrv-selection-report",
      mimeType: file.type || "application/octet-stream",
      size: file.size,
      totalChunks
    })
  });
}

async function workflowUploadFileForNode(nodeId, file) {
  if (nodeId === "thermal-upload" && isDxWorkflow()) return file;
  if (nodeId === "thermal-upload" && /^image\//i.test(file.type || "")) {
    return optimizeThermalScreenshotUpload(file);
  }
  const isDocx = /\.docx$/i.test(file.name || "");
  if (nodeId !== "vrv-upload" || !isDocx || file.size < 3.5 * 1024 * 1024) return file;
  const xml = await extractDocxDocumentXml(file);
  if (!xml) throw new Error("This Word file is too large to upload directly. Save it as a smaller DOCX or upload the VRV schedule as a screenshot/PDF.");
  toast("Large Word file optimized for VRV extraction");
  return new File([xml], file.name, {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document+xml"
  });
}

async function optimizeThermalScreenshotUpload(file) {
  if (!("createImageBitmap" in window)) return file;
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch (error) {
    return file;
  }
  const maxDimension = file.size > 1.5 * 1024 * 1024 ? 2200 : 2600;
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  if (scale >= 1 && file.size <= 1.2 * 1024 * 1024) {
    bitmap.close?.();
    return file;
  }
  const canvasEl = document.createElement("canvas");
  canvasEl.width = Math.max(1, Math.round(bitmap.width * scale));
  canvasEl.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvasEl.getContext("2d", { alpha: false });
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvasEl.width, canvasEl.height);
  context.drawImage(bitmap, 0, 0, canvasEl.width, canvasEl.height);
  bitmap.close?.();
  const blob = await new Promise(resolve => canvasEl.toBlob(resolve, "image/jpeg", 0.88));
  if (!blob || blob.size >= file.size) return file;
  const name = (file.name || "thermal-sheet").replace(/\.[^.]+$/, "") + "-optimized.jpg";
  toast("Thermal screenshot optimized for extraction");
  return new File([blob], name, { type: "image/jpeg" });
}

async function extractDocxDocumentXml(file) {
  if (!("DecompressionStream" in window)) return "";
  const bytes = new Uint8Array(await file.arrayBuffer());
  const decoder = new TextDecoder();
  const read16 = offset => bytes[offset] | (bytes[offset + 1] << 8);
  const read32 = offset => (bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16) | (bytes[offset + 3] << 24)) >>> 0;
  const target = "word/document.xml";
  let eocd = -1;
  for (let offset = bytes.length - 22; offset >= Math.max(0, bytes.length - 70000); offset -= 1) {
    if (read32(offset) === 0x06054b50) {
      eocd = offset;
      break;
    }
  }
  if (eocd < 0) return "";
  let centralOffset = read32(eocd + 16);
  while (centralOffset < bytes.length - 46 && read32(centralOffset) === 0x02014b50) {
    const method = read16(centralOffset + 10);
    const compressedSize = read32(centralOffset + 20);
    const nameLength = read16(centralOffset + 28);
    const extraLength = read16(centralOffset + 30);
    const commentLength = read16(centralOffset + 32);
    const localOffset = read32(centralOffset + 42);
    const name = decoder.decode(bytes.slice(centralOffset + 46, centralOffset + 46 + nameLength));
    if (name === target && read32(localOffset) === 0x04034b50) {
      const localNameLength = read16(localOffset + 26);
      const localExtraLength = read16(localOffset + 28);
      const dataStart = localOffset + 30 + localNameLength + localExtraLength;
      const compressed = bytes.slice(dataStart, dataStart + compressedSize);
      if (method === 0) return decoder.decode(compressed);
      if (method !== 8) return "";
      const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return decoder.decode(await new Response(stream).arrayBuffer());
    }
    centralOffset += 46 + nameLength + extraLength + commentLength;
  }
  return "";
}

async function extractVrvUpload(uploadId) {
  await workflowSaveChain.catch(() => {});
  const projectId = state.id;
  const extracted = await api(`/api/projects/${projectId}/extract/vrv`, {
    method: "POST",
    body: JSON.stringify({ uploadId })
  });
  if (state?.id !== projectId) return;
  state.extracted = state.extracted || {};
  state.extracted.vrv = extracted;
  if (state.vrv) state.vrv.reportCleared = false;
  if (extracted.projectName && !state.details.project) state.details.project = extracted.projectName;
  if (extracted.vrvRows && extracted.vrvRows.length) {
    buildVrvSchedule(extracted.vrvRows);
  } else {
    state.tables.vrvSchedule.rows = [];
    if (state.vrv) state.vrv.scheduleCleared = true;
  }
  autoLayoutWorkflow();
  // Publish the extracted report and schedule before the price list is fetched.
  projectTouched = true;
  await saveProject({ force: true, allowHidden: true });
  if (state?.id !== projectId) return;
  if (activeView === 'canvas') render();
  await ensureWorkflowCostingPriceList();
  if (state?.id !== projectId) return;
  if (extracted.materialRows && extracted.materialRows.length) {
    buildCosting(extracted.materialRows.map(row => [row.model, row.qty]));
    buildBoqFromCosting();
  } else {
    state.tables.costing.rows = [];
    state.tables.boq.rows = [];
    recalcCosting();
    recalcBoq();
  }
  projectTouched = true;
  toast(extracted.message || "VRV extraction completed");
}

function projectNameFromFile(name) {
  const match = name.match(/VRVSelectionReport-(.*?)-\s*\(/i);
  return match ? match[1].trim() : name.replace(/\.[^.]+$/, "");
}

async function generateWorkflow() {
  if (isDxWorkflow()) {
    buildDxSchedule();
    autoLayoutWorkflow();
    render();
    saveProject();
    return;
  }
  await ensureWorkflowCostingPriceList();
  const vrv = state.extracted && state.extracted.vrv;
  if (vrv?.materialRows?.length) {
    buildCosting(vrv.materialRows.map(row => [row.model, row.qty]));
    buildBoqFromCosting();
  }
  if (vrv?.vrvRows?.length) buildVrvSchedule(vrv.vrvRows);
  autoLayoutWorkflow();
  render();
  saveProject();
}

async function ensureWorkflowCostingPriceList() {
  if (costingState?.priceItems?.length) return costingState.priceItems;
  try {
    await loadCosting();
  } catch (error) {
    toast(error.message || "Unable to load Sales Desk Price List");
  }
  return workflowCostingPriceItems();
}

function workflowCostingPriceItems() {
  return costingState?.priceItems?.length ? costingState.priceItems : [];
}

function workflowCostingColumns() {
  return ["S.No", "Model", "Qty", "Final Price (AED)", "Increased Final Price (AED)", "Amount (AED)"];
}

function buildCosting(materialRows) {
  const cols = workflowCostingColumns();
  const lookup = new Map(workflowCostingPriceItems().map(item => [norm(item.model), item]));
  state.tables.costing.rows = materialRows.map(([model, qty], index) => {
    const item = lookup.get(norm(model));
    const finalPrice = item ? num(item.finalPrice) : 0;
    const increasedFinalPrice = finalPrice ? round2(finalPrice * 1.2) : "";
    const amount = increasedFinalPrice ? round2(increasedFinalPrice * num(qty)) : "";
    return {
      "S.No": index + 1,
      Model: model,
      Qty: qty,
      "Final Price (AED)": finalPrice ? round2(finalPrice) : "",
      "Increased Final Price (AED)": increasedFinalPrice,
      "Amount (AED)": amount
    };
  });
  recalcCosting();
  state.tables.costing.columns = cols;
}

function recalcCosting() {
  state.tables.costing.columns = workflowCostingColumns();
  const summary = state.tables.costing.summary || { priceIncrease: 20 };
  const priceIncrease = num(summary.priceIncrease ?? 20) / 100;
  const lookup = new Map(workflowCostingPriceItems().map(item => [norm(item.model), item]));
  let totalAmount = 0;
  state.tables.costing.rows.forEach((row, index) => {
    row["S.No"] = index + 1;
    const qty = num(row.Qty);
    const price = lookup.get(norm(row.Model));
    const finalPrice = num(row["Final Price (AED)"]) || num(price?.finalPrice);
    const increasedFinalPrice = num(row["Increased Final Price (AED)"]) || num(row["Increased Final Price"]) || (finalPrice ? round2(finalPrice * (1 + priceIncrease)) : 0);
    const amount = increasedFinalPrice * qty;
    row["Final Price (AED)"] = finalPrice ? round2(finalPrice) : "";
    row["Increased Final Price (AED)"] = increasedFinalPrice ? round2(increasedFinalPrice) : "";
    row["Amount (AED)"] = amount ? round2(amount) : "";
    totalAmount += amount;
  });
  summary.totalAmount = round2(totalAmount);
  summary.priceIncrease = Number.isFinite(Number(summary.priceIncrease)) ? Number(summary.priceIncrease) : 20;
  state.tables.costing.summary = summary;
}

function buildBoqFromCosting() {
  const lookup = new Map(workflowCostingPriceItems().map(item => [norm(item.model), item]));
  state.tables.boq.rows = state.tables.costing.rows.map((row, index) => {
    const item = lookup.get(norm(row.Model));
    return {
      "S.No": index + 1,
      Description: item ? [item.model, item.description, item.origin].filter(Boolean).join(" - ") : row.Model,
      Qty: row.Qty,
      Unit: "Nos"
    };
  });
  recalcBoq();
}

function recalcBoq() {
  const total = Number(state.tables.costing.summary?.totalAmount || 0);
  state.tables.boq.summary = {
    total: round2(total),
    vat: round2(total * 0.05),
    netAmount: round2(total * 1.05)
  };
}

function buildWorkflowScheduleFromThermal() {
  if (isDxWorkflow()) {
    buildDxSchedule();
  } else {
    buildVrvSchedule();
  }
}

function buildDxSchedule() {
  state.tables.vrvSchedule.columns = workflowScheduleColumns();
  const rows = state.tables.thermal?.rows || [];
  state.tables.vrvSchedule.rows = rows.map(row => {
    const output = Object.fromEntries(state.tables.vrvSchedule.columns.map(column => [column, ""]));
    output.Ref = row["Unit Ref"] || "";
    output.Type = row.Type || "";
    output.Location = row.Location || "";
    output.TKw = row.TKw ?? "";
    output.SKw = row.SKw ?? "";
    output["L/S"] = row["L/S"] ?? "";
    output.__reviewCells = Object.fromEntries(Object.entries(row.__reviewCells || {}).filter(([column])=>column !== "Type").map(([column,review])=>[column === "Unit Ref" ? "Ref" : column, {...review}]));
    if (String(output.Type).trim() && [output.TKw,output.SKw,output["L/S"]].some(value=>value !== "" && value != null)) applyDxProposal(output);
    return output;
  });
}

function dxNumber(value) {
  const match = String(value ?? "").replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : 0;
}

function dxProposalFamily(type = "") {
  const value = norm(type);
  if (value.includes("PACKAGE") || value.includes("UATQ")) return "PACKAGED UNIT";
  if (value.includes("WALL") || value.includes("SPLIT") || value.includes("DECORATIVE")) return "WALL MOUNTED";
  return "DUCTED";
}

function dxExcelFamily(type) {
  const value=String(type || '').trim().toUpperCase();
  if (/^DUCTED[ -]?(INV|INVERTER)$/.test(value)) return [12,18];
  if (value === 'DUCTED') return [5,11];
  if (['DECORATIVE','WALL MOUNTED','SPLIT'].includes(value)) return [19,23];
  if (['PACKAGED','PACKAGED UNIT'].includes(value)) return [24,30];
  return null;
}
function dxExcelLookupIndex(rows, metric, requirement, variation) {
  // VLOOKUP(..., TRUE): binary approximate lookup, including duplicate thresholds.
  const target=dxNumber(requirement),factor=1-Number(variation || 0)/100;
  if (!Number.isFinite(target) || factor<=0) return null;
  let low=0,high=rows.length-1,found=-1;
  while(low<=high) {
    const mid=Math.floor((low+high)/2);
    if(rows[mid][metric]/factor<=target) { found=mid;low=mid+1; }
    else high=mid-1;
  }
  return found<0?null:rows[found].index;
}
function chooseDxProposal(row) {
  if (row.TKw === '' || row.TKw == null) return null;
  const range=dxExcelFamily(row.Type);
  if (!range) return null;
  const rows=dxWorkbookSelectionRows.filter(item=>item.row>=range[0] && item.row<=range[1]);
  const matching=state?.dx?.match || {};
  const indices=[dxExcelLookupIndex(rows,'total',row.TKw,matching.totalVariation)];
  if(matching.sensible)indices.push(dxExcelLookupIndex(rows,'sensible',row.SKw,matching.sensibleVariation));
  if(matching.airflow)indices.push(dxExcelLookupIndex(rows,'airflow',row['L/S'],matching.airflowVariation));
  if(indices.some(index=>index===null))return null;
  const selected=dxWorkbookSelectionRows.find(item=>item.index===Math.max(...indices));
  return selected?{item:dxProposalCatalog.find(item=>item.model===selected.model),model:selected.model,qty:1,index:selected.index}:null;
}

function applyDxProposal(row) {
  const proposal = chooseDxProposal(row);
  const proposalColumns = [
    "Model ( Indoor / Outdoor )", "Qty", "NOMINAL TR", "Proposed Type", "Refrigerant",
    "Indoor Temperature", "Outdoor Temperature", "TC", "SC", "AFR L/S", "SPEED",
    "Actual Power Input", "ESMA Power Input", "COP (W/W)", "ESP", "Power Supply",
    "Indoor H (mm)", "Indoor W (mm)", "Indoor D (mm)", "Outdoor H (mm)", "Outdoor W (mm)",
    "Outdoor D (mm)", "Indoor Weight (kg)", "Outdoor Weight (kg)"
  ];
  if (!proposal) {
    proposalColumns.forEach(column => { row[column] = ""; });
    return;
  }
  const { item, qty } = proposal;
  if (!item) { proposalColumns.forEach(column=>{row[column]="";});row["Model ( Indoor / Outdoor )"]=proposal.model;row.Qty=qty;return; }
  Object.assign(row, {
    "Model ( Indoor / Outdoor )": item.model,
    Qty: qty,
    "NOMINAL TR": item.nominalTR,
    "Proposed Type": item.proposedType,
    Refrigerant: item.refrigerant,
    "Indoor Temperature": item.indoorTemperature,
    "Outdoor Temperature": item.outdoorTemperature,
    TC: item.TC,
    SC: item.SC,
    "AFR L/S": item.airflow,
    SPEED: item.speed,
    "Actual Power Input": item.actualPowerInput,
    "ESMA Power Input": item.esmaPowerInput,
    "COP (W/W)": item.cop,
    ESP: item.esp,
    "Power Supply": item.powerSupply,
    "Indoor H (mm)": item.indoorH,
    "Indoor W (mm)": item.indoorW,
    "Indoor D (mm)": item.indoorD,
    "Outdoor H (mm)": item.outdoorH,
    "Outdoor W (mm)": item.outdoorW,
    "Outdoor D (mm)": item.outdoorD,
    "Indoor Weight (kg)": item.indoorWeight,
    "Outdoor Weight (kg)": item.outdoorWeight
  });
}

function normalizeDxScheduleAfterExtraction() {
  if (!isDxWorkflow() || !state?.nodes?.length) return;
  const exportNode = state.nodes.find(node => node.id === "thermal-table");
  const scheduleNode = state.nodes.find(node => node.id === "vrv-schedule");
  if (!exportNode || !scheduleNode) return;
  const exportHeight = workflowLayoutNodeHeight(exportNode, tableAutoHeight("thermal", state.tables.thermal?.rows?.length || 0));
  const target = dxScheduleTargetPosition({ thermalHeight: exportHeight });
  if (!scheduleNode.userMoved && scheduleNode.autoFollowExport !== false) {
    scheduleNode.y = target.y;
    scheduleNode.x = target.x;
  }
}

function normalizeDxThermalRows(rows = []) {
  return rows
    .map(row => {
      const next = {
        "Unit Ref": firstRowValue(row, [
          "Unit Ref", "Ref", "Units Reference / No.", "Units Reference / No", "Units Reference No.",
          "Units Reference", "Unit Reference", "Unit Reference No.", "Indoor", "Name", "FCU", "Unit"
        ]),
        Type: firstRowValue(row, ["Type", "System Type", "AC Type", "Mode"]),
        Location: firstRowValue(row, ["Location", "Room", "Area", "Zone"]),
        TKw: firstRowValue(row, [
          "TKw", "T kW", "Total kW", "Total KW", "Total", "Calculated AC Load - Total kW",
          "Calculated AC Load Total kW", "Tot Cool Cap", "Total Cooling kW"
        ]),
        SKw: firstRowValue(row, [
          "SKw", "S kW", "Sensible kW", "Sensible KW", "Sensible", "Calculated AC Load - Sensible kW",
          "Calculated AC Load Sensible kW", "Sens Cool Cap", "Sensible Cooling kW"
        ]),
        "L/S": firstRowValue(row, [
          "L/S", "L/s", "Flow Rate", "Flow Rate L/s", "Calculated AC Load - Flow Rate L/s",
          "Calculated AC Load Flow Rate L/s", "Air Flow Rate", "Airflow", "Air Flow"
        ])
      };
      const reviewCells = {};
      Object.entries(row.__reviewCells || {}).forEach(([column, review]) => {
        const target = dxColumnForSource(column);
        if (target) reviewCells[target] = review;
      });
      if (Object.keys(reviewCells).length) next.__reviewCells = reviewCells;
      if (row.__source) next.__source = structuredClone(row.__source);
      if (row.__selectionWarning) next.__selectionWarning = row.__selectionWarning;
      return next;
    })
    .filter(row => {
      const hasIdentity = String(row["Unit Ref"] || row.Location || "").trim();
      return !!hasIdentity || (!!row.__source && /DUCT|WALL|SPLIT|DECORATIVE|PACKAGE|FCU|AHU/i.test(String(row.Type || '')));
    });
}

function hasDxValue(value) {
  return value !== undefined && value !== null && String(value).trim() !== "";
}

function dxColumnForSource(column) {
  const key = columnKey(column);
  if (["UNITREF", "REF", "UNITSREFERENCENO", "UNITREFERENCENO", "INDOOR", "NAME", "FCU", "UNIT"].includes(key)) return "Unit Ref";
  if (["TYPE", "SYSTEMTYPE", "ACTYPE", "MODE"].includes(key)) return "Type";
  if (["LOCATION", "ROOM", "AREA", "ZONE"].includes(key)) return "Location";
  if (["TKW", "TOTALKW", "TOTAL", "CALCULATEDACLOADTOTALKW", "TOTCOOLCAP", "TOTALCOOLINGKW"].includes(key)) return "TKw";
  if (["SKW", "SENSIBLEKW", "SENSIBLE", "CALCULATEDACLOADSENSIBLEKW", "SENSCOOLCAP", "SENSIBLECOOLINGKW"].includes(key)) return "SKw";
  if (["LS", "FLOWRATE", "FLOWRATELS", "CALCULATEDACLOADFLOWRATELS", "AIRFLOWRATE", "AIRFLOW", "AIRFLOWRATE"].includes(key)) return "L/S";
  return "";
}

function buildVrvSchedule(sourceRows) {
  if (state.vrv) state.vrv.scheduleCleared = false;
  const thermalLookup = createThermalScheduleLookup();
  const indoorMap = new Map(state.lookup.indoorData.map(item => [norm(item.fcu), item]));
  const outdoorMap = new Map(state.lookup.outdoorData.map(item => [norm(item.model), item]));
  const rows = sourceRows || state.extracted?.vrv?.vrvRows || [];
  const output = [];
  let previousSystem = "";
  let systemRows = [];
  const groupedRows = groupVrvRowsForSchedule(rows);
  groupedRows.forEach(item => {
    if (previousSystem && item.system !== previousSystem) {
      output.push(vrvSystemTotalRow(systemRows));
      output.push(emptyVrvSeparatorRow());
      systemRows = [];
    }
    const thermal = thermalLookup(item.name);
    const indoor = indoorMap.get(norm(item.fcu)) || {};
    const outdoor = outdoorDataForSchedule(item, outdoorMap);
    const row = vrvRow(item, thermal, indoor, outdoor);
    output.push(row);
    systemRows.push(row);
    previousSystem = item.system;
  });
  if (systemRows.length) {
    output.push(vrvSystemTotalRow(systemRows));
    output.push(emptyVrvSeparatorRow());
  }
  state.tables.vrvSchedule.rows = output;
}

function createThermalScheduleLookup() {
  const rows = state.tables.thermal?.rows || [];
  const queues = new Map();
  rows.forEach(row => {
    const reference = firstRowValue(row, [
      "Units Reference / No.",
      "Units Reference / No",
      "Unit Reference / No.",
      "Unit Reference / No",
      "Units Reference No.",
      "Units Reference No",
      "Unit Reference No.",
      "Unit Reference No",
      "Units Reference",
      "Unit Reference",
      "Unit Ref",
      "Reference",
      "Name",
      "Indoor",
      "FCU Name",
      "FCU",
      "Indoor Unit",
      "Unit"
    ]);
    const key = norm(reference);
    if (!key) return;
    const value = {
      Location: firstRowValue(row, ["Location", "Room", "Area", "Zone"]),
      "Rq TC": firstRowValue(row, [
      "Rq TC",
      "Req TC",
      "Calculated AC Load - Total kW",
      "Calculated AC Load Total kW",
      "Calculated AC Load - Total KW",
      "Calculated AC Load Total KW",
      "Total kW",
      "Total KW",
      "Total Cooling kW",
        "Total Cooling KW",
        "Tot Cool Cap",
        "Total Cool Cap",
        "Total Capacity",
        "Total Load",
        "Cooling Load"
      ]),
      "Rq SC": firstRowValue(row, [
      "Rq SC",
      "Req SC",
      "Calculated AC Load - Sensible kW",
      "Calculated AC Load Sensible kW",
      "Calculated AC Load - Sensible KW",
      "Calculated AC Load Sensible KW",
      "Sensible kW",
      "Sensible KW",
      "Sens Cool Cap",
        "Sensible Cool Cap",
        "Sensible Capacity",
        "Sensible Load"
      ]),
      "Air Flow Rate": firstRowValue(row, [
      "Air Flow Rate",
      "Calculated AC Load - Flow Rate L/s",
      "Calculated AC Load Flow Rate L/s",
      "Calculated AC Load - Flow Rate Lps",
      "Calculated AC Load Flow Rate Lps",
      "Calculated AC Load - Air Flow Rate",
      "Calculated AC Load Air Flow Rate",
      "Airflow Rate",
      "Air Flow",
      "Airflow",
        "Air Flowrate",
        "Airflow CFM",
        "CFM",
        "L/S"
      ])
    };
    if (!queues.has(key)) queues.set(key, []);
    queues.get(key).push(value);
  });
  const usage = new Map();
  return name => {
    const key = norm(name);
    const matches = queues.get(key) || [];
    if (!matches.length) return {};
    const index = usage.get(key) || 0;
    usage.set(key, index + 1);
    return matches[Math.min(index, matches.length - 1)];
  };
}

function firstRowValue(row, candidates) {
  if (!row) return "";
  const lookup = new Map(Object.keys(row)
    .filter(key => !String(key).startsWith("__"))
    .map(key => [columnKey(key), row[key]]));
  for (const candidate of candidates) {
    const value = lookup.get(columnKey(candidate));
    if (value !== undefined && value !== null && String(value).trim() !== "") return value;
  }
  return "";
}

function columnKey(value) {
  return String(value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function groupVrvRowsForSchedule(rows) {
  const groups = new Map();
  const outdoorGroups = vrvExtractedOutdoorGroups();
  const usedOutdoorGroups = new Set();
  rows.forEach(row => {
    const system = row.system || "";
    if (!groups.has(system)) groups.set(system, []);
    groups.get(system).push({ ...row, outdoorName: "", outdoorModel: "", outdoorComponents: [] });
    const refs = groups.get(system).outdoorRefs || [];
    const explicitRefs = Array.isArray(row.outdoorRefs) ? row.outdoorRefs : [];
    if (explicitRefs.length) {
      refs.push(...explicitRefs.map(ref => ({
        outdoorName: ref.outdoorName || "",
        outdoorModel: ref.outdoorModel || "",
        outdoorPs: ref.ps || ref.outdoorPs || "",
        outdoorComponents: Array.isArray(ref.outdoorComponents) ? ref.outdoorComponents : []
      })));
    } else if (row.outdoorModel) {
      refs.push({
        outdoorName: row.outdoorName || "",
        outdoorModel: row.outdoorModel,
        outdoorComponents: row.outdoorComponents || []
      });
    }
    groups.get(system).outdoorRefs = refs;
  });
  const output = [];
  const namedSystems = new Set([...groups.keys()].map(norm));
  groups.forEach((items, system) => {
    let refs = normalizeOutdoorAssignments(system, items.outdoorRefs || []);
    if (!refs.length) {
      let groupIndex = outdoorGroups.findIndex((group,index) => !usedOutdoorGroups.has(index) && norm(group[0]?.outdoorName) === norm(system));
      if (groupIndex < 0) groupIndex = outdoorGroups.findIndex((group,index) => !usedOutdoorGroups.has(index) && !namedSystems.has(norm(group[0]?.outdoorName)));
      if (groupIndex < 0) groupIndex = outdoorGroups.findIndex((_,index) => !usedOutdoorGroups.has(index));
      if (groupIndex >= 0) {
        usedOutdoorGroups.add(groupIndex);
        refs = normalizeOutdoorAssignments(system,outdoorGroups[groupIndex],true);
      }
    }
    const startIndex = items.length <= 5 ? 0 : 2;
    while (items.length < startIndex + refs.length) {
      items.push({ system, name: "", fcu: "", outdoorName: "", outdoorModel: "", outdoorComponents: [] });
    }
    refs.forEach((ref, index) => {
      const target = items[startIndex + index];
      if (!target) return;
      target.outdoorName = ref.outdoorName;
      target.outdoorModel = ref.outdoorModel;
      target.outdoorPs = ref.outdoorPs || '';
      target.outdoorComponents = ref.outdoorComponents || [];
    });
    output.push(...items.map(item => {
      const copy = { ...item };
      delete copy.outdoorRefs;
      return copy;
    }));
  });
  return output;
}

function vrvExtractedOutdoorGroups() {
  const groups = [];
  for (const row of state.extracted?.vrv?.outdoorDetailsRows || []) {
    const outdoorName = String(row.Name || '').trim();
    const outdoorModel = String(row.Model || '').trim().replace(/^[-\s]+/,'');
    if (!outdoorName || !outdoorModel) continue;
    if (/^VRV/i.test(outdoorName)) groups.push([]);
    if (!groups.length) continue;
    groups[groups.length-1].push({outdoorName,outdoorModel,outdoorPs:String(row.PS || '').trim(),outdoorComponents:[]});
  }
  return groups.filter(group => group.length);
}

function normalizeOutdoorAssignments(system, refs, preserveParentName = false) {
  const cleaned = refs
    .map(ref => ({
      outdoorName: String(ref.outdoorName || "").trim(),
      outdoorModel: String(ref.outdoorModel || "").trim(),
      outdoorPs: String(ref.outdoorPs || '').trim(),
      outdoorComponents: Array.isArray(ref.outdoorComponents) ? ref.outdoorComponents : []
    }))
    .filter(ref => ref.outdoorModel);
  const deduped = [];
  const seen = new Set();
  cleaned.forEach(ref => {
    const key = `${norm(ref.outdoorName)}|${norm(ref.outdoorModel)}`;
    if (seen.has(key)) return;
    seen.add(key);
    deduped.push(ref);
  });
  if (!deduped.length) return [];
  const parentIndex = deduped.findIndex(ref => norm(ref.outdoorName) === norm(system) || /^VRV/i.test(ref.outdoorName));
  const parent = parentIndex >= 0 ? deduped[parentIndex] : deduped[0];
  const componentRefs = deduped.filter((_, index) => index !== (parentIndex >= 0 ? parentIndex : 0));
  const componentModels = ((parent.outdoorComponents || []).length
    ? parent.outdoorComponents
    : componentRefs.map(ref => ref.outdoorModel))
    .filter(Boolean).map(model => String(model).trim()).filter(Boolean);
  const assignments = [{
    outdoorName: preserveParentName ? parent.outdoorName : system,
    outdoorModel: parent.outdoorModel,
    outdoorPs: parent.outdoorPs,
    outdoorComponents: componentModels
  }];
  componentRefs.forEach((ref, index) => {
    assignments.push({
      outdoorName: ref.outdoorName && !/^VRV/i.test(ref.outdoorName) ? ref.outdoorName : String.fromCharCode(65 + index),
      outdoorModel: ref.outdoorModel,
      outdoorPs: ref.outdoorPs,
      outdoorComponents: []
    });
  });
  return assignments;
}

function emptyVrvSeparatorRow() {
  return {
    ...Object.fromEntries(state.tables.vrvSchedule.columns.map(column => [column, ""])),
    __rowType: "separator"
  };
}

const VRV_SYSTEM_TOTAL_COLUMNS = [
  "Rq TC",
  "Rq SC",
  "Air Flow Rate",
  "Max TC",
  "Max SC",
  "Proposed Air Flow Rate",
  "PIC",
  "PI ESMA"
];

function vrvSystemTotalRow(rows) {
  const totalRow = Object.fromEntries(state.tables.vrvSchedule.columns.map(column => [column, ""]));
  VRV_SYSTEM_TOTAL_COLUMNS.forEach(column => {
    totalRow[column] = vrvScheduleTotalValue(rows,column);
  });
  totalRow.__rowType = "total";
  return totalRow;
}

function vrvScheduleTotalValue(rows,column) {
  const values = rows.map(row => String(row[column] ?? '').replace(/,/g,'').trim()).filter(value => value !== '' && Number.isFinite(Number(value)));
  if (!values.length) return '';
  if (column === 'PIC') {
    const decimals = Math.min(8,Math.max(0,...values.map(value => (value.split('.')[1] || '').length)));
    const scale = 10 ** decimals;
    const total = values.reduce((sum,value) => sum + Math.round(Number(value)*scale),0)/scale;
    return total ? total.toLocaleString('en-US',{maximumFractionDigits:decimals}) : '';
  }
  const total = values.reduce((sum,value) => sum + Number(value),0);
  return total ? fmt(column === 'Proposed Air Flow Rate' ? Math.round(total) : round2(total)) : '';
}

function fillVrvScheduleLookups() {
  const indoorMap = new Map(state.lookup.indoorData.map(item => [norm(item.fcu), item]));
  const outdoorMap = new Map(state.lookup.outdoorData.map(item => [norm(item.model), item]));
  state.tables.vrvSchedule.rows = state.tables.vrvSchedule.rows.map(row => {
    if (row.__rowType) return row;
    const indoor = indoorMap.get(norm(row.FCU)) || {};
    const outdoor = outdoorDataForSchedule({
      outdoorModel: row["Outdoor Model"],
      outdoorComponents: row.outdoorComponents || []
    }, outdoorMap);
    const report = (state.extracted?.vrv?.vrvRows || []).find(item => norm(item.system) === norm(row.System) && norm(item.name) === norm(row.Name) && norm(item.fcu) === norm(row.FCU));
    return { ...row, ...indoorFields(indoor), ...vrvReportIndoorFields(report,indoor), ...outdoorFields(outdoor), CC: vrvOutdoorCcForSchedule(row['Outdoor Name'],row['Outdoor Model'],outdoor), 'Outdoor PS': outdoor.ps || row['Outdoor PS'] || '' };
  });
}

function rebuildVrvScheduleTotals() {
  const output = [];
  let previousSystem = "";
  let systemRows = [];
  state.tables.vrvSchedule.rows
    .filter(row => !row.__rowType)
    .forEach(row => {
      const system = row.System || "";
      if (previousSystem && system !== previousSystem) {
        output.push(vrvSystemTotalRow(systemRows));
        output.push(emptyVrvSeparatorRow());
        systemRows = [];
      }
      output.push(row);
      systemRows.push(row);
      previousSystem = system;
    });
  if (systemRows.length) {
    output.push(vrvSystemTotalRow(systemRows));
    output.push(emptyVrvSeparatorRow());
  }
  state.tables.vrvSchedule.rows = output;
}

function vrvRow(item, thermal, indoor, outdoor) {
  return {
    System: item.system,
    Name: item.name,
    Location: thermal.Location || "",
    "Rq TC": thermal["Rq TC"] || "",
    "Rq SC": thermal["Rq SC"] || "",
    "Air Flow Rate": thermal["Air Flow Rate"] || "",
    FCU: item.fcu,
    ...indoorFields(indoor),
    ...vrvReportIndoorFields(item,indoor),
    "Outdoor Name": item.outdoorName,
    "Outdoor Model": item.outdoorModel,
    ...outdoorFields(outdoor),
    CC: vrvOutdoorCcForSchedule(item.outdoorName,item.outdoorModel,outdoor),
    'Outdoor PS': outdoor.ps || item.outdoorPs || ''
  };
}

function vrvReportIndoorFields(item, indoor) {
  return {
    'Ambient - On Coil Temperature': item?.tmpC || indoor.ambient || '',
    'Max TC': item?.maxTC || indoor.maxTC || '',
    'Max SC': item?.maxSC || indoor.maxSC || '',
    'Proposed Air Flow Rate': item?.airFlowRate || indoor.airflow || ''
  };
}

function indoorFields(indoor) {
  return {
    "Nominal Index": indoor.nominalIndex || "",
    "Country of Origin": indoor.origin || "",
    Type: indoor.type || "",
    "Ambient - On Coil Temperature": indoor.ambient || "",
    "Max TC": indoor.maxTC || "",
    "Max SC": indoor.maxSC || "",
    "Proposed Air Flow Rate": indoor.airflow || "",
    PIC: indoor.pic || "",
    Sound: indoor.sound || "",
    PS: indoor.ps || "",
    MCA: indoor.mca || "",
    WxHxD: indoor.wxhxd || "",
    Weight: indoor.weight || ""
  };
}

function outdoorFields(outdoor) {
  return {
    "Outdoor Nominal Index": outdoor.nominalIndex || "",
    "Ambient Temp": outdoor.ambient || "",
    CC: outdoor.cc || "",
    "PI ESMA": outdoor.piEsma || "",
    "Outdoor PS": outdoor.ps || "",
    "Outdoor MCA": outdoor.mca || "",
    MOP: outdoor.mop || "",
    RLA: outdoor.rla || "",
    "Outdoor WxHxD": outdoor.wxhxd || "",
    "Outdoor Weight": outdoor.weight || ""
  };
}

function vrvOutdoorCcForSchedule(name,model,outdoor) {
  if (!String(name || '').trim() || /^[A-Z]$/i.test(String(name).trim())) return '';
  const detail = (state.extracted?.vrv?.outdoorDetailsRows || []).find(row =>
    norm(row.Name) === norm(name) && norm(row.Model) === norm(model));
  return detail?.['CC Kw'] || outdoor.cc || '';
}

function outdoorDataForSchedule(item, outdoorMap) {
  const model = item?.outdoorModel || item?.["Outdoor Model"] || "";
  const direct = outdoorMap.get(norm(model));
  if (direct) return direct;
  const componentData = (item?.outdoorComponents || [])
    .map(component => outdoorMap.get(norm(component)))
    .filter(Boolean);
  if (!componentData.length) return {};
  return {
    nominalIndex: round2(componentData.reduce((sum, part) => sum + num(part.nominalIndex), 0)),
    ambient: componentData[0].ambient || "",
    cc: round2(componentData.reduce((sum, part) => sum + num(part.cc), 0)),
    piEsma: "",
    ps: "",
    mca: "",
    mop: "",
    rla: "",
    wxhxd: "",
    weight: ""
  };
}

function regenerate(type) {
  if (type === "thermalTable") state.tables.thermal.rows = [];
  if (type === "costingTable") {
    const rows = state.extracted?.vrv?.materialRows || [];
    buildCosting(rows.map(row => [row.model, row.qty]));
  }
  if (type === "boqTable") buildBoqFromCosting();
  if (type === "vrvSchedule") buildWorkflowScheduleFromThermal();
  autoLayoutWorkflow();
  render();
  saveProject();
}

function deleteNodeData(node) {
  if (!confirm("Delete this item? Generated tables can be regenerated later from the workflow source.")) return;
  if (tableKeys[node.type]) {
    const key = tableKeys[node.type];
    state.tables[key].rows = [];
    if (key === "costing") state.tables.boq.rows = [];
  } else if (node.type === "file") {
    state.nodes = state.nodes.filter(item => item.id !== node.id);
  }
  render();
  saveProject();
}

function deleteUploadedFile(node) {
  if (!confirm("Delete the uploaded file from this node?")) return;
  const uploadId = node.data.uploadId;
  state.uploads = state.uploads.filter(upload => upload.id !== uploadId);
  delete node.data.uploadId;
  render();
  saveProject();
}

async function downloadTable(key) {
  const table = state.tables[key];
  const summaryRows = [];
  if (key === "costing") {
    recalcCosting();
    recalcBoq();
    const s = state.tables.costing.summary || {};
    summaryRows.push(
      ["Total Amount", money(s.totalAmount)]
    );
  }
  if (key === "vrvSchedule" && !isDxWorkflow()) {
    const blob = await api("/api/export/vrv-schedule", {
      method: "POST",
      body: JSON.stringify({
        filename: tableDownloadFilenames[key],
        projectName: state.details?.project || state.details?.projectName || "",
        customerName: state.details?.customer || state.details?.customerName || "",
        columns: table.columns,
        rows: table.rows
      })
    });
    downloadBlob(blob, tableDownloadFilenames[key]);
    return;
  }
  if (key === "vrvSchedule" && isDxWorkflow()) {
    const blob = await api("/api/export/dx-schedule", {
      method: "POST",
      body: JSON.stringify({
        filename: workflowTableDownloadFilename(key),
        projectName: state.details?.project || state.details?.projectName || "",
        customerName: state.details?.customer || state.details?.customerName || "",
        consultant: state.details?.consultant || "", contractor: state.details?.contractor || "",
        match: state.dx?.match,
        rows: table.rows
      })
    });
    downloadBlob(blob, workflowTableDownloadFilename(key));
    return;
  }
  if (key === "boq") {
    const s = table.summary;
    summaryRows.push(["Total", money(s.total)], ["VAT 5%", money(s.vat)], ["Net Amount", money(s.netAmount)]);
  }
  const blob = buildTableWorkbookBlob({
    title: key === "vrvSchedule" ? workflowScheduleTitle() : key,
    columns: table.columns,
    rows: table.rows,
    wrapText: isDxWorkflow() && key === "thermal",
    summaryRows: summaryRows.map(([label, value]) => ({ label, value }))
  });
  downloadBlob(blob, workflowTableDownloadFilename(key));
}

async function downloadQuotation() {
  const blob = await api("/api/export/quotation", {
    method: "POST",
    body: JSON.stringify({
      filename: "quotation.docx",
      details: state.details,
      quotationNo: "",
      boq: state.tables.boq
    })
  });
  downloadBlob(blob, "quotation.docx");
}

async function openQuotationPrint() {
  const blob = await api("/api/export/quotation", {
    method: "POST",
    body: JSON.stringify({ details: state.details, quotationNo: "", boq: state.tables.boq })
  });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, "_blank");
  if (win) setTimeout(() => win.print(), 800);
}

function addFileNode() {
  const count = state.nodes.filter(node => node.type === "file").length + 1;
  state.nodes.push({ id: `file-${Date.now()}`, type: "file", title: `File ${count}`, x: 360 + count * 30, y: 720 + count * 30, locked: false, data: {} });
  render();
  saveProject();
}

function previewUpload(node) {
  const upload = findUpload(node.data.uploadId);
  if (!upload) return toast("No file uploaded yet");
  window.open(`/api/projects/${state.id}/uploads/${upload.id}`, "_blank");
}

async function downloadUploadedFile(node) {
  const upload = findUpload(node.data.uploadId);
  if (!upload) return toast("No file uploaded yet");
  const blob = await api(`/api/projects/${state.id}/uploads/${upload.id}`);
  downloadBlob(blob, upload.originalName || "uploaded-file");
}

function copyShareLink() {
  navigator.clipboard.writeText(location.href);
  toast("Share link copied");
}

function findUpload(uploadId) {
  return state.uploads.find(upload => upload.id === uploadId);
}

function rowFrom(columns, values) {
  return Object.fromEntries(columns.map((column, index) => [column, values[index] ?? ""]));
}

function div(className) {
  const el = document.createElement("div");
  if (className) el.className = className;
  return el;
}

function norm(value) {
  return String(value || "").toUpperCase().replace(/[\s_\-]/g, "");
}

function num(value) {
  if (value === "" || value == null) return 0;
  return Number(String(value).replace(/,/g, "")) || 0;
}

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function fmt(value) {
  return Number(value || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function money(value) {
  return Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

function escapeRegExp(value) {
  return String(value ?? "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function prettyBytes(bytes) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / Math.pow(1024, i)).toFixed(i ? 1 : 0)} ${units[i]}`;
}

function fileExt(name) {
  const ext = String(name || "").split(".").pop().slice(0, 4).toUpperCase();
  return ext || "FILE";
}

function safeFile(name) {
  return String(name).replace(/[^\w.-]+/g, "_");
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildAreaCalculationWorkbookBlob(calc = {}) {
  if (calc.splitLargeW1) return buildSplitAreaCalculationWorkbookBlob(calc);
  const columns = [
    "Item", "Section", "Type", "Connection", "W1 (mm)", "H1 (mm)", "W2 (mm)", "H2 (mm)",
    "Qty", "Length / Angle", "Offset (mm)", "Calc. Length (mm)", "Area (m²)", "Area (ft²)"
  ];
  const rows = calc.rows || [];
  const sheetRows = [
    workbookRowXml(1, columns.map((column, index) => ({ column: index + 1, value: column, style: 1 })))
  ];
  rows.forEach((row, index) => {
    const rowNumber = index + 2;
    const areaM2 = Number(row.areaM2 || 0);
    const areaFt2 = Number(row.areaFt2 || 0);
    sheetRows.push(workbookRowXml(rowNumber, [
      { column: 1, value: workbookNumberOrText(row.item), style: 5 },
      { column: 2, value: row.section || "no explicit section" },
      { column: 3, value: row.type || "" },
      { column: 4, value: row.connection || "" },
      { column: 5, value: Number(row.w1 || 0), style: 5 },
      { column: 6, value: Number(row.h1 || 0), style: 5 },
      { column: 7, value: Number(row.w2 || 0), style: 5 },
      { column: 8, value: Number(row.h2 || 0), style: 5 },
      { column: 9, value: Number(row.qty || 0), style: 5 },
      { column: 10, value: row.drawingLengthAngle || "" },
      { column: 11, value: Number(row.offset || 0), style: 5 },
      { column: 12, value: Number(row.calculatedLength || 0), style: 5 },
      { column: 13, formula: `((E${rowNumber}+20)+(F${rowNumber}+20)+(G${rowNumber}+20)+(H${rowNumber}+20))*L${rowNumber}*I${rowNumber}/1000000`, value: areaM2, style: 3 },
      { column: 14, formula: `M${rowNumber}*10.764`, value: areaFt2, style: 2 }
    ]));
  });

  const dataStart = 2;
  const dataEnd = Math.max(dataStart, rows.length + 1);
  const totalRow = rows.length + 2;
  const rateRow = totalRow + 2;
  const amountRow = rateRow + 1;
  const vatRow = rateRow + 2;
  const netRow = rateRow + 3;
  const totalQty = rows.reduce((sum, row) => sum + Number(row.qty || 0), 0);
  const totalM2 = rows.reduce((sum, row) => sum + Number(row.areaM2 || 0), 0);
  const totalFt2 = rows.reduce((sum, row) => sum + Number(row.areaFt2 || 0), 0);
  const rate = areaWorkbookRate(calc.sqftAedRate, 3.3);
  const amount = totalFt2 * rate;
  const vat = amount * 0.05;
  sheetRows.push(workbookRowXml(totalRow, [
    { column: 9, formula: `SUM(I${dataStart}:I${dataEnd})`, value: totalQty, style: 4 },
    { column: 13, formula: `SUM(M${dataStart}:M${dataEnd})`, value: totalM2, style: 4 },
    { column: 14, formula: `SUM(N${dataStart}:N${dataEnd})`, value: totalFt2, style: 4 }
  ]));
  sheetRows.push(workbookRowXml(rateRow, [
    { column: 12, value: "GI 0.56mm Duct with S & C sqft /AED", style: 6 },
    { column: 14, value: rate, style: 4 }
  ]));
  sheetRows.push(workbookRowXml(amountRow, [
    { column: 12, value: "Total Amount in AED", style: 6 },
    { column: 14, formula: `N${totalRow}*N${rateRow}`, value: amount, style: 2 }
  ]));
  sheetRows.push(workbookRowXml(vatRow, [
    { column: 12, value: "VAT", style: 6 },
    { column: 14, formula: `N${amountRow}*0.05`, value: vat, style: 2 }
  ]));
  sheetRows.push(workbookRowXml(netRow, [
    { column: 12, value: " Net Amount in AED", style: 7 },
    { column: 14, formula: `N${amountRow}+N${vatRow}`, value: amount + vat, style: 8 }
  ]));

  const columnWidths = [10, 22, 10, 13, 11, 10, 11, 10, 10, 17, 13, 20, 11, 12];
  const colsXml = columnWidths.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join("");
  const mergeXml = `<mergeCells count="4"><mergeCell ref="L${rateRow}:M${rateRow}"/><mergeCell ref="L${amountRow}:M${amountRow}"/><mergeCell ref="L${vatRow}:M${vatRow}"/><mergeCell ref="L${netRow}:M${netRow}"/></mergeCells>`;
  const sheetName = workbookSheetName(calc.title || "Area Calculation");
  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><dimension ref="A1:N${netRow}"/><sheetViews><sheetView showGridLines="1" workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${colsXml}</cols><sheetData>${sheetRows.join("")}</sheetData>${mergeXml}<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/></worksheet>`;
  const files = {
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${workbookEscapeXml(sheetName)}" sheetId="1" r:id="rId1"/></sheets><calcPr calcMode="auto"/></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": areaCalculationWorkbookStylesXml(),
    "xl/worksheets/sheet1.xml": sheetXml
  };
  return new Blob([workbookZip(files)], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  });
}

function buildSplitAreaCalculationWorkbookBlob(calc = {}) {
  const rows = calc.rows || [];
  const regularRows = rows.filter(row => Number(row.w1 || 0) <= 700);
  const largeRows = rows.filter(row => Number(row.w1 || 0) > 700);
  const sheetRows = [];
  const merges = [];
  let nextRow = areaWorkbookAppendSection(sheetRows, merges, regularRows, 1, areaWorkbookRate(calc.sqftAedRate, 3.3));
  nextRow = areaWorkbookAppendSection(sheetRows, merges, largeRows, nextRow + 5, areaWorkbookRate(calc.splitSqftAedRate, 5.5));
  const columnWidths = [10, 22, 10, 13, 11, 10, 11, 10, 10, 17, 13, 20, 11, 12];
  const colsXml = columnWidths.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join("");
  const mergeXml = merges.length ? `<mergeCells count="${merges.length}">${merges.map(ref => `<mergeCell ref="${ref}"/>`).join("")}</mergeCells>` : "";
  const sheetName = workbookSheetName(calc.title || "Area Calculation");
  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><dimension ref="A1:N${Math.max(1, nextRow - 1)}"/><sheetViews><sheetView showGridLines="1" workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${colsXml}</cols><sheetData>${sheetRows.join("")}</sheetData>${mergeXml}<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/></worksheet>`;
  const files = {
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${workbookEscapeXml(sheetName)}" sheetId="1" r:id="rId1"/></sheets><calcPr calcMode="auto"/></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": areaCalculationWorkbookStylesXml(),
    "xl/worksheets/sheet1.xml": sheetXml
  };
  return new Blob([workbookZip(files)], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  });
}

function areaWorkbookAppendSection(sheetRows, merges, rows, startRow, rate) {
  const columns = [
    "Item", "Section", "Type", "Connection", "W1 (mm)", "H1 (mm)", "W2 (mm)", "H2 (mm)",
    "Qty", "Length / Angle", "Offset (mm)", "Calc. Length (mm)", "Area (m²)", "Area (ft²)"
  ];
  sheetRows.push(workbookRowXml(startRow, columns.map((column, index) => ({ column: index + 1, value: column, style: 1 }))));
  rows.forEach((row, index) => {
    const rowNumber = startRow + index + 1;
    sheetRows.push(workbookRowXml(rowNumber, [
      { column: 1, value: workbookNumberOrText(row.item), style: 5 },
      { column: 2, value: row.section || "no explicit section" },
      { column: 3, value: row.type || "" },
      { column: 4, value: row.connection || "" },
      { column: 5, value: Number(row.w1 || 0), style: 5 },
      { column: 6, value: Number(row.h1 || 0), style: 5 },
      { column: 7, value: Number(row.w2 || 0), style: 5 },
      { column: 8, value: Number(row.h2 || 0), style: 5 },
      { column: 9, value: Number(row.qty || 0), style: 5 },
      { column: 10, value: row.drawingLengthAngle || "" },
      { column: 11, value: Number(row.offset || 0), style: 5 },
      { column: 12, value: Number(row.calculatedLength || 0), style: 5 },
      { column: 13, formula: `((E${rowNumber}+20)+(F${rowNumber}+20)+(G${rowNumber}+20)+(H${rowNumber}+20))*L${rowNumber}*I${rowNumber}/1000000`, value: Number(row.areaM2 || 0), style: 3 },
      { column: 14, formula: `M${rowNumber}*10.764`, value: Number(row.areaFt2 || 0), style: 2 }
    ]));
  });
  const dataStart = startRow + 1;
  const dataEnd = Math.max(dataStart, startRow + rows.length);
  const totalRow = startRow + rows.length + 1;
  const rateRow = totalRow + 2;
  const amountRow = rateRow + 1;
  const vatRow = rateRow + 2;
  const netRow = rateRow + 3;
  const totalQty = rows.reduce((sum, row) => sum + Number(row.qty || 0), 0);
  const totalM2 = rows.reduce((sum, row) => sum + Number(row.areaM2 || 0), 0);
  const totalFt2 = rows.reduce((sum, row) => sum + Number(row.areaFt2 || 0), 0);
  sheetRows.push(workbookRowXml(totalRow, [
    { column: 9, formula: `SUM(I${dataStart}:I${dataEnd})`, value: totalQty, style: 4 },
    { column: 13, formula: `SUM(M${dataStart}:M${dataEnd})`, value: totalM2, style: 4 },
    { column: 14, formula: `SUM(N${dataStart}:N${dataEnd})`, value: totalFt2, style: 4 }
  ]));
  sheetRows.push(workbookRowXml(rateRow, [
    { column: 12, value: "GI 0.56mm Duct with S & C sqft /AED", style: 6 },
    { column: 14, value: rate, style: 4 }
  ]));
  sheetRows.push(workbookRowXml(amountRow, [
    { column: 12, value: "Total Amount in AED", style: 6 },
    { column: 14, formula: `N${totalRow}*N${rateRow}`, value: totalFt2 * rate, style: 2 }
  ]));
  sheetRows.push(workbookRowXml(vatRow, [
    { column: 12, value: "VAT", style: 6 },
    { column: 14, formula: `N${amountRow}*0.05`, value: totalFt2 * rate * 0.05, style: 2 }
  ]));
  sheetRows.push(workbookRowXml(netRow, [
    { column: 12, value: " Net Amount in AED", style: 7 },
    { column: 14, formula: `N${amountRow}+N${vatRow}`, value: totalFt2 * rate * 1.05, style: 8 }
  ]));
  merges.push(`L${rateRow}:M${rateRow}`, `L${amountRow}:M${amountRow}`, `L${vatRow}:M${vatRow}`, `L${netRow}:M${netRow}`);
  return netRow + 1;
}

function areaWorkbookRate(value, fallback) {
  const rate = areaValue(value);
  return rate || fallback;
}

function areaCalculationWorkbookStylesXml(costing = false) {
  const costingStyles = costing ? '<xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="10" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="4" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyNumberFormat="1"/><xf numFmtId="4" fontId="2" fillId="1" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1"/>' : "";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="0.0000"/><numFmt numFmtId="165" formatCode="0.00"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="12"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFFF00"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${costing ? 13 : 9}"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyNumberFormat="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="165" fontId="2" fillId="1" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1"/>${costingStyles}</cellXfs></styleSheet>`;
}

function buildTableWorkbookBlob(payload = {}) {
  const columns = Array.isArray(payload.columns) ? payload.columns.map(workbookCleanCell).filter(Boolean) : [];
  const rows = Array.isArray(payload.rows) ? payload.rows : [];
  const summaryRows = Array.isArray(payload.summaryRows) ? payload.summaryRows : [];
  const columnCount = Math.max(columns.length, 2);
  const sheetRows = [];

  if (columns.length) {
    sheetRows.push(workbookRowXml(1, columns.map((column, index) => ({
      column: index + 1,
      value: column,
      style: 1
    }))));
  }

  rows.forEach((row, index) => {
    const rowXml = workbookRowXml(index + 2, columns.map((column, columnIndex) => {
      const value = workbookNumberOrText(row?.[column]);
      return {
        column: columnIndex + 1,
        value,
        style: typeof value === "number" ? 2 : payload.wrapText ? 3 : 0
      };
    }));
    const lines = Math.max(1,...columns.map(column=>String(row?.[column] ?? "").split(/\r?\n/).length));
    sheetRows.push(payload.wrapText ? rowXml.replace("<row ", `<row ht="${Math.max(20,lines*15)}" customHeight="1" `) : rowXml);
  });

  const summaryStart = rows.length + 2;
  summaryRows.forEach((item, index) => {
    const value = workbookNumberOrText(item?.value);
    sheetRows.push(workbookRowXml(summaryStart + index, [
      { column: columnCount - 1, value: item?.label || "", style: 1 },
      { column: columnCount, value, style: typeof value === "number" ? 2 : 1 }
    ]));
  });

  const lastRow = Math.max(1, rows.length + 1, summaryStart + summaryRows.length - 1);
  const colsXml = columns.map((column, index) => {
    const width = workbookColumnWidth(column, rows);
    return `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`;
  }).join("");
  const sheetName = workbookSheetName(payload.title || "Table");
  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><dimension ref="A1:${workbookColumnName(columnCount)}${lastRow}"/><sheetViews><sheetView showGridLines="1" workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/>${colsXml ? `<cols>${colsXml}</cols>` : ""}<sheetData>${sheetRows.join("")}</sheetData><pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/></worksheet>`;

  const files = {
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${workbookEscapeXml(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="1"><fill><patternFill patternType="none"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${payload.wrapText ? 4 : 3}"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>${payload.wrapText ? '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf>' : ""}</cellXfs></styleSheet>`,
    "xl/worksheets/sheet1.xml": sheetXml
  };

  return new Blob([workbookZip(files)], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  });
}

function workbookRowXml(rowNumber, cells) {
  return `<row r="${rowNumber}">${cells.map(cell => workbookCellXml(rowNumber, cell)).join("")}</row>`;
}

function workbookCellXml(rowNumber, cell) {
  const ref = `${workbookColumnName(cell.column)}${rowNumber}`;
  const style = cell.style ? ` s="${cell.style}"` : "";
  if (cell.formula) {
    const cached = typeof cell.value === "number" && Number.isFinite(cell.value) ? `<v>${cell.value}</v>` : "";
    return `<c r="${ref}"${style}><f>${workbookEscapeXml(cell.formula)}</f>${cached}</c>`;
  }
  if (typeof cell.value === "number" && Number.isFinite(cell.value)) {
    return `<c r="${ref}"${style}><v>${cell.value}</v></c>`;
  }
  const value = workbookCleanCell(cell.value);
  return `<c r="${ref}" t="inlineStr"${style}><is><t>${workbookEscapeXml(value)}</t></is></c>`;
}

function workbookColumnName(index) {
  let name = "";
  let value = index;
  while (value > 0) {
    const remainder = (value - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    value = Math.floor((value - 1) / 26);
  }
  return name;
}

function workbookSheetName(name) {
  return workbookCleanCell(name).replace(/[\[\]*\/\\?:]/g, " ").slice(0, 31).trim() || "Table";
}

function workbookColumnWidth(column, rows) {
  const samples = [column, ...rows.slice(0, 75).map(row => row?.[column])].map(workbookCleanCell);
  const maxLength = Math.max(8, ...samples.map(value => value.length));
  return Math.min(45, Math.max(10, Math.ceil(maxLength * 1.15)));
}

function workbookNumberOrText(value) {
  if (value === null || value === undefined || value === "") return "";
  const normalized = String(value).replace(/,/g, "").trim();
  return /^-?\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : value;
}

function workbookCleanCell(value) {
  return String(value ?? "").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "").trim();
}

function workbookEscapeXml(value) {
  return workbookCleanCell(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function workbookZip(files) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  Object.entries(files).forEach(([name, content]) => {
    const nameBytes = encoder.encode(name);
    const data = typeof content === "string" ? encoder.encode(content) : content;
    const crc = workbookCrc32(data);
    const local = new Uint8Array(30);
    const localView = new DataView(local.buffer);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0, true);
    localView.setUint16(8, 0, true);
    localView.setUint32(14, crc, true);
    localView.setUint32(18, data.length, true);
    localView.setUint32(22, data.length, true);
    localView.setUint16(26, nameBytes.length, true);
    localParts.push(local, nameBytes, data);

    const central = new Uint8Array(46);
    const centralView = new DataView(central.buffer);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint32(16, crc, true);
    centralView.setUint32(20, data.length, true);
    centralView.setUint32(24, data.length, true);
    centralView.setUint16(28, nameBytes.length, true);
    centralView.setUint32(42, offset, true);
    centralParts.push(central, nameBytes);
    offset += local.length + nameBytes.length + data.length;
  });

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, Object.keys(files).length, true);
  endView.setUint16(10, Object.keys(files).length, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, offset, true);
  return new Blob([...localParts, ...centralParts, end]);
}

function workbookCrc32(data) {
  let crc = -1;
  for (let i = 0; i < data.length; i += 1) {
    crc = (crc >>> 8) ^ WORKBOOK_CRC_TABLE[(crc ^ data[i]) & 0xff];
  }
  return (crc ^ -1) >>> 0;
}

const WORKBOOK_CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let value = i;
    for (let j = 0; j < 8; j += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    table[i] = value >>> 0;
  }
  return table;
})();

async function ensureXlsxBlob(blob) {
  const signature = await blob.slice(0, 8).arrayBuffer();
  const bytes = Array.from(new Uint8Array(signature));
  const isZipPackage = bytes[0] === 0x50 && bytes[1] === 0x4b;
  if (isZipPackage) return true;
  toast("Excel export returned an old/invalid file. Restart the server and try again.");
  return false;
}

function toast(message) {
  const el = document.createElement("div");
  el.textContent = message;
  el.style.cssText = "position:fixed;right:24px;top:24px;background:#101a33;color:#fff;padding:10px 14px;border-radius:8px;z-index:99;box-shadow:0 12px 30px rgba(0,0,0,.2)";
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1700);
}

function debounce(fn, wait) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

async function loadCosting(options = {}) {
  const force = !!options.force;
  if (!force && costingState && Date.now() - costingLoadedAt < viewDataRefreshMs) return costingState;
  if (costingLoadPromise) return costingLoadPromise;
  costingLoadPromise = api("/api/costing")
    .then(next => {
      costingState = next;
      costingLoadedAt = Date.now();
      costingActiveSheetId = costingActiveSheetId || next.activeSheetId || next.sheets?.[0]?.id || "";
      return next;
    })
    .finally(() => { costingLoadPromise = null; });
  return costingLoadPromise;
}

function costingNumber(value) {
  return Number(String(value ?? "").replace(/,/g, "").replace(/[^\d.-]/g, "")) || 0;
}

function costingMoney(value) {
  return Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function costingId() {
  return crypto.randomUUID ? crypto.randomUUID() : `cost-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function costingActiveSheet() {
  return (costingState?.sheets || []).find(sheet => sheet.id === costingActiveSheetId) || null;
}

function costingLinkedQuotation(sheet = costingActiveSheet()) {
  if (!sheet?.id) return null;
  const quotations = [...(salesData().quotations || []), ...(costingState?.quotations || [])];
  return quotations.find(quote => quote.sourceCostingSheetId === sheet.id) || null;
}

function newCostingSheet() {
  return {
    id: costingId(),
    title: "New Costing",
    customer: "",
    project: "",
    enquiryNo: "",
    defaultMargin: 10,
    salesPerson: currentUser?.name || "",
    ownerId:currentUser?.id||"",salesPersonId:currentUser?.id||"",createdById:currentUser?.id||"",createdByName:currentUser?.name||"",
    rows: [{ id: costingId(), model: "", qty: 1, listPrice: 0, multiplier: 1, costPrice: 0, finalPrice: 0, increasedFinalPrice: 0, sellingPrice: 0, priceSource: "Price List" }],
    isSaved: false
  };
}

function activeCostingOrDraft() {
  const active = costingActiveSheet();
  if (active) return active;
  const draft = newCostingSheet();
  costingState = costingState || { priceItems: [], sheets: [], customers: [], projects: [], stockModels: [] };
  costingState.sheets.unshift(draft);
  costingActiveSheetId = draft.id;
  return draft;
}

async function createCostingFromLead(leadId) {
  const lead = normalizeSalesLead(salesData().leads.find(item => item.id === leadId) || {});
  await loadCosting();
  const sheet = newCostingSheet();
  sheet.customer = lead.customer || "";
  sheet.project = lead.projectDescription || lead.project || "";
  sheet.title = sheet.project || sheet.title;
  sheet.enquiryNo = lead.enquiryNo || "";
  costingState.sheets.unshift(sheet);
  costingActiveSheetId = sheet.id;
  costingHistoryOpen = false;
  costingProjectSaved = false;
  costingMode = "sheet";
  return showSalesDesk("costing");
}

function costingPriceForModel(model = "") {
  const key = norm(model);
  return (costingState?.priceItems || []).find(item => norm(item.model) === key) || null;
}

function costingRowWithPrice(row, sheet) {
  const price = costingPriceForModel(row.model);
  if (!price) return { ...row };
  const margin = costingNumber(sheet.defaultMargin) / 100;
  const finalPrice = costingNumber(price.finalPrice);
  return {
    ...row,
    model: price.model,
    listPrice: costingNumber(price.listPrice),
    multiplier: costingNumber(price.multiplier) || 1,
    costPrice: costingNumber(price.costPrice) || costingNumber(price.listPrice) * (costingNumber(price.multiplier) || 1),
    finalPrice,
    increasedFinalPrice: finalPrice,
    sellingPrice: finalPrice / Math.max(.01, 1 - margin),
    priceSource: "Price List"
  };
}

function appendCostingRowForListedModel(sheet) {
  if (sheet.rows.some(row => !String(row.model || "").trim())) return;
  sheet.rows.push({ id: costingId(), model: "", qty: 1, listPrice: 0, multiplier: 1, costPrice: 0, finalPrice: 0, increasedFinalPrice: 0, sellingPrice: 0, priceSource: "Price List" });
}

function salesDocumentCreatorHtml(record, saved = false) {
  const name = record?.createdByName || (!saved ? currentUser?.name : '') || 'Not recorded';
  return `<div class="sales-document-creator"><span>Created By</span><strong>${escapeHtml(name)}</strong></div>`;
}

function costingSalesPersonFieldHtml(sheet) {
  const people = costingState?.salesPeople?.length ? costingState.salesPeople : salesQuotePersonUsers();
  const selected = sheet.salesPersonId || sheet.ownerId
    || people.find(person => norm(person.name) === norm(sheet.salesPerson))?.id
    || (!sheet.isSaved ? currentUser?.id : '') || '';
  return `<label>Sales Person<select data-costing-field="salesPersonId" aria-label="Sales Person">
    ${!selected ? '<option value="">Select sales person</option>' : ''}
    ${selected && !people.some(person => person.id === selected) ? `<option value="${escapeHtml(selected)}" selected>${escapeHtml(sheet.salesPerson || 'Not recorded')}</option>` : ''}
    ${people.map(person => `<option value="${escapeHtml(person.id)}" ${person.id === selected ? 'selected' : ''}>${escapeHtml(person.name)}</option>`).join('')}
  </select></label>`;
}

function costingSheetHtml() {
  if (costingMode === "prices") return costingPriceListAvailable() ? costingPriceListHtml() : costingAllSheetsHtml();
  if (costingMode === "all") return costingAllSheetsHtml();
  const sheet = activeCostingOrDraft();
  const rows = sheet.rows || [];
  const totals = costingTotals(rows);
  const customers = costingState?.customers || [];
  const projects = costingState?.projects || [];
  const revisionSuffix = costingRevisionSuffix(sheet);
  const linkedQuotationNo = costingLinkedQuotation(sheet)?.no || "";
  return `
    <div class="costing-page">
      <section class="costing-main">
        <div class="costing-details-heading"><div class="costing-heading-copy"><div class="costing-section-heading"><img src="/assets/file-text.svg" alt=""><h2>Costing Details</h2></div>${salesDocumentCreatorHtml(sheet,sheet.isSaved)}</div>${linkedQuotationNo ? `<span class="costing-quotation-tag" title="Linked quotation"><img src="/assets/file-text.svg" alt="">${escapeHtml(linkedQuotationNo)}</span>` : ""}</div>
        <div class="costing-details">
          <label>Customer<select data-costing-field="customer"><option value="">Select customer</option>${sheet.customer && !customers.some(customer => norm(customer.name) === norm(sheet.customer)) ? `<option value="${escapeHtml(sheet.customer)}" selected>${escapeHtml(sheet.customer)}</option>` : ""}${customers.map(customer => `<option value="${escapeHtml(customer.name)}" ${norm(customer.name) === norm(sheet.customer) ? "selected" : ""}>${escapeHtml(customer.name)}</option>`).join("")}</select></label>
          <label>Project<input data-costing-field="project" value="${escapeHtml(sheet.project)}" placeholder="Enter project name" /></label>
          <label>Enquiry No.<input data-costing-field="enquiryNo" value="${escapeHtml(sheet.enquiryNo)}" placeholder="CZ-ENQ-..." /></label>
          ${costingSalesPersonFieldHtml(sheet)}
          <label>Profit Margin (%)<input data-costing-field="defaultMargin" type="number" min="0" max="95" step="0.1" value="${costingNumber(sheet.defaultMargin)}" /></label>
        </div>
        <div class="costing-items-heading"><div class="costing-section-heading"><img src="/assets/maintenance-icons/clipboard-list.svg" alt=""><h2>Costing Items</h2></div><button class="sales-secondary costing-add-row" data-costing-action="add-row"><img src="/assets/maintenance-icons/plus.svg" alt="">Add Item</button></div>
        <div class="costing-table-shell">
          <div class="costing-table-wrap">
            <table class="costing-table"><colgroup><col class="costing-col-number"><col class="costing-col-model"><col class="costing-col-qty"><col class="costing-col-increased"><col class="costing-col-selling"><col class="costing-col-amount"><col class="costing-col-margin"><col class="costing-col-action"></colgroup><thead><tr><th>S.No</th><th>Model</th><th>Qty</th><th>Final Unit Price (AED)</th><th>Selling Price (AED)</th><th>Amount (AED)</th><th>Margin %</th><th aria-label="Actions"></th></tr></thead>
            <tbody>${rows.map((row, index) => costingRowHtml(row, index)).join("")}</tbody></table>
          </div>
        </div>
        <section class="costing-totals" aria-label="Financial Summary">
          <div><span>Total Final Price</span><strong>AED ${costingMoney(totals.increasedFinalPrice)}</strong></div>
          <div class="good"><span>Margin</span><strong>${totals.margin.toFixed(1)}%</strong></div>
          <div class="good"><span>Gross Profit</span><strong>AED ${costingMoney(totals.profit)}</strong></div>
          <div><span>Total Selling</span><strong>AED ${costingMoney(totals.selling)}</strong></div>
          <div><span>VAT 5%</span><strong>AED ${costingMoney(totals.vat)}</strong></div>
          <div class="grand"><span>Grand Total</span><strong>AED ${costingMoney(totals.grand)}</strong></div>
        </section>
        <div class="costing-bottom-actions"><div><button class="sales-secondary costing-save-button" data-costing-action="save-sheet"><img src="/assets/maintenance-icons/save.svg" alt="">Save Draft</button><span class="costing-save-state ${costingProjectSaved ? "is-saved" : ""}">Costing Saved${revisionSuffix ? ` <strong>${escapeHtml(revisionSuffix)}</strong>` : ""}</span></div><div><button class="sales-secondary" data-costing-action="show-all-sheets">Cancel</button><button class="sales-primary" data-costing-action="create-quotation" ${costingQuotationCreating ? "disabled aria-busy=\"true\"" : ""}><img src="/assets/file-text.svg" alt="">${costingQuotationCreating ? (linkedQuotationNo ? "Modifying..." : "Creating...") : (linkedQuotationNo ? "Modify Quotation" : "Save & Create Quotation")}</button></div></div>
      </section>
      <datalist id="costingModelList">${(costingState?.priceItems || []).map(item => `<option value="${escapeHtml(item.model)}">${escapeHtml(costingDisplayDescription(item))}</option>`).join("")}</datalist>
    </div>`;
}

function filteredCostingSheets() {
  const search = norm(costingAllSearchQuery);
  return (costingState?.sheets || []).filter(sheet => sheet.isSaved !== false
    && (!search || [sheet.project, sheet.title, sheet.customer, sheet.enquiryNo].some(value => norm(value).includes(search)))
    && (!costingAllSalesPerson || (sheet.salesPerson || "Not recorded") === costingAllSalesPerson));
}

function costingAllSheetsHtml() {
  const allSheets = (costingState?.sheets || []).filter(sheet => sheet.isSaved !== false);
  const sheets = filteredCostingSheets();
  const salesPeople = [...new Set(allSheets.map(sheet => sheet.salesPerson || "Not recorded"))].sort((a, b) => a.localeCompare(b));
  return `<section class="costing-all-page">
    <div class="costing-all-heading"><img src="/assets/maintenance-icons/clipboard-list.svg" alt=""><h2>All Costing Sheets</h2><span>${allSheets.length} Sheet${allSheets.length === 1 ? "" : "s"}</span></div>
    <div class="costing-all-toolbar"><label class="costing-all-search"><img src="/assets/maintenance-icons/search.svg" alt=""><input type="search" data-costing-all-search value="${escapeHtml(costingAllSearchQuery)}" placeholder="Search project, customer or enquiry..." aria-label="Search project, customer or enquiry"></label><details class="costing-all-filter"><summary class="sales-secondary"><img src="/assets/maintenance-icons/filter.svg" alt="">Filter${costingAllSalesPerson ? " (1)" : ""}</summary><div class="costing-all-filter-panel"><label>Sales Person<select data-costing-all-filter><option value="">All sales people</option>${salesPeople.map(person => `<option value="${escapeHtml(person)}" ${person === costingAllSalesPerson ? "selected" : ""}>${escapeHtml(person)}</option>`).join("")}</select></label><button class="sales-secondary" data-costing-action="clear-all-filter">Clear filter</button></div></details><button class="sales-secondary costing-all-export" data-costing-action="export-all-sheets"><img src="/assets/maintenance-icons/download.svg" alt="">Export Excel</button></div>
    <table class="costing-all-table">
      <colgroup><col class="costing-all-col-date"><col class="costing-all-col-project"><col class="costing-all-col-increase"><col class="costing-all-col-profit"><col class="costing-all-col-selling"><col class="costing-all-col-vat"><col class="costing-all-col-grand"><col class="costing-all-col-action"></colgroup>
      <thead><tr><th scope="col">Date</th><th scope="col">Project / Customer</th><th scope="col">Total Final Price</th><th scope="col">Profit / Margin</th><th scope="col">Total Selling</th><th scope="col">VAT 5%</th><th scope="col">Grand Total</th><th scope="col" aria-label="Actions"></th></tr></thead>
      <tbody>${sheets.map(sheet => {
      const totals = costingTotals(sheet.rows || []);
      const name = sheet.project || sheet.title || "Untitled Costing";
      const dateValue = Date.parse(sheet.createdAt || sheet.updatedAt || "");
      const date = Number.isFinite(dateValue) ? new Date(dateValue).toLocaleDateString("en-GB") : "-";
      return `<tr>
        <td data-label="Date"><div class="costing-all-date"><time>${escapeHtml(date)}</time><span>${escapeHtml(sheet.salesPerson || "Not recorded")}</span></div></td>
        <td data-label="Project / Customer"><div class="costing-all-project"><button class="costing-all-project-link" data-costing-action="open-sheet" data-costing-sheet-id="${escapeHtml(sheet.id)}">${escapeHtml(name)}</button><span>${escapeHtml(sheet.customer || "No customer selected")}</span></div></td>
        <td data-label="Total Final Price" class="costing-all-money">AED ${costingMoney(totals.increasedFinalPrice)}</td>
        <td data-label="Profit / Margin" class="costing-all-profit"><div><strong>AED ${costingMoney(totals.profit)}</strong><span>${totals.margin.toFixed(1)}% margin</span></div></td>
        <td data-label="Total Selling" class="costing-all-money">AED ${costingMoney(totals.selling)}</td>
        <td data-label="VAT 5%" class="costing-all-money">AED ${costingMoney(totals.vat)}</td>
        <td data-label="Grand Total" class="costing-all-money costing-all-grand">AED ${costingMoney(totals.grand)}</td>
        <td class="costing-all-action"><div class="row-menu costing-sheet-menu"><button class="costing-sheet-menu-button" data-row-menu title="Costing sheet actions" aria-label="Costing sheet actions"><img src="/assets/maintenance-icons/ellipsis.svg" alt=""></button><div class="row-menu-list hidden"><button data-costing-action="open-sheet" data-costing-sheet-id="${escapeHtml(sheet.id)}">Open</button><button data-costing-action="revise-sheet" data-costing-sheet-id="${escapeHtml(sheet.id)}">Revision</button><button class="danger" data-costing-action="delete-sheet" data-costing-sheet-id="${escapeHtml(sheet.id)}">Delete</button></div></div></td>
      </tr>`;
    }).join("") || `<tr><td colspan="8" class="costing-all-empty"><strong>${allSheets.length ? "No matching costing sheets" : "No costing sheets yet"}</strong><span>${allSheets.length ? "Try another search or filter." : "Create a costing sheet to begin saving project prices."}</span></td></tr>`}</tbody>
    </table>
  </section>`;
}

function costingRevisionName(name, sheets = []) {
  const base = String(name || "New Costing").trim().replace(/\s*-R\d+$/i, "") || "New Costing";
  const revisionNumbers = sheets.map(sheet => sheet.project || sheet.title || "").map(value => {
    const match = String(value).trim().match(new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*-R(\\d+)$`, "i"));
    return match ? Number(match[1]) : 0;
  });
  return `${base} -R${Math.max(0, ...revisionNumbers) + 1}`;
}

function costingRevisionSuffix(sheet = {}) {
  const match = String(sheet.project || sheet.title || "").trim().match(/-(R\d+)$/i);
  return match ? `- ${match[1].toUpperCase()}` : "";
}

function costingRowHtml(row, index) {
  const amount = costingNumber(row.qty) * costingNumber(row.sellingPrice);
  const margin = costingNumber(row.sellingPrice) ? ((costingNumber(row.sellingPrice) - costingNumber(row.increasedFinalPrice)) / costingNumber(row.sellingPrice)) * 100 : 0;
  const listedModel = Boolean(costingPriceForModel(row.model));
  const samePrice = costingNumber(row.costPrice) > 0 && Math.round(costingNumber(row.costPrice) * 100) === Math.round(costingNumber(row.increasedFinalPrice) * 100);
  return `<tr data-costing-row="${index}">
    <td>${index + 1}</td><td><input list="costingModelList" data-costing-field="model" value="${escapeHtml(row.model)}" placeholder="Type model..." /></td>
    <td><input type="number" min="1" data-costing-field="qty" value="${costingNumber(row.qty) || 1}" /></td>
    <td class="${samePrice ? "costing-final-price-cell" : ""}">${listedModel
      ? `<span class="costing-final-price-readonly">${costingMoney(row.increasedFinalPrice)}</span>`
      : `<input type="text" inputmode="decimal" data-costing-field="increasedFinalPrice" aria-label="Final Unit Price for ${escapeHtml(row.model || `row ${index + 1}`)}" value="${costingMoney(row.increasedFinalPrice)}" />`}</td>
    <td><input type="number" min="0" step="0.01" data-costing-field="sellingPrice" value="${costingNumber(row.sellingPrice).toFixed(2)}" /></td>
    <td class="costing-amount">${costingMoney(amount)}</td><td class="costing-margin">${margin.toFixed(1)}%</td>
    <td class="costing-row-action-cell"><button class="costing-row-delete-button" data-costing-action="remove-row" data-costing-row-index="${index}" title="Remove row" aria-label="Remove row ${index + 1}"><img src="/assets/maintenance-icons/trash-2.svg" alt=""></button></td></tr>`;
}

function costingTotals(rows = []) {
  const increasedFinalPrice = rows.reduce((sum, row) => sum + costingNumber(row.qty) * costingNumber(row.increasedFinalPrice), 0);
  const selling = rows.reduce((sum, row) => sum + costingNumber(row.qty) * costingNumber(row.sellingPrice), 0);
  const profit = selling - increasedFinalPrice;
  const vat = selling * .05;
  return { increasedFinalPrice, selling, profit, vat, grand: selling + vat, margin: selling ? profit / selling * 100 : 0 };
}

function costingDisplayDescription(item = {}) {
  return [item.description, item.origin].filter(Boolean).join(" - ");
}

function costingPriceListHtml() {
  const search = norm(costingSearchQuery);
  const allItems = costingState?.priceItems || [];
  const items = allItems.filter(item => !search || [item.model, item.description, item.origin, item.remarks].some(value => norm(value).includes(search)));
  const locked = costingState?.settings?.priceListLocked === true;
  const selected = items.find(item => item.id === costingPriceHistoryItemId);
  const history = selected ? `<button class="costing-price-history-backdrop" data-costing-action="close-price-history" aria-label="Close price history"></button><aside class="costing-history costing-price-history" role="dialog" aria-modal="true" aria-label="Price History">
    <button class="costing-history-close" data-costing-action="close-price-history" title="Close price history" aria-label="Close price history">×</button>
    <h3>Price History</h3><p>Price changes recorded for this model.</p>
    <strong class="costing-history-model">${escapeHtml(selected.model)}</strong><span>${escapeHtml(costingDisplayDescription(selected) || "Price List model")}</span>
    <div class="costing-history-row costing-price-current"><b>Current Price</b><span>${costingMoney(selected.finalPrice)} AED</span><small>Updated ${escapeHtml(costingDateLabel(selected.updatedAt))}</small></div>
    ${(selected.history || []).map(entry => `<div class="costing-history-row"><b>Earlier Price</b><span>${costingMoney(entry.finalPrice)} AED</span><small>Updated ${escapeHtml(costingDateLabel(entry.date))}</small></div>`).join("")}
  </aside>` : "";
  return `<div class="costing-price-page${history ? " with-history" : ""}"><div class="costing-price-table-wrap"><div class="costing-price-heading"><div class="costing-price-title"><img src="/assets/maintenance-icons/tag.svg" alt=""><h2>Model Price List</h2><span>${allItems.length} Model${allItems.length === 1 ? "" : "s"}</span></div><label class="costing-price-search"><img src="/assets/maintenance-icons/search.svg" alt=""><input type="search" data-sales-search value="${escapeHtml(costingSearchQuery)}" placeholder="Search model or brand..." aria-label="Search model or brand"></label></div><table class="costing-price-table"><colgroup><col class="price-col-number"><col class="price-col-model"><col class="price-col-list"><col class="price-col-multiplier"><col class="price-col-cost"><col class="price-col-final"><col class="price-col-remarks"><col class="price-col-actions"></colgroup><thead><tr><th>S.No</th><th>Model</th><th>List Price (AED)</th><th>Multiplier</th><th>Cost Price (AED)</th><th>Final Unit Price (AED)</th><th>Remarks</th><th class="costing-price-menu-heading" aria-label="Actions"></th></tr></thead><tbody>
    ${items.map((item, index) => { const samePrice = costingNumber(item.costPrice) > 0 && Math.round(costingNumber(item.costPrice) * 100) === Math.round(costingNumber(item.finalPrice) * 100); return `<tr data-costing-price="${escapeHtml(item.id)}"><td>${index + 1}</td><td><input data-costing-field="price-model" value="${escapeHtml(item.model)}" ${locked ? "disabled" : ""} /></td><td><input type="number" step=".01" data-costing-field="price-listPrice" value="${costingNumber(item.listPrice).toFixed(2)}" ${locked ? "disabled" : ""} /></td><td><input type="number" step=".01" data-costing-field="price-multiplier" value="${costingNumber(item.multiplier).toFixed(2)}" ${locked ? "disabled" : ""} /></td><td class="${samePrice ? "costing-price-match" : ""}">${costingMoney(item.costPrice)}</td><td class="${samePrice ? "costing-price-match" : ""}"><input type="text" inputmode="decimal" data-costing-field="price-finalPrice" value="${costingMoney(item.finalPrice)}" ${locked ? "disabled" : ""} /></td><td class="costing-price-remarks"><textarea rows="1" data-costing-field="price-remarks" placeholder="Add a remark" ${locked ? "disabled" : ""}>${escapeHtml(item.remarks || "")}</textarea></td><td class="costing-price-menu-cell"><div class="row-menu"><button class="costing-price-menu-button" data-row-menu title="Model actions" aria-label="Model actions"><img src="/assets/maintenance-icons/ellipsis.svg" alt=""></button><div class="row-menu-list hidden"><button data-costing-action="view-price-history">View</button>${locked ? "" : `<button class="danger" data-costing-action="delete-price">Delete</button>`}</div></div></td></tr>`; }).join("") || `<tr><td colspan="8" class="costing-empty">No models match this search.</td></tr>`}
  </tbody></table></div>${history}</div>`;
}

function costingDateLabel(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleDateString("en-GB");
}

function handleCostingInput(event) {
  if (event.target.dataset.costingSearch !== undefined) {
    costingSearchQuery = event.target.value;
    renderSalesDesk();
    return;
  }
  const field = event.target.dataset.costingField;
  const rowEl = event.target.closest("[data-costing-row]");
  const priceEl = event.target.closest("[data-costing-price]");
  if (priceEl && field?.startsWith("price-")) {
    if (field === "price-remarks") {
      const item = (costingState?.priceItems || []).find(entry => entry.id === priceEl.dataset.costingPrice);
      if (item) item.remarks = event.target.value;
    }
    return;
  }
  const sheet = activeCostingOrDraft();
  if (!rowEl) {
    if (field) sheet[field] = event.target.value;
    if (field === "salesPersonId") {
      const people = costingState?.salesPeople?.length ? costingState.salesPeople : salesQuotePersonUsers();
      const person = people.find(person => person.id === event.target.value);
      if (person) { sheet.salesPerson = person.name; sheet.ownerId = person.id; }
    }
    if (field === "defaultMargin") {
      sheet.rows.forEach(row => {
        const listedPrice = costingPriceForModel(row.model);
        const defaultMargin = costingNumber(sheet.defaultMargin) / 100;
        if (listedPrice) {
          row.increasedFinalPrice = costingNumber(listedPrice.finalPrice);
        }
        row.sellingPrice = row.increasedFinalPrice / Math.max(.01, 1 - defaultMargin);
      });
    }
  } else {
    const row = sheet.rows[Number(rowEl.dataset.costingRow)];
    if (!row || !field) return;
    row[field] = field === "model" ? event.target.value.toUpperCase() : costingNumber(event.target.value);
    if (field === "increasedFinalPrice") {
      row.sellingPrice = costingNumber(row.increasedFinalPrice) / Math.max(.01, 1 - costingNumber(sheet.defaultMargin) / 100);
    }
    if (field === "model" && costingPriceForModel(row.model)) {
      const index = Number(rowEl.dataset.costingRow);
      sheet.rows[index] = costingRowWithPrice(sheet.rows[index], sheet);
      appendCostingRowForListedModel(sheet);
      costingSelectedModel = sheet.rows[index].model;
      scheduleCostingSave();
      renderSalesDesk();
      return;
    }
    if (field === "model") {
      const listedPrice = rowEl.querySelector(".costing-final-price-readonly");
      if (listedPrice) {
        const priceInput = document.createElement("input");
        priceInput.type = "text";
        priceInput.inputMode = "decimal";
        priceInput.dataset.costingField = "increasedFinalPrice";
        priceInput.setAttribute("aria-label", `Final Unit Price for ${row.model}`);
        priceInput.value = costingMoney(row.increasedFinalPrice);
        listedPrice.replaceWith(priceInput);
      }
    }
  }
  scheduleCostingSave();
  if (["qty", "increasedFinalPrice", "sellingPrice", "defaultMargin"].includes(field)) renderCostingLiveValues();
}

function handleCostingChange(event) {
  if (event.target.id === "costingPriceImport") return importCostingPriceList(event.target.files?.[0]);
  const field = event.target.dataset.costingField;
  const rowEl = event.target.closest("[data-costing-row]");
  const priceEl = event.target.closest("[data-costing-price]");
  if (priceEl && field?.startsWith("price-")) return saveCostingPriceFromRow(priceEl, field, event.target.value);
  if (rowEl && field === "increasedFinalPrice") {
    event.target.value = costingMoney(activeCostingOrDraft().rows[Number(rowEl.dataset.costingRow)]?.increasedFinalPrice);
    return;
  }
  if (rowEl && field === "model") {
    const sheet = activeCostingOrDraft();
    const index = Number(rowEl.dataset.costingRow);
    sheet.rows[index] = costingRowWithPrice({ ...sheet.rows[index], model: event.target.value }, sheet);
    if (costingPriceForModel(sheet.rows[index].model)) appendCostingRowForListedModel(sheet);
    costingSelectedModel = sheet.rows[index].model;
    scheduleCostingSave();
    renderSalesDesk();
  }
}

function renderCostingLiveValues() {
  const sheet = activeCostingOrDraft();
  document.querySelectorAll("[data-costing-row]").forEach(rowEl => {
    const row = sheet.rows[Number(rowEl.dataset.costingRow)];
    if (!row) return;
    const amount = costingNumber(row.qty) * costingNumber(row.sellingPrice);
    const margin = costingNumber(row.sellingPrice) ? (costingNumber(row.sellingPrice) - costingNumber(row.increasedFinalPrice)) / costingNumber(row.sellingPrice) * 100 : 0;
    const increasedInput = rowEl.querySelector('[data-costing-field="increasedFinalPrice"]');
    if (increasedInput && document.activeElement !== increasedInput) increasedInput.value = costingMoney(row.increasedFinalPrice);
    const listedPrice = rowEl.querySelector(".costing-final-price-readonly");
    if (listedPrice) listedPrice.textContent = costingMoney(row.increasedFinalPrice);
    const sellingInput = rowEl.querySelector('[data-costing-field="sellingPrice"]');
    if (sellingInput) sellingInput.value = costingNumber(row.sellingPrice).toFixed(2);
    rowEl.querySelector(".costing-amount").textContent = costingMoney(amount);
    rowEl.querySelector(".costing-margin").textContent = `${margin.toFixed(1)}%`;
  });
  const totals = costingTotals(sheet.rows);
  const labels = [totals.increasedFinalPrice, `${totals.margin.toFixed(1)}%`, totals.profit, totals.selling, totals.vat, totals.grand];
  document.querySelectorAll(".costing-totals strong").forEach((element, index) => { element.textContent = index === 1 ? labels[index] : `AED ${costingMoney(labels[index])}`; });
}

function scheduleCostingSave() {
  costingProjectSaved = false;
  document.querySelector(".costing-save-state")?.classList.remove("is-saved");
}

async function saveCostingSheet() {
  const sheet = costingActiveSheet();
  if (!sheet) return null;
  costingState = await api("/api/costing/sheets", { method: "POST", body: JSON.stringify(sheet) });
  costingLoadedAt = Date.now();
  const savedSheet = (costingState.sheets || []).find(item => item.id === sheet.id);
  if (!savedSheet) throw new Error("The Costing Sheet could not be saved.");
  costingActiveSheetId = savedSheet.id;
  savedSheet.isSaved = true;
  costingProjectSaved = true;
  return savedSheet;
}

function costingModelFromQuotationItem(item = {}) {
  const description = String(item.description || "").trim();
  const price = (costingState?.priceItems || []).find(candidate => description === candidate.model || description.startsWith(`${candidate.model} -`));
  return price?.model || description.split(" - ")[0].trim();
}

async function recoverLinkedCostingSheet(sheetId) {
  const quote = salesQuotationDraft?.sourceCostingSheetId === sheetId
    ? salesQuotationDraft
    : (salesData().quotations || []).find(item => item.sourceCostingSheetId === sheetId);
  if (!quote) return null;

  const sheet = {
    ...newCostingSheet(),
    id: sheetId,
    title: quote.project || "Costing Sheet",
    customer: quote.customer || "",
    project: quote.project || "",
    enquiryNo: quote.enquiryNo || "",
    rows: []
  };
  sheet.rows = (quote.items || []).map(item => {
    const model = costingModelFromQuotationItem(item);
    const price = costingPriceForModel(model);
    const sellingPrice = costingNumber(item.unitPrice);
    const increasedFinalPrice = price ? costingNumber(price.finalPrice) : sellingPrice * (1 - costingNumber(sheet.defaultMargin) / 100);
    const finalPrice = increasedFinalPrice;
    return costingRowWithPrice({
      id: costingId(),
      model,
      qty: Math.max(1, costingNumber(item.qty)),
      finalPrice,
      increasedFinalPrice,
      sellingPrice,
      priceSource: price ? "Price List" : "Recovered from quotation"
    }, sheet);
  });
  costingState.sheets.unshift(sheet);
  costingActiveSheetId = sheet.id;
  return saveCostingSheet();
}

async function handleCostingClick(action, target) {
  if (action === "clear-all-filter") { costingAllSalesPerson = ""; return renderSalesDesk(); }
  if (action === "open-linked-sheet") {
    const sheetId = target.dataset.costingSheetId;
    const originalContent = target.innerHTML;
    let sheet = (costingState?.sheets || []).find(item => item.id === sheetId);
    if (sheet) {
      costingActiveSheetId = sheet.id;
      costingHistoryOpen = false;
      costingMode = "sheet";
      costingProjectSaved = !!sheet.isSaved;
      return showSalesDesk("costing");
    }
    target.disabled = true;
    target.textContent = "Opening...";
    try {
      const latestCosting = await loadCosting({ force: true });
      sheet = (latestCosting?.sheets || []).find(item => item.id === sheetId);
      if (!sheet) sheet = await recoverLinkedCostingSheet(sheetId);
      if (!sheet) return toast("The linked Costing Sheet is no longer available.");
      costingActiveSheetId = sheet.id;
      costingHistoryOpen = false;
      costingMode = "sheet";
      costingProjectSaved = !!sheet.isSaved;
      return showSalesDesk("costing");
    } catch (error) {
      return toast(error.message || "Unable to load Costing Sheet");
    } finally {
      if (target.isConnected) {
        target.disabled = false;
        target.innerHTML = originalContent;
      }
    }
  }
  if (action === "show-prices") { if (!costingPriceListAvailable()) return; costingHistoryOpen = false; costingMode = "prices"; return showSalesDesk("costing"); }
  if (action === "back-to-costing") { costingHistoryOpen = false; costingMode = "sheet"; return showSalesDesk("costing"); }
  if (action === "show-all-sheets") {
    costingHistoryOpen = false;
    costingMode = "all";
    return renderSalesDesk();
  }
  if (action === "open-sheet") {
    const sheetId = target.dataset.costingSheetId;
    if (!(costingState?.sheets || []).some(sheet => sheet.id === sheetId)) return;
    costingActiveSheetId = sheetId;
    costingHistoryOpen = false;
    costingProjectSaved = true;
    costingMode = "sheet";
    return renderSalesDesk();
  }
  if (action === "revise-sheet") {
    const source = (costingState?.sheets || []).find(sheet => sheet.id === target.dataset.costingSheetId);
    if (!source) return;
    const revision = structuredClone(source);
    const revisionName = costingRevisionName(source.project || source.title, costingState.sheets);
    revision.id = costingId();
    revision.project = source.project ? revisionName : source.project;
    revision.title = source.project ? source.title : revisionName;
    revision.createdAt = new Date().toISOString();
    revision.updatedAt = revision.createdAt;
    revision.isSaved = false;
    revision.createdById = currentUser?.id || "";
    revision.createdByName = currentUser?.name || "";
    costingState.sheets.unshift(revision);
    costingActiveSheetId = revision.id;
    costingHistoryOpen = false;
    costingProjectSaved = false;
    costingMode = "sheet";
    return renderSalesDesk();
  }
  if (action === "delete-sheet") {
    const sheetId = target.dataset.costingSheetId;
    const sheet = (costingState?.sheets || []).find(item => item.id === sheetId);
    if (!sheet || !confirm(`Delete ${sheet.project || sheet.title || "this costing sheet"}?`)) return;
    costingState = await api(`/api/costing/sheets/${encodeURIComponent(sheetId)}`, { method: "DELETE" });
    costingLoadedAt = Date.now();
    if (costingActiveSheetId === sheetId) costingActiveSheetId = costingState.activeSheetId || costingState.sheets?.[0]?.id || "";
    return renderSalesDesk();
  }
  if (action === "view-price-history") {
    costingPriceHistoryItemId = target.closest("[data-costing-price]")?.dataset.costingPrice || "";
    return renderSalesDesk();
  }
  if (action === "close-price-history") { costingPriceHistoryItemId = ""; return renderSalesDesk(); }
  if (action === "save-sheet") {
    if (costingSheetSaving || costingQuotationCreating) return;
    costingSheetSaving = true;
    target.disabled = true;
    target.textContent = "Saving...";
    const createButton = document.querySelector('[data-costing-action="create-quotation"]');
    if (createButton) createButton.disabled = true;
    try {
      await saveCostingSheet();
      toast("Costing saved");
    } catch (error) {
      toast(error.message || "Could not save Costing Sheet");
    } finally {
      costingSheetSaving = false;
      if (activeView === "salesDesk" && salesDeskScreen === "costing" && costingMode === "sheet") renderSalesDesk();
    }
    return;
  }
  if (action === "new-sheet") {
    const sheet = newCostingSheet();
    costingHistoryOpen = false;
    costingProjectSaved = false;
    costingMode = "sheet";
    costingState = costingState || { priceItems: [], sheets: [] };
    costingState.sheets.unshift(sheet); costingActiveSheetId = sheet.id; return renderSalesDesk();
  }
  if (action === "import-materials") return openCostingMaterialImport();
  if (action === "add-row") { const sheet = activeCostingOrDraft(); sheet.rows.push({ id: costingId(), model: "", qty: 1, listPrice: 0, multiplier: 1, costPrice: 0, finalPrice: 0, increasedFinalPrice: 0, sellingPrice: 0, priceSource: "Price List" }); scheduleCostingSave(); return renderSalesDesk(); }
  if (action === "remove-row") {
    const sheet = activeCostingOrDraft();
    const rowIndex = Number(target.dataset.costingRowIndex ?? target.closest("[data-costing-row]")?.dataset.costingRow);
    if (!Number.isInteger(rowIndex) || rowIndex < 0 || rowIndex >= sheet.rows.length) return;
    sheet.rows.splice(rowIndex, 1); scheduleCostingSave(); return renderSalesDesk();
  }
  if (action === "create-quotation") return createQuotationFromCosting();
  if (action === "export-costing") return exportCostingSheet();
  if (action === "export-all-sheets") return exportAllCostingSheets();
  if (action === "export-prices") return exportCostingPrices();
  if (action === "add-price") {
    const model = prompt("Model number:");
    if (!model) return;
    return saveCostingPrice({ model, description: "", origin: "", listPrice: 0, multiplier: 1, finalPrice: 0 });
  }
  if (action === "delete-price") {
    const itemId = target.closest("[data-costing-price]")?.dataset.costingPrice;
    if (itemId && confirm("Delete this model from the Price List?")) { costingState = await api(`/api/costing/price-items/${encodeURIComponent(itemId)}`, { method: "DELETE" }); costingLoadedAt = Date.now(); renderSalesDesk(); }
  }
}

async function saveCostingPriceFromRow(rowEl, field, value) {
  const item = (costingState?.priceItems || []).find(entry => entry.id === rowEl.dataset.costingPrice);
  if (!item) return;
  const key = field.replace(/^price-/, "");
  const next = { ...item, [key]: key === "model" ? String(value).toUpperCase() : key === "remarks" ? String(value) : costingNumber(value) };
  if (key === "listPrice" || key === "multiplier") next.costPrice = costingNumber(next.listPrice) * (costingNumber(next.multiplier) || 1);
  await saveCostingPrice(next);
}

async function saveCostingPrice(item) {
  costingState = await api("/api/costing/price-items", { method: "POST", body: JSON.stringify(item) });
  costingLoadedAt = Date.now();
  renderSalesDesk();
}

function openCostingMaterialImport() {
  document.querySelectorAll(".costing-top-menu .row-menu-list").forEach(menu=>menu.classList.add("hidden"));
  const sheet=activeCostingOrDraft(),userId=currentUser?.id;
  if(!window.CostingMaterialImport)return toast('Refresh this page to load material import.');
  const findPrice=material=>window.CostingMaterialImport.findPrice(material,costingState?.priceItems||[]);
  window.CostingMaterialImport.open({
    api,userId,sheetId:sheet.id,findPrice,
    isCurrentUser:()=>currentUser?.id===userId,
    onBusyChange:()=>{if(activeView==='salesDesk'&&salesDeskScreen==='costing')syncSalesDeskTopbar();},
    onError:message=>toast(message),
    onSuccess:(count,missing,notes)=>toast(`${count} material${count===1?'':'s'} imported${missing?`. ${missing} need a unit price`:''}${notes.includes('Missing quantities default')?'. Check quantities; missing values defaulted to 1.':''}`),
    apply(items){
      const target=(costingState?.sheets||[]).find(item=>item.id===sheet.id);
      if(!target)throw Error('The original Costing Sheet is no longer available. Open it and import again.');
      const rows=window.CostingMaterialImport.buildRows(items,target.defaultMargin,costingId,findPrice);
      target.rows=[...target.rows.filter(row=>String(row.model||'').trim()),...rows];
      appendCostingRowForListedModel(target);
      if(costingActiveSheetId===target.id){
        scheduleCostingSave();
        if(activeView==='salesDesk'&&salesDeskScreen==='costing')renderSalesDesk();
      }
    }
  });
}

async function importCostingPriceList(file) {
  if (!file) return;
  const form = new FormData(); form.append("file", file);
  try {
    costingState = await api("/api/costing/price-items/import", { method: "POST", body: form });
    costingLoadedAt = Date.now(); renderSalesDesk(); toast(`${costingState.imported || 0} price list models imported`);
  } catch (error) { toast(error.message || "Could not import the price list"); }
}

function costingQuotationDescription(row) {
  const model = String(row.model || "").trim();
  const stock = (costingState?.stockModels || []).find(item => norm(item.modelNo) === norm(model));
  if (stock?.description) return `${model} - ${stock.description}`;
  const price = costingPriceForModel(model);
  const description = costingDisplayDescription(price || {});
  return description ? `${model} - ${description}` : model;
}

function costingQuotationWithSheet(quote, sheet, lines) {
  return {
    ...quote,
    ...(sheet.salesPersonId?{ownerId:sheet.salesPersonId,salesPersonId:sheet.salesPersonId,salesperson:sheet.salesPerson}:{}),
    customer: sheet.customer,
    project: sheet.project,
    enquiryNo: sheet.enquiryNo,
    warranty: sheet.enquiryNo,
    items: lines,
    manualSubtotal: "",
    combineRefnets: false,
    refnetOriginalItems: [],
    requestedQuotationNo: quote.no || quote.quotationNo
  };
}

async function createQuotationFromCosting() {
  if (costingQuotationCreating || costingSheetSaving) return;
  costingQuotationCreating = true;
  const createButton = document.querySelector('[data-costing-action="create-quotation"]');
  const saveButton = document.querySelector('[data-costing-action="save-sheet"]');
  if (createButton) {
    createButton.disabled = true;
    createButton.textContent = costingLinkedQuotation()?.id ? "Modifying..." : "Creating...";
  }
  if (saveButton) saveButton.disabled = true;
  try {
    activeCostingOrDraft();
    const sheet = await saveCostingSheet();
    if (!sheet) return toast("Save the Costing Sheet before creating a quotation.");
    const lines = (sheet.rows || []).filter(row => row.model && costingNumber(row.qty) > 0).map(row => ({ description: costingQuotationDescription(row), qty: costingNumber(row.qty), unit: "Nos", unitPrice: costingNumber(row.sellingPrice) }));
    if (!lines.length) return toast("Add at least one priced model before creating a quotation.");
    if (costingLinkedQuotation(sheet)?.id) {
      await loadSalesCrm({ force: true });
      const linkedQuote = (salesData().quotations || []).find(quote => quote.sourceCostingSheetId === sheet.id);
      if (!linkedQuote) throw new Error("Linked quotation not found. Costing Sheet was saved, but the quotation was not changed.");
      const quotation = costingQuotationWithSheet(linkedQuote, sheet, lines);
      salesCrmState = await api("/api/sales-crm/quotations", { method: "POST", body: JSON.stringify(quotation) });
      editSalesQuotation(linkedQuote.id);
      return toast("Quotation updated from Costing Sheet");
    }
    return startSalesQuotationDraft({ customer: sheet.customer, project: sheet.project, enquiryNo: sheet.enquiryNo, ownerId:sheet.salesPersonId||sheet.ownerId, salesPerson:sheet.salesPerson, items: lines, manualSubtotal: "", sourceCostingSheetId: sheet.id });
  } catch (error) {
    toast(error.message || "Could not update quotation");
  } finally {
    costingQuotationCreating = false;
    if (activeView === "salesDesk" && salesDeskScreen === "costing" && costingMode === "sheet") renderSalesDesk();
    else renderViewActions();
  }
}

function exportCostingSheet() {
  const sheet = activeCostingOrDraft();
  downloadBlob(buildCostingWorkbookBlob(sheet), `${safeFile(sheet.title || "Costing Sheet")}.xlsx`);
}

function exportAllCostingSheets() {
  downloadBlob(buildCostingSheetsWorkbookBlob(filteredCostingSheets()), "All Costing Sheets.xlsx");
}

function buildCostingSheetsWorkbookBlob(sheets = []) {
  const headers = ["Date", "Project", "Customer", "Enquiry No.", "Sales Person", "Total Final Price (AED)", "Profit (AED)", "Margin %", "Total Selling (AED)", "VAT 5% (AED)", "Grand Total (AED)"];
  const rows = [workbookRowXml(1, headers.map((value, index) => ({ column: index + 1, value, style: 1 })))];
  sheets.forEach((sheet, index) => {
    const totals = costingTotals(sheet.rows || []);
    const dateValue = Date.parse(sheet.createdAt || sheet.updatedAt || "");
    const date = Number.isFinite(dateValue) ? new Date(dateValue).toLocaleDateString("en-GB") : "";
    rows.push(workbookRowXml(index + 2, [
      { column: 1, value: date }, { column: 2, value: sheet.project || sheet.title || "Untitled Costing" },
      { column: 3, value: sheet.customer || "" }, { column: 4, value: sheet.enquiryNo || "" },
      { column: 5, value: sheet.salesPerson || "" }, { column: 6, value: totals.increasedFinalPrice, style: 9 },
      { column: 7, value: totals.profit, style: 9 }, { column: 8, value: totals.margin / 100, style: 10 },
      { column: 9, value: totals.selling, style: 9 }, { column: 10, value: totals.vat, style: 9 },
      { column: 11, value: totals.grand, style: 9 }
    ]));
  });
  return costingWorkbookBlob(rows, [15, 38, 30, 20, 19, 22, 19, 12, 20, 17, 20], "All Costing Sheets", Math.max(2, sheets.length + 1));
}

function exportCostingPrices() {
  downloadBlob(buildCostingPriceListWorkbookBlob(costingState?.priceItems || []), "Price List.xlsx");
}

function buildCostingWorkbookBlob(sheet = {}) {
  const headers = ["S.No", "Model", "Qty", "Final Unit Price (AED)", "Selling Price (AED)", "Amount (AED)", "Margin %"];
  const rows = [workbookRowXml(1, headers.map((value, index) => ({ column: index + 1, value, style: 1 })) )];
  (sheet.rows || []).forEach((row, index) => {
    const n = index + 2;
    rows.push(workbookRowXml(n, [
      { column: 1, value: index + 1, style: 5 }, { column: 2, value: row.model || "" }, { column: 3, value: costingNumber(row.qty), style: 5 },
      { column: 4, value: costingNumber(row.increasedFinalPrice), style: 9 }, { column: 5, value: costingNumber(row.sellingPrice), style: 9 },
      { column: 6, formula: `C${n}*E${n}`, value: costingNumber(row.qty) * costingNumber(row.sellingPrice), style: 9 }, { column: 7, formula: `IFERROR((E${n}-D${n})/E${n},0)`, value: costingNumber(row.sellingPrice) ? (costingNumber(row.sellingPrice) - costingNumber(row.increasedFinalPrice)) / costingNumber(row.sellingPrice) : 0, style: 10 }
    ]));
  });
  const totalRow = (sheet.rows || []).length + 2;
  const totals = costingTotals(sheet.rows || []);
  const lastItemRow = totalRow - 1;
  const finalPriceFormula = lastItemRow >= 2 ? `SUMPRODUCT(C2:C${lastItemRow},D2:D${lastItemRow})` : "0";
  const sellingFormula = lastItemRow >= 2 ? `SUM(F2:F${lastItemRow})` : "0";
  rows.push(workbookRowXml(totalRow, [{ column: 5, value: "Total Final Price", style: 6 }, { column: 6, formula: finalPriceFormula, value: totals.increasedFinalPrice, style: 11 }]));
  rows.push(workbookRowXml(totalRow + 1, [{ column: 5, value: "Margin", style: 6 }, { column: 6, formula: `IFERROR((F${totalRow + 3}-F${totalRow})/F${totalRow + 3},0)`, value: totals.margin / 100, style: 10 }]));
  rows.push(workbookRowXml(totalRow + 2, [{ column: 5, value: "Gross Profit", style: 6 }, { column: 6, formula: `F${totalRow + 3}-F${totalRow}`, value: totals.profit, style: 9 }]));
  rows.push(workbookRowXml(totalRow + 3, [{ column: 5, value: "Total Selling", style: 6 }, { column: 6, formula: sellingFormula, value: totals.selling, style: 9 }]));
  rows.push(workbookRowXml(totalRow + 4, [{ column: 5, value: "VAT 5%", style: 6 }, { column: 6, formula: `F${totalRow + 3}*0.05`, value: totals.vat, style: 9 }]));
  rows.push(workbookRowXml(totalRow + 5, [{ column: 5, value: "Grand Total", style: 7 }, { column: 6, formula: `F${totalRow + 3}+F${totalRow + 4}`, value: totals.grand, style: 12 }]));
  return costingWorkbookBlob(rows, [8, 28, 8, 24, 21, 19, 14], sheet.title || "Costing Sheet", totalRow + 5);
}

function buildCostingPriceListWorkbookBlob(items = []) {
  const headers = ["S.No", "Model", "Description", "Origin", "List Price (AED)", "Multiplier", "Cost Price (AED)", "Final Unit Price (AED)", "Remarks"];
  const rows = [workbookRowXml(1, headers.map((value, index) => ({ column: index + 1, value, style: 1 })) )];
  items.forEach((item, index) => {
    const n = index + 2;
    rows.push(workbookRowXml(n, [
      { column: 1, value: index + 1, style: 5 }, { column: 2, value: item.model },
      { column: 3, value: item.description }, { column: 4, value: item.origin },
      { column: 5, value: costingNumber(item.listPrice), style: 9 }, { column: 6, value: costingNumber(item.multiplier), style: 5 },
      { column: 7, formula: `E${n}*F${n}`, value: costingNumber(item.costPrice), style: 9 },
      { column: 8, value: costingNumber(item.finalPrice), style: 9 },
      { column: 9, value: item.remarks || "" }
    ]));
  });
  return costingWorkbookBlob(rows, [8, 24, 38, 18, 17, 12, 17, 24, 16], "Price List", Math.max(2, items.length + 1));
}

function costingWorkbookBlob(rows, widths, title, lastRow) {
  const cols = widths.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join("");
  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:${String.fromCharCode(64 + widths.length)}${lastRow}"/><sheetViews><sheetView showGridLines="1" workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${cols}</cols><sheetData>${rows.join("")}</sheetData></worksheet>`;
  const sheetName = workbookSheetName(title);
  const files = { "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`, "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`, "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${workbookEscapeXml(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`, "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`, "xl/styles.xml": areaCalculationWorkbookStylesXml(), "xl/worksheets/sheet1.xml": xml };
  files["xl/styles.xml"] = areaCalculationWorkbookStylesXml(true);
  return new Blob([workbookZip(files)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

async function showEstimation(navigate=true){
 if(!canAccessModule('estimation'))return;
 activeView='estimation';hideProjectManagementView();setCanvasActionsVisible(false);
 ['canvasView','documentsView','inventoryView','purchaseOrdersView','areaCalculationView','salesDeskView','settingsView','chequeManagementView','administrationView'].forEach(id=>$('#'+id)?.classList.add('hidden'));
 $('#estimationView').classList.remove('hidden');$('.app-shell').classList.add('estimation-mode');
 document.querySelectorAll('.sidebar .nav-button,.sidebar .subnav button').forEach(b=>b.classList.remove('active'));$('#estimationBtn').classList.add('active');applySidebarSubnavVisibility();
 if(navigate)history.pushState({},'', '/estimation');
 await window.estimationModule.open(currentUser);
}
