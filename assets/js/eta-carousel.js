// <eta-carousel src="file.pdf" interval="3800"> — renders each PDF page to a canvas and auto-rotates.
(function () {
  class EtaCarousel extends HTMLElement {
    connectedCallback() {
      if (this.__inited) return;
      this.__inited = true;
      Object.assign(this.style, { display: 'block', position: 'relative', width: '100%', height: '100%', overflow: 'hidden' });
      this.innerHTML = '<div style="position:absolute;inset:0;display:grid;place-items:center;font:12px system-ui,sans-serif;color:#8a8a8a">Loading showcase…</div>';
      const watchdog = setTimeout(() => {
        if (!this.__loaded) this.innerHTML = '<div style="position:absolute;inset:0;display:grid;place-items:center;font:12px system-ui,sans-serif;color:#8a8a8a">Showcase unavailable</div>';
      }, 10000);
      this.init().then(() => { this.__loaded = true; clearTimeout(watchdog); }).catch((e) => {
        clearTimeout(watchdog);
        this.innerHTML = '<div style="position:absolute;inset:0;display:grid;place-items:center;font:12px system-ui,sans-serif;color:#8a8a8a">Showcase unavailable</div>';
        console.warn('eta-carousel:', e);
      });
    }
    disconnectedCallback() { if (this.__timer) clearInterval(this.__timer); }
    async init() {
      const pdfjs = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
      const src = encodeURI(this.getAttribute('src') || 'uploads/CS5120 course showcase.pdf');
      const doc = await pdfjs.getDocument({ url: src }).promise;
      const n = doc.numPages;
      const boxH = this.clientHeight || 220;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const frames = [];
      for (let i = 1; i <= n; i++) {
        const page = await doc.getPage(i);
        const vp1 = page.getViewport({ scale: 1 });
        const scale = (boxH * dpr * 1.15) / vp1.height;
        const vp = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = vp.width; canvas.height = vp.height;
        await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp, intent: 'print' }).promise;
        Object.assign(canvas.style, {
          position: 'absolute', inset: '0', width: '100%', height: '100%',
          objectFit: 'contain', opacity: i === 1 ? '1' : '0', transition: 'opacity .5s ease'
        });
        frames.push(canvas);
      }
      this.innerHTML = '';
      frames.forEach((c) => this.appendChild(c));
      const dotsWrap = document.createElement('div');
      Object.assign(dotsWrap.style, { position: 'absolute', bottom: '6px', left: '0', right: '0', display: 'flex', gap: '5px', justifyContent: 'center' });
      const dots = frames.map((_, i) => {
        const d = document.createElement('span');
        Object.assign(d.style, { width: i === 0 ? '16px' : '5px', height: '5px', borderRadius: '99px', background: i === 0 ? '#cb743a' : 'rgba(120,120,120,.35)', transition: 'all .3s', cursor: 'pointer' });
        dotsWrap.appendChild(d);
        return d;
      });
      this.appendChild(dotsWrap);
      let cur = 0;
      const show = (i, manual) => {
        frames[cur].style.opacity = '0';
        dots[cur].style.width = '5px'; dots[cur].style.background = 'rgba(120,120,120,.35)';
        cur = ((i % frames.length) + frames.length) % frames.length;
        frames[cur].style.opacity = '1';
        dots[cur].style.width = '16px'; dots[cur].style.background = '#cb743a';
        if (manual) restart();
      };
      if (this.getAttribute('arrows') === 'true') {
        const mkBtn = (side, delta, char) => {
          const b = document.createElement('div');
          b.textContent = char;
          Object.assign(b.style, {
            position: 'absolute', top: '50%', [side]: '10px', transform: 'translateY(-50%)',
            width: '44px', height: '44px', borderRadius: '99px', background: 'rgba(20,20,20,.75)',
            color: '#fff', display: 'grid', placeItems: 'center', fontSize: '18px',
            cursor: 'pointer', userSelect: 'none', zIndex: '2', transition: 'background .15s, transform .15s',
            boxShadow: '0 2px 10px rgba(0,0,0,.25)'
          });
          b.onmouseenter = () => { b.style.background = '#cb743a'; b.style.transform = 'translateY(-50%) scale(1.08)'; };
          b.onmouseleave = () => { b.style.background = 'rgba(20,20,20,.75)'; b.style.transform = 'translateY(-50%)'; };
          b.onclick = () => (this.__showWrap || show)(cur + delta, true);
          this.appendChild(b);
        };
        mkBtn('left', -1, '←');
        mkBtn('right', 1, '→');
        const counter = document.createElement('div');
        Object.assign(counter.style, { position: 'absolute', top: '10px', right: '12px', background: 'rgba(20,20,20,.65)', color: '#fff', font: '600 11px system-ui,sans-serif', padding: '4px 10px', borderRadius: '99px', zIndex: '2' });
        counter.textContent = '1 / ' + frames.length;
        this.appendChild(counter);
        this.__counter = counter;
        const _show = show;
        this.__showWrap = (i, m) => { _show(i, m); counter.textContent = (cur + 1) + ' / ' + frames.length; };
      }
      const showFn = this.__showWrap || show;
      dots.forEach((d, i) => { d.onclick = () => showFn(i, true); });
      const iv = parseInt(this.getAttribute('interval') || '3800', 10);
      const restart = () => { if (this.__timer) clearInterval(this.__timer); this.__timer = setInterval(() => showFn(cur + 1), iv); };
      restart();
    }
  }
  if (!customElements.get('eta-carousel')) customElements.define('eta-carousel', EtaCarousel);
})();
