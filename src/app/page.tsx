"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Image as ImageIcon, X, Bug, Loader2, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface BugTask {
  id: string;
  description: string;
  images: string[];
  status: "pending" | "processing" | "completed" | "failed";
  resultLink?: string;
  logs?: string[];
  createdAt: number;
}

export default function BugFixerPage() {
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [queue, setQueue] = useState<BugTask[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf("image") !== -1) {
        const blob = items[i].getAsFile();
        if (blob) {
          const reader = new FileReader();
          reader.onload = (event) => {
            const result = event.target?.result as string;
            setImages((prev) => [...prev, result]);
          };
          reader.readAsDataURL(blob);
        }
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach((file) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          const result = event.target?.result as string;
          setImages((prev) => [...prev, result]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description && images.length === 0) return;

    setIsSubmitting(true);
    try {
      const resp = await fetch("/api/bugs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description, images }),
      });
      const newTask = await resp.json();
      setQueue((prev) => [newTask, ...prev]);
      setDescription("");
      setImages([]);
    } catch (err) {
      console.error("Failed to submit bug:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Poll for queue status
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const resp = await fetch("/api/bugs");
        const data = await resp.json();
        setQueue(data);
      } catch (err) {
        console.error("Failed to fetch queue:", err);
      }
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <main className="min-h-screen p-8 max-w-4xl mx-auto space-y-12 animate-fade-in">
      <header className="text-center space-y-4">
        <div className="inline-flex items-center justify-center p-3 bg-blue-600/20 rounded-2xl mb-4 border border-blue-500/30">
          <Bug className="w-8 h-8 text-blue-400" />
        </div>
        <h1 className="text-5xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-cyan-400">
          Jules Bug Fixer
        </h1>
        <p className="text-muted-foreground text-lg">
          Paste bug reports and screenshots. We'll handle the rest, serially.
        </p>
      </header>

      <section className="glass rounded-3xl p-8 space-y-6 shadow-2xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div
            onPaste={handlePaste}
            className="group relative"
          >
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Paste bug description here or paste an image (Ctrl+V)..."
              className="w-full h-48 bg-black/20 border-2 border-white/5 rounded-2xl p-6 focus:outline-none focus:border-blue-500/50 transition-all resize-none text-lg leading-relaxed placeholder:text-neutral-600"
            />
            <div className="absolute bottom-4 right-4 flex items-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-3 text-neutral-400 hover:text-white bg-white/5 rounded-xl hover:bg-white/10 transition-colors"
                title="Add Image"
              >
                <ImageIcon className="w-5 h-5" />
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageUpload}
                className="hidden"
                accept="image/*"
                multiple
              />
              <button
                type="submit"
                disabled={isSubmitting || (!description && images.length === 0)}
                className="btn-primary px-8 py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-neutral-800 disabled:text-neutral-500 rounded-xl font-semibold flex items-center gap-2 transition-all shadow-lg shadow-blue-900/20 active:scale-95"
              >
                {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                Process Bug
              </button>
            </div>
          </div>

          {images.length > 0 && (
            <div className="flex flex-wrap gap-4 pt-4 border-t border-white/5">
              {images.map((img, idx) => (
                <div key={idx} className="relative group w-24 h-24 rounded-xl overflow-hidden border border-white/10">
                  <img src={img} alt="bug screenshot" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="absolute top-1 right-1 p-1 bg-black/60 rounded-lg group-hover:opacity-100 opacity-0 transition-opacity"
                  >
                    <X className="w-3 h-3 text-white" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </form>
      </section>

      <section className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <h2 className="text-2xl font-semibold flex items-center gap-2">
            Execution Queue
            <span className="text-sm font-mono bg-white/5 px-2 py-0.5 rounded text-neutral-500">{queue.length}</span>
          </h2>
        </div>

        <div className="grid gap-4">
          {queue.length === 0 ? (
            <div className="text-center py-20 border-2 border-dashed border-white/5 rounded-3xl text-neutral-600">
              Queue is empty. Submit a bug to get started.
            </div>
          ) : (
            queue.map((task) => (
              <div
                key={task.id}
                className={cn(
                  "glass p-6 rounded-2xl flex flex-col gap-4 transition-all border-l-4",
                  task.status === "processing" ? "border-l-blue-500 bg-blue-500/5" :
                    task.status === "completed" ? "border-l-green-500" :
                      task.status === "failed" ? "border-l-red-500" : "border-l-neutral-700"
                )}
              >
                <div className="flex items-center justify-between gap-6">
                  <div className="flex-1 space-y-1">
                    <p className="font-medium line-clamp-1">{task.description || "Bug report without text"}</p>
                    <div className="flex items-center gap-4 text-sm text-neutral-500">
                      <span className="flex items-center gap-1.5 capitalize">
                        {task.status === "processing" && <Loader2 className="w-3 h-3 animate-spin" />}
                        {task.status === "completed" && <CheckCircle2 className="w-3 h-3 text-green-500" />}
                        {task.status}
                      </span>
                      <span>•</span>
                      <span>{new Date(task.createdAt).toLocaleTimeString()}</span>
                      {task.images.length > 0 && (
                        <>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <ImageIcon className="w-3 h-3" /> {task.images.length}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {task.status === "processing" && (
                      <div className="px-4 py-2 bg-blue-500/20 text-blue-400 rounded-full text-xs font-mono uppercase tracking-wider border border-blue-500/30">
                        Fixing...
                      </div>
                    )}
                    {task.status === "pending" && (
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          await fetch("/api/bugs", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: task.id, action: "cancel" }),
                          });
                        }}
                        className="p-2 text-neutral-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors border border-transparent hover:border-red-400/20"
                        title="Cancel Task"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    )}
                    {task.status === "completed" && task.resultLink && (
                      <a
                        href={task.resultLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 bg-green-500/20 text-green-400 hover:bg-green-500/30 rounded-xl text-sm font-semibold border border-green-500/30 transition-colors flex items-center gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        View Result
                      </a>
                    )}
                    {(task.status === "completed" || task.status === "failed") && (
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          await fetch("/api/bugs", {
                            method: "DELETE",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: task.id }),
                          });
                        }}
                        className="p-2 text-neutral-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors border border-transparent hover:border-red-400/20"
                        title="Delete History"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Log Terminal */}
                {(task.status === "processing" || (task.status === "completed" && task.logs) || (task.status === "failed" && task.logs)) && (
                  <div className="bg-black/40 rounded-xl p-4 font-mono text-xs overflow-hidden border border-white/5 space-y-1">
                    <div className="flex items-center justify-between mb-2 text-neutral-500 uppercase tracking-widest text-[10px]">
                      <span>Execution Logs</span>
                      {task.status === "processing" && <span className="animate-pulse flex items-center gap-1"><span className="w-1.5 h-1.5 bg-blue-500 rounded-full" /> streaming</span>}
                    </div>
                    <div className="max-h-60 overflow-y-auto space-y-1 custom-scrollbar scroll-smooth">
                      {task.logs?.map((log, i) => (
                        <div key={i} className={cn(
                          "break-all",
                          log.startsWith("[ERR]") ? "text-red-400" : "text-neutral-300"
                        )}>
                          <span className="text-neutral-600 mr-2 font-bold">{">"}</span> {log}
                        </div>
                      ))}
                      {(!task.logs || task.logs.length === 0) && <div className="text-neutral-600 animate-pulse italic text-center py-2">Initializing solver context...</div>}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  );
}
