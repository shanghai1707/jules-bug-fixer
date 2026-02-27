import { exec } from "child_process";
import { promisify } from "util";
import fs from "fs/promises";
import path from "path";
import os from "os";

const execPromise = promisify(exec);
const QUEUE_FILE = path.join(process.cwd(), "queue.json");

export interface BugTask {
    id: string;
    description: string;
    images: string[];
    status: "pending" | "processing" | "completed" | "failed";
    resultLink?: string;
    logs?: string[];
    createdAt: number;
}

class QueueManager {
    private queue: BugTask[] = [];
    private processing: boolean = false;

    constructor() {
        this.loadQueue();
    }

    private async loadQueue() {
        try {
            const data = await fs.readFile(QUEUE_FILE, "utf-8");
            this.queue = JSON.parse(data);
            this.processNext();
        } catch (err) {
            this.queue = [];
        }
    }

    private async saveQueue() {
        try {
            await fs.writeFile(QUEUE_FILE, JSON.stringify(this.queue, null, 2));
        } catch (err) {
            console.error("Failed to save queue:", err);
        }
    }

    add(description: string, images: string[]) {
        const task: BugTask = {
            id: Math.random().toString(36).substring(7),
            description,
            images,
            status: "pending",
            createdAt: Date.now(),
        };
        this.queue.push(task);
        this.saveQueue();
        this.processNext();
        return task;
    }

    getQueue() {
        return [...this.queue].sort((a, b) => b.createdAt - a.createdAt);
    }

    private async processNext() {
        if (this.processing) return;

        const task = this.queue.find(t => t.status === "pending");
        if (!task) return;

        this.processing = true;
        task.status = "processing";
        await this.saveQueue();

        try {
            console.log(`Processing bug: ${task.id}`);

            // Helper to run commands and stream logs
            const runWithLogs = (cmd: string, cwd?: string) => {
                return new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
                    const child = exec(cmd, { cwd });
                    let stdout = "";
                    let stderr = "";

                    child.stdout?.on("data", (data) => {
                        const str = data.toString();
                        stdout += str;
                        const newLines = str.split("\n").filter((l: string) => l.trim() !== "");
                        task.logs = [...(task.logs || []), ...newLines];
                        this.saveQueue();
                    });

                    child.stderr?.on("data", (data) => {
                        const str = data.toString();
                        stderr += str;
                        const newLines = str.split("\n").filter((l: string) => l.trim() !== "");
                        task.logs = [...(task.logs || []), ...newLines.map((l: string) => `[ERR] ${l}`)];
                        this.saveQueue();
                    });

                    child.on("close", (code) => {
                        if (code === 0) resolve({ stdout, stderr });
                        else reject(new Error(`Command failed with code ${code}: ${cmd}`));
                    });
                });
            };

            // Follow the pattern from generate_audit.sh: Use Gemini to create a Technical Spec first
            let geminiPrompt = `Analyze the following bug report and create a DETAILED technical specification for fixing it.
Include Impact, Proposed Solution, and Technical Implementation Details (specific files and logic).
Bug Report: ${task.description}`;

            if (task.images.length > 0) {
                geminiPrompt += "\n\nScreenshots are provided for context.";
            }

            let refinedPrompt = task.description;
            const tempDir = path.join(os.tmpdir(), `jules-tasks-${Date.now()}`);
            await fs.mkdir(tempDir, { recursive: true });

            try {
                const imagePaths: string[] = [];
                for (let i = 0; i < task.images.length; i++) {
                    const imgBase64 = task.images[i];
                    const imgPath = path.join(tempDir, `img-${i}.png`);
                    const base64Data = imgBase64.replace(/^data:image\/\w+;base64,/, "");
                    await fs.writeFile(imgPath, base64Data, "base64");
                    imagePaths.push(imgPath);
                }

                const geminiCmd = `gemini -p "${geminiPrompt.replace(/"/g, '\\"')}" ${imagePaths.join(" ")}`;
                task.logs = ["--- Starting Gemini Technical Analysis ---"];
                const { stdout } = await runWithLogs(geminiCmd);
                refinedPrompt = stdout.trim();
            } catch (err) {
                console.error("Gemini refinement failed, falling back:", err);
                task.logs = [...(task.logs || []), "[System] Gemini analysis failed. Falling back to raw description."];
            } finally {
                await fs.rm(tempDir, { recursive: true, force: true }).catch(() => { });
            }

            // 2. Call Jules with the refined prompt in the TARGET REPOSITORY
            const targetRepo = "/Users/guanliyuan/Documents/GitHub/card";
            const julesCommand = `echo "${refinedPrompt.replace(/"/g, '\\"')}" | jules new`;
            task.logs = [...(task.logs || []), "--- Invoking Jules Autonomous Fixer ---"];

            const { stdout, stderr } = await runWithLogs(julesCommand, targetRepo);

            // Extract PR or results URL from stdout
            const urlRegex = /(https?:\/\/[^\s]+)/g;
            const matches = stdout.match(urlRegex);
            if (matches && matches.length > 0) {
                // Return the last URL found (often the PR or final session link)
                task.resultLink = matches[matches.length - 1];
            }

            task.status = "completed";
        } catch (error) {
            console.error(`Task ${task.id} failed:`, error);
            task.status = "failed";
        } finally {
            this.processing = false;
            await this.saveQueue();
            this.processNext();
        }
    }
}

// Global singleton for the queue
const glob = global as any;
if (!glob.queueManager) {
    glob.queueManager = new QueueManager();
}
export const queueManager = glob.queueManager;
