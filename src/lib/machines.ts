/*
 * Every UI state machine on the website, in one place (DESIGN.md, Revision 15).
 *
 * Each one is a plain function of (state, event) → state, or of facts → state: no React, no DOM,
 * so the rules can be read (and tested) on their own. The components only wire them up, and
 * each shows its state on the page as a data attribute (data-state, data-look, …), so CSS,
 * tests and agents driving a browser can all read what the interface is doing.
 *
 *   machine          states                                   where                  page attribute
 *   ---------------  ---------------------------------------  ---------------------  -------------------------------
 *   peek             closed · open · closing                  home row close-up      [role=dialog][data-state]
 *   viewer           inline · fullscreen (+ photo index)       product photos         [data-gallery][data-state]
 *   header look      clear · night · frosted · solid          navbar                 header[data-look], [data-place]
 *   menu             closed · open                            phone menu             button[aria-expanded], #mobile-menu
 *   browse/paging    filter + search + pages; auto·manual·done catalogue grid          section[data-paging][data-shown]
 *   row motion       still · drifting · paused · dragging ·   home row               [data-motion]
 *                    gliding
 *   wheel            turning · settling · dragging · held ·    home feedback cards    [data-feedback][data-motion]
 *                    still (+ play: auto · held, by who holds it)  [data-play]
 *   delete step      idle · asking · deleting                 Admin delete buttons   [data-state]
 */

// ---------- peek: the home row's close-up --------------------------------------------------------
// closed --open(i)--> open(i) --step--> open(i±1) --close--> closing(i) --closed--> closed
// "closing" exists so the card can fly back to its tile; nothing else happens while it does.

export type Peek = { phase: "closed" } | { phase: "open" | "closing"; index: number };
export type PeekEvent =
  | { type: "open"; index: number }
  | { type: "step"; by: 1 | -1; count: number }
  | { type: "close" }
  | { type: "closed" };

export const PEEK_CLOSED: Peek = { phase: "closed" };

export function peek(state: Peek, event: PeekEvent): Peek {
  switch (event.type) {
    case "open":
      return state.phase === "closed" ? { phase: "open", index: event.index } : state;
    case "step":
      return state.phase === "open" && event.count > 0
        ? { phase: "open", index: (state.index + event.by + event.count) % event.count }
        : state;
    case "close":
      return state.phase === "open" ? { phase: "closing", index: state.index } : state;
    case "closed":
      return PEEK_CLOSED;
  }
}

// ---------- viewer: a product's photos ------------------------------------------------------------
// inline(i) --enlarge--> fullscreen(i) --shrink--> inline(i); show(j) and step move the photo in
// either view. The photo shown is never out of range.

export type Viewer = { view: "inline" | "fullscreen"; index: number };
export type ViewerEvent =
  | { type: "show"; index: number }
  | { type: "step"; by: 1 | -1; count: number }
  | { type: "enlarge" }
  | { type: "shrink" };

export function viewer(state: Viewer, event: ViewerEvent): Viewer {
  switch (event.type) {
    case "show":
      return { ...state, index: event.index };
    case "step":
      return event.count > 1 ? { ...state, index: (state.index + event.by + event.count) % event.count } : state;
    case "enlarge":
      return { ...state, view: "fullscreen" };
    case "shrink":
      return { ...state, view: "inline" };
  }
}

// ---------- header look and place: the navbar -----------------------------------------------------
// One look at a time, decided in this order: the phone menu is open → solid; over a dark hero →
// clear (transparent, white text); on a dark page → night (frosted, white text); else frosted.
// Place: tucked away while scrolling down (except where the page asks it to stay), else shown;
// the open menu always shows it.

export type HeaderLook = "solid" | "clear" | "night" | "frosted";
export type HeaderPlace = "shown" | "tucked";

export function headerLook(facts: { menuOpen: boolean; overHero: boolean; darkPage: boolean }): HeaderLook {
  if (facts.menuOpen) return "solid";
  if (facts.overHero) return "clear";
  if (facts.darkPage) return "night";
  return "frosted";
}

export const headerPlace = (facts: { menuOpen: boolean; scrolledAway: boolean }): HeaderPlace =>
  facts.scrolledAway && !facts.menuOpen ? "tucked" : "shown";

/** Looks with white text (a dark backdrop behind the header) */
export const isDarkLook = (look: HeaderLook) => look === "clear" || look === "night";

// ---------- browse: the catalogue's filter, search and pages ---------------------------------------
// Choosing a category or changing the search starts again from the first page of results.
// More results arrive a page at a time: automatically while the visitor nears the end (a few
// times), then by pressing "Show more", until everything matching is shown.

