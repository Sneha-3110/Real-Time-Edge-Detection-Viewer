interface FrameStats {
    resolution: string;
    fps: number;
    processingTime: number;
    status: string;
}

class EdgeDetectorViewer {
    private originalCanvas: HTMLCanvasElement;
    private processedCanvas: HTMLCanvasElement;
    private originalCtx: CanvasRenderingContext2D;
    private processedCtx: CanvasRenderingContext2D;
    private stats: FrameStats;
    private edgeDetectionEnabled: boolean = true;

    constructor() {
        this.originalCanvas = document.getElementById('originalCanvas') as HTMLCanvasElement;
        this.processedCanvas = document.getElementById('processedCanvas') as HTMLCanvasElement;
        
        this.originalCtx = this.originalCanvas.getContext('2d')!;
        this.processedCtx = this.processedCanvas.getContext('2d')!;
        
        this.stats = {
            resolution: '640 x 480',
            fps: 15,
            processingTime: 12,
            status: 'Ready'
        };
        
        this.init();
    }

    private init(): void {
        this.setupEventListeners();
        this.loadDefaultFrame();
        this.updateStats();
    }

    private setupEventListeners(): void {
        const loadSampleBtn = document.getElementById('loadSampleBtn');
        const toggleModeBtn = document.getElementById('toggleModeBtn');
        
        loadSampleBtn?.addEventListener('click', () => this.loadSampleFrame());
        toggleModeBtn?.addEventListener('click', () => this.toggleDetectionMode());
    }

    private loadDefaultFrame(): void {
        this.drawPlaceholder(this.originalCtx, 'Original Frame');
        this.drawPlaceholder(this.processedCtx, 'Edge Detection Applied');
    }

    private drawPlaceholder(ctx: CanvasRenderingContext2D, text: string): void {
        const canvas = ctx.canvas;
        
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        gradient.addColorStop(0, '#667eea');
        gradient.addColorStop(1, '#764ba2');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = 'white';
        ctx.font = 'bold 24px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    }

    private loadSampleFrame(): void {
        this.stats.status = 'Processing';
        this.updateStats();
        
        setTimeout(() => {
            this.drawSampleOriginal();
            this.drawSampleProcessed();
            
            this.stats.status = 'Active';
            this.stats.fps = 15 + Math.floor(Math.random() * 5);
            this.stats.processingTime = 10 + Math.floor(Math.random() * 8);
            this.updateStats();
        }, 500);
    }

    private drawSampleOriginal(): void {
        const ctx = this.originalCtx;
        const canvas = ctx.canvas;
        
        const imageData = ctx.createImageData(canvas.width, canvas.height);
        const data = imageData.data;
        
        for (let y = 0; y < canvas.height; y++) {
            for (let x = 0; x < canvas.width; x++) {
                const idx = (y * canvas.width + x) * 4;
                
                const intensity = Math.floor(
                    128 + 
                    64 * Math.sin(x * 0.02) * Math.cos(y * 0.02) +
                    32 * Math.sin((x + y) * 0.01)
                );
                
                data[idx] = intensity;
                data[idx + 1] = intensity;
                data[idx + 2] = intensity;
                data[idx + 3] = 255;
            }
        }
        
        ctx.putImageData(imageData, 0, 0);
    }

    private drawSampleProcessed(): void {
        const ctx = this.processedCtx;
        const canvas = ctx.canvas;
        
        if (!this.edgeDetectionEnabled) {
            this.drawSampleOriginal();
            return;
        }
        
        const imageData = ctx.createImageData(canvas.width, canvas.height);
        const data = imageData.data;
        
        for (let y = 1; y < canvas.height - 1; y++) {
            for (let x = 1; x < canvas.width - 1; x++) {
                const idx = (y * canvas.width + x) * 4;
                
                const gx = Math.sin(x * 0.02) * Math.cos(y * 0.02);
                const gy = Math.cos(x * 0.02) * Math.sin(y * 0.02);
                const magnitude = Math.sqrt(gx * gx + gy * gy);
                
                const edgeIntensity = magnitude > 0.5 ? 255 : 0;
                
                data[idx] = edgeIntensity;
                data[idx + 1] = edgeIntensity;
                data[idx + 2] = edgeIntensity;
                data[idx + 3] = 255;
            }
        }
        
        ctx.putImageData(imageData, 0, 0);
    }

    private toggleDetectionMode(): void {
        this.edgeDetectionEnabled = !this.edgeDetectionEnabled;
        
        const btn = document.getElementById('toggleModeBtn');
        if (btn) {
            btn.textContent = this.edgeDetectionEnabled 
                ? 'Disable Edge Detection' 
                : 'Enable Edge Detection';
        }
        
        this.loadSampleFrame();
    }

    private updateStats(): void {
        const resolutionEl = document.getElementById('resolution');
        const fpsEl = document.getElementById('fps');
        const processingTimeEl = document.getElementById('processingTime');
        const statusEl = document.getElementById('status');
        
        if (resolutionEl) resolutionEl.textContent = this.stats.resolution;
        if (fpsEl) fpsEl.textContent = this.stats.fps.toString();
        if (processingTimeEl) processingTimeEl.textContent = `${this.stats.processingTime} ms`;
        if (statusEl) {
            statusEl.textContent = this.stats.status;
            statusEl.className = 'stat-value ' + 
                (this.stats.status === 'Active' ? 'status-active' : '');
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new EdgeDetectorViewer();
});
