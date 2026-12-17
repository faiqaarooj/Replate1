/**
 * RePlate — Scroll-Driven Character Story & Card Reveal Controller
 * Uses IntersectionObserver + requestAnimationFrame (transform & opacity only).
 */
(function () {
  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Staggered Card Entrance Animations (IntersectionObserver)
  function initCardReveals() {
    const revealEls = document.querySelectorAll('.story-reveal');
    if (!revealEls.length) return;

    if (prefersReduced || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );

    revealEls.forEach(function (el) {
      observer.observe(el);
    });
  }

  // 2. Scroll-Driven Articulated Character Animation
  function initCharacterStory() {
    if (prefersReduced) return;

    const actor = document.getElementById('story-character-actor');
    const storyStartEl = document.getElementById('story-section-1');
    const foodAnchorEl = document.getElementById('scene-2-food-anchor');
    const footerEl = document.getElementById('story-footer');

    const head = document.getElementById('char-head');
    const armLeft = document.getElementById('char-arm-left');
    const armRight = document.getElementById('char-arm-right');
    const forearmRight = document.getElementById('char-forearm-right');
    const legLeft = document.getElementById('char-leg-left');
    const legRight = document.getElementById('char-leg-right');

    if (!actor || !storyStartEl || !foodAnchorEl || !footerEl) return;

    let ticking = false;

    function clamp(val, min, max) {
      return Math.max(min, Math.min(max, val));
    }

    function lerp(a, b, t) {
      return a + (b - a) * t;
    }

    function easeInOut(t) {
      return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    }

    function updateCharacter() {
      ticking = false;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const scrollY = window.scrollY || window.pageYOffset;

      const startTop = storyStartEl.getBoundingClientRect().top + scrollY;
      const foodTop = foodAnchorEl.getBoundingClientRect().top + scrollY;
      const footerTop = footerEl.getBoundingClientRect().top + scrollY;

      // Story active range: enters as user scrolls into Section 1, ends just before footer
      const journeyStart = Math.max(0, startTop - vh * 0.65);
      const journeyEnd = Math.max(journeyStart + 400, footerTop - vh * 0.75);
      const progress = clamp((scrollY - journeyStart) / (journeyEnd - journeyStart), 0, 1);

      // Fade in smoothly at start of story, fade out cleanly before footer
      let opacity = 1;
      if (progress < 0.05) {
        opacity = progress / 0.05;
      } else if (progress > 0.91) {
        opacity = clamp((1 - progress) / 0.09, 0, 1);
      }

      const isMobile = vw < 768;
      const actorW = isMobile ? 76 : 108;
      const actorH = isMobile ? 104 : 148;

      // Key horizontal waypoints (keep clear of headings, buttons, and cards)
      const heroStartX = isMobile ? vw * 0.62 : Math.min(vw * 0.62, vw / 2 + 120);
      const foodEatX = isMobile ? vw * 0.34 : vw * 0.36;
      const rightCurveX = isMobile ? vw * 0.70 : Math.min(vw * 0.76, vw / 2 + 320);
      const leftMarginX = isMobile ? 10 : Math.max(18, (vw - 1152) / 2 - 84);

      // Key vertical waypoints in viewport coordinates
      const startY = vh * 0.24;
      const foodScreenY = clamp(foodTop - scrollY - actorH * 0.55, vh * 0.28, vh * 0.58);
      const midScreenY = vh * 0.52;
      const lowerScreenY = vh * 0.64;

      let x = heroStartX;
      let y = startY;
      let facing = 1; // 1 = right/front, -1 = left
      let walkPhase = 0;
      let eatAmount = 0;
      let bobY = 0;

      if (progress < 0.22) {
        // Scene 1: Walk from Section 1 start toward the food table
        const t = easeInOut(progress / 0.22);
        x = lerp(heroStartX, foodEatX, t);
        y = lerp(startY, foodScreenY, t);
        facing = -1;
        walkPhase = progress * 68;
        bobY = Math.abs(Math.sin(walkPhase)) * -4;
      } else if (progress < 0.35) {
        // Scene 2: Pause at food table & perform hand-to-mouth eating interaction
        const eatT = (progress - 0.22) / 0.13;
        x = foodEatX;
        y = foodScreenY;
        facing = 1;
        eatAmount = Math.sin(eatT * Math.PI * 2) * 0.5 + 0.5; // two bite cycles
        bobY = -eatAmount * 2;
      } else if (progress < 0.56) {
        // Scene 3a: Travel along dotted path toward right ("NEED, MET.")
        const t = easeInOut((progress - 0.35) / 0.21);
        x = lerp(foodEatX, rightCurveX, t);
        y = lerp(foodScreenY, midScreenY, t);
        facing = 1;
        walkPhase = (progress - 0.35) * 75;
        bobY = Math.abs(Math.sin(walkPhase)) * -4;
      } else {
        // Scene 3b & Scene 4: Curve gradually toward the left side for lower sections
        const t = easeInOut(clamp((progress - 0.56) / 0.26, 0, 1));
        x = lerp(rightCurveX, leftMarginX, t);
        y = lerp(midScreenY, lowerScreenY, clamp((progress - 0.56) / 0.44, 0, 1));
        facing = t < 0.85 ? -1 : 1;
        walkPhase = (progress - 0.56) * 75;
        bobY = Math.abs(Math.sin(walkPhase)) * -4;
      }

      // Clamp X so character never causes horizontal overflow
      x = clamp(x, 6, vw - actorW - 6);

      actor.style.opacity = opacity.toFixed(3);
      actor.style.transform =
        'translate3d(' +
        x.toFixed(1) +
        'px, ' +
        (y + bobY).toFixed(1) +
        'px, 0) scaleX(' +
        facing +
        ')';

      // Limb articulation
      if (eatAmount > 0.01) {
        // Eating pose: legs steady, right arm lifts food to mouth
        if (legLeft) legLeft.style.transform = 'rotate(0deg)';
        if (legRight) legRight.style.transform = 'rotate(0deg)';
        if (armLeft) armLeft.style.transform = 'rotate(8deg)';
        if (armRight) armRight.style.transform = 'rotate(' + (-48 * eatAmount).toFixed(1) + 'deg)';
        if (forearmRight) forearmRight.style.transform = 'rotate(' + (-62 * eatAmount).toFixed(1) + 'deg)';
        if (head) head.style.transform = 'rotate(' + (5 * eatAmount).toFixed(1) + 'deg)';
      } else {
        // Walking pose: natural alternating leg & arm swing
        const legAngle = Math.sin(walkPhase) * 20;
        const armAngle = Math.sin(walkPhase) * 16;
        if (legLeft) legLeft.style.transform = 'rotate(' + legAngle.toFixed(1) + 'deg)';
        if (legRight) legRight.style.transform = 'rotate(' + (-legAngle).toFixed(1) + 'deg)';
        if (armLeft) armLeft.style.transform = 'rotate(' + (-armAngle).toFixed(1) + 'deg)';
        if (armRight) armRight.style.transform = 'rotate(' + armAngle.toFixed(1) + 'deg)';
        if (forearmRight) forearmRight.style.transform = 'rotate(-10deg)';
        if (head) head.style.transform = 'rotate(' + (Math.sin(walkPhase * 0.5) * 2).toFixed(1) + 'deg)';
      }
    }

    function requestTick() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateCharacter);
      }
    }

    window.addEventListener('scroll', requestTick, { passive: true });
    window.addEventListener('resize', requestTick, { passive: true });
    updateCharacter();
  }

  document.addEventListener('DOMContentLoaded', function () {
    initCardReveals();
    initCharacterStory();
  });
})();
