#!/usr/bin/env bash
# Render the DineLoop landing intro: brand frames, then H.264 for the demo site.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT_DIR="$ROOT/public/demo"
WORK="$(mktemp -d /tmp/dineloop-intro.XXXXXX)"
FONT_BOLD="/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"
FONT_REG="/usr/share/fonts/dejavu/DejaVuSans.ttf"
W=1920
H=1080

mkdir -p "$OUT_DIR" "$WORK/clips"

scene() {
  local name="$1"
  shift
  convert -size "${W}x${H}" "$@" "$WORK/${name}.png"
}

# 1. Open on the turmeric field.
scene 01-open xc:'#F2B33D' \
  -font "$FONT_BOLD" -fill '#2A1A0C' -gravity northwest \
  -pointsize 42 -annotate +120+160 'DineLoop' \
  -pointsize 92 -annotate +120+280 'Every table orders,' \
  -annotate +120+390 'pays and comes back.' \
  -font "$FONT_REG" -pointsize 36 -annotate +120+540 'QR ordering for Indian restaurants, cafes and campus cafeterias.' \
  -pointsize 28 -annotate +120+980 'dineloop.craftlayer.store'

# 2. Guest scans a table QR.
scene 02-scan xc:'#1C140E' \
  -fill '#F2B33D' -draw 'roundrectangle 120,140 780,940 28,28' \
  -font "$FONT_BOLD" -fill '#2A1A0C' -gravity northwest \
  -pointsize 36 -annotate +180+200 'TABLE T1' \
  -pointsize 64 -annotate +180+280 'Juniper Kitchen' \
  -font "$FONT_REG" -pointsize 32 -annotate +180+370 'Pune  ·  scan to order' \
  -fill '#2A1A0C' -draw 'rectangle 250,460 650,860' \
  -fill '#F2B33D' -draw 'rectangle 290,500 610,820' \
  -fill '#2A1A0C' -draw 'rectangle 330,540 410,620' \
  -draw 'rectangle 490,540 570,620' \
  -draw 'rectangle 330,700 410,780' \
  -font "$FONT_BOLD" -fill '#F7E2B5' \
  -pointsize 54 -annotate +880+280 'Scan the table QR.' \
  -font "$FONT_REG" -pointsize 34 -annotate +880+370 'The menu opens in the browser.' \
  -annotate +880+430 'No app download.' \
  -annotate +880+520 'Half and full plates, veg marks,' \
  -annotate +880+570 'allergens, spice and deals.'

# 3. Guest order slip.
scene 03-order xc:'#F7F1E6' \
  -fill '#FFFDF8' -draw 'roundrectangle 160,90 980,990 18,18' \
  -fill '#2A1A0C40' -draw 'line 200,250 940,250' \
  -font "$FONT_BOLD" -fill '#2A1A0C' -gravity northwest \
  -pointsize 40 -annotate +210+140 'Table T3  ·  #A7F2' \
  -font "$FONT_REG" -pointsize 28 -annotate +210+195 'Sample slip  ·  sent to the kitchen' \
  -font "$FONT_BOLD" -pointsize 34 \
  -annotate +210+300 '1   Paneer Tikka   Full' \
  -annotate +210+370 '2   Butter Naan' \
  -annotate +210+440 '1   Dal Makhani   Half' \
  -annotate +210+510 '2   Masala Chaas' \
  -font "$FONT_REG" -pointsize 28 -annotate +210+580 'Note: Less butter, please' \
  -fill '#B5470F' -draw 'roundrectangle 210,860 520,930 10,10' \
  -font "$FONT_BOLD" -fill '#FFFDF8' -pointsize 28 -annotate +250+905 'Place order' \
  -font "$FONT_BOLD" -fill '#2A1A0C' -pointsize 52 -annotate +1100+280 'The guest, waiter' \
  -annotate +1100+350 'and kitchen share' \
  -annotate +1100+420 'the same slip.' \
  -font "$FONT_REG" -pointsize 32 -annotate +1100+520 'Live status stays on the phone.'

