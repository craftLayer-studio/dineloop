// The dineloop theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in dineloop.settings.json and the generated dineloop.settings.ts;
// change them with `astryx experimental theme editor set dineloop ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {dineloopSettings} from './dineloop.settings';

/**
 * DineLoop: the Indian restaurant's order slip on a paper counter. Warm paper canvas, near-black ink panels,
 * burnt saffron for the one thing to press next, and five soft tiles for data. Schibsted Grotesk throughout;
 * Mukta follows it in the stack for Devanagari.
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
    // Ink panels: the pass, the order bar, the selected nav item. Always dark, in both modes.
    '--dl-ink': ['#17120E', '#0E0B09'],
    '--dl-ink-raised': ['#2A231D', '#241D18'],
    '--dl-on-ink': ['#F8F3EA', '#F8F3EA'],
    '--dl-on-ink-soft': ['#C9BFB2', '#C9BFB2'],
    // Data tiles. One hue per subject on the dashboard; text on them is always ink.
    '--dl-butter': ['#F9E3A0', '#4A3B14'],
    '--dl-sky': ['#CFE1F4', '#1F3446'],
    '--dl-mint': ['#CDE7D5', '#20392A'],
    '--dl-blush': ['#F9D6C6', '#4B2A1C'],
    '--dl-lilac': ['#E3DAF2', '#352B49'],
  },
});
