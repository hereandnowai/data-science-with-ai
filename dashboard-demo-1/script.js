const BRAND_DATA = {
    name: "HERE AND NOW AI",
    slogan: "AI is Good",
    primary: "#FFDF00",
    secondary: "#004040",
    logo: "https://raw.githubusercontent.com/hereandnowai/images/refs/heads/main/logos/logo-of-here-and-now-ai.png"
};

// VIBRANT COLOR PALETTES FOR CHARTS (Distinct from shell branding)
const PALETTE = ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40', '#4CAF50', '#E91E63'];

class DashboardEngine {
    constructor() {
        this.data = null;
        this.headers = [];
        this.initUI();
    }

    initUI() {
        document.getElementById('org-name').innerText = BRAND_DATA.name;
        document.getElementById('slogan-text').innerText = BRAND_DATA.slogan;
        document.getElementById('logo').src = BRAND_DATA.logo;

        document.getElementById('csv-upload').addEventListener('change', (e) => this.handleUpload(e));
    }

    handleUpload(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            this.processCSV(event.target.result);
            document.getElementById('empty-state').style.display = 'none';
            document.getElementById('kpi-row').style.display = 'grid';
            document.getElementById('insights-grid').style.display = 'grid';
        };
        reader.readAsText(file);
    }

    processCSV(csvText) {
        const lines = csvText.split(/\r?\n/).filter(line => line.trim());
        this.headers = lines[0].split(',').map(h => h.trim());
        const rows = lines.slice(1).map(line => {
            const values = line.split(',');
            return this.headers.reduce((obj, header, i) => {
                const val = values[i]?.trim();
                obj[header] = isNaN(val) ? val : parseFloat(val);
                return obj;
            }, {});
        });

        this.profileData(rows);
    }

    profileData(rows) {
        const metrics = {
            totalRows: rows.length,
            numericCols: [],
            categoryCols: []
        };

        // Detect Types
        this.headers.forEach(h => {
            const sample = rows.find(r => r[h] !== null && r[h] !== undefined)[h];
            if (typeof sample === 'number') metrics.numericCols.push(h);
            else metrics.categoryCols.push(h);
        });

        this.renderKPIs(metrics, rows);
        this.renderCharts(metrics, rows);
    }

    renderKPIs(metrics, rows) {
        const container = document.getElementById('kpi-row');
        container.innerHTML = '';
        
        // Always add total records
        this.createKPICard("Total Records", metrics.totalRows.toLocaleString());

        // Summarize numeric columns
        metrics.numericCols.slice(0, 3).forEach(col => {
            const sum = rows.reduce((a, b) => a + (b[col] || 0), 0);
            this.createKPICard(`Total ${col}`, sum > 1000 ? (sum / 1000).toFixed(1) + 'k' : sum.toFixed(0));
        });
    }

    createKPICard(label, value) {
        const card = document.createElement('div');
        card.className = 'kpi-card';
        card.innerHTML = `<div class="kpi-label">${label}</div><div class="kpi-value">${value}</div>`;
        document.getElementById('kpi-row').appendChild(card);
    }

    renderCharts(metrics, rows) {
        const grid = document.getElementById('insights-grid');
        grid.innerHTML = '';

        // 1. Bar Chart: First Categorical vs first Numeric (Count/Avg)
        if (metrics.categoryCols[0]) {
            const cat = metrics.categoryCols[0];
            const dataMap = {};
            rows.forEach(r => dataMap[r[cat]] = (dataMap[r[cat]] || 0) + 1);
            this.drawCanvasChart('Bar', `Distribution: ${cat}`, Object.entries(dataMap).slice(0,8));
        }

        // 2. Line Chart: Trend (Simulated using numeric order if no date)
        if (metrics.numericCols[0]) {
            const num = metrics.numericCols[0];
            const trendData = rows.slice(0, 20).map((r, i) => [i, r[num]]);
            this.drawCanvasChart('Line', `Timeline Analysis: ${num}`, trendData);
        }

        // 3. Donut Chart: Secondary Category
        const cat2 = metrics.categoryCols[1] || metrics.categoryCols[0];
        if (cat2) {
            const dataMap = {};
            rows.forEach(r => dataMap[r[cat2]] = (dataMap[r[cat2]] || 0) + 1);
            this.drawCanvasChart('Donut', `Breakdown: ${cat2}`, Object.entries(dataMap).slice(0, 5));
        }

        // 4. Area Chart: High Cardinality Numeric
        if (metrics.numericCols[1]) {
            const num2 = metrics.numericCols[1];
            const areaData = rows.slice(0, 15).map((r, i) => [i, r[num2]]);
            this.drawCanvasChart('Area', `Volume Metrics: ${num2}`, areaData, true);
        }
    }

    drawCanvasChart(type, title, data, isWide = false) {
        const card = document.createElement('div');
        card.className = `chart-card ${isWide ? 'wide' : ''}`;
        card.innerHTML = `<div class="chart-title">${title}</div><canvas></canvas>`;
        document.getElementById('insights-grid').appendChild(card);

        const canvas = card.querySelector('canvas');
        const ctx = canvas.getContext('2d');
        const parent = canvas.parentElement;
        canvas.width = parent.clientWidth - 50;
        canvas.height = 220;

        let progress = 0;
        const animate = () => {
            progress += 0.05;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            if (type === 'Bar') this.paintBar(ctx, data, progress);
            if (type === 'Line') this.paintLine(ctx, data, progress, false);
            if (type === 'Area') this.paintLine(ctx, data, progress, true);
            if (type === 'Donut') this.paintDonut(ctx, data, progress);

            if (progress < 1) requestAnimationFrame(animate);
        };
        animate();
    }

    paintBar(ctx, data, prog) {
        const max = Math.max(...data.map(d => d[1]));
        const barWidth = (ctx.canvas.width / data.length) * 0.7;
        const spacing = (ctx.canvas.width / data.length);

        data.forEach(([label, val], i) => {
            const h = (val / max) * ctx.canvas.height * 0.8 * prog;
            ctx.fillStyle = PALETTE[i % PALETTE.length];
            ctx.fillRect(i * spacing + 10, ctx.canvas.height - h, barWidth, h);
            
            ctx.fillStyle = '#666';
            ctx.font = '10px Arial';
            ctx.fillText(label.toString().substring(0, 8), i * spacing + 10, ctx.canvas.height - 5);
        });
    }

    paintLine(ctx, data, prog, fill) {
        const max = Math.max(...data.map(d => d[1]));
        const spacing = ctx.canvas.width / (data.length - 1);

        ctx.beginPath();
        ctx.strokeStyle = '#36A2EB';
        ctx.lineWidth = 3;
        
        data.forEach(([lbl, val], i) => {
            const x = i * spacing;
            const y = ctx.canvas.height - (val / max) * ctx.canvas.height * 0.8 * prog;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();

        if (fill) {
            ctx.lineTo((data.length - 1) * spacing, ctx.canvas.height);
            ctx.lineTo(0, ctx.canvas.height);
            ctx.fillStyle = 'rgba(54, 162, 235, 0.2)';
            ctx.fill();
        }
    }

    paintDonut(ctx, data, prog) {
        const total = data.reduce((a, b) => a + b[1], 0);
        const centerX = ctx.canvas.width / 2;
        const centerY = ctx.canvas.height / 2;
        const radius = 80;
        let startAngle = -Math.PI / 2;

        data.forEach(([label, val], i) => {
            const sliceAngle = (val / total) * 2 * Math.PI * prog;
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
            ctx.lineWidth = 30;
            ctx.strokeStyle = PALETTE[i % PALETTE.length];
            ctx.stroke();

            // Label Legend
            ctx.fillStyle = PALETTE[i % PALETTE.length];
            ctx.fillRect(10, 20 + (i * 20), 10, 10);
            ctx.fillStyle = '#444';
            ctx.font = '12px Arial';
            ctx.fillText(`${label} (${((val/total)*100).toFixed(0)}%)`, 25, 30 + (i * 20));

            startAngle += sliceAngle;
        });

        // Center cutout
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius - 20, 0, 2 * Math.PI);
        ctx.fillStyle = '#fff';
        ctx.fill();
    }
}

// Instantiate the App
window.addEventListener('load', () => new DashboardEngine());