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
          fontSize:'22px', lineHeight:1, top:0, left:0,
          transform:'translate(-50%,-50%)',
          filter:'drop-shadow(0 0 6px rgba(212,168,83,0.9))',
          display:'none', userSelect:'none', color:'#D4A853',
          transition:'transform 0.1s ease, font-size 0.1s ease',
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

  // Inject keyframe
  var style = document.createElement('style');
  style.textContent = '@keyframes trail-fade{0%{opacity:0.6;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-65%) scale(0.2)}}';
  document.head.appendChild(style);

  var checkPointer = function(e) {
    var el = document.elementFromPoint(e.clientX, e.clientY);
    var clickable = el && (
      el.tagName === 'BUTTON' || el.tagName === 'A' ||
      el.tagName === 'SELECT' || el.closest('button') ||
      el.closest('a') || el.getAttribute('role') === 'button' ||
      el.closest('[role=button]')
    );
    if (clickable && !isPointer) {
      isPointer = true;
      if (cursor) {
        cursor.textContent = '☝';
        cursor.style.fontSize = '20px';
        cursor.style.filter = 'drop-shadow(0 0 8px rgba(196,75,43,0.9))';
        cursor.style.color = '#C44B2B';
      }
    } else if (!clickable && isPointer) {
      isPointer = false;
      if (cursor) {
        cursor.textContent = '❄';
        cursor.style.fontSize = '22px';
        cursor.style.filter = 'drop-shadow(0 0 6px rgba(212,168,83,0.9))';
        cursor.style.color = '#D4A853';
      }
    }
  };

  document.addEventListener('mousemove', function(e) {
    if (cursor) {
      cursor.style.display = 'block';
      cursor.style.left = e.clientX + 'px';
      cursor.style.top = e.clientY + 'px';
    }
    checkPointer(e);

    var now = Date.now();
    if (trail && now - lastTrail > 100 && !isPointer) {
      lastTrail = now;
      var dot = document.createElement('span');
      dot.style.cssText = 'position:absolute;pointer-events:none;user-select:none;color:#D4A853;font-size:' + (7+Math.random()*7) + 'px;left:' + e.clientX + 'px;top:' + e.clientY + 'px;transform:translate(-50%,-50%);animation:trail-fade 0.7s ease forwards;';
      dot.textContent = symbols[Math.floor(Math.random()*symbols.length)];
      trail.appendChild(dot);
      setTimeout(function(){if(dot.parentNode)dot.parentNode.removeChild(dot);}, 800);
    }
  });

  document.addEventListener('mouseleave', function(){
    if (cursor) cursor.style.display = 'none';
  });

  document.addEventListener('mousedown', function(){
    if (cursor) {
      cursor.style.transform = 'translate(-50%,-50%) scale(1.5) rotate(180deg)';
    }
  });

  document.addEventListener('mouseup', function(){
    if (cursor) {
      cursor.style.transform = 'translate(-50%,-50%) scale(1) rotate(0deg)';
    }
  });
})();
        `}} />
        {children}
      </body>
    </html>
  );
}
