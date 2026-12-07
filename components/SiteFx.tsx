"use client";

/* Homepage behaviour, ported 1:1 from the original theme JS:
   lenis + GSAP ticker, AOS, nav overlay, hero mask-reveal timeline, arctext,
   features/highlight parallax, words-slider marquee, polaroid fly-ins,
   logo carousel, plane shadow. Runs once DOM is present. */

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import CustomEase from "gsap/CustomEase";
import Lenis from "lenis";
import AOS from "aos";
import lottie from "lottie-web";

/* Text on a circle of `radius`, letters standing on the arc: each glyph turns
   about its own baseline centre and is then moved onto the arc, so spacing
   follows the curve instead of stepping. */
function arcText(el: HTMLElement, radius: number) {
  const text = el.textContent || "";
  el.textContent = "";
  const frag = document.createDocumentFragment();
  const spans: HTMLElement[] = [];
  for (const ch of text) {
    const s = document.createElement("span");
    s.textContent = ch === " " ? "\u00A0" : ch;
    s.style.display = "inline-block";
    s.style.transformOrigin = "50% 100%";
    frag.appendChild(s);
    spans.push(s);
  }
  el.appendChild(frag);
  const widths = spans.map((s) => s.getBoundingClientRect().width);
  const total = widths.reduce((a, b) => a + b, 0);
  let cursor = -total / 2;
  spans.forEach((s, i) => {
    const center = cursor + widths[i] / 2;
    cursor += widths[i];
    const a = center / radius;
    s.style.transform =
      `translate(${radius * Math.sin(a) - center}px, ${radius * (1 - Math.cos(a))}px)` +
      ` rotate(${(a * 180) / Math.PI}deg)`;
  });
  /* hidden in CSS until the glyphs sit on the arc, so no flat-text flash */
  el.style.visibility = "visible";
}

