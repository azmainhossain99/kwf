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
        {/* Snowflake cursor — only injected, visible on desktop */}
        <div id="kwf-cursor" aria-hidden="true" style={{
          position: 'fixed',
          pointerEvents: 'none',
          zIndex: 99999,
          fontSize: '22px',
          lineHeight: 1,
          top: 0,
          left: 0,
          transform: 'translate(-50%, -50%)',
          filter: 'drop-shadow(0 0 6px rgba(212,168,83,0.9))',
          transition: 'transform 0.08s ease',
          display: 'none', // hidden until mouse moves
          userSelect: 'none',
          color: '#D4A853',
        }}>❄</div>
        <div id="kwf-trail" aria-hidden="true" style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 99998, overflow: 'hidden' }} />

        <script dangerouslySetInnerHTML={{ __html: `
(function() {
  // Only run on devices with a real mouse
  if (window.matchMedia('(pointer: coarse)').matches) return;
  
  var cursor = document.getElementById('kwf-cursor');
  var trail = document.getElementById('kwf-trail');
  var symbols = ['❄','❅','❆'];
  var lastTrail = 0;
  var pos = { x: -100, y: -100 };
  
  document.addEventListener('mousemove', function(e) {
    pos.x = e.clientX;
    pos.y = e.clientY;
    
    if (cursor) {
      cursor.style.display = 'block';
      cursor.style.left = e.clientX + 'px';
      cursor.style.top = e.clientY + 'px';
    }
    
    // Trail particles
    var now = Date.now();
    if (trail && now - lastTrail > 90) {
      lastTrail = now;
      var dot = document.createElement('span');
      dot.style.cssText = 'position:absolute;pointer-events:none;user-select:none;color:#D4A853;font-size:' + (8 + Math.random()*8) + 'px;left:' + e.clientX + 'px;top:' + e.clientY + 'px;transform:translate(-50%,-50%);animation:trail-fade 0.7s ease forwards;';
      dot.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      trail.appendChild(dot);
      setTimeout(function() { if (dot.parentNode) dot.parentNode.removeChild(dot); }, 800);
    }
  });
  
  document.addEventListener('mouseleave', function() {
    if (cursor) cursor.style.display = 'none';
  });
  
  document.addEventListener('mousedown', function() {
    if (cursor) {
      cursor.style.transform = 'translate(-50%,-50%) scale(1.6) rotate(180deg)';
      cursor.style.fontSize = '26px';
    }
  });
  
  document.addEventListener('mouseup', function() {
    if (cursor) {
      cursor.style.transform = 'translate(-50%,-50%) scale(1) rotate(0deg)';
      cursor.style.fontSize = '22px';
    }
  });

  // Inject trail animation keyframe
  var style = document.createElement('style');
  style.textContent = '@keyframes trail-fade { 0% { opacity:0.7; transform:translate(-50%,-50%) scale(1); } 100% { opacity:0; transform:translate(-50%,-70%) scale(0.2); } }';
  document.head.appendChild(style);
})();
        `}} />
        {children}
      </body>
    </html>
  );
}
