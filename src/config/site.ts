export type SiteConfig = typeof siteConfig

interface NavItem {
    href: string;
    label: string;
}

export const siteConfig = {
    name: "cawd",
    description:
        "Landing page",
    nav: [] as NavItem[],
    links: {
        github: "https://instagram.com/cawd",
    },
}