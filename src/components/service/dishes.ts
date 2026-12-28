/** Photos of the demo menu, by dish name. Real outlets have no dish photos yet, so they get none. */
const DEMO_DISH_PHOTOS: Readonly<Record<string, string>> = {
  "Paneer Tikka": "paneer-tikka",
  "Chicken 65": "chicken-65",
  "Butter Chicken": "butter-chicken",
  "Dal Makhani": "dal-makhani",
  "Veg Dum Biryani": "veg-biryani",
  "Butter Naan": "butter-naan",
};

export function demoDishPhoto(name: string, size: "small" | "large" = "small"): string | undefined {
  const id = DEMO_DISH_PHOTOS[name];
  return id ? `/demo/dishes/${id}${size === "small" ? "-640" : ""}.webp` : undefined;
}
