import { btn } from "./ui.js";
// The rear and front pieces must be separate so that the phone can go inside.
export function walletScene(position) {
  const handset = `<g class="phone">
 <rect width="72" height="134" rx="11" fill="#131719" stroke="#c2c8c7" stroke-width="3"/>
 <rect width="66" height="128" x="3" y="3" rx="8" fill="url(#screen)"/>
 <path fill="#9cd7da" d="M3 90Q22 60 69 43V126Q69 131 63 131H9Q3 131 3 125Z"/>
 <path fill="#275275" d="M3 114Q40 78 69 92V124Q69 131 62 131H10Q3 131 3 124Z"/>
 <rect x="25" y="6" width="22" height="5" rx="2" fill="#0d121a"/>
 <path d="M8 17V86L63 12H13Q8 12 8 17" fill="white" opacity=".13"/>
 </g>`;
  // Arabic order of the captions is in, above, on, under, in front of, behind.
  const coords = [
    "translate(228 20) rotate(10 36 70)",
    "translate(215 0) scale(.8)",
    "translate(197 34) rotate(90 36 67)",
    "translate(203 149) rotate(90 36 67)",
    "translate(276 127) rotate(14 36 67)",
    "translate(300 16) rotate(11 36 67)",
  ];
  const phone = `<g transform="${coords[position]}">${handset}</g>`;
  const y = [92, 138, 136, 44, 73, 82][position];
  const wallet = `<g transform="translate(118 ${y})">
 <rect x="0" y="0" width="224" height="123" rx="13" fill="#401e15"/>
 <rect x="5" y="6" width="216" height="110" rx="8" fill="#261611"/>
 <path d="M12 6L192 13L199 49H9Z" fill="#8e8167"/>
 <path d="M21 14H205V37H20Z" fill="#e1d9bd"/></g>
 ${position === 0 ? phone : ""}
 <g transform="translate(118 ${y})">
 <rect y="24" width="224" height="111" rx="12" fill="url(#leather)" stroke="#4e2313" stroke-width="3"/>
 <rect x="6" y="30" width="212" height="99" rx="7" fill="none" stroke="#e7b986" stroke-dasharray="4 3"/>
 <rect x="164" y="59" width="66" height="40" rx="12" fill="url(#strap)" stroke="#482010" stroke-width="2"/>
 <circle cx="186" cy="79" r="9" fill="url(#brass)" stroke="#4b230a" stroke-width="2"/>
 </g>`;
  return btn(
    "motion",
    "Replay position",
    `<svg viewBox="0 0 460 285" class="position" aria-hidden="true">
 <defs>
 <linearGradient id="screen" x2=".6" y2="1"><stop stop-color="#193452"/><stop offset="1" stop-color="#4daac5"/></linearGradient>
 <linearGradient id="leather" x2=".25" y2=".9"><stop stop-color="#b46235"/><stop offset=".09" stop-color="#974524"/><stop offset="1" stop-color="#642814"/></linearGradient>
 <linearGradient id="strap" x2=".3" y2="1"><stop stop-color="#d08a54"/><stop offset="1" stop-color="#80361c"/></linearGradient>
 <radialGradient id="brass" cx=".28" cy=".28"><stop stop-color="#ffffd6"/><stop offset="1" stop-color="#aa661a"/></radialGradient>
 </defs>
 <ellipse cx="237" cy="266" rx="150" ry="8" fill="#07101c" opacity=".24"/>
 ${position === 3 || position === 5 ? phone : ""}${wallet}${[1, 2, 4].includes(position) ? phone : ""}</svg>`,
    "model",
  );
}
