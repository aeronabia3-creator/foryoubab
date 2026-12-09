(() => {
  "use strict";
  class LoveBook {
    constructor(config) {
      this.config = config;
      this.photos = Array.isArray(config.photos)
        ? config.photos.filter((p) => p && typeof p.image === "string")
        : [];
      this.element = document.getElementById("book");
      this.spread = document.getElementById("spread");
      this.left = document.getElementById("left-page");
      this.right = document.getElementById("right-page");
      this.cover = document.getElementById("cover");
      this.controls = document.getElementById("book-controls");
      this.previous = document.getElementById("previous-page");
      this.next = document.getElementById("next-page");
      this.progress = document.getElementById("page-progress");
      this.note = document.getElementById("outside-note");
      this.announcement = document.getElementById("book-announcement");
      this.media = matchMedia("(max-width: 700px)");
      this.reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
      this.mobile = this.media.matches;
      this.position = 0;
      this.isOpen = false;
      this.busy = false;
      this.cardOpened = false;
      this.duration = Math.max(
        200,
        Math.min(1800, Number(config.pageTurnDuration) || 780),
      );
      this.flip = new PageFlip(this);
      this.configure();
      this.resize();
      this.render();
      this.listen();
    }
    configure() {
      const c = this.config;
      const text = {
        "cover-title": c.title,
        "cover-subtitle": c.subtitle,
        "cover-instruction": c.coverText,
        "cover-edition": c.coverEdition,
        "cover-bottom": c.coverBottom,
      };
      Object.entries(text).forEach(([id, value]) => {
        document.getElementById(id).textContent = value || "";
      });
      document.title = c.title || "Our Little Story";
      this.cover.setAttribute("aria-label", c.coverText || "Open our book");
      this.note.textContent = c.outsideNote || "";
      document.documentElement.style.setProperty(
        "--turn-duration",
        this.duration + "ms",
      );
    }
    listen() {
      this.cover.addEventListener("click", () => this.open());
      document
        .getElementById("close-book")
        .addEventListener("click", () => this.close());
      this.previous.addEventListener("click", () => this.flip.turn(-1));
      this.next.addEventListener("click", () => this.flip.turn(1));
      window.addEventListener("resize", () => this.resize());
      document.addEventListener("keydown", (event) => {
        if (
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)
        )
          return;
        if (
          this.isOpen &&
          ["ArrowRight", "ArrowLeft", "Escape", "Home", "End"].includes(
            event.key,
          )
        ) {
          event.preventDefault();
          if (event.key === "Escape") this.close();
          else if (event.key === "ArrowRight") this.flip.turn(1);
          else if (event.key === "ArrowLeft") this.flip.turn(-1);
          else if (!this.busy) {
            this.position = event.key === "Home" ? 0 : this.viewCount - 1;
            this.render();
          }
        }
      });
    }
    get viewCount() {
      return this.mobile
        ? this.photos.length + 1
        : Math.ceil((this.photos.length + 2) / 2);
    }
    getView(position) {
      return this.mobile
        ? { left: null, right: position }
        : { left: position * 2 - 1, right: position * 2 };
    }
    canTurn(direction) {
      return (
        this.position + direction >= 0 &&
        this.position + direction < this.viewCount
      );
    }
    resize() {
      const mobile = this.media.matches;
      if (mobile !== this.mobile) {
        const anchor = this.mobile
          ? this.position
          : Math.min(this.position * 2, this.photos.length);
        if (this.flip.active) this.flip.reset();
        this.mobile = mobile;
        this.position = mobile ? anchor : Math.floor((anchor + 1) / 2);
        this.render();
      } else if (this.flip.active) {
        this.flip.reset();
        this.render();
      }
      const height = window.innerHeight;
      const maxWidth = mobile
        ? Math.min(window.innerWidth - 54, 380)
        : Math.min((window.innerWidth - 130) / 2, 400);
      const maxHeight = Math.max(280, height - (mobile ? 170 : 180));
      this.pageWidth = Math.max(190, Math.min(maxWidth, maxHeight / 1.37));
      document.documentElement.style.setProperty(
        "--page-w",
        this.pageWidth + "px",
      );
      document.documentElement.style.setProperty(
        "--book-h",
        this.pageWidth * 1.37 + "px",
      );
    }
    open() {
      if (this.isOpen || this.busy) return;
      this.busy = true;
      this.isOpen = true;
      this.element.dataset.state = "opening";
      this.cover.setAttribute("aria-expanded", "true");
      this.note.hidden = true;
      this.controls.hidden = false;
      this.announcement.textContent =
        "The book is open. Use the arrow keys or swipe to turn the pages.";
      setTimeout(
        () => {
          this.element.dataset.state = "open";
          this.busy = false;
          this.spread.inert = false;
          this.cover.tabIndex = -1;
          this.next.disabled
            ? document
                .getElementById("close-book")
                .focus({ preventScroll: true })
            : this.next.focus({ preventScroll: true });
        },
        this.reducedMotion.matches ? 1 : 1150,
      );
    }
    close() {
      if (!this.isOpen || this.busy) return;
      this.flip.reset();
      this.busy = true;
      this.isOpen = false;
      this.position = 0;
      this.cardOpened = false;
      this.render();
      this.spread.inert = true;
      this.element.dataset.state = "closing";
      this.controls.hidden = true;
      this.note.hidden = false;
      setTimeout(
        () => {
          this.element.dataset.state = "closed";
          this.busy = false;
          this.cover.tabIndex = 0;
          this.cover.setAttribute("aria-expanded", "false");
          this.cover.focus({ preventScroll: true });
          this.announcement.textContent = "Book closed.";
        },
        this.reducedMotion.matches ? 1 : 1150,
      );
    }
    createPage(index) {
      if (index === this.photos.length) {
        const page = LoveCard.create(this.config, this.cardOpened, (opened) => {
          this.cardOpened = opened;
          this.announcement.textContent = opened
            ? this.config.finalMessage
            : "Your note is closed.";
        });
        this.addNumber(page, index + 1);
        return page;
      }
      if (index < 0) return this.dedication();
      const page = document.createElement("article");
      if (index === null || index > this.photos.length) {
        page.className = "album-page blank-page";
        page.textContent = "Our story continues…";
        return page;
      }
      const photo = this.photos[index];
      page.className = "album-page photo-page";
      page.dataset.even = String(index % 2 === 1);
      page.setAttribute(
        "aria-label",
        "Memory " + (index + 1) + (photo.caption ? ": " + photo.caption : ""),
      );
      const label = document.createElement("p");
      label.className = "page-eyebrow";
      label.textContent = photo.label || "A MEMORY TO KEEP";
      const frame = document.createElement("div");
      frame.className = "photo-frame";
      const img = document.createElement("img");
      img.alt = photo.alt || photo.caption || "Our memory " + (index + 1);
      img.draggable = false;
      img.decoding = "async";
      img.addEventListener(
        "error",
        () => {
          img.hidden = true;
          const fallback = document.createElement("div");
          fallback.className = "image-fallback";
          const heart = document.createElement("span");
          heart.textContent = "♡";
          const title = document.createElement("span");
          title.textContent = "A memory to keep";
          const detail = document.createElement("small");
          detail.textContent = "This photograph couldn’t be loaded.";
          fallback.append(heart, title, detail);
          frame.append(fallback);
        },
        { once: true },
      );
      img.src = photo.image;
      frame.append(img);
      const caption = document.createElement("p");
      caption.className = "photo-caption";
      caption.textContent = photo.caption || "\u00a0";
      page.append(label, frame, caption);
      this.addNumber(page, index + 1);
      return page;
    }
    dedication() {
      const page = document.createElement("article");
      page.className = "album-page dedication-page";
      const create = (tag, cls, text) => {
        const el = document.createElement(tag);
        el.className = cls;
        el.textContent = text;
        return el;
      };
      page.append(
        create("p", "page-eyebrow", "EVERY PAGE, A PIECE OF US"),
        create("span", "dedication-heart", "♡"),
        create("h2", "dedication-title", this.config.dedicationTitle),
        create("p", "dedication-text", this.config.dedicationText),
        create("span", "dedication-line", ""),
        create("p", "dedication-to", "FOR " + this.config.girlfriendName),
      );
      return page;
    }
    addNumber(page, number) {
      const el = document.createElement("span");
      el.className = "page-number";
      el.textContent = String(number).padStart(2, "0");
      page.append(el);
    }
    renderPage(slot, index) {
      slot.replaceChildren(this.createPage(index));
    }
    render() {
      const view = this.getView(this.position);
      if (!this.mobile) this.renderPage(this.left, view.left);
      else this.left.replaceChildren();
      this.renderPage(this.right, view.right);
      this.previous.disabled = !this.canTurn(-1);
      this.next.disabled = !this.canTurn(1);
      const total = this.photos.length + 1;
      const first = this.mobile ? view.right + 1 : Math.max(1, view.left + 1);
      const last = Math.min(total, view.right + 1);
      this.progress.textContent =
        (first === last
          ? String(first).padStart(2, "0")
          : String(first).padStart(2, "0") +
            "–" +
            String(last).padStart(2, "0")) +
        " / " +
        String(total).padStart(2, "0");
      if (this.isOpen)
        this.announcement.textContent =
          "Page " +
          first +
          (first !== last ? " to " + last : "") +
          " of " +
          total +
          (last === total ? ". A special message is waiting for you." : ".");
      // Load the next photographs before the user reaches them.
      const start = Math.max(0, view.right + 1);
      this.photos.slice(start, start + 2).forEach((photo) => {
        const image = new Image();
        image.src = photo.image;
      });
    }
  }
  window.loveBook = new LoveBook(BOOK_CONFIG);
})();
