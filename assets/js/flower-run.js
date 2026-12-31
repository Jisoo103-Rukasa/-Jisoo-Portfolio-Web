const recordKey = 'shumon.flower.best.v1';

let sessionBest = 0;

export function openRun(play) {
  if (document.getElementById('flowerRun')) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'flowerRun';
  dialog.setAttribute('aria-labelledby','frTitle');
  dialog.innerHTML = `<header><b id="frTitle">小灰尘 · 花路跳跳</b>
    <button hidden>暂停</button><button aria-label="退出游戏">退出</button></header>
    <div class="fr-score"><span>本局 <b>0</b> 米</span><span>本地最佳 <b>0</b> 米</span></div>
    <canvas aria-label="花路跑道，跳过花盆和水洼，从风铃下方通过"></canvas>
    <div class="fr-hint" role="status"></div><button class="fr-action" autofocus>开始游戏</button>
    <footer class="fr-credit">角色形象：SHUMON（小灰尘）官方公开素材，来源：<a href="https://shumontopia.com/" target="_blank" rel="noopener noreferrer">SHUMON 官网</a>。用户已确认使用授权。版权归原权利人所有，本小游戏为非官方粉丝创作。</footer>`;
  document.body.append(dialog);
  const [pause,exit,action] = dialog.querySelectorAll('button');
  const [score,record] = dialog.querySelectorAll('.fr-score b');
  const hint = dialog.querySelector('.fr-hint');
  const canvas = dialog.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const minimal = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const events = new AbortController();
  const on = (el,type,fn) => el.addEventListener(type,fn,{signal:events.signal});
  let best = sessionBest;
  try { best = Math.max(best, Number(localStorage.getItem(recordKey)) || 0); } catch {}
  record.textContent = best;
  let dirty = false, lastSave = -Infinity, newRecord, noticeUntil;
  const guide = '跳过花盆和水洼 · 从风铃下方走';
  const advice = {
    pot:'撞到花盆了，靠近时起跳',
    pool:'踩到水洼了，跳过整片水洼',
    chime:'碰到风铃了，留在地面从下方走'
  };

  function saveBest() {
    if (!dirty) return;
    try {
      const stored = Number(localStorage.getItem(recordKey)) || 0;
      if (best > stored) localStorage.setItem(recordKey,String(best));
      dirty = false;
    } catch {} // Keep the session record even when storage is unavailable.
  }

  let state, width, frame, previous, distance = 0, air = 0, height = 0, obstacles = [];
  const hero = play.parentElement.querySelector('img');
  hero.loading = 'eager';
  on(hero,'load',draw);
  const [happy,surprised] = [2,3].map(n => {
    const image = new Image();
    on(image,'load',draw);
    image.src = hero.src.replace('001.png','00'+n+'.png');
    return image;
  });
  // Two ground obstacles introduce jumping before the first chime.
  const pattern = ['pot','pool','chime','pot','pool','chime','pool','chime'];
  const x = 108, floor = 264;

  function change(next, cause) {
    if (next === 'paused' || next === 'end') saveBest();
    cancelAnimationFrame(frame);
    state = next;
    pause.hidden = state !== 'run';
    action.textContent = {ready:'开始游戏',run:'点一下·跳跃',paused:'继续',end:'再来一局'}[state];
    hint.textContent = {ready:guide,run:'空格或轻点画面跳跃 · 风铃下方走',
      paused:'已暂停 · 准备好再继续吧',end:advice[cause]}[state];
    action.focus({preventScroll:true});
    draw();
    if (state === 'run') {
      previous = performance.now();
      frame = requestAnimationFrame(step);
    }
  }

  function startOrJump() {
    if (document.hidden) return;
    if (state === 'run') {
      if (!air) air = 0.001;
      return;
    }
    if (state !== 'paused') {
      distance = air = height = 0;
      newRecord = false;
      noticeUntil = 0;
      score.textContent = '0';
      obstacles = [{at:1030,index:0,kind:pattern[0]}];
    }
    change('run');
  }

  const speedAt = d => Math.min(360,270+d*.006);

  function step(now) {
    const dt = Math.min(.035,Math.max(0,(now-previous)/1000));
    previous = now;
    distance += dt * speedAt(distance);
    const metres = Math.floor(distance/24);
    if (metres !== Number(score.textContent)) {
      score.textContent = metres;
      const milestone = [50,100,200].includes(metres);
      const firstBest = metres > best && !newRecord;
      if (metres > best) {
        sessionBest = best = metres;
        record.textContent = best;
        dirty = newRecord = true;
        if (now-lastSave >= 1000) {
          lastSave = now;
          saveBest();
        }
      }
      if (milestone || firstBest) {
        hint.textContent = '✿ ' + (milestone ? metres+' 米达成 ' : '') + (firstBest ? '刷新纪录！' : '');
        noticeUntil = now + 1400;
      }
    }
    if (noticeUntil && now >= noticeUntil) {
      noticeUntil = 0;
      hint.textContent = guide;
    }
    if (air) {
      air += dt;
      if (air >= .84) air = 0;
      height = 440 * (air/.84) * (1-air/.84);
    }
    const last = obstacles.at(-1);
    if (last.at-distance < 850) {
      const index = (last.index+1)%pattern.length;
      // Allow more recovery distance as speed rises, from 505 to 586 units.
      const gap = 505 + .9*(speedAt(last.at)-270);
      obstacles.push({at:last.at+gap+Math.random()*145,index,kind:pattern[index]});
    }
    if (obstacles[0].at-distance < -200) obstacles.shift();
    for (const item of obstacles) {
      // Collision uses the jump arc only, independent of the visible pose.
      const dx = Math.abs(item.at-distance);
      const hit = item.kind === 'chime' ? dx < 42 && height > 48 :
        item.kind === 'pot' ? dx < 42 && height < 36 : dx < 54 && height < 7;
      if (hit) {
        change('end',item.kind);
        return;
      }
    }
    draw();
    frame = requestAnimationFrame(step);
  }

  function oval(cx,cy,rx,ry,color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx,cy,rx,ry,0,0,2*Math.PI);
    ctx.fill();
  }
  function flower(cx,cy,r,color) {
    for(let k=0;k<5;k++) {
      const angle = k*Math.PI*.4;
      oval(cx+r*Math.sin(angle),cy-r*Math.cos(angle),r*.74,r*.74,color);
    }
    oval(cx,cy,r*.58,r*.58,'#ffcd65');
  }
  const pool = new Path2D('M-43 1 Q-44 -5 -22 -6 C-17 -16 12 -12 17 -7 Q48 -8 39 0 C52 8 19 8 12 7 Q-9 16 -23 7 Q-43 9 -43 1Z');
  const ripples = new Path2D('M-31 0 Q-21 5 -10 0 M-9 -5 Q0 -2 8 -5 M9 1 Q18 5 28 0');
  function draw() {
    const drift = minimal ? 0 : distance;
    const sky = ctx.createLinearGradient(0,0,0,230);
    sky.addColorStop(0,'#c9e9e5');
    sky.addColorStop(1,'#fff3d7');
    ctx.fillStyle = sky;
    ctx.fillRect(0,0,width,340);
    oval(width*.71,68,40,40,'#fff2bc');
    for(let i=0;i<width+450;i+=330) {
      const u=i-drift*.07%330;
      oval(u,78,65,13,'#fffaf0');
      oval(u-18,65,26,22,'#fffaf0');
      oval(u+16,60,24,29,'#fffaf0');
      oval(u+50,239,235,99,'#acd7bb');
      oval(u+180,237,190,65,'#86c4ac');
    }
    for(let i=0;i<width+550;i+=455) {
      const u=i+250-drift*.25%455;
      ctx.fillStyle='#ae7562';
      ctx.fillRect(u-7,137,14,96);
      for(const [a,b,r] of [[0,105,56],[-43,136,43],[42,131,47],[0,148,40]]) {
        oval(u+a,b+9,r,r,'#eb99a4');
        oval(u+a,b,r,r,'#ffb9c0');
        flower(u+a-12,b-18,7,'#ffe1d9');
      }
    }
    ctx.fillStyle='#85bf87';
    ctx.fillRect(0,226,width,114);
    ctx.fillStyle='#ffe3b8';
    ctx.fillRect(0,246,width,54);
    for(let i=0;i<width+135;i+=120) {
      const u=i-distance%120;
      oval(u,285,11,3,'#efbf94');
      oval(u+60,256,6,2,'#efbf94');
      flower(u+18,232,5,'#fff9dc');
      flower(u+76,311,9,'#ffabb6');
      flower(u+97,322,6,'#fffaf2');
    }
    for (const item of obstacles) {
      const u = x+item.at-distance;
      if (item.kind === 'chime') {
        ctx.save();
        ctx.translate(u,0);
        ctx.fillStyle='#502951';
        ctx.fillRect(-2,0,4,94);
        oval(0,76,7,7,'#502951');
        oval(0,76,4,4,'#ffdc82');
        oval(0,130,9,10,'#502951');
        oval(0,130,6,7,'#ffd46f');
        ctx.beginPath();
        ctx.moveTo(-30,121);
        ctx.bezierCurveTo(-18,110,-29,84,0,84);
        ctx.bezierCurveTo(29,84,18,110,30,121);
        ctx.closePath();
        ctx.fillStyle='#ffbb4c';
        ctx.fill();
        ctx.strokeStyle='#502951';
        ctx.lineWidth=4;
        ctx.stroke();
        ctx.fillStyle='#502951';
        ctx.fillRect(-23,111,46,4);
        oval(-10,99,4,7,'#fff5c4');
        ctx.restore();
      } else if (item.kind === 'pot') {
        oval(u,267,31,5,'#dbac83');
        ctx.fillStyle='#a44736';
        ctx.beginPath();
        ctx.moveTo(u-22,231); ctx.lineTo(u+22,231);
        ctx.lineTo(u+16,265); ctx.lineTo(u-16,265); ctx.fill();
        ctx.fillStyle='#df6c45';
        ctx.fillRect(u-25,225,50,11);
        flower(u,215,9,'#ae2453');
        oval(u-16,220,10,5,'#287653');
        oval(u+16,220,10,5,'#287653');
      } else {
        ctx.save();
        ctx.translate(u,263);
        ctx.translate(0,4);
        ctx.fillStyle = '#be906f';
        ctx.fill(pool);
        ctx.translate(0,-4);
        ctx.fillStyle = '#65b5cf';
        ctx.fill(pool);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#356e89';
        ctx.stroke(pool);
        ctx.strokeStyle = '#e3faff';
        ctx.stroke(ripples);
        ctx.restore();
      }
    }
    oval(x,floor+3,36-height*.12,6,'#99563f47');
    const stride = drift/37;
    const pose = state === 'end' ? surprised : air || drift%860 > 610 ? happy : hero;
    const sprite = pose.naturalWidth ? pose : hero;
    if (sprite.naturalWidth) {
      const h = 94*sprite.naturalHeight/sprite.naturalWidth;
      const bob = air ? 0 : Math.abs(Math.sin(stride))*5;
      ctx.save();
      ctx.translate(x,floor-height-bob+4-h/2);
      if (!minimal) ctx.rotate(air ? -.16*Math.sin(Math.PI*air/.84) : .05*Math.sin(stride));
      ctx.drawImage(sprite,-47,-h/2,94,h);
      ctx.restore();
    }
  }

  function resize() {
    width = canvas.clientWidth*340/canvas.clientHeight;
    const scale = Math.min(devicePixelRatio,2);
    canvas.width = canvas.clientWidth*scale;
    canvas.height = canvas.clientHeight*scale;
    ctx.setTransform(canvas.width/width,0,0,canvas.height/340,0,0);
    draw();
  }
  function close() {
    saveBest();
    events.abort();
    cancelAnimationFrame(frame);
    observer.disconnect();
    dialog.close();
    dialog.remove();
    if (play.isConnected) play.focus({preventScroll:true});
  }
  const observer = new MutationObserver(() => { if (!play.isConnected) close(); });
  observer.observe(play.closest('main'),{childList:true});
  on(window,'popstate',close);
  on(window,'pagehide',close);
  on(window,'resize',resize);
  on(document,'visibilitychange',() => {
    if (!document.hidden) return;
    if (state === 'run') change('paused');
    else saveBest();
  });
  on(dialog,'cancel',e => { e.preventDefault(); close(); });
  on(exit,'click',close);
  on(pause,'click',() => change('paused'));
  on(action,'click',startOrJump);
  on(canvas,'click',() => { if (state === 'run') startOrJump(); });
  on(dialog,'keydown',e => {
    e.stopPropagation();
    if (e.code === 'Space' && ![pause,exit].includes(e.target)) {
      e.preventDefault();
      if (!e.repeat) startOrJump();
    }
  });
  dialog.showModal();
  resize();
  change('ready');
}
