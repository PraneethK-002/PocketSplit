import { useEffect } from "react";

const DEFAULT_DESCRIPTION =
  "PocketSplit helps roommates, friends, and groups track shared expenses, split bills accurately, and minimize settlement payments.";

/**
 * Updates document title and meta description for the current route.
 */
export default function usePageTitle(title, description = DEFAULT_DESCRIPTION) {
  useEffect(() => {
    document.title = title ? `${title} | PocketSplit` : "PocketSplit — Smart Group Expense Splitter";

    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "description");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", description);
  }, [title, description]);
}
