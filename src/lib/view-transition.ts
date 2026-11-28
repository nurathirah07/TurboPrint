/**
 * React's view-transition APIs (the ViewTransition component and addTransitionType), re-exported
 * so components never name them in their own React import.
 *
 * Why: vinext treats them as canary APIs. In any file whose React import names one of them, it
 * points every React import in that file at a stand-in module that drops the ordinary hooks
 * (useEffect, useTransition and so on), and the page fails to render. Files that also use hooks
 * import these two from here instead. This file has no other React import, so nothing is lost.
 * (Keep this comment free of a literal import line naming them: vinext matches on the text.)
 */
export { ViewTransition, addTransitionType } from "react";
