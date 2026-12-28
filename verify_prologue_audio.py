"""Exercise scene fades with an offline Chrome graph. Never opens a speaker or save."""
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
      const check = (ok, message) => { if (!ok) throw Error(message) }
      const sr = 48000, ctx = new OfflineAudioContext(1, 14 * sr, sr)
      window.AudioContext = function () { return ctx }
      const audio = new CozyAudio()
      audio.prologue('office')
      check(!audio.ctx && !audio.masterEnabled, 'scene did not wait for a user gesture')
      audio.channels.gravel.level = 0
      audio.enableMaster(true)
      // OfflineAudioContext uses suspend/resume as a deterministic test clock.
      audio._ensureCtx = () => {}
      audio._intervals.forEach(clearInterval)
      const changes = [
        [1.25, () => audio.playSfx('pack')],
        [2.5, () => audio.prologue('door')],
        [3.7, () => audio.prologue('road')],
        [4.6, () => {
          const source = audio._sceneSound.source
          audio.prologue('road')
          check(audio._sceneSound.source === source, 'repeated call restarted rain loop')
          check(Math.abs(audio.wiperPhase(6) - .9 * 3.45) < .02, 'wiper drift')
        }],
        [6, () => audio.prologue('tunnel')],
        [7.4, () => {
          check(audio.chordStep === 0,'radio started during the prologue')
          audio.prologue('clear')
        }],
        [10.7, () => audio.prologue('off')],
        [11.2, () => audio.prologue('office')],
        [11.85, () => audio.enableMaster(false)],
        [12.1, () => {
          audio.playSfx('pack')
          audio.playSfx('clack')
          audio.prologue('road')
          check(!audio.masterEnabled, 'transition overrode explicit mute')
        }],
        [13, () => audio.enableMaster(true)]
      ]
      const events = changes.map(([at, fn]) => ctx.suspend(at).then(() => {fn();return ctx.resume()}))
      const render = ctx.startRendering()
      await Promise.all(events)
      const pcm = (await render).getChannelData(0)
      function windowMetrics(start,end) {
        let power = 0, brightness = 0, peak = 0
        for (let i = Math.floor(start*sr); i < Math.floor(end*sr); i++) {
          power += pcm[i] ** 2
          brightness += (pcm[i]-pcm[i-1]) ** 2
          peak = Math.max(peak, Math.abs(pcm[i]))
        }
        return {rms:Math.sqrt(power/((end-start)*sr)), edge:Math.sqrt(brightness/(power||1)),peak}
      }
      const stats = {
        office:windowMetrics(.55,1.23),pack:windowMetrics(1.26,2.2),door:windowMetrics(2.8,3.6),
        road:windowMetrics(4.3,5.95),tunnel:windowMetrics(6.5,7.35),clear:windowMetrics(8.2,9.7),
        off:windowMetrics(10.83,11.15), muted:windowMetrics(12.05,12.99), resumed:windowMetrics(13.55,13.98)
      }
      for (const [name,m] of Object.entries(stats)) {
        if (name==='off'||name==='muted') check(m.peak < .00001, name + ' leaks sound')
        else check(m.rms>.003 && m.peak<.7, name+' is silent or clips')
      }
      check(stats.door.rms > stats.office.rms*1.6, 'missing door swell')
      check(stats.door.edge > stats.office.edge*1.5, 'missing rain brightness')
      check(stats.road.edge > stats.tunnel.edge*1.5, 'rain audible inside tunnel')
      check(stats.pack.peak > stats.office.peak, 'cardboard not audible')
      check(audio._samples.size===6,'duplicate cached scene samples')
      // Compare the exact same tape with and without the ear cups, then sample
      // two non-musical test tones on the vehicle mix for an objective cutoff.
      async function hear(wearing, tape) {
        const c = new OfflineAudioContext(1, 6 * sr, sr)
        window.AudioContext = function () { return c }
        const a = new CozyAudio()
        a.radioOn = false
        a.channels.gravel.level = 0
        a.setWindowOpen(true)
        a.setHeadphones(wearing)
        a.enableMaster(true)
        a._ensureCtx = () => {}
        a._intervals.forEach(clearInterval)
        if (tape) a.fieldRecording(0)
        else {
          for (const hz of [200, 5200]) {
            const osc = c.createOscillator()
            osc.frequency.value = hz
            osc.connect(a._travelGain)
            osc.start()
          }
        }
        const closed = c.suspend(3).then(() => {
          check(a.windowFilter.frequency.value > 13950, 'open window lost')
          a.setWindowOpen(false)
          return c.resume()
        })
        const restore = c.suspend(4.5).then(() => {
          a.setHeadphones(false)
          check(a.masterEnabled && !a.radioOn, 'listeners changed the player controls')
          return c.resume()
        })
        const rendered = c.startRendering()
        await Promise.all([closed, restore])
        const samples = (await rendered).getChannelData(0)
        check(Math.abs(a.windowFilter.frequency.value - 2200) < 10, 'closed window lost')
        return samples
      }
      const bare = await hear(false,true), worn = await hear(true,true)
      check(bare.every((s,i)=>s===worn[i]), 'tape muffled by headset')
      const mix = await hear(true,false)
      function level(hz,start) {
        let acc = 0
        for (let i = start*sr; i < (start+.25)*sr; i++) acc += mix[i]*Math.sin(2*Math.PI*hz*i/sr)
        return Math.abs(acc)*8/sr
      }
      const bass = level(200,2), treble = level(5200,2), restored = level(5200,5.6)
      check(bass>.1 && bass<.3 && treble<bass*.05 && restored>.85,'headphone filter or gain')
      stats.headphones = {bass,treble,restored}
      return JSON.parse(JSON.stringify(stats, (_,x)=>typeof x==='number'?+x.toFixed(5):x))
    }""")
    print('PASS', metrics)
    browser.close()
