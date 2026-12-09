/* The card is a real keyboard-accessible disclosure. Message text is never HTML. */
window.LoveCard = {
  create(config, opened, onChange) {
    const page = document.createElement("article");
    page.className = "album-page ending-page";
    page.setAttribute("aria-label", "A special message");
    const eyebrow = document.createElement("p");
    eyebrow.className = "page-eyebrow";
    eyebrow.textContent = "SAVED THE BEST FOR LAST";
    const heading = document.createElement("h2");
    heading.textContent = config.cardTitle;
    const wrap = document.createElement("div");
    wrap.className = "card-wrap";
    const card = document.createElement("div");
    card.className = "love-card" + (opened ? " is-open" : "");
    const inside = document.createElement("div");
    inside.className = "card-inside";
    const content = document.createElement("div");
    content.className = "card-inside-content";
    const to = document.createElement("p");
    to.className = "card-salutation";
    to.textContent = "To " + config.girlfriendName + ",";
    const message = document.createElement("p");
    message.className = "card-message";
    message.textContent = config.finalMessage;
    const signature = document.createElement("p");
    signature.className = "card-signature";
    signature.textContent = config.signature;
    content.append(to, message, signature);
    inside.append(content);
    inside.setAttribute("aria-hidden", String(!opened));
    const flap = document.createElement("button");
    flap.type = "button";
    flap.className = "card-flap";
    flap.setAttribute("aria-label", "Open your special message");
    flap.setAttribute("aria-expanded", String(opened));
    const front = document.createElement("span");
    front.className = "card-flap-content";
    const tiny = document.createElement("span");
    tiny.className = "card-tiny";
    tiny.textContent = "WITH ALL MY LOVE";
    const title = document.createElement("span");
    title.className = "card-front-title";
    title.textContent = "For you,\n" + config.girlfriendName;
    const seal = document.createElement("span");
    seal.className = "wax-seal";
    seal.textContent = "♡";
    seal.setAttribute("aria-hidden", "true");
    front.append(tiny, title, seal);
    flap.append(front);
    card.append(inside, flap);
    wrap.append(card);
    const hint = document.createElement("button");
    hint.type = "button";
    hint.className = "card-hint";
    hint.textContent = opened
      ? "Close your note"
      : config.cardPrompt + " · tap to open";
    if (opened) flap.tabIndex = -1;
    const toggle = () => {
      opened = !opened;
      card.classList.toggle("is-open", opened);
      inside.setAttribute("aria-hidden", String(!opened));
      flap.setAttribute("aria-expanded", String(opened));
      flap.tabIndex = opened ? -1 : 0;
      hint.textContent = opened
        ? "Close your note"
        : config.cardPrompt + " · tap to open";
      if (opened) hint.focus({ preventScroll: true });
      onChange(opened);
    };
    flap.addEventListener("click", toggle);
    hint.addEventListener("click", toggle);
    page.append(eyebrow, heading, wrap, hint);
    return page;
  },
};
