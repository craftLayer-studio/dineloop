// The dineloop theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in dineloop.settings.json and the generated dineloop.settings.ts;
// change them with `astryx experimental theme editor set dineloop ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {dineloopSettings} from './dineloop.settings';

/**
 * DineLoop: the Indian restaurant's order slip. Burnt-saffron accent for actions, a turmeric field for the
 * landing page and highlights, banana-leaf green for veg and "ready", warm steel neutrals, Khand headings
 * (condensed signboard lettering) over Hind body text; both have Devanagari for Hindi menus later.
 */
export const dineloopTheme = defineTheme({
  extends: dineloopSettings,
  name: 'dineloop',
  localTokens: {
    // Turmeric field: landing hero, the guest table chip, selection highlights.
    '--dl-turmeric': ['#F2B33D', '#3A2C12'],
    '--dl-on-turmeric': ['#2A1A0C', '#F7E2B5'],
    '--dl-turmeric-soft': ['#FBE8BE', '#2E2414'],
    // Banana leaf: the veg mark and "ready" states.
    '--dl-leaf': ['#2F7A3A', '#85BB89'],
    // Non-veg mark (FSSAI brown-red).
    '--dl-nonveg': ['#8C2A12', '#F18D65'],
    // Order-slip paper and its tear line.
    '--dl-slip': ['#FFFDF8', '#221B17'],
    '--dl-slip-rule': ['#2A1A0C40', '#F7E2B540'],
  },
});
