// Canvas visualization of an actual audio level when a live session or microphone preview
// is active; an illustrative animation otherwise.
export function createVisualizer(canvas, { getState = () => 'idle', getLevel = () => 0 } = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let width = 1, height = 1, raf = 0, destroyed = false;
  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    const scale = Math.min(globalThis.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  observer?.observe(canvas);
  resize();
  function draw(ms) {
    if (destroyed) return;
    const t = reduced?.matches ? 0 : ms * .001;
    const state = getState();
    const liveLevel = Math.max(0, Math.min(1, Number(getLevel()) || 0));
    const active = state === 'ready' || state === 'preview' || state === 'processing' || state === 'speaking' || state === 'listening';
    const radius = Math.max(12, Math.min(width, height) * .245);
    const cx = width / 2;
    const cy = height / 2 - 14;
    ctx.clearRect(0, 0, width, height);
    const halo = ctx.createRadialGradient(cx, cy, radius * .14, cx, cy, radius * 1.78);
    halo.addColorStop(0, active ? '#697df24d' : '#5263b82c');
    halo.addColorStop(.46, '#3e69b728');
    halo.addColorStop(1, '#19254400');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);
    for (let ring = 0; ring < 3; ring++) {
      const outer = radius * (1.12 + ring * .23) + liveLevel * radius * .18;
      ctx.strokeStyle = ring === 0 ? '#9dbbfa55' : '#8ea9dc20';
      ctx.lineWidth = ring === 0 ? 1.25 : .8;
      ctx.beginPath();
      ctx.arc(cx, cy, outer, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let dot = 0; dot < 96; dot++) {
      const angle = dot * Math.PI / 48;
      const orbit = radius * 1.38 + Math.sin(angle * 5 + t * .9) * radius * .045;
      ctx.fillStyle = dot % 8 === 0 ? '#afcdf4ae' : '#88b2e035';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(angle) * orbit, cy + Math.sin(angle) * orbit, dot % 8 === 0 ? 1.7 : 1, 0, Math.PI * 2);
      ctx.fill();
    }
    const gradient = ctx.createRadialGradient(cx-radius*.2, cy-radius*.3, 0, cx, cy, radius*1.12);
    gradient.addColorStop(0,'#a1acff');
    gradient.addColorStop(.35,'#697ce6');
    gradient.addColorStop(.7,'#283b82');
    gradient.addColorStop(1,'#13233d');
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = gradient; ctx.fillRect(cx-radius,cy-radius,radius*2,radius*2);
    for (let wave=0; wave<15; wave++) {
      const yBase = cy + (wave-7)*radius*.145;
      ctx.beginPath();
      const amp = radius*(.065 + liveLevel*.18)*(1 + (active ? .6 : 0));
      for (let x=cx-radius*1.1; x<=cx+radius*1.1; x+=3) {
        const y = yBase + Math.sin((x-cx)*.032 + wave*.34+t*(active?1.9:.65))*amp
          + Math.cos((x-cx)*.055-wave*.23+t*.55)*amp*.38;
        if (x===cx-radius*1.1) ctx.moveTo(x,y);
        else ctx.lineTo(x,y);
      }
      ctx.strokeStyle = wave%3===0 ? '#e2f5ff86' : '#91e6ec38';
      ctx.lineWidth = wave%3===0 ? 1.3 : .9;
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = '#b6d4ff86';ctx.lineWidth=1.25;
    ctx.beginPath();ctx.arc(cx,cy,radius,0,Math.PI*2);ctx.stroke();
    const bars = 29;
    for (let i=0;i<bars;i++) {
      const centerFactor = 1-Math.abs(i-(bars-1)/2)/((bars-1)/2);
      const modulation = Math.sin(i*.86 + t*2.5)*.5+.5;
      const barHeight = Math.max(4,(radius*.28+liveLevel*radius*.8)*centerFactor*(.35+modulation*.65));
      const x = cx+(i-(bars-1)/2)*radius*.053;
      ctx.strokeStyle = i%4===0 ? '#e0fbff' : '#bae1ffbb';
      ctx.lineWidth=2;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(x,cy-barHeight/2);ctx.lineTo(x,cy+barHeight/2);ctx.stroke();
    }
    raf = requestAnimationFrame(draw);
  }
  raf = requestAnimationFrame(draw);
  return () => { destroyed=true; cancelAnimationFrame(raf); observer?.disconnect(); };
}

// Microphone preview only: no recording, speaker connection, or network calls.
export class MicrophonePreview {
  #stream = null;
  #context = null;
  #analyser = null;
  #source = null;
  #buffer = null;
  #generation = 0;

  async start() {
    const cleanup = this.stop();
    const attempt = ++this.#generation;
    await cleanup;
    if (attempt !== this.#generation) return false;
    if (!navigator.mediaDevices?.getUserMedia || !globalThis.AudioContext) {
      throw new Error('Microphone preview requires a supported browser over HTTPS or localhost.');
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (attempt !== this.#generation) { stream.getTracks().forEach(track => track.stop()); return false; }
      // stop() must own the stream even if resume() stalls or rejects.
      this.#stream = stream;
      const context = new AudioContext();
      this.#context = context;
      await context.resume();
      if (attempt !== this.#generation) return false;
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      this.#source = source;
      this.#analyser = analyser;
      this.#buffer = new Uint8Array(analyser.fftSize);
      return true;
    } catch (error) {
      if (attempt !== this.#generation) return false;
      await this.stop();
      throw error;
    }
  }
  level() {
    if (!this.#analyser || !this.#buffer) return 0;
    this.#analyser.getByteTimeDomainData(this.#buffer);
    let sum = 0;
    for (const sample of this.#buffer) sum += ((sample-128)/128)**2;
    return Math.min(1, Math.sqrt(sum/this.#buffer.length)*5);
  }
  async stop() {
    this.#generation++;
    const context = this.#context, stream = this.#stream, source = this.#source;
    this.#context = this.#stream = this.#analyser = this.#buffer = this.#source = null;
    stream?.getTracks().forEach(track => track.stop());
    source?.disconnect();
    if (context && context.state !== 'closed') await context.close().catch(() => {});
  }
}
