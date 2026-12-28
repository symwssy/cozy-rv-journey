"""Render only the collected sound effects in Chrome, without opening a save or speakers."""
from pathlib import Path
from playwright.sync_api import sync_playwright

src = Path(__file__).resolve().parent / 'game' / 'src'


def serve(route):
    name = route.request.url.rsplit('/', 1)[-1]
    if name in ('audio.js', 'fieldAudio.js'):
        route.fulfill(path=src / name, content_type='text/javascript')
    else:
        route.fulfill(body='<!doctype html>', content_type='text/html')


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', headless=True)
    page = browser.new_page()
    page.route('**/*', serve)
    page.goto('https://audio.local/')
    metrics = page.evaluate("""async () => {
      const {CozyAudio} = await import('/audio.js')
      function harness() {
        const audio = new CozyAudio()
        audio.ctx = new OfflineAudioContext(1, 5 * 48000, 48000)
        audio.masterGain = audio.ctx.createGain()
        audio.masterGain.connect(audio.ctx.destination)
        audio._ensureCtx = () => {} // Skip noise loops, timers and the live sound output.
        audio.masterEnabled = true
        return audio
      }
      function check(ok, message) { if (!ok) throw Error(message) }
      const muted = new CozyAudio()
      check(!muted.fieldRecording(0) && !muted.ctx,'disabled master')
      const radio = harness()
      radio._playRadioChord = () => {}
      check(!radio.fieldRecording(5) && !radio.fieldRecording(-1),'invalid chapter')
      check(!radio.unlockStation('missing'),'invalid station')
      check(radio.nextStation().id === 'autumn_lofi','default station list')
      for (const id of ['tape_city','tape_folk']) {
        check(radio.unlockStation(id) && !radio.unlockStation(id),'unlock once')
        check(radio.nextStation().id === id,'station is playable')
      }
      check(new CozyAudio().unlockStation('tape_city'),'isolated saves')
      const metrics = {}
      let previous
      for (const kind of [0,1,2,3,4,'pour']) {
        const a = harness()
        if (kind === 'pour') a.playSfx(kind)
        else {
          check(a.fieldRecording(kind),'chapter rejected')
          const first = a._recording.buffer
          check(a.fieldRecording(kind) && first === a._recording.buffer,'reuse tape')
        }
        const samples = (await a.ctx.startRendering()).getChannelData(0)
        const duration = kind === 'pour' ? 1.18 : 4.3
        let energy = 0, peak = 0, difference = 0
        for (let i = 0; i < samples.length; i++) {
          energy += samples[i] ** 2
          peak = Math.max(peak,Math.abs(samples[i]))
          if (previous) difference += (samples[i]-previous[i]) ** 2
          if (i > (duration + .01) * 48000) check(samples[i] === 0,'tail kept playing')
        }
        check(energy > 1 && peak < .65,'silent or clipping effect')
        if (previous) check(difference > 1,'duplicate effect')
        metrics[kind] = {rms:Math.sqrt(energy/(duration*48000)).toFixed(4),peak:peak.toFixed(4)}
        previous = samples
      }
      return metrics
    }""")
    print('PASS', metrics)
    browser.close()
