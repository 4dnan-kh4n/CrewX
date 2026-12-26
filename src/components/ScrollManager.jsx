import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import 'lenis/dist/lenis.css';

export default function ScrollManager() {
  const { pathname, hash } = useLocation();
  const smooth = useRef(null);
  const previousPath = useRef(null);
  const previousHash = useRef('');

  useEffect(() => {
    const lenis = new Lenis({
      autoRaf:true,
      smoothWheel:true,
      smoothKeyboard:true,
      syncTouch:false,
      allowNestedScroll:true,
      stopInertiaOnNavigate:true,
      respectReducedMotion:true,
      lerp:0.1,
    });
    smooth.current = lenis;
    const unsubscribe = lenis.on('scroll', ScrollTrigger.update);
    return () => {
      unsubscribe();
      smooth.current = null;
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    const lenis = smooth.current;
    const changedPage = previousPath.current !== pathname;
    const leftAnchor = previousHash.current && !hash;
    previousPath.current = pathname;
    previousHash.current = hash;
    if (changedPage) {
      lenis?.reset();
      window.scrollTo({ top:0, left:0, behavior:'instant' });
      lenis?.resize();
      lenis?.scrollTo(0, { immediate:true, force:true });
    }
    if (!hash) {
      if (!changedPage && leftAnchor) {
        if (lenis) lenis.scrollTo(0);
        else window.scrollTo({ top:0, behavior:'auto' });
      }
      return;
    }

    const frame = requestAnimationFrame(() => {
      let id = hash.slice(1);
      try { id = decodeURIComponent(id); } catch { /* Keep the original fragment. */ }
      const target = document.getElementById(id);
      if (!target) return;
      if (lenis) {
        lenis.resize();
        lenis.scrollTo(target, { immediate:changedPage });
      } else target.scrollIntoView();
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash]);

  return null;
}
