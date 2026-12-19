// The figure groups are also readable without JavaScript.
const chooser = document.querySelector('.comparison .filters')
if (chooser) {
  const show = selected => {
    for (const button of chooser.children) {
      const active = button === selected
      button.setAttribute('aria-pressed', String(active))
      document.getElementById(button.getAttribute('aria-controls')).hidden = !active
    }
  }
  for (const button of chooser.children) button.onclick = () => show(button)
  show(chooser.firstElementChild)
  chooser.hidden = false
}

// One pass of the revised three-sensor Arduino loop, starting at zero error.
// The first 000 branch wins. Unmatched input patterns fall back to zero.
const choices = document.querySelector('.choices')
if (choices) {
  const errors = {'100': 3, '110': 2, '111': -4, '010': 0, '001': -1, '000': -2}
  function pwm(id, raw) {
    const meter = document.getElementById(id)
    const value = Math.max(0, Math.min(255, Math.trunc(raw)))
    meter.value = value
    meter.nextElementSibling.textContent = value
  }
  for (const button of choices.children) {
    button.onclick = () => {
      for (const item of choices.children) item.setAttribute('aria-pressed', String(item === button))
      const error = errors[button.textContent] ?? 0
      const correction = 0.1 * error + (error - 0)
      document.getElementById('reading').textContent =
        'Error ' + error + ' · Correction ' + correction.toFixed(1)
      pwm('left', 100 - correction)
      pwm('right', 100 + correction)
    }
  }
}