# 4. Kitchen display, item by station.
scene 04-kitchen xc:'#16110D' \
  -fill '#241C16' -draw 'roundrectangle 80,80 900,1000 16,16' \
  -fill '#241C16' -draw 'roundrectangle 980,80 1840,1000 16,16' \
  -font "$FONT_BOLD" -fill '#F2B33D' -gravity northwest \
  -pointsize 32 -annotate +120+120 'TANDOOR' \
  -annotate +1020+120 'CURRY' \
  -fill '#FFFDF8' -pointsize 40 \
  -annotate +120+200 'T3  ·  Paneer Tikka' \
  -annotate +120+270 'T3  ·  Butter Naan  x2' \
  -annotate +1020+200 'T3  ·  Dal Makhani' \
  -fill '#B5470F' -draw 'roundrectangle 120,360 340,430 8,8' \
  -draw 'roundrectangle 1020,360 1280,430 8,8' \
  -font "$FONT_BOLD" -fill '#FFFDF8' -pointsize 26 \
  -annotate +150+405 'COOKING' \
  -annotate +1060+405 'QUEUED' \
  -font "$FONT_REG" -fill '#F7E2B5' -pointsize 30 \
  -annotate +120+500 'Each item can cook and ready' \
  -annotate +120+550 'on its own station timer.' \
  -annotate +1020+500 'The ticket turns ready when' \
  -annotate +1020+550 'every item is ready.' \
  -font "$FONT_BOLD" -fill '#F2B33D' -pointsize 36 \
  -annotate +120+900 'Kitchen display'

# 5. Pay at the table.
scene 05-pay xc:'#F2B33D' \
  -fill '#FFFDF8' -draw 'roundrectangle 140,120 980,960 20,20' \
  -font "$FONT_BOLD" -fill '#2A1A0C' -gravity northwest \
  -pointsize 40 -annotate +200+180 'GST bill  ·  Table T3' \
  -font "$FONT_REG" -pointsize 32 \
  -annotate +200+280 'Food                         ₹1,180' \
  -annotate +200+340 'GST 5 percent                   ₹59' \
  -annotate +200+400 'Tip                             ₹50' \
  -font "$FONT_BOLD" -pointsize 40 -annotate +200+500 'Total                       ₹1,289' \
  -fill '#B5470F' -draw 'roundrectangle 200,620 620,710 12,12' \
  -font "$FONT_BOLD" -fill '#FFFDF8' -pointsize 32 -annotate +250+675 'Pay with UPI' \
  -font "$FONT_REG" -fill '#2A1A0C' -pointsize 28 -annotate +200+760 'juniper.demo@example' \
  -font "$FONT_BOLD" -pointsize 52 -annotate +1100+300 'Pay at the table.' \
  -font "$FONT_REG" -pointsize 32 \
  -annotate +1100+390 'UPI, card, cash or transfer.' \
  -annotate +1100+450 'Demo payments are simulated.'

# 6. Come back: loyalty.
scene 06-loop xc:'#1C140E' \
  -fill '#F2B33D' -draw 'roundrectangle 160,180 860,900 24,24' \
  -font "$FONT_BOLD" -fill '#2A1A0C' -gravity northwest \
  -pointsize 36 -annotate +220+250 'LOYALTY CARD' \
  -pointsize 72 -annotate +220+340 '3 / 5 visits' \
  -font "$FONT_REG" -pointsize 30 -annotate +220+450 'Stamp after a paid visit.' \
  -annotate +220+500 'One spin of the wheel.' \
  -fill '#2A1A0C' -draw 'circle 510,720 510,640' \
  -font "$FONT_BOLD" -fill '#F7E2B5' -pointsize 52 \
  -annotate +980+300 'Bring them back.' \
  -font "$FONT_REG" -pointsize 32 \
  -annotate +980+400 'Consent first, then a stamp,' \
  -annotate +980+450 'a review ask, and WhatsApp' \
  -annotate +980+500 'offers only if they opted in.'

