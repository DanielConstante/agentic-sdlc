---
name: seo-audit
description: Audit a site's public pages for search - titles, descriptions, canonicals, structured data, sitemap, robots, links and speed - ranked by likely traffic impact. Use before shipping public pages or when search traffic drops. Not for pages behind a login.
---

# SEO audit

Read how the project builds its page head before judging it, and check the **rendered** HTML as well as the code. Use Google Search Central and schema.org for current rules, and link what you cite.

1. **Scope.** Every public route, and where its metadata is set.
2. **Titles and descriptions.** Present, specific, and different per page. A shared fallback across many pages is a top finding.
3. **Canonicals and redirects.** One address per page; canonicals point to a page that returns 200.
4. **Status codes.** Missing pages return 404 or 410. Drafts are not public.
5. **Structured data.** The right type, its required fields, matching the visible page. Expired items lose their markup.
6. **Sitemap and robots.** Only canonical, indexable pages, with real change dates. `robots.txt` stops crawling, not indexing, so use `noindex` for that.
7. **Links and rendering.** Navigation uses real `<a href>` links. The main content is in the HTML the crawler receives.
8. **Sharing tags.** Open Graph and Twitter cards.
9. **Speed.** LCP 2.5 s or less, INP 200 ms or less, CLS 0.1 or less, at the 75th percentile.

Rank by traffic, then by number of pages affected, then by effort. State where the traffic numbers came from. If there are none, say the ranking is by page count.

**Report:** each finding with `file:line`, what a crawler sees, how many pages it affects and the root-cause fix. List CLEAN areas, and mark UNVERIFIED anything that needs Search Console or a live crawl.
