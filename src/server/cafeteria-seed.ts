import type { EntitlementKind } from "@/domain";

export const DEMO_CAFETERIA = {
  id: "north-campus-canteen",
  name: "North Campus Canteen",
  city: "Pune",
  isDemo: true,
};

export const DEMO_CAFETERIA_GROUPS: {
  id: string;
  name: string;
  kind: EntitlementKind;
  percentCovered: number;
  dailyCapPaise: number | null;
}[] = [
  { id: "staff", name: "Staff meals", kind: "full", percentCovered: 100, dailyCapPaise: 20000 },
  { id: "student", name: "Student meals", kind: "part", percentCovered: 50, dailyCapPaise: 8000 },
  { id: "visitor", name: "Visitor", kind: "none", percentCovered: 0, dailyCapPaise: null },
];

export const DEMO_CAFETERIA_MEMBERS = [
  { id: "mem-asha", employeeCode: "EMP001", displayName: "Asha Demo", groupId: "staff" },
  { id: "mem-rohan", employeeCode: "STU014", displayName: "Rohan Demo", groupId: "student" },
  { id: "mem-guest", employeeCode: "VIS001", displayName: "Campus guest", groupId: "visitor" },
];

export const DEMO_CAFETERIA_OUTLETS = [
  {
    id: "south-indian",
    name: "South Indian counter",
    vendorName: "Campus Tiffin Co.",
    items: [
      { id: "idli", name: "Idli sambar", pricePaise: 4000, veg: true },
      { id: "dosa", name: "Masala dosa", pricePaise: 7000, veg: true },
      { id: "filter-coffee", name: "Filter coffee", pricePaise: 2500, veg: true },
    ],
  },
  {
    id: "chai-snacks",
    name: "Chai and snacks",
    vendorName: "Quad Stall",
    items: [
      { id: "chai", name: "Cutting chai", pricePaise: 1500, veg: true },
      { id: "samosa", name: "Samosa", pricePaise: 2000, veg: true },
      { id: "vada-pav", name: "Vada pav", pricePaise: 3000, veg: true },
    ],
  },
  {
    id: "salad-bar",
    name: "Salad bar",
    vendorName: "Green Tray",
    items: [
      { id: "sprout", name: "Sprout bowl", pricePaise: 8000, veg: true },
      { id: "egg-salad", name: "Egg salad", pricePaise: 9000, veg: false },
      { id: "buttermilk", name: "Buttermilk", pricePaise: 2000, veg: true },
    ],
  },
];
