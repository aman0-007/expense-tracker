/* Thin wrapper around Chart.js: loads it on first use and gives every chart the same look. */

const Charts = (() => {
    const instances = {};
    let library = null;

    /** 220 KB that only the Analytics page needs, so it does not slow down app launch. */
    function load() {
        library ??= new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "js/vendor/chart.umd.min.js";
            script.onload = resolve;
            script.onerror = () => {
                library = null;
                reject(new Error("Chart library failed to load"));
            };
            document.head.append(script);
        });
        return library;
    }

    function theme() {
        const styles = getComputedStyle(document.documentElement);
        const color = name => styles.getPropertyValue(`--${name}`).trim();
        return {
            expense: color("expense"), income: color("income"), savings: color("savings"), accent: color("accent"),
            text: color("text-main"), muted: color("text-muted"), grid: color("border-soft"), surface: color("surface"),
            palette: Array.from({ length: 10 }, (_, index) => color(`chart-${index + 1}`))
        };
    }

    const font = (size, weight = "500") => ({ family: "Inter", size, weight });

    function tooltip(colors, label) {
        return {
            backgroundColor: colors.surface, titleColor: colors.text, bodyColor: colors.text,
            borderColor: colors.grid, borderWidth: 1, padding: 10, cornerRadius: 8, displayColors: false,
            titleFont: font(12), bodyFont: font(13, "700"),
            callbacks: { label }
        };
    }

    function draw(canvasId, config) {
        instances[canvasId]?.destroy();
        instances[canvasId] = new Chart(document.getElementById(canvasId), config);
    }

    const baseOptions = { responsive: true, maintainAspectRatio: false, animation: { duration: 250 } };

    /** Bar or line chart with one series and a money axis. */
    function series(canvasId, { type = "bar", labels, data, colors, horizontal = false, prefix = "" }) {
        const palette = theme();
        const valueAxis = {
            beginAtZero: true,
            grid: { color: palette.grid },
            border: { display: false },
            ticks: { color: palette.muted, font: font(10), maxTicksLimit: 5, callback: value => formatCompact(value) }
        };
        const labelAxis = {
            grid: { display: false },
            border: { display: false },
            ticks: { color: palette.muted, font: font(horizontal ? 11 : 10), maxTicksLimit: 8, maxRotation: 0, autoSkip: !horizontal }
        };
        const lineStyle = {
            borderColor: colors, backgroundColor: `${colors}2e`, borderWidth: 2.5,
            pointRadius: data.length > 20 ? 0 : 3, tension: 0.3, cubicInterpolationMode: "monotone", fill: "start"
        };
        draw(canvasId, {
            type,
            data: { labels, datasets: [{ data, ...(type === "line" ? lineStyle : { backgroundColor: colors, borderRadius: 5, maxBarThickness: 48 }) }] },
            options: {
                ...baseOptions,
                indexAxis: horizontal ? "y" : "x",
                interaction: { intersect: false, mode: "index", axis: horizontal ? "y" : "x" },
                plugins: {
                    legend: { display: false },
                    tooltip: tooltip(palette, context => `${prefix}${formatCurrency(context.raw)}`)
                },
                scales: horizontal ? { x: valueAxis, y: labelAxis } : { y: valueAxis, x: labelAxis }
            }
        });
    }

    function donut(canvasId, { labels, data, onSelect }) {
        const palette = theme();
        const isEmpty = !data.length;
        const total = data.reduce((sum, value) => sum + value, 0);
        draw(canvasId, {
            type: "doughnut",
            data: {
                labels,
                datasets: [{ data: isEmpty ? [1] : data, backgroundColor: isEmpty ? [palette.grid] : palette.palette, borderColor: palette.surface, borderWidth: 2, hoverOffset: 6 }]
            },
            options: {
                ...baseOptions,
                cutout: "72%",
                onHover: (_, active) => { if (!isEmpty) onSelect(active.length ? active[0].index : null); },
                plugins: {
                    legend: { display: false },
                    tooltip: { ...tooltip(palette, context => `${formatCurrency(context.raw)} (${percentOf(context.raw, total)}%)`), enabled: !isEmpty }
                }
            }
        });
    }

    return { load, theme, series, donut };
})();