# 7. Cafeteria counters.
scene 07-cafe xc:'#F7F1E6' \
  -font "$FONT_BOLD" -fill '#2A1A0C' -gravity northwest \
  -pointsize 36 -annotate +120+120 'NORTH CAMPUS CANTEEN' \
  -pointsize 64 -annotate +120+190 'Pickup tokens, meal rules.' \
  -fill '#FFFDF8' -draw 'roundrectangle 120,320 680,900 18,18' \
  -draw 'roundrectangle 740,320 1300,900 18,18' \
  -draw 'roundrectangle 1360,320 1800,900 18,18' \
  -fill '#2A1A0C' -font "$FONT_BOLD" -pointsize 32 \
  -annotate +160+380 'South Indian' \
  -annotate +780+380 'Chai and snacks' \
  -annotate +1400+380 'Salad bar' \
  -font "$FONT_REG" -pointsize 28 \
  -annotate +160+460 'Idli sambar     ₹40' \
  -annotate +160+520 'Masala dosa     ₹70' \
  -annotate +160+580 'Filter coffee   ₹25' \
  -annotate +780+460 'Cutting chai    ₹15' \
  -annotate +780+520 'Samosa          ₹20' \
  -annotate +780+580 'Vada pav        ₹30' \
  -annotate +1400+460 'Sprout bowl     ₹80' \
  -annotate +1400+520 'Buttermilk      ₹20' \
  -font "$FONT_BOLD" -fill '#B5470F' -pointsize 28 \
  -annotate +160+800 'EMP001  ·  staff meal' \
  -annotate +780+800 'Token  ·  counter pay' \
  -annotate +1400+800 'Subsidy applied'

# 8. End card.
scene 08-end xc:'#F2B33D' \
  -font "$FONT_BOLD" -fill '#2A1A0C' -gravity center \
  -pointsize 48 -annotate +0-180 'DineLoop' \
  -pointsize 78 -annotate +0-40 'Try the live demo.' \
  -font "$FONT_REG" -pointsize 36 -annotate +0+80 'Restaurant tables and campus counters.' \
  -font "$FONT_BOLD" -pointsize 40 -annotate +0+200 'dineloop.craftlayer.store'

make_clip() {
  local src="$1"
  local dest="$2"
  ffmpeg -y -loop 1 -i "$src" -vf "scale=1920:1080,zoompan=z='min(1.06,1+0.0007*on)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=90:s=1920x1080:fps=30,format=yuv420p" -t 3 -an "$dest" >/dev/null 2>&1
}

i=1
for png in "$WORK"/0{1,2,3,4,5,6,7,8}-*.png; do
  make_clip "$png" "$WORK/clips/clip$(printf '%02d' "$i").mp4"
  i=$((i + 1))
done

# Crossfade the eight 3s clips into one ~22s film.
ffmpeg -y \
  -i "$WORK/clips/clip01.mp4" -i "$WORK/clips/clip02.mp4" -i "$WORK/clips/clip03.mp4" -i "$WORK/clips/clip04.mp4" \
  -i "$WORK/clips/clip05.mp4" -i "$WORK/clips/clip06.mp4" -i "$WORK/clips/clip07.mp4" -i "$WORK/clips/clip08.mp4" \
  -filter_complex "\
[0][1]xfade=transition=fade:duration=0.35:offset=2.65[v1];\
[v1][2]xfade=transition=fade:duration=0.35:offset=5.30[v2];\
[v2][3]xfade=transition=fade:duration=0.35:offset=7.95[v3];\
[v3][4]xfade=transition=fade:duration=0.35:offset=10.60[v4];\
[v4][5]xfade=transition=fade:duration=0.35:offset=13.25[v5];\
[v5][6]xfade=transition=fade:duration=0.35:offset=15.90[v6];\
[v6][7]xfade=transition=fade:duration=0.35:offset=18.55[v7]" \
  -map '[v7]' -c:v libx264 -pix_fmt yuv420p -profile:v high -crf 23 -movflags +faststart -an \
  "$OUT_DIR/dineloop-intro.mp4"

convert "$WORK/01-open.png" -quality 82 "$OUT_DIR/dineloop-intro.jpg"
ffprobe -v error -show_entries format=duration,size -of default=nw=1 "$OUT_DIR/dineloop-intro.mp4"
ls -lh "$OUT_DIR/dineloop-intro.mp4" "$OUT_DIR/dineloop-intro.jpg"
rm -rf "$WORK"
