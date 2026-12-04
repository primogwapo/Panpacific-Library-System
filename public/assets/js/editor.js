// editImage(src, ratio, outW) -> Promise<Blob|null>. Drag to move, wheel/pinch/slider to zoom.
function editImage(src, ratio, outW) {
  return new Promise(res => {
    const d = document.getElementById('ed'), img = new Image();
    let S = { rot: 0, flip: 0, zoom: 1, ox: 0, oy: 0, br: 1, ct: 1, sa: 1 }, done = null;
    img.onerror = () => res(null);
    img.onload = () => {
      const sl = (k, l, min, max, st) => `<label>${l}<input type="range" data-k="${k}" min="${min}" max="${max}" step="${st}" value="${S[k]}"></label>`;
      d.innerHTML = `<div class="dh"><span class="tile">${ic('edit')}</span><h3>Edit Image</h3><button type="button" class="x" data-close aria-label="Close">${ic('x', 18)}</button></div><hr>
<canvas class="edv" id="ecv"></canvas>
<div class="edt"><button type="button" class="btn sm grey" data-e="rot">Rotate</button><button type="button" class="btn sm grey" data-e="flip">Flip</button><button type="button" class="btn sm grey" data-e="reset">Reset</button></div>
<div class="edc">${sl('zoom', 'Zoom', 1, 3, .01)}${sl('br', 'Brightness', .5, 1.5, .01)}${sl('ct', 'Contrast', .5, 1.5, .01)}${sl('sa', 'Saturation', 0, 2, .01)}</div>
<div class="acts"><button type="button" class="btn grey" data-close>CANCEL</button><button type="button" class="btn" data-e="ok">APPLY</button></div>`;
      const cv = d.querySelector('#ecv'), W = 300, H = Math.round(W / ratio), clamp = v => Math.max(1, Math.min(3, v));
      const draw = (c, W, H) => {
        c.width = W; c.height = H;
        const x = c.getContext('2d'), o = S.rot % 2, rw = o ? img.height : img.width, rh = o ? img.width : img.height,
          sc = Math.max(W / rw, H / rh) * S.zoom, mx = Math.max(0, rw * sc - W) / 2 / W, my = Math.max(0, rh * sc - H) / 2 / H;
        S.ox = Math.max(-mx, Math.min(mx, S.ox)); S.oy = Math.max(-my, Math.min(my, S.oy));
        x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
        x.translate(W / 2 + S.ox * W, H / 2 + S.oy * H); x.scale(S.flip ? -1 : 1, 1); x.rotate(S.rot * Math.PI / 2); x.scale(sc, sc);
        x.drawImage(img, -img.width / 2, -img.height / 2);
      };
      const paint = () => {
        draw(cv, W, H); cv.style.filter = `brightness(${S.br}) contrast(${S.ct}) saturate(${S.sa})`;
        d.querySelectorAll('[data-k]').forEach(i => i.value = S[i.dataset.k]);
      };
      const P = new Map(); let pd = 0;
      const dist = () => { const v = [...P.values()]; return v.length > 1 ? Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]) : 0; };
      cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); pd = dist(); };
      cv.onpointermove = e => {
        if (!P.has(e.pointerId)) return;
        const [px, py] = P.get(e.pointerId), r = cv.getBoundingClientRect(); P.set(e.pointerId, [e.clientX, e.clientY]);
        if (P.size === 1) { S.ox += (e.clientX - px) / r.width; S.oy += (e.clientY - py) / r.height; }
        else { const n = dist(); if (pd) S.zoom = clamp(S.zoom * n / pd); pd = n; }
        paint();
      };
      cv.onpointerup = cv.onpointercancel = e => { P.delete(e.pointerId); pd = 0; };
      cv.onwheel = e => { e.preventDefault(); S.zoom = clamp(S.zoom * (e.deltaY < 0 ? 1.06 : .94)); paint(); };
      d.oninput = e => { const k = e.target.dataset.k; if (k) { S[k] = +e.target.value; paint(); } };
      d.onclick = e => {
        const b = e.target.closest('[data-e]'); if (!b) return;
        const a = b.dataset.e;
        if (a === 'rot') { S.rot = (S.rot + 1) % 4; S.ox = S.oy = 0; }
        else if (a === 'flip') S.flip = 1 - S.flip;
        else if (a === 'reset') S = { rot: 0, flip: 0, zoom: 1, ox: 0, oy: 0, br: 1, ct: 1, sa: 1 };
        else if (a === 'ok') {
          const out = document.createElement('canvas'); draw(out, outW, Math.round(outW / ratio));
          const x = out.getContext('2d'), im = x.getImageData(0, 0, out.width, out.height), p = im.data, { br, ct, sa } = S;
          for (let i = 0; i < p.length; i += 4) {
            const c = [p[i], p[i + 1], p[i + 2]].map(v => (v * br - 127.5) * ct + 127.5), l = .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
            c.forEach((v, j) => p[i + j] = l + (v - l) * sa);
          }
          x.putImageData(im, 0, 0);
          return out.toBlob(bl => { done = bl; d.close(); }, 'image/jpeg', .88);
        }
        paint();
      };
      d.onclose = () => res(done);
      paint(); d.showModal();
    };
    img.src = src;
  });
}
