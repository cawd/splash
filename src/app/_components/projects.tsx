import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Icons } from "../../components/icons";
import Link from "next/link";
import { ExternalLink } from "lucide-react";

interface Project {
  name: string;
  description: string;
  githubLink?: string;
  contentLink?: string;
}

const projects: Project[] = [
  {
    name: "CodeWrap",
    description: "View your local code stats. Free & Open Source.",
    contentLink: "https://codewrap.dev",
  },
  {
    name: "MLXChat",
    description: "Chat with your documents. On your machine.",
    githubLink: "https://github.com/mlx-chat/mlx-chat-app",
  },
  {
    name: "JustPush",
    description: "Ship Faster. Automate Pull Requests.",
    contentLink: "https://justpush.dev",
  },
  {
    name: "StockScapesLLC",
    description: "Professional site for Easton Stock",
    githubLink: "https://github.com/cawd/stockscapes",
    contentLink: "https://stockscapesllc.com",
  },
];

export default function Projects() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {projects.map((project) => (
          <Project key={project.name} project={project} />
        ))}
        <Card className="lg:min-w-[25rem] h-[76px] flex flex-col items-center justify-center">
          <div className="text-sm text-muted-foreground italic">
            Coming soon...
          </div>
        </Card>
      </div>
    </div>
  );
}

function Project({ project }: { project: Project }) {
  const { name, description, contentLink, githubLink } = project;

  return (
    <Card className="lg:min-w-[25rem]">
      <div className="flex items-start flex-row justify-between px-6 py-4">
        <CardHeader className="items-start p-0">
          {contentLink ? (
            <Link href={contentLink} target="_blank">
              <CardTitle className="flex flex-row gap-2 items-center hover:text-blue-400 group">
                {name}{" "}
                <ExternalLink className="h-3 w-3 text-muted-foreground group-hover:text-blue-400" />
              </CardTitle>
            </Link>
          ) : (
            <CardTitle>{name}</CardTitle>
          )}
          <CardDescription className="text-left">{description}</CardDescription>
        </CardHeader>
        <div className="flex flex-row items-center gap-1">
          {githubLink && (
            <Link
              href={githubLink}
              target="_blank"
              className="flex items-center gap-2"
            >
              <Icons.github className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>
    </Card>
  );
}
