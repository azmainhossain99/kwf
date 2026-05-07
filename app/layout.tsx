import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Khaleque Winter Festival 2025',
  description: 'Register for the Khaleque Winter Festival — food, fun & festivities.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div id="kwf-cursor" aria-hidden="true" style={{
          position:'fixed', pointerEvents:'none', zIndex:99999,
          fontSize:'20px', lineHeight:1, top:0, left:0,
          transform:'translate(-50%,-50%)',
          display:'none', userSelect:'none',
          transition:'transform 0.08s ease',
        }}>❄</div>
        <div id="kwf-trail" aria-hidden="true" style={{position:'fixed',inset:0,pointerEvents:'none',zIndex:99998,overflow:'hidden'}}/>

        <script dangerouslySetInnerHTML={{ __html: `
(function() {
  if (window.matchMedia('(pointer: coarse)').matches) return;
  var cursor = document.getElementById('kwf-cursor');
  var trail = document.getElementById('kwf-trail');
  var symbols = ['❄','❅','❆'];
  var lastTrail = 0;
  var isPointer = false;

  var style = document.createElement('style');
  style.textContent = '@keyframes trail-fade{0%{opacity:0.5;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-65%) scale(0.2)}}';
  document.head.appendChild(style);

  // Snowflake — small, gold, subtle
  var setSnow = function() {
    isPointer = false;
    if (!cursor) return;
    cursor.textContent = '❄';
    cursor.style.fontSize = '18px';
    cursor.style.color = '#D4A853';
    cursor.style.filter = 'drop-shadow(0 0 4px rgba(212,168,83,0.7))';
    cursor.style.transform = 'translate(-50%,-50%)';
  };

  // On clickable: small glowing dot — clean, thematic
  var setPointer = function() {
    isPointer = true;
    if (!cursor) return;
    cursor.textContent = '●';
    cursor.style.fontSize = '10px';
    cursor.style.color = '#C44B2B';
    cursor.style.filter = 'drop-shadow(0 0 5px rgba(196,75,43,1))';
    cursor.style.transform = 'translate(-50%,-50%) scale(1.2)';
  };

  var checkPointer = function(e) {
    var el = document.elementFromPoint(e.clientX, e.clientY);
    var clickable = el && (
      el.tagName==='BUTTON'||el.tagName==='A'||el.tagName==='SELECT'||
      el.closest('button')||el.closest('a')||
      el.getAttribute('role')==='button'||el.closest('[role=button]')
    );
    if (clickable && !isPointer) setPointer();
    else if (!clickable && isPointer) setSnow();
  };

  setSnow();

  document.addEventListener('mousemove', function(e) {
    if (cursor) {
      cursor.style.display = 'block';
      cursor.style.left = e.clientX + 'px';
      cursor.style.top = e.clientY + 'px';
    }
    checkPointer(e);
    var now = Date.now();
    if (trail && now - lastTrail > 110 && !isPointer) {
      lastTrail = now;
      var dot = document.createElement('span');
      dot.style.cssText = 'position:absolute;pointer-events:none;user-select:none;color:#D4A853;opacity:0.5;font-size:'+(6+Math.random()*6)+'px;left:'+e.clientX+'px;top:'+e.clientY+'px;transform:translate(-50%,-50%);animation:trail-fade 0.8s ease forwards;';
      dot.textContent = symbols[Math.floor(Math.random()*symbols.length)];
      trail.appendChild(dot);
      setTimeout(function(){if(dot.parentNode)dot.parentNode.removeChild(dot);},900);
    }
  });

  document.addEventListener('mouseleave', function(){ if(cursor) cursor.style.display='none'; });
  document.addEventListener('mousedown', function(){ if(cursor) cursor.style.transform='translate(-50%,-50%) scale(0.7)'; });
  document.addEventListener('mouseup', function(){ if(cursor) cursor.style.transform='translate(-50%,-50%)'; });
})();
        `}} />
        {children}
      </body>
    </html>
  );
}
