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
        {/* Custom snowflake cursor */}
        <div id="kwf-cursor">❄</div>
        <div id="kwf-cursor-trail"></div>
        <script dangerouslySetInnerHTML={{ __html: `
          (function() {
            const cursor = document.getElementById('kwf-cursor');
            const trail = document.getElementById('kwf-cursor-trail');
            const symbols = ['❄','❅','❆','·'];
            let lastTrail = 0;
            document.addEventListener('mousemove', function(e) {
              if (cursor) {
                cursor.style.left = e.clientX + 'px';
                cursor.style.top = e.clientY + 'px';
              }
              const now = Date.now();
              if (trail && now - lastTrail > 80) {
                lastTrail = now;
                const dot = document.createElement('span');
                dot.className = 'cursor-trail-dot';
                dot.style.left = e.clientX + 'px';
                dot.style.top = e.clientY + 'px';
                dot.textContent = symbols[Math.floor(Math.random() * symbols.length)];
                dot.style.fontSize = (8 + Math.random() * 8) + 'px';
                trail.appendChild(dot);
                setTimeout(() => dot.remove(), 700);
              }
            });
            document.addEventListener('mousedown', function() {
              if (cursor) { cursor.style.transform = 'translate(-50%,-50%) scale(1.5) rotate(180deg)'; cursor.style.fontSize = '24px'; }
            });
            document.addEventListener('mouseup', function() {
              if (cursor) { cursor.style.transform = 'translate(-50%,-50%) scale(1)'; cursor.style.fontSize = '20px'; }
            });
          })();
        `}} />
        {children}
      </body>
    </html>
  );
}