export default function SiteFx() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger, CustomEase);
    CustomEase.create("custom-1", "0.42, 0, 0, 1");

    const cleanups: Array<() => void> = [];

    /* -- --document-width (used by .wrap's --offset) -- */
    const setDocWidth = () =>
      document.documentElement.style.setProperty(
        "--document-width",
        document.documentElement.clientWidth + "px",
      );
    setDocWidth();
    window.addEventListener("resize", setDocWidth);
    cleanups.push(() => window.removeEventListener("resize", setDocWidth));

    /* -- lenis smooth scroll, driven by gsap.ticker -- */
    const lenis = new Lenis();
    const onLenisScroll = () => ScrollTrigger.update();
    lenis.on("scroll", onLenisScroll);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    cleanups.push(() => {
      gsap.ticker.remove(raf);
      lenis.destroy();
    });

    /* -- lottie: Introduction mountain loop (own colours, never recolored).
       The 300x300 canvas is baked to translateX(-50%) by the host page's
       `.animated-waves svg` rule, which also animates position. Stop those
       inherited transforms so the player sits centred and still. */
    const lottieHost = document.querySelector(".lottie-mountains-player");
    if (lottieHost) {
      const anim = lottie.loadAnimation({
        container: lottieHost,
        renderer: "svg",
        loop: true,
        autoplay: true,
        path: "/media/animations/mountain.json",
      });
      const svgEl = lottieHost.querySelector("svg");
      if (svgEl) {
        svgEl.style.transform = "translate(0, 0)";
        svgEl.style.animation = "none";
      }
      cleanups.push(() => anim.destroy());
    }

    /* -- AOS + clear lingering transforms after they animate (parallax safety) -- */
    AOS.init();
    const aosEls = [...document.querySelectorAll<HTMLElement>("[data-aos]")];
    const onTransitionEnd = (e: TransitionEvent) => {
      if (e.propertyName === "transform") (e.target as HTMLElement).style.transform = "none";
    };
    aosEls.forEach((el) => el.addEventListener("transitionend", onTransitionEnd));
    cleanups.push(() => {
      aosEls.forEach((el) => {
        el.removeEventListener("transitionend", onTransitionEnd);
        el.classList.remove("aos-init", "aos-animate");
      });
    });

    /* -- nav overlay: .active toggle + submenu accordion -- */
    const overlay = document.getElementById("hamburger-overlay");
    let closeOverlay: (() => void) | null = null;
    if (overlay) {
      const open = () => {
        overlay.classList.add("active");
        document.body.classList.add("nav-open");
      };
      const close = () => {
        overlay.classList.remove("active");
        document.body.classList.remove("nav-open");
      };
      closeOverlay = close;
      const toggleBtn = document.querySelector(".hamburger-menu-toggle");
      const closeBtn = overlay.querySelector(".close-btn");
      toggleBtn?.addEventListener("click", open);
      closeBtn?.addEventListener("click", close);
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") close();
      };
      window.addEventListener("keydown", onKey);

      const parentLinks = [...overlay.querySelectorAll<HTMLElement>(".menu-item-has-children > a")];
      const onParentClick = (e: Event) => {
        e.preventDefault();
        const li = (e.currentTarget as HTMLElement).parentElement!;
        const sub = li.querySelector<HTMLElement>(".sub-menu");
        if (li.classList.contains("active")) {
          li.classList.remove("active");
          sub?.style.removeProperty("--max-height");
        } else {
          li.classList.add("active");
          if (sub) sub.style.setProperty("--max-height", sub.scrollHeight + "px");
        }
      };
      parentLinks.forEach((a) => a.addEventListener("click", onParentClick));
      cleanups.push(() => {
        toggleBtn?.removeEventListener("click", open);
        closeBtn?.removeEventListener("click", close);
        window.removeEventListener("keydown", onKey);
        parentLinks.forEach((a) => a.removeEventListener("click", onParentClick));
        close();
      });
    }

    /* -- in-page anchors: scroll with Lenis, not the browser jump (the hero is
       pinned, so a native hash jump lands in the wrong place) -- */
    const onHashClick = (e: MouseEvent) => {
      const el = e.target as Element | null;
      const a = el?.closest?.("a[href^='#']");
      if (!a) return;
      const id = a.getAttribute("href") ?? "";
      if (id.length < 2) return;
      const target = document.getElementById(id.slice(1));
      if (!target) return;
      e.preventDefault();
      closeOverlay?.();
      lenis.scrollTo(target, { offset: 0 });
    };
    document.addEventListener("click", onHashClick);
    cleanups.push(() => document.removeEventListener("click", onHashClick));

    /* -- feature cards / items with data-href are clickable -- */
    const hrefEls = [...document.querySelectorAll<HTMLElement>("[data-href]")];
    const onHrefClick = (e: MouseEvent) => {
      const el = e.currentTarget as HTMLElement;
      const href = el.dataset.href;
      if (!href) return;
      if (el.dataset.hrefTarget === "_blank") window.open(href, "_blank");
      else window.location.href = href;
    };
    hrefEls.forEach((el) => {
      el.style.cursor = "pointer";
      el.addEventListener("click", onHrefClick);
    });
    cleanups.push(() => hrefEls.forEach((el) => el.removeEventListener("click", onHrefClick)));

    /* -- enquire form: POST to /api/enquire (Resend), owner-only email -- */
    const enquireForm = document.getElementById("gform_1") as HTMLFormElement | null;
    let enquireStatus: HTMLElement | null = null;
    const onEnquireSubmit = (e: Event) => {
      e.preventDefault();
      const form = e.currentTarget as HTMLFormElement;
      const fd = new FormData(form);
      const get = (k: string) => {
        const v = fd.get(k);
        return typeof v === "string" ? v.trim() : "";
      };
      const payload = {
        name: get("input_1"),
        email: get("input_3"),
        phone: get("input_4"),
        chalet: get("input_15"),
        date: get("input_11"),
        guests: get("input_13"),
        nights: get("input_14"),
        message: get("input_7"),
      };
      if (!enquireStatus) {
        enquireStatus = document.createElement("p");
        enquireStatus.className = "enquire-status";
        enquireStatus.setAttribute("role", "status");
        enquireStatus.setAttribute("aria-live", "polite");
        form.appendChild(enquireStatus);
      }
      const btn = form.querySelector<HTMLInputElement>("#gform_submit_button_1");
      const show = (msg: string) => {
        enquireStatus!.textContent = msg;
      };
      if (btn) btn.disabled = true;
      show("Sending…");
      fetch("/api/enquire", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
        .then(async (res) => {
          const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
          if (!res.ok || !data?.ok) throw new Error(data?.error || "Something went wrong. Please try again.");
          show("Thank you — we've received your enquiry and will be in touch soon.");
          form.reset();
        })
        .catch((err: unknown) => {
          show(err instanceof Error ? err.message : "Something went wrong. Please try again.");
        })
        .finally(() => {
          if (btn) btn.disabled = false;
        });
    };
    if (enquireForm) {
      enquireForm.setAttribute("novalidate", "");
      enquireForm.addEventListener("submit", onEnquireSubmit);
      cleanups.push(() => enquireForm.removeEventListener("submit", onEnquireSubmit));
    }

    /* -- enquiry form: theme-coloured arrival calendar (a native date picker
       cannot be themed, and Gravity's datepicker JS was never ported) -- */
    const dateField = document.querySelector<HTMLInputElement>("#input_1_11");
    if (dateField) {
      const months = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December",
      ];
      const pad = (n: number) => (n < 10 ? "0" : "") + n;
      const now = new Date();
      const todayKey = pad(now.getDate()) + "/" + pad(now.getMonth() + 1) + "/" + now.getFullYear();
      const view = { y: now.getFullYear(), m: now.getMonth() };

      const cal = document.createElement("div");
      cal.className = "mn-cal";
      cal.hidden = true;
      cal.setAttribute("role", "dialog");
      cal.setAttribute("aria-label", "Choose your arrival date");
      cal.innerHTML =
        '<div class="mn-cal__bar">' +
        '<button type="button" class="mn-cal__step" data-step="-1" aria-label="Previous month">&#8249;</button>' +
        '<p class="mn-cal__month" aria-live="polite"></p>' +
        '<button type="button" class="mn-cal__step" data-step="1" aria-label="Next month">&#8250;</button>' +
        '</div><div class="mn-cal__dow">' +
        ["M", "T", "W", "T", "F", "S", "S"].map((d) => "<span>" + d + "</span>").join("") +
        '</div><div class="mn-cal__days"></div>';
      document.body.appendChild(cal);

      const title = cal.querySelector(".mn-cal__month") as HTMLElement;
      const days = cal.querySelector(".mn-cal__days") as HTMLElement;

      const paint = () => {
        title.textContent = months[view.m] + " " + view.y;
        const lead = (new Date(view.y, view.m, 1).getDay() + 6) % 7; // Monday first
        const total = new Date(view.y, view.m + 1, 0).getDate();
        let html = "";
        for (let i = 0; i < lead; i++) html += "<span></span>";
        for (let d = 1; d <= total; d++) {
          const key = pad(d) + "/" + pad(view.m + 1) + "/" + view.y;
          html +=
            '<button type="button" class="mn-cal__day' +
            (key === dateField.value ? " is-selected" : "") +
            (key === todayKey ? " is-today" : "") +
            '" data-date="' + key + '">' + d + "</button>";
        }
        days.innerHTML = html;
      };

      const place = () => {
        const r = dateField.getBoundingClientRect();
        const w = cal.offsetWidth;
        const h = cal.offsetHeight;
        let top = r.bottom + 8;
        if (top + h > window.innerHeight - 8) top = r.top - h - 8; // flip above
        cal.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + "px";
        cal.style.top = Math.max(8, Math.min(top, window.innerHeight - h - 8)) + "px";
      };

      const open = () => {
        const m = dateField.value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
        view.y = m ? +m[3] : now.getFullYear();
        view.m = m ? +m[2] - 1 : now.getMonth();
        paint();
        cal.hidden = false;
        place();
        lastY = window.scrollY;
        dateField.setAttribute("aria-expanded", "true");
      };
      const close = () => {
        if (cal.hidden) return;
        cal.hidden = true;
        dateField.setAttribute("aria-expanded", "false");
      };

      const onFieldClick = () => open();
      const onFieldKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") close();
        else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      };
      const onCalClick = (e: MouseEvent) => {
        const el = e.target as HTMLElement;
        const step = el.closest<HTMLElement>("[data-step]");
        if (step) {
          view.m += Number(step.dataset.step);
          if (view.m < 0) {
            view.m = 11;
            view.y -= 1;
          } else if (view.m > 11) {
            view.m = 0;
            view.y += 1;
          }
          paint();
          return;
        }
        const day = el.closest<HTMLButtonElement>("[data-date]");
        if (!day) return;
        dateField.value = day.dataset.date ?? "";
        dateField.dispatchEvent(new Event("input", { bubbles: true }));
        dateField.dispatchEvent(new Event("change", { bubbles: true }));
        close();
        dateField.focus();
      };
      // keep it open while clicking inside, drop it when the page scrolls away
      const onDocDown = (e: MouseEvent) => {
        const t = e.target as Node;
        if (!cal.contains(t) && t !== dateField) close();
      };
      let lastY = window.scrollY;
      const onScroll = () => {
        // Lenis emits on every frame: only a real move should dismiss the picker
        if (Math.abs(window.scrollY - lastY) < 1) return;
        lastY = window.scrollY;
        close();
      };
      const onResize = () => close();
      // Escape from inside the grid; Enter/Space must stay native there so a
      // focused day button still activates.
      const onCalKey = (e: KeyboardEvent) => {
        if (e.key !== "Escape") return;
        close();
        dateField.focus();
      };

      dateField.addEventListener("click", onFieldClick);
      dateField.addEventListener("keydown", onFieldKey);
      cal.addEventListener("click", onCalClick);
      cal.addEventListener("keydown", onCalKey);
      document.addEventListener("mousedown", onDocDown);
      // Lenis owns the scroll, so its event is the reliable one here
      lenis.on("scroll", onScroll);
      window.addEventListener("resize", onResize);
      cleanups.push(() => {
        dateField.removeEventListener("click", onFieldClick);
        dateField.removeEventListener("keydown", onFieldKey);
        cal.removeEventListener("click", onCalClick);
        cal.removeEventListener("keydown", onCalKey);
        document.removeEventListener("mousedown", onDocDown);
        lenis.off("scroll", onScroll);
        window.removeEventListener("resize", onResize);
        cal.remove();
      });
    }

    /* -- hero: arctext label + scroll-indicator dot loop -- */
    const wide = window.innerWidth > 620;
    /* measure once the display font has swapped in; before that the widths are
       the fallback's, and the letters land unevenly on the arc */
    void document.fonts.ready.then(() => {
      document
        .querySelectorAll<HTMLElement>(".block-hero-banner .scroll-indicator__label")
        .forEach((el) => arcText(el, wide ? 125 : 12));
    });

    const iconTls = [
      ...document.querySelectorAll<HTMLElement>(".block-hero-banner .scroll-indicator__icon"),
    ].map((el) =>
      gsap
        .timeline({ repeat: -1, ease: "power2.out" })
        .to(el, { "--top": "30%", delay: 0.8, duration: 0.5 })
        .to(el, { "--top": "70%", delay: 1, duration: 1 })
        .to(el, { "--top": "50%", delay: 1, duration: 1 }),
    );
    cleanups.push(() => iconTls.forEach((t) => t.kill()));

    /* -- hero: THE MASK REVEAL timeline -- */
    const mmHero = gsap.matchMedia();
    mmHero.add(
      { isLandscape: "(orientation: landscape)", isPortrait: "(orientation: portrait)" },
      (context) => {
        const { isLandscape, isPortrait } = context.conditions as {
          isLandscape: boolean;
          isPortrait: boolean;
        };
        document.querySelectorAll<HTMLElement>(".block-hero-banner").forEach((el) => {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: el,
              scrub: 1,
              start: "top top",
              end: "bottom+=100% top",
              pin: el,
            },
          });
          tl.addLabel("start");
          tl.to(el.querySelector(".custom-logo")!, { color: "#ffffff" }, "start");
          /* hero tint starts at .55 (palette override) and eases to .3 on scroll */
          tl.to(el.querySelector(".bg-wrapper")!, { "--bg-opacity": 0.3 }, "start");
          if (isPortrait) {
            /* portrait keeps git's original reveal: zoom the whole layer (its
               gate is edge-to-edge, so there is no peak to pin the video to) */
            tl.fromTo(
              el.querySelector(".bg-wrapper")!,
              { scale: 1 },
              { scale: 1.25, ease: "none" },
              "start",
            );
          } else {
            /* landscape: the wrapper's clip-path (globals) tracks the gate's
               own scale on the identical linear curve, so the footage's top
               edge IS the apex all the way up. The zoom moves onto .wp-video
               because the wrapper's clip must stay in frame coordinates.
               The peak needs scale >= .78g while its apex is in frame, which
               hits 1.0 at g=1.282 (t=0.0564 of the 0.5s default the other
               tweens use): ramp 0.8 -> 1.00 linear over 0.056 (just before
               that point, so the margin never goes negative) and hold, so the
               revealed video rests at actual size with zero extra zoom. */
            tl.fromTo(el.querySelector(".bg-wrapper")!, { "--g": 1 }, { "--g": 3.5, ease: "none" }, "start");
            tl.fromTo(
              el.querySelector(".wp-video")!,
              { scale: 0.8 },
              { scale: 1, ease: "none", duration: 0.056 },
              "start",
            );
          }
          /* The mask IS the reveal: it is the black layer sitting behind the
             video, so growing it is what opens the hero. With this peak at 22%
             and the base at 20/80 the two top-corner wedges clear at scale
             2.94, so 3.5 gets there at ~78% of the pin and the hero is fully
             open, with room to settle, well before the next block arrives. */
          tl.to(el.querySelector(".bg-gate--inner")!, { scale: 3.5, ease: "none" }, "start");
          /* hero copy starts below the narrow peak, then rises into place.
             0.33 of the viewport height keeps the H1 inside the triangle at
             every window height (the peak is a fixed fraction of the hero,
             the copy is not). The -60px sits the headline higher in the
             triangle before the reveal; it ends at y: 0 either way. */
          tl.fromTo(
            el.querySelector(".text-content")!,
            { scale: 0.75, y: isPortrait ? 115 : window.innerHeight * 0.33 - 60 },
            { scale: 1, y: 0 },
            "start",
          );
          if (isPortrait) tl.to(el.querySelector(".scroll-indicator")!, { y: 0 }, "start");
          el.querySelectorAll<HTMLElement>(".text-content > *").forEach((child) => {
            tl.to(child, { opacity: 1 }, "start");
          });
        });
      },
    );
    cleanups.push(() => mmHero.revert());

    /* -- features parallax -- */
    const mmFeat = gsap.matchMedia();
    mmFeat.add({ isMobile: "(max-width: 620px)" }, (context) => {
      const { isMobile } = context.conditions as { isMobile: boolean };
      const setup = (selector: string, desktop: number, mobile: number) => {
        document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
          const wrapper = el.closest(".feature-row");
          if (!wrapper) return;
          gsap.fromTo(
            el,
            { y: 0 },
            {
              scrollTrigger: { trigger: wrapper, scrub: 1, start: "top bottom", end: "bottom top" },
              y: isMobile ? mobile : desktop,
              ease: "none",
            },
          );
        });
      };
      setup(".block-features .feature-item--large", -50, -10);
      setup(".block-features .feature-item--medium", -100, -20);
      setup(".block-features .feature-item--small", -150, -30);
    });
    cleanups.push(() => mmFeat.revert());

    /* -- highlight section parallax -- */
    const hlCtx = gsap.context(() => {
      const setup = (selector: string, y: number) => {
        document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
          const wrapper = el.closest(".highlight-items");
          if (!wrapper) return;
          gsap.to(el, {
            scrollTrigger: { trigger: wrapper, scrub: 1, start: "top bottom", end: "bottom top" },
            y,
            ease: "none",
          });
        });
      };
      setup(".block-highlight-section .highlight-item--polaroid .polaroid", -100);
      setup(".block-highlight-section .highlight-item--large-image img", -200);
      setup(".block-highlight-section .highlight-item--waves-and-small-image", -25);
    });
    cleanups.push(() => hlCtx.revert());

    /* -- scrolljacking: words-slider marquee (velocity-reactive) -- */
    document.querySelectorAll<HTMLElement>(".block-scrolljacking .words-slider").forEach((el) => {
      const widthToScroll = el.scrollWidth;
      const children = [...el.children] as HTMLElement[];
      const cloneFrag = () => {
        const frag = document.createDocumentFragment();
        children.forEach((c) => {
          const n = c.cloneNode(true) as HTMLElement;
          n.classList.add("clone");
          frag.appendChild(n);
        });
        return frag;
      };
      el.appendChild(cloneFrag());
      el.insertBefore(cloneFrag(), el.firstChild);

      let speed = 4;
      let x = -widthToScroll;
      const minSpeed = 4;
      const maxSpeed = 16;
      const wrapX = gsap.utils.wrap(-2 * widthToScroll, 0);
      const ticker = gsap.to(
        {},
        {
          duration: 100000,
          ease: "none",
          repeat: -1,
          paused: true,
          onUpdate: () => {
            x = wrapX(x + speed);
            gsap.set(el, { x });
          },
        },
      );

      const aosItem = el.closest("[data-aos]");
      let translateY = 0;
      let start = "top bottom";
      let end = "bottom top";
      try {
        const m = getComputedStyle(aosItem as Element).transform.match(/^matrix\((.+)\)/);
        if (m) translateY = parseFloat(m[1].split(",")[5]);
      } catch {
        /* not transformed */
      }
      if (translateY && !isNaN(translateY)) {
        start = `top-=${translateY} bottom`;
        end = `bottom-=${translateY} top`;
      }
      const st = ScrollTrigger.create({
        trigger: el,
        start,
        end,
        onEnter: () => ticker.play(),
        onEnterBack: () => ticker.play(),
        onLeave: () => ticker.pause(),
        onLeaveBack: () => ticker.pause(),
        onUpdate: (self) => {
          speed = -self.direction * gsap.utils.clamp(minSpeed, maxSpeed, Math.abs(self.getVelocity() / 35));
        },
      });
      const onScrollEnd = () => {
        speed = speed < 0 ? -minSpeed : minSpeed;
      };
      ScrollTrigger.addEventListener("scrollEnd", onScrollEnd);
      cleanups.push(() => {
        ScrollTrigger.removeEventListener("scrollEnd", onScrollEnd);
        st.kill();
        ticker.kill();
      });
    });

    /* -- scrolljacking: polaroid fly-in (desktop only) -- */
    const mmPol = gsap.matchMedia();
    mmPol.add("(min-width: 621px)", () => {
      document
        .querySelectorAll<HTMLElement>(".block-scrolljacking .scrolljack-item__polaroid .polaroid")
        .forEach((el) => {
          const wrapper = el.closest<HTMLElement>(".scrolljack-item__polaroid")!;
          let sibling = wrapper.nextElementSibling;
          while (
            sibling &&
            !sibling.classList.contains("scrolljack-item__text-content")
          ) {
            sibling = sibling.nextElementSibling;
          }
          let transform: gsap.TweenVars = {};
          if (wrapper.classList.contains("scrolljack-item__polaroid--type-1"))
            transform = { x: -10, y: -15, rotate: 6.22 };
          else if (wrapper.classList.contains("scrolljack-item__polaroid--type-2"))
            transform = { x: 15, y: 15, rotate: -5.64 };
          else if (wrapper.classList.contains("scrolljack-item__polaroid--type-3"))
            transform = { x: 65, y: -23, rotate: -2.1 };
          let start = "-50% center";
          let end = "50% center";
          const sib = sibling as HTMLElement | null;
          if (sib?.dataset.aos === "fade-up" && !sib.classList.contains("aos-animate")) {
            start = "-50%-=100 center";
            end = "50%-=100 center";
          }
          gsap.to(el, {
            scrollTrigger: { trigger: sib ?? wrapper, scrub: 1, start, end },
            ...transform,
            ease: "custom-1",
          });
        });
    });
    cleanups.push(() => mmPol.revert());

    /* -- image-enhanced-content: logo carousel -- */
    const enhCtx = gsap.context(() => {
      document.querySelectorAll<HTMLElement>(".block-image-enhanced-content .logo-carousel").forEach((el) => {
        const block = el.closest(".custom-block");
        if (!block) return;
        const widthToScroll = el.scrollWidth;
        const frag = document.createDocumentFragment();
        ([...el.children] as HTMLElement[]).forEach((c) => {
          const n = c.cloneNode(true) as HTMLElement;
          n.classList.add("clone");
          frag.appendChild(n);
        });
        el.appendChild(frag);
        const anim = gsap.to(el, {
          x: `-=${widthToScroll}`,
          duration: widthToScroll / 150,
          ease: "none",
          repeat: -1,
          modifiers: {
            x: gsap.utils.unitize((x) => parseFloat(x) % widthToScroll),
          },
          paused: true,
        });
        ScrollTrigger.create({
          trigger: block,
          start: "top bottom",
          end: "bottom top",
          onEnter: () => anim.play(),
          onEnterBack: () => anim.play(),
          onLeave: () => anim.pause(),
          onLeaveBack: () => anim.pause(),
        });
      });
    });
    cleanups.push(() => enhCtx.revert());

    /* -- text-content: plane shadow fly-across -- */
    const tcCtx = gsap.context(() => {
      document.querySelectorAll<HTMLElement>(".block-text-content .plane-shadow").forEach((el) => {
        const block = el.closest(".block-text-content");
        if (!block) return;
        gsap.fromTo(
          el,
          { bottom: 0, left: 0, x: "-100%", y: "100%" },
          {
            scrollTrigger: {
              trigger: block,
              scrub: false,
              start: "center center",
              end: "center center",
            },
            bottom: "100%",
            left: "100%",
            x: 0,
            y: 0,
            duration: 5,
            ease: "none",
          },
        );
      });
    });
    cleanups.push(() => tcCtx.revert());

    /* -- teardown safety: kill any leftover triggers, drop DOM clones -- */
    cleanups.push(() => {
      ScrollTrigger.getAll().forEach((t) => t.kill());
      document.querySelectorAll(".clone").forEach((n) => n.remove());
    });

    // Ensure ScrollTrigger measures after Lenis + all pins are registered.
    requestAnimationFrame(() => {
      lenis.resize();
      ScrollTrigger.refresh();
    });
    // Fonts and lazy images change layout after the first measure.
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    window.addEventListener("load", () => ScrollTrigger.refresh());

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return null;
}
