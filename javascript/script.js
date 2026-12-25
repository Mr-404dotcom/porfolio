"use strict";

const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

/* Mobile navigation */
const navToggle = document.querySelector(".nav-toggle");
const navigation = document.getElementById("primary-nav");

function setMenuOpen(open) {
    if (!navToggle || !navigation) return;
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    navigation.classList.toggle("is-open", open);
}

if (navToggle && navigation) {
    navToggle.addEventListener("click", () => {
        setMenuOpen(navToggle.getAttribute("aria-expanded") !== "true");
    });
    navigation.addEventListener("click", (event) => {
        if (event.target.closest("a")) setMenuOpen(false);
    });
    document.addEventListener("click", (event) => {
        if (!event.target.closest(".floating-header")) setMenuOpen(false);
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
            setMenuOpen(false);
            navToggle.focus();
        }
    });
    window.matchMedia("(max-width: 700px)").addEventListener("change", () => setMenuOpen(false));
}

/* Reveal existing elements once, with short delays inside card groups. */
const reveals = Array.from(document.querySelectorAll(".reveal"));
let revealObserver;

document.querySelectorAll(".work-grid, .skills-grid, .certificate-grid, .timeline")
    .forEach((group) => {
        Array.from(group.children).filter((child) => child.classList.contains("reveal"))
            .forEach((child, index) => {
                child.style.setProperty("--reveal-delay", `${Math.min(index, 3) * 65}ms`);
            });
    });

document.querySelectorAll(".skill-tags").forEach((group) => {
    group.querySelectorAll("span").forEach((tag, index) => {
        tag.style.setProperty("--item-delay", `${Math.min(index, 5) * 40}ms`);
    });
});

function showAllReveals() {
    revealObserver?.disconnect();
    document.body.classList.remove("motion-ready");
    reveals.forEach((element) => element.classList.add("is-visible"));
}

if ("IntersectionObserver" in window && !motionPreference.matches) {
    revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
        });
    }, { rootMargin: "0px 0px 24px 0px", threshold: 0 });

    reveals.forEach((element) => {
        const bounds = element.getBoundingClientRect();
        if (bounds.bottom <= 0) {
            element.classList.add("has-passed", "is-visible");
        } else if (bounds.top < window.innerHeight) {
            element.classList.add("is-visible");
        } else {
            revealObserver.observe(element);
        }
    });
    document.body.classList.add("motion-ready");
    document.addEventListener("focusin", (event) => {
        const element = event.target.closest(".reveal");
        if (element) {
            element.classList.add("is-visible");
            revealObserver.unobserve(element);
        }
    });
} else {
    showAllReveals();
}

/* Keep native anchor navigation, history and keyboard behavior. */
const navLinks = Array.from(document.querySelectorAll(".nav-link[href^='#']"));
const sections = navLinks.map((link) => document.getElementById(link.hash.slice(1)))
    .filter(Boolean);

function setActiveLink(id) {
    navLinks.forEach((link) => {
        const active = link.hash === `#${id}`;
        link.classList.toggle("active", active);
        if (active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
    });
}

let navObserver;
let footerObserver;
function updateNavigation(offset) {
    let current = sections[0];
    sections.forEach((section) => {
        if (section.getBoundingClientRect().top <= offset + 2) current = section;
    });
    const footer = document.querySelector(".site-footer");
    if (footer && window.scrollY > 0 && footer.getBoundingClientRect().top < window.innerHeight) {
        current = sections[sections.length - 1];
    }
    if (current) setActiveLink(current.id);
}

function observeNavigation() {
    navObserver?.disconnect();
    footerObserver?.disconnect();
    if (!("IntersectionObserver" in window) || !sections.length) return;
    const offset = window.innerWidth <= 700 ? 90 : 120;
    const bottom = Math.max(0, window.innerHeight - offset - 2);
    // Read positions only at section boundaries.
    navObserver = new IntersectionObserver(() => updateNavigation(offset), {
        rootMargin: `-${offset}px 0px -${bottom}px 0px`, threshold: 0
    });
    sections.forEach((section) => navObserver.observe(section));
    const footer = document.querySelector(".site-footer");
    if (footer) {
        footerObserver = new IntersectionObserver(() => updateNavigation(offset));
        footerObserver.observe(footer);
    }
    updateNavigation(offset);
}
observeNavigation();
window.addEventListener("resize", observeNavigation);
navLinks.forEach((link) => link.addEventListener("click", () => setActiveLink(link.hash.slice(1))));

/* Scroll progress uses a CSS scroll timeline where supported. */
const progressBar = document.querySelector(".scroll-progress");
if (progressBar && !CSS.supports("animation-timeline", "scroll()")) {
    let pending = false;
    const updateProgress = () => {
        const range = document.documentElement.scrollHeight - window.innerHeight;
        const progress = range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0;
        progressBar.style.transform = `scaleX(${progress})`;
        pending = false;
    };
    const schedule = () => {
        if (!pending) {
            pending = true;
            window.requestAnimationFrame(updateProgress);
        }
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("load", schedule);
    updateProgress();
}

/* Existing pointer-driven ID card tilt, batched into animation frames. */
const identityStage = document.getElementById("identity-stage");
const identityCard = identityStage?.querySelector(".identity-card");
let tiltFrame = false;
let pointerX = 0;
let pointerY = 0;

function scheduleTilt() {
    if (tiltFrame) return;
    tiltFrame = true;
    window.requestAnimationFrame(() => {
        identityCard.style.setProperty("--ry", `${pointerX * 5}deg`);
        identityCard.style.setProperty("--rx", `${pointerY * 4}deg`);
        tiltFrame = false;
    });
}
function resetTilt() {
    pointerX = 0;
    pointerY = 0;
    scheduleTilt();
}
if (identityStage && identityCard) {
    identityStage.addEventListener("pointermove", (event) => {
        if (motionPreference.matches || !finePointer.matches) return;
        const bounds = identityStage.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        pointerX = Math.max(-.5, Math.min(.5, (event.clientX - bounds.left) / bounds.width - .5));
        pointerY = Math.max(-.5, Math.min(.5, .5 - (event.clientY - bounds.top) / bounds.height));
        scheduleTilt();
    }, { passive: true });
    identityStage.addEventListener("pointerleave", resetTilt);
}
motionPreference.addEventListener("change", (event) => {
    if (event.matches) {
        showAllReveals();
        if (identityCard) resetTilt();
    }
});
