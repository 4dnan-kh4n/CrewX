import { useEffect } from 'react';
import './click-feedback.css';

const controls = 'button, a[href], summary, select, input[type="button"], input[type="submit"], input[type="checkbox"], input[type="radio"], [role="button"]';

export default function ClickFeedback() {
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const activeEffects = new Set();

    function feedback(event) {
      if (motion.matches || !(event.target instanceof Element)) return;
      const control = event.target.closest(controls);
      if (control?.matches(':disabled, [aria-disabled="true"]')) return;

      // The individual scale property composes with existing transforms and scroll animations.
      if (control && typeof control.animate === 'function' && CSS.supports('scale', '1')) {
        control.animate([{ scale:'1' }, { scale:'.97', offset:.35 }, { scale:'1' }], {
          duration:220, easing:'ease-out',
        });
      }

      // Keyboard activation still animates its control, but has no pointer position.
      if (event.detail === 0) return;
      const effect = document.createElement('span');
      effect.className = 'click-feedback';
      effect.setAttribute('aria-hidden', 'true');
      effect.style.left = `${event.clientX}px`;
      effect.style.top = `${event.clientY}px`;
      const dialog = event.target.closest('dialog[open]');
      (dialog || document.body).append(effect);
      activeEffects.add(effect);
      const remove = () => { effect.remove(); activeEffects.delete(effect); };
      effect.addEventListener('animationend', remove, { once:true });
      window.setTimeout(remove, 700);
    }

    document.addEventListener('click', feedback, true);
    return () => {
      document.removeEventListener('click', feedback, true);
      activeEffects.forEach(effect => effect.remove());
    };
  }, []);
  return null;
}
