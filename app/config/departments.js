// Central place to define every department's landing page.
// To add a new department: add an entry here (and create its pages if new ones are needed).
// The `key` must match the `department` field stored on the user's Firestore profile (users/{uid}.department).

export const departments = {
  diecutting: {
    key: "diecutting",
    name: "Die Cutting",
    logoInitials: "DC",
    tagline: "Die Cutting Log",
    tiles: [
      {
        title: "Add Die Status",
        description: "Update die information",
        href: "/dieStatus",
        iconPath: "M12 6v6m0 0v6m0-6h6m-6 0H6",
      },
      {
        title: "Get Die Status",
        description: "Search die information",
        href: "/dieStatusGet",
        iconPath: "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z",
      },
      {
        title: "Pre Operational Checklist",
        description: "Pre-operation checks",
        href: "/preOcl",
        iconPath: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
      },
      {
        title: "Line Clearance and QA",
        description: "Quality assurance",
        href: "/lineClearance",
        iconPath: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
      },
      {
        title: "Skid Label Generator",
        description: "Generate shipping labels",
        href: "/skidLabelG",
        iconPath: "M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z",
      },
      {
        title: "Die Inventory",
        description: "Manage die inventory",
        href: "/dieInventory",
        iconPath: "M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10",
      },
      {
        title: "Job Line Up Request",
        description: "Submit job requests",
        href: "/jobLineupRequest",
        iconPath: "M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01",
        accent: true,
      },
    ],
  },

  shipping: {
    key: "shipping",
    name: "Shipping",
    logoInitials: "SH",
    tagline: "Shipping Log",
    tiles: [
      {
        title: "Shipping schedule",
        description: "Schedule and track skid shipments",
        href: "/shippingSkidRequest",
        iconPath: "M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10",
        accent: true,
      },
      {
        title: "Die cuttingJob Line Up Request",
        description: "View and manage job requests",
        href: "/jobLineupRequest",
        iconPath: "M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01",
      },
      // Add more Shipping tiles here as new tools are built for this department.
    ],
  },

  prepress: {
    key: "prepress",
    name: "Prepress",
    logoInitials: "PP",
    tagline: "Prepress Log",
    tiles: [
      {
        title: "Job bag Inventory tracking",
        description: "Submit job requests",
        href: "/jobLineupRequest",
        iconPath: "M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01",
        accent: true,
      },
    ],
  },
};

export const getDepartment = (key) => (key ? departments[key] || null : null);
