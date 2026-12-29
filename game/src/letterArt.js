// Keep the attachment in the letter material, separate from camera photos.
export function letterArt(flock){
 const sheep=(x,y,size)=>`<g transform="translate(${x} ${y}) scale(${size})">
  <ellipse cy="21" rx="27" ry="5" fill="#486448" opacity=".5"/>
  <path d="M-13 6V20 M-7 8V19 M9 6V20 M15 5V18" stroke="#654736" stroke-width="4" stroke-linecap="round"/>
  <path fill="#fff5d8" stroke="#dccaa8" d="M-21 0Q-26-9-16-12Q-10-21-2-17Q8-23 16-14Q26-14 22-4Q27 4 16 9Q13 16 1 12Q-10 16-14 10Q-25 10-21 0Z"/>
  <path d="M13-1Q20 4 26-3" stroke="#b94930" fill="none" stroke-width="4"/>
  <circle cx="21" cy="5" r="3" fill="#f5b839"/>
  <ellipse cx="21" cy="-9" rx="8" ry="10" fill="#684734"/>
  <ellipse cx="11" cy="-12" rx="6" ry="3" fill="#80563d"/>
  <ellipse cx="30" cy="-12" rx="5" ry="3" fill="#80563d"/>
  <ellipse cx="20" cy="-17" rx="9" ry="4" fill="#fff7df"/>
  <circle cx="24" cy="-10" r="1.3" fill="#fffbe9"/>
 </g>`
 return `<svg viewBox="0 0 200 134" aria-hidden="true">
 <rect x="1" y="1" rx="4" width="198" height="132" fill="#fffaf0" stroke="#d7bb94"/>
 ${flock?`<path fill="#9acad4" d="M9 9H191V115H9Z"/>
 <path fill="#6e8495" d="M9 51L49 22L70 39L102 14L149 48L175 22L191 56V92H9Z"/>
 <path fill="#fffaf1" d="M30 36L49 22L65 35L49 31L42 36L41 32ZM79 32L102 14L128 33L110 26L106 31L101 23L92 31Z"/>
 <path d="M9 57Q52 39 95 58T191 53V115H9Z" fill="#8da661"/>
 <path d="M9 88Q61 58 131 76T191 67V115H9Z" fill="#b6bd65"/>
 ${sheep(144,62,.5)}${sheep(45,68,.7)}${sheep(94,85,1.23)}`:
 '<path d="M12 12H188V121H12Z" fill="#f3daaf"/><path stroke="#b38760" stroke-width="2" fill="none" d="M12 12L100 81 188 12M12 121L82 67M188 121L118 67"/><circle fill="#a34836" cx="100" cy="76" r="16"/><path fill="#f7d19b" d="M94 80Q96 65 100 65Q104 65 106 80Z"/>'}
 </svg>`
}
