let timer

export function showMilestone(notices, quiet = false) {
  // A receipt or a conversation may still be open. Don't take focus or
  // compete with its short-lived toast, even when it is in the top layer.
  const el = document.createElement('aside')
  el.id = 'milestone'
  el.setAttribute('role','status')
  const title = document.createElement('strong')
  title.textContent = notices.join('　·　')
  el.append(title,quiet ? '回访星章已补领，原来的手账仍在。' : '章末手账已自动收录，路费进度见路线册。')
  if (el.showPopover) el.popover = 'manual'
  clearTimeout(timer)
  document.getElementById('milestone')?.remove()
  document.body.append(el)
  el.showPopover?.()
  timer = setTimeout(() => el.remove(), 4800)
}
