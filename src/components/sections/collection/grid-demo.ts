/**
 * Demo catalogs hard-coded in juul1/juul2-collection-grid.liquid — rendered
 * only when the assigned collection has no products (theme behaviour).
 */
export type GridVariant = "juul1" | "juul2";
const split = (s: string) => s.split("~");

export const DEMO: Record<GridVariant, { badges: string[]; names: string[]; descs: string[]; prices: string[]; colors: string[]; types: string[]; catLabels: string[]; tabLabels: string[]; tabTypes: string[] }> = {
  juul1: {
    badges: split("Original Classic~Limited Edition~Signature Blend~Fan Favorite~Rich Taste~Traditional Ice~Sweet Blend~Original Accessories~New Arrival"),
    names: split("JUUL 1 Device Kit - Slate Grey~JUUL 1 Device Kit - Silver~JUUL 1 Pod Pack - Cool Mint~Mango JUUL 1 Pods~Virginia Tobacco JUUL 1 Pods~Classic Menthol JUUL 1 Pods~Fruit Medley JUUL 1 Pods~Magnetic USB Charging Dock~JUUL 1 Device Kit - Blush Gold"),
    descs: split("The JUUL 1 Kit , Where premium design meets effortless performance~Sleek silver finish with the classic JUUL 1 performance.~Pack of 4 pre-filled pods containing crisp peppermint frost.~Pack of 4 pre-filled pods with the legendary rich mango flavor.~Pack of 4 pre-filled pods with classic robust American tobacco.~Pack of 4 pre-filled pods with crisp icy traditional menthol.~Pack of 4 pre-filled pods featuring a mix of peaches, grapes, and berries.~Compact wireless USB dock to charge your JUUL 1 anywhere.~Brand new elegant blush gold finish with standard USB magnetic charging."),
    prices: split("$24.99~$24.99~$15.99~$16.99~$15.99~$15.99~$15.99~$9.99~$29.99"),
    colors: split("#4B5563~#9CA3AF~#10B981~#F59E0B~#78716C~#06B6D4~#EF4444~#374151~#F6E5D1"),
    types: split("kits~kits~pods~pods~pods~pods~pods~accessories~new-arrivals"),
    catLabels: split("kits~kits~pods~pods~pods~pods~pods~accessories~new-arrivals"),
    tabLabels: split("Starter Kits~JUUL Pods~Accessories~New JUUL Arrivals"),
    tabTypes: split("kits~pods~accessories~new-arrivals"),
  },
  juul2: {
    badges: split("Smart Gen 2~Premium Kit~Many Flavors~Many Flavors~Many Flavors~Many Flavors~Many Flavors~Many Flavors~Many Flavors~Many Flavors~Original Accessories~Bespoke Carry"),
    names: split("JUUL 2 Device Kit - Slate Grey~JUUL 2 Starter Kit - Ruby Edition~JUUL 2 Pods - Ruby Sunset (Crisp Apple)~JUUL 2 Pods - Summer Gold (Tropical Mango)~JUUL 2 Pods - Polar Mint (Spearmint Ice)~JUUL 2 Pods - Blackcurrant (Rich Berry)~JUUL 2 Pods - Crisp Menthol (Ice Punch)~JUUL 2 Pods - Virginia Tobacco (Bold)~JUUL 2 Pods - Autumn Gold (Spiced)~JUUL 2 Pods - Ruby Menthol (Berry Ice)~JUUL 2 Fast Charging Dock~Tactical Leather Carrying Case"),
    descs: split("Enhanced vapor draw, massive battery, and dynamic smart LED indicators.~Ruby Red anodized device with dual-pack dynamic starter pods.~Pack of 2 genuine pods with crisp red apple aroma and juicy finish.~Pack of 2 genuine pods featuring rich tropical sun-ripened mango.~Pack of 2 genuine pods with intense spearmint and arctic cooling frost.~Pack of 2 genuine pods with juicy blackcurrant and wild forest berries.~Pack of 2 genuine pods delivering an extra punch of clean arctic menthol.~Pack of 2 genuine pods with full-bodied toasted tobacco leaves flavor.~Pack of 2 genuine pods with sweet spiced notes and rich tobacco finish.~Pack of 2 genuine pods combining wild berry sweetness with an arctic menthol blast.~Magnetic fast-charging USB dock specifically designed for the JUUL 2 device.~Handcrafted, shockproof carrying case for device and pods."),
    prices: split("$29.99~$34.99~$17.99~$17.99~$17.99~$18.99~$17.99~$17.99~$18.99~$17.99~$12.99~$19.99"),
    colors: split("#1E1E20~#E11D48~#EF4444~#F59E0B~#10B981~#EC4899~#06B6D4~#78716C~#B45309~#BE123C~#1E1E20~#78350F"),
    types: split("kits~kits~pods~pods~pods~pods~pods~pods~pods~pods~accessories~accessories"),
    catLabels: split("kits~kits~pods~pods~pods~pods~pods~pods~pods~pods~accessories~accessories"),
    tabLabels: split("Starter Kits~JUUL Pods"),
    tabTypes: split("kits~pods"),
  },
};
