import Link from "next/link"
import { siteConfig } from "@/config/site"
import { buttonVariants } from "@/components/ui/button"
import { Icons } from "@/components/icons"

export function Footer() {
    return (
        <footer className="bg-background w-full border-t">
            <div className="container mx-auto h-16 flex items-center justify-center space-x-2">
                <div className="text-md pr-2">
                    © {new Date().getFullYear()} {siteConfig.name}
                </div>
                <Link href={siteConfig.links.github} target="_blank" rel="noreferrer">
                    <div
                        className={buttonVariants({
                            size: "icon",
                            variant: "ghost",
                        })}
                    >
                        <Icons.github />
                        <span className="sr-only">GitHub</span>
                    </div>
                </Link>
            </div>
        </footer>
    );
}