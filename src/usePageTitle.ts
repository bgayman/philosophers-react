import { useEffect } from 'react';

const SITE_TITLE = 'Philosophers';

/**
 * Sets the tab title to "<title> — Philosophers" while the page is shown, and back to the site's own title when
 * it goes. (Not back to whatever the title was before: on a page the browser loaded directly, that is this
 * page's own title, written in by the server.)
 */
export default function usePageTitle(title: string | null | undefined): void {
    useEffect(() => {
        if (!title) return;
        document.title = `${title} — ${SITE_TITLE}`;
        return () => {
            document.title = SITE_TITLE;
        };
    }, [title]);
}
