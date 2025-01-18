import Projects from "./_components/projects";

export default function Home() {
  return (
    <main className="flex flex-grow items-center justify-center">
      <div className="text-center">
        <h1 className="text-6xl font-bold tracking-tight mb-2">
          <span
            className="
            relative bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent
            before:content-[''] before:absolute before:inset-0
            before:-z-10 before:bg-gradient-to-br before:from-blue-600 before:to-purple-600 
            before:blur-lg before:opacity-10"
          >
            cawd
          </span>
        </h1>
        <p className="text-xl text-muted-foreground pl-2">creativity first.</p>
        <Projects />
      </div>
    </main>
  );
}
