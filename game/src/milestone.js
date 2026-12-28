let timer = null

export function showMilestone(notices, quiet = false) {
  const el = document.getElementById('toast')
  if (!el) return
  const lead = Array.isArray(notices) ? notices.filter(Boolean).join('　·　') : ''
  const tail = quiet
    ? '《雪线下的慢车》已自动收录，随时可以启程。'
    : '已点亮第一枚驿站星章，随时可以启程前往穗仓镇。'
  el.textContent = lead ? `${lead}　·　${tail}` : tail
  el.classList.remove('hidden')
  clearTimeout(timer)
  timer = setTimeout(() => el.classList.add('hidden'), 4800)
}
