/* Pointer events unify mouse, pen and touch. A turn follows the finger in 3D. */
window.PageFlip = class PageFlip {
  constructor(book) {
    this.book = book;
    this.leaf = document.getElementById("turning-leaf");
    this.front = this.leaf.querySelector(".leaf-front");
    this.back = this.leaf.querySelector(".leaf-back");
    this.drag = null;
    this.active = null;
    this.timer = null;
    book.spread.addEventListener("pointerdown", (event) =>
      this.pointerDown(event),
    );
    book.spread.addEventListener("pointermove", (event) =>
      this.pointerMove(event),
    );
    book.spread.addEventListener("pointerup", (event) => this.pointerUp(event));
    book.spread.addEventListener("pointercancel", () => this.cancelDrag());
    book.spread.addEventListener("lostpointercapture", () => this.cancelDrag());
  }
  begin(direction) {
    const b = this.book;
    if (b.busy || !b.isOpen || !b.canTurn(direction)) return false;
    b.busy = true;
    const target = b.position + direction;
    this.active = { direction, target, progress: 0 };
    const current = b.getView(b.position),
      next = b.getView(target);
    this.front.replaceChildren();
    this.back.replaceChildren();
    if (b.mobile) {
      this.front.append(
        b.createPage(direction > 0 ? current.right : next.right),
      );
      this.back.append(
        b.createPage(direction > 0 ? next.right : current.right),
      );
      b.renderPage(b.right, direction > 0 ? next.right : current.right);
    } else if (direction > 0) {
      this.front.append(b.createPage(current.right));
      this.back.append(b.createPage(next.left));
      b.renderPage(b.right, next.right);
    } else {
      this.front.append(b.createPage(next.right));
      this.back.append(b.createPage(current.left));
      b.renderPage(b.left, next.left);
    }
    this.leaf.inert = true;
    this.leaf.hidden = false;
    this.leaf.classList.remove("is-settling");
    this.update(0);
    return true;
  }
  update(progress) {
    if (!this.active) return;
    this.active.progress = Math.max(0, Math.min(1, progress));
    const { direction } = this.active;
    // A phone turns only to the edge of its single-page viewport.
    const angle = this.book.mobile ? 100 : 180;
    const rotation =
      direction > 0
        ? -angle * this.active.progress
        : -angle * (1 - this.active.progress);
    this.leaf.style.transform = `rotateY(${rotation}deg)`;
    this.leaf.style.setProperty(
      "--fold-shadow",
      Math.sin(Math.PI * this.active.progress).toFixed(3),
    );
  }
  finish(commit = true) {
    if (!this.active) return;
    const remaining = commit ? 1 - this.active.progress : this.active.progress;
    const duration = this.book.reducedMotion.matches
      ? 1
      : Math.max(180, this.book.duration * remaining);
    this.leaf.style.setProperty("--settle-duration", duration + "ms");
    // Force a layout so the transition always begins at the dragged angle.
    void this.leaf.offsetWidth;
    this.leaf.classList.add("is-settling");
    this.update(commit ? 1 : 0);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.complete(commit), duration + 30);
  }
  complete(commit) {
    if (!this.active) return;
    if (commit) this.book.position = this.active.target;
    this.active = null;
    this.drag = null;
    this.leaf.hidden = true;
    this.leaf.classList.remove("is-settling");
    this.front.replaceChildren();
    this.back.replaceChildren();
    this.book.busy = false;
    this.book.render();
  }
  turn(direction) {
    if (this.begin(direction)) this.finish(true);
  }
  pointerDown(event) {
    const b = this.book;
    if (
      event.button !== 0 ||
      b.busy ||
      !b.isOpen ||
      event.target.closest("button,.card-inside")
    )
      return;
    this.drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      lastX: event.clientX,
      time: performance.now(),
      direction: 0,
      started: false,
    };
    b.spread.setPointerCapture(event.pointerId);
  }
  pointerMove(event) {
    const d = this.drag;
    if (!d || event.pointerId !== d.id) return;
    const dx = event.clientX - d.x,
      dy = event.clientY - d.y;
    if (!d.started) {
      if (Math.abs(dx) < 8) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.25) {
        this.drag = null;
        return;
      }
      d.direction = dx < 0 ? 1 : -1;
      if (!this.begin(d.direction)) {
        this.drag = null;
        return;
      }
      d.started = true;
    }
    d.lastX = event.clientX;
    this.update(
      Math.abs(Math.min(0, (event.clientX - d.x) * d.direction)) /
        (this.book.pageWidth * 0.95),
    );
  }
  pointerUp(event) {
    const d = this.drag;
    if (!d || event.pointerId !== d.id) return;
    this.drag = null;
    if (d.started && this.active) {
      const distance = Math.abs(event.clientX - d.x);
      const velocity = distance / Math.max(1, performance.now() - d.time);
      this.finish(
        this.active.progress > 0.22 || (distance > 28 && velocity > 0.4),
      );
    } else if (Math.hypot(event.clientX - d.x, event.clientY - d.y) < 8) {
      const box = this.book.spread.getBoundingClientRect();
      const fraction = (event.clientX - box.left) / box.width;
      // The outer margins are unobtrusive click targets; photos remain the focus.
      if (fraction > 0.68) this.turn(1);
      else if (fraction < 0.32) this.turn(-1);
    }
    if (this.book.spread.hasPointerCapture(event.pointerId))
      this.book.spread.releasePointerCapture(event.pointerId);
  }
  cancelDrag() {
    if (!this.drag) return;
    const started = this.drag.started;
    this.drag = null;
    if (started && this.active) this.finish(false);
  }
  reset() {
    clearTimeout(this.timer);
    this.drag = null;
    this.active = null;
    this.leaf.hidden = true;
    this.front.replaceChildren();
    this.back.replaceChildren();
    this.book.busy = false;
  }
};
