"use client";

import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils"

import { siteConfig } from "@/config/site";
import { Icons } from "@/components/icons";
import { ThemeToggle } from "@/components/theme-toggle";
import {
    Collapsible,
    CollapsibleTrigger,
    CollapsibleContent,
} from "@/components/ui/collapsible";

export function Header() {
    const [isOpen, setIsOpen] = useState(false);

    const renderNavLinks = () => (
        <>
            {siteConfig.nav.map((item, index) => (
                <Link
                    key={index}
                    href={item.href}
                    className="text-md text-primary hover:text-muted-foreground"
                    onClick={() => setIsOpen(false)}
                >
                    {item.label}
                </Link>
            ))}
        </>
    );

    return (
        <header className="bg-background block top-0 z-40 border-b">
            <div className="mx-auto px-4 max-w-7xl flex h-16 items-center justify-between">
                {/* Logo and Site Name */}
                <Link href="/" className="flex items-center space-x-2">
                    <Icons.logo className="h-6 w-6" />
                    {/* <span className="font-bold">{siteConfig.name}</span> */}
                </Link>

                {/* Mobile Menu */}
                <div className="sm:hidden flex items-center">
                    {siteConfig.nav.length > 0 && (
                        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
                            <CollapsibleTrigger onClick={() => setIsOpen(!isOpen)}
                                aria-label="Toggle menu"
                                className="flex items-center justify-center p-2"
                            >
                                <div className="relative w-5 h-5">
                                    {/* Top line */}
                                    <span
                                        className={cn(
                                            "absolute block h-[1.5px] w-full bg-current origin-center transition-all duration-150",
                                            isOpen
                                                ? "top-1/2 rotate-45 -translate-y-1/2"
                                                : "top-[5px] rotate-0"
                                        )}
                                    />
                                    {/* Bottom line */}
                                    <span
                                        className={cn(
                                            "absolute block h-[1.5px] w-full bg-current origin-center transition-all duration-150",
                                            isOpen
                                                ? "top-1/2 -rotate-45 -translate-y-1/2"
                                                : "top-[13px] rotate-0"
                                        )}
                                    />
                                </div>
                            </CollapsibleTrigger>

                            <CollapsibleContent className="absolute top-16 left-0 w-full bg-background shadow-md dark:shadow-white/30 border-t">
                                <div className="flex flex-col items-start p-4 space-y-2">
                                    {renderNavLinks()}
                                </div>
                            </CollapsibleContent>

                        </Collapsible>
                    )}
                    <ThemeToggle />
                </div>

                {/* Desktop Navigation */}

                <nav className="hidden sm:flex items-center space-x-4">
                    {siteConfig.nav.length > 0 && (
                        renderNavLinks()
                    )}
                    <ThemeToggle />
                </nav>
            </div>
        </header>
    );
}