export const BROWSE_PAGE = 24;
export const BROWSE_AUTO_PAGES = 3;

export type Browse = { category: string; query: string; limit: number; autoLoads: number };
export type BrowseEvent =
  | { type: "category"; slug: string }
  | { type: "search"; query: string }
  | { type: "more"; auto: boolean }
  // Coming back from a design (Revision 16): the same number of designs as before, never fewer
  | { type: "restore"; limit: number; autoLoads: number };

export const startBrowse = (category: string, query: string): Browse => ({ category, query, limit: BROWSE_PAGE, autoLoads: 0 });

export function browse(state: Browse, event: BrowseEvent): Browse {
  switch (event.type) {
    case "category":
      return startBrowse(event.slug, state.query);
    case "search":
      return startBrowse(state.category, event.query);
    case "more":
      return { ...state, limit: state.limit + BROWSE_PAGE, autoLoads: state.autoLoads + (event.auto ? 1 : 0) };
    case "restore":
      return { ...state, limit: Math.max(state.limit, event.limit), autoLoads: Math.max(state.autoLoads, event.autoLoads) };
  }
}

/** How the rest of the results arrive: all shown · automatically · by pressing "Show more" */
export type Paging = "done" | "auto" | "manual";
export function paging(state: Browse, total: number): Paging {
  if (state.limit >= total) return "done";
  return state.autoLoads < BROWSE_AUTO_PAGES ? "auto" : "manual";
}

// ---------- row motion: the home row --------------------------------------------------------------
// Read off the motion loop's numbers each frame; only a change of name is written to the page.

export type RowMotion = "still" | "dragging" | "gliding" | "paused" | "drifting";
export function rowMotion(facts: { reducedMotion: boolean; dragging: boolean; inertia: number; held: boolean; speed: number }): RowMotion {
  if (facts.dragging) return "dragging";
  if (Math.abs(facts.inertia) >= 1) return "gliding";
  if (facts.reducedMotion) return "still";
  if (facts.held) return facts.speed < 1 ? "paused" : "drifting"; // easing to a stop counts as drifting
  return "drifting";
}

// ---------- wheel: the home page's customer feedback cards (Revisions 19–20) ------------------------
// It turns slowly and never stops by itself. A hand on it holds it: the mouse over it, keyboard focus
// inside it, or on a phone a tap or a drag on it. Held, it eases to a stop with the nearest card
// upright, and the visitor can drag it, swipe it, click a card or use the arrows. When every hand has
// let go (the mouse leaves, focus leaves, or on a phone a tap elsewhere on the page or the wheel
// scrolled out of sight) it picks up speed again. With reduced motion it never turns by itself.
//
//   hands:   {} --hold(hand)--> {hand} --let go(hand)--> {} · away: a phone's tap no longer holds it
//   play:    auto (no hands) · held (any hand)
//   motion:  turning --hold--> settling --arrived--> held --let go--> turning
//            held --drag--> dragging --let go--> settling --arrived--> held   (still: reduced motion)

export type WheelHands = { hover: boolean; focus: boolean; touch: boolean };
export type WheelHand = keyof WheelHands;
export type WheelHandEvent = { type: "hold" | "let go"; hand: WheelHand } | { type: "away" };
export const NO_HANDS: WheelHands = { hover: false, focus: false, touch: false };

export function wheelHands(state: WheelHands, event: WheelHandEvent): WheelHands {
  switch (event.type) {
    case "hold":
      return state[event.hand] ? state : { ...state, [event.hand]: true };
    case "let go":
      return state[event.hand] ? { ...state, [event.hand]: false } : state;
    case "away":
      return state.touch ? { ...state, touch: false } : state;
  }
}

export type WheelPlay = "auto" | "held";
export const wheelPlay = (hands: WheelHands): WheelPlay => (hands.hover || hands.focus || hands.touch ? "held" : "auto");

export type WheelMotion = "turning" | "settling" | "dragging" | "held" | "still";
export function wheelMotion(facts: { play: WheelPlay; reducedMotion: boolean; dragging: boolean; settling: boolean }): WheelMotion {
  if (facts.dragging) return "dragging";
  if (facts.settling) return "settling";
  if (facts.play === "held") return "held";
  return facts.reducedMotion ? "still" : "turning";
}

// ---------- delete step: Admin delete buttons -------------------------------------------------------
// idle --Delete--> asking --Yes--> deleting (the row then disappears) · asking --Cancel/Escape--> idle

export type DeleteStep = "idle" | "asking" | "deleting";
export const deleteStep = (facts: { asking: boolean; pending: boolean }): DeleteStep =>
  !facts.asking ? "idle" : facts.pending ? "deleting" : "asking";
