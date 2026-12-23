const $ = (s) => document.querySelector(s),
  panel = $('#controls'),
  out = $('#out')
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
function field(key, label, value, options) {
  let elem = Array.isArray(options)
    ? '<select>' +
      options
        .map(
          (x) =>
            '<option ' +
            (value === x ? 'selected' : '') +
            '>' +
            esc(x) +
            '</option>',
        )
        .join('') +
      '</select>'
    : options === 'area'
      ? '<textarea maxlength="12000">' + esc(value) + '</textarea>'
      : '<input ' +
        (options
          ? 'type="range" min="' +
            options.min +
            '" max="' +
            options.max +
            '" step="' +
            (options.step || 1) +
            '"'
          : 'maxlength="90"') +
        ' value="' +
        esc(value) +
        '">'
  const el = document.createElement('label')
  el.innerHTML =
    label + (options?.min != null ? '<output></output>' : '') + elem
  panel.append(el)
  const input = el.lastElementChild
  input.id = key
  input.oninput = () => {
    if (el.querySelector('output'))
      el.querySelector('output').value = input.value
    render()
  }
  if (el.querySelector('output')) el.querySelector('output').value = input.value
}
const slider = (key, label, v, min, max, step = 1) =>
  field(key, label, v, { min, max, step })
const val = (k) => $('#' + k).value,
  num = (k) => +val(k)
const hero = (t, v) =>
  '<small>' + esc(t) + '</small><strong>' + esc(v) + '</strong>'
const bar = (label, x, max = 100, display = x) =>
  '<div class="line"><span>' +
  esc(label) +
  '</span><span>' +
  esc(display) +
  '</span></div><i><b style="width:' +
  Math.min(100, Math.max(0, (100 * x) / (max || 1))) +
  '%"></b></i>'
const button = (label, fn, host = panel) => {
  let b = document.createElement('button')
  b.textContent = label
  b.onclick = fn
  host.append(b)
  return b
}
const sum = (a) => a.reduce((x, y) => x + y, 0)
function rng(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
function graph(arrays) {
  const lo = Math.min(...arrays.flat()),
    hi = Math.max(...arrays.flat())
  return (
    '<svg viewBox="0 0 500 170" role="img" aria-label="Series from first to last observation">' +
    [20, 85, 150]
      .map((y) => '<path stroke="#39505e" d="M0 ' + y + 'h500"/>')
      .join('') +
    arrays
      .map(
        (a, i) =>
          '<polyline fill="none" stroke="' +
          ['#96efd1', '#ffb684', '#9db5ff'][i] +
          '" stroke-width="3" points="' +
          a
            .map((x, j) =>
              [
                5 + (490 * j) / Math.max(1, a.length - 1),
                150 - (130 * (x - lo)) / (hi - lo || 1),
              ].join(','),
            )
            .join(' ') +
          '"/>',
      )
      .join('') +
    '</svg>'
  )
}
$('#reset').onclick = () => location.reload()

slider('range', 'Path length · m', 80, 0, 500, 5)
slider('k', 'Extinction · per km', 8, 0, 40)
slider('light', 'Signal · electrons', 80, 1, 400)
slider('read', 'Read noise · electrons', 4, 0, 30)
slider('frames', 'Independent frames averaged', 1, 1, 32)
function render() {
  const t = Math.exp((-num('range') * num('k')) / 1000),
    signal = num('light') * t,
    noise = Math.sqrt((signal + 10 + num('read') ** 2) / num('frames'))
  out.innerHTML =
    hero('Signal-to-noise ratio', (signal / noise).toFixed(2)) +
    '<canvas width="400" height="180"></canvas><small>Ideal target / noisy observation</small>' +
    bar('Transmission', 100 * t, 100, (100 * t).toFixed(1) + '%') +
    bar('Received signal', signal, 400, signal.toFixed(1) + ' e⁻')
  const ctx = out.querySelector('canvas').getContext('2d'),
    rand = rng(222)
  for (let y = 0; y < 180; y += 2)
    for (let x = 0; x < 400; x += 2) {
      let d = Math.hypot((x % 200) - 100, y - 90),
        on = d < 24 || (d > 43 && d < 54)
      let a = 10 + (on ? signal : 0),
        b =
          x < 200
            ? on
              ? 220
              : 12
            : a +
              Math.sqrt(-2 * Math.log(1 - rand())) *
                Math.cos(6.283 * rand()) *
                Math.sqrt((a + num('read') ** 2) / num('frames'))
      ctx.fillStyle = 'rgb(' + [0.44 * b, b, 0.72 * b].join() + ')'
      ctx.fillRect(x, y, 2, 2)
    }
  button(
    'Save sensor image',
    () => {
      const a = document.createElement('a')
      a.href = out.querySelector('canvas').toDataURL()
      a.download = 'observation.png'
      a.click()
    },
    out,
  )
}

render()
