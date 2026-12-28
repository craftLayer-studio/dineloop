/** Sample content for the public pages: dishes of the demo menu and invented takings, always labelled as samples. */
export const DISHES = [
  { id: "paneer-tikka", name: "Paneer Tikka", veg: true, price: 32_000, alt: "Paneer tikka with peppers on a slate plate" },
  { id: "butter-chicken", name: "Butter Chicken", veg: false, price: 42_000, alt: "Butter chicken in a copper bowl" },
  { id: "veg-biryani", name: "Veg Dum Biryani", veg: true, price: 34_000, alt: "Veg dum biryani in a clay handi" },
  { id: "chicken-65", name: "Chicken 65", veg: false, price: 38_000, alt: "Chicken 65 with curry leaves in a steel bowl" },
  { id: "dal-makhani", name: "Dal Makhani", veg: true, price: 29_000, alt: "Dal makhani with butter naan" },
  { id: "butter-naan", name: "Butter Naan", veg: true, price: 6_000, alt: "Butter naan stacked on slate" },
].map((d) => ({ ...d, photo: `/demo/dishes/${d.id}.webp`, thumb: `/demo/dishes/${d.id}-640.webp` }));

export const SAMPLE_WEEK = [
  { date: "2026-12-21", collected: 28_40_000 },
  { date: "2026-12-22", collected: 24_10_000 },
  { date: "2026-12-23", collected: 31_75_000 },
  { date: "2026-12-24", collected: 46_20_000 },
  { date: "2026-12-25", collected: 58_90_000 },
  { date: "2026-12-26", collected: 52_35_000 },
  { date: "2026-12-27", collected: 49_60_000 },
];
