class InfiniteCarousel {
  constructor(
    root,
    {
      mainRatio = 0.8,
      gapPx = 16,
      transitionMs = 500,
      dragThreshold = 0.2,
    } = {}
  ) {
    this.root = root;
    this.windowEl = root.querySelector(".carousel__window");
    this.trackEl = root.querySelector(".carousel__track");
    this.slides = Array.from(this.trackEl.children);

    this.mainRatio = mainRatio;
    this.gapPx = gapPx;
    this.transitionMs = transitionMs;
    this.dragThreshold = dragThreshold;

    this.currentIndex = 1;
    this.isDragging = false;
    this.isAnimating = false; // 🔒 lock for animation

    // Add data-index for logical tracking
    this.slides.forEach((slide, i) => (slide.dataset.index = i + 1));

    this._setup();
  }

  /* ---------- Utility: Debounce ---------- */
  _debounce(fn, delay = 200) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  _setup() {
    // Clone first and last
    const first = this.slides[0];
    const last = this.slides[this.slides.length - 1];
    const cloneFirst = first.cloneNode(true);
    const cloneLast = last.cloneNode(true);
    this.trackEl.prepend(cloneLast);
    this.trackEl.appendChild(cloneFirst);

    this.allSlides = Array.from(this.trackEl.children);
    this.total = this.slides.length;

    cloneFirst.dataset.index = "clone-first";
    cloneLast.dataset.index = "clone-last";

    this._layout();
    this._goTo(this.currentIndex, false);

    // Buttons (with animation lock)
    this.root
      .querySelector('[data-action="next"]')
      .addEventListener("click", () => this._safeNext());
    this.root
      .querySelector('[data-action="prev"]')
      .addEventListener("click", () => this._safePrev());

    // Infinite loop reposition
    this.trackEl.addEventListener("transitionend", () => {
      this.isAnimating = false; // unlock
      if (this.currentIndex === 0) this._jumpTo(this.total);
      else if (this.currentIndex === this.total + 1) this._jumpTo(1);
    });

    // Drag support
    this._bindDrag();

    // Responsive layout (debounced)
    window.addEventListener(
      "resize",
      this._debounce(() => this._layout(), 200)
    );
  }

  /* ---------- Layout ---------- */
  _layout() {
    const winWidth = this.windowEl.clientWidth;
    const mainWidth = winWidth * this.mainRatio;
    const peekWidth = (winWidth - mainWidth) / 2;

    this.slideWidth = mainWidth;
    this.trackEl.style.gap = `${this.gapPx}px`;
    this.allSlides.forEach(
      (slide) => (slide.style.width = `${this.slideWidth}px`)
    );

    this.step = this.slideWidth + this.gapPx;
    this.baseOffset = peekWidth;

    this._applyTransform(false);
    this._updateActiveState();
  }

  _applyTransform(animate = true) {
    if (!animate) this.trackEl.style.transition = "none";
    const offset = -(this.currentIndex * this.step) + this.baseOffset;
    this.trackEl.style.transform = `translateX(${offset}px)`;
    if (!animate) {
      void this.trackEl.offsetWidth;
      this.trackEl.style.transition = `transform ${this.transitionMs}ms ease-in-out`;
    }
  }

  _goTo(index, animate = true) {
    this.currentIndex = index;
    this._applyTransform(animate);
    this._updateActiveState();
  }

  _jumpTo(index) {
    this._goTo(index, false);
  }

  next() {
    this._goTo(this.currentIndex + 1);
  }

  prev() {
    this._goTo(this.currentIndex - 1);
  }

  /* ---------- Safe nav with lock ---------- */
  _safeNext() {
    if (this.isAnimating) return;
    this.isAnimating = true;
    this.next();
    setTimeout(() => (this.isAnimating = false), this.transitionMs);
  }

  _safePrev() {
    if (this.isAnimating) return;
    this.isAnimating = true;
    this.prev();
    setTimeout(() => (this.isAnimating = false), this.transitionMs);
  }

  /* ---------- Update DOM Classes ---------- */
  _updateActiveState() {
    let active = this.currentIndex;
    if (active === 0) active = this.total;
    if (active === this.total + 1) active = 1;

    const prevIndex = active - 1 < 1 ? this.total : active - 1;
    const nextIndex = active + 1 > this.total ? 1 : active + 1;

    this.allSlides.forEach((s) =>
      s.classList.remove("is-prev", "is-active", "is-next")
    );

    this.allSlides.forEach((slide) => {
      const idx = parseInt(slide.dataset.index);
      if (idx === active) slide.classList.add("is-active");
      else if (idx === prevIndex) slide.classList.add("is-prev");
      else if (idx === nextIndex) slide.classList.add("is-next");
    });
  }

  /* ---------- Drag / Touch ---------- */
  _bindDrag() {
    const start = (clientX) => {
      if (this.isAnimating) return; // lock while animating
      this.isDragging = true;
      this.startX = clientX;
      this.prevTranslate = -(this.currentIndex * this.step) + this.baseOffset;
      this.trackEl.style.transition = "none";
    };

    const move = (clientX) => {
      if (!this.isDragging) return;
      const delta = clientX - this.startX;
      const position = this.prevTranslate + delta;
      this.trackEl.style.transform = `translateX(${position}px)`;
    };

    const end = (clientX) => {
      if (!this.isDragging) return;
      this.isDragging = false;

      const movedBy = clientX - this.startX;
      const threshold = this.slideWidth * this.dragThreshold;
      this.trackEl.style.transition = `transform ${this.transitionMs}ms ease-in-out`;

      if (movedBy < -threshold) this._safeNext();
      else if (movedBy > threshold) this._safePrev();
      else this._goTo(this.currentIndex);
    };

    // Mouse
    this.windowEl.addEventListener("mousedown", (e) => {
      e.preventDefault();
      start(e.pageX);
    });
    window.addEventListener("mousemove", (e) => {
      if (this.isDragging) move(e.pageX);
    });
    window.addEventListener("mouseup", (e) => {
      if (this.isDragging) end(e.pageX);
    });

    // Touch
    this.windowEl.addEventListener(
      "touchstart",
      (e) => start(e.touches[0].clientX),
      { passive: true }
    );
    window.addEventListener(
      "touchmove",
      (e) => {
        if (this.isDragging) move(e.touches[0].clientX);
      },
      { passive: true }
    );
    window.addEventListener("touchend", (e) => {
      if (this.isDragging) end(e.changedTouches[0].clientX);
    });

    this.trackEl.addEventListener("dragstart", (e) => e.preventDefault());
  }
}

// Init
document.addEventListener("DOMContentLoaded", () => {
  new InfiniteCarousel(document.getElementById("carousel"), {
    mainRatio: 0.8,
    gapPx: 16,
    transitionMs: 500,
    dragThreshold: 0.2,
  });
});
