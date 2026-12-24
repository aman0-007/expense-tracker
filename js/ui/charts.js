/* Thin wrapper around Chart.js: loads it on first use and gives every chart the same look. */

const Charts = (() => {
    const instances = {};
    let library = null;

    /** 220 KB that only pages with charts need, so it does not slow down app launch. */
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

    /** Draws once the library is ready and the page has painted; skipped if the user has already moved on. */
    async function whenVisible(page, drawAll) {
        try {
            await load();
        } catch (error) {
            console.error(error); // the page still shows its figures and lists
            return;
        }
        requestAnimationFrame(() => (AppState.currentPage === page ? drawAll() : Router.markStale(page)));
    }

    function theme() {
        const styles = getComputedStyle(document.documentElement);
        const color = name => styles.getPropertyValue(`--${name}`).trim();
        const slots = Array.from({ length: Analytics.MAX_COLOURS }, (_, index) => color(`chart-${index + 1}`));
        return {
            spending: slots[0], highlight: slots[1], income: slots[2],
            text: color("text-main"), muted: color("text-muted"), grid: color("border-soft"), surface: color("surface"),
            slot: index => (index === null ? color("chart-other") : slots[index])
        };
    }

    const font = (size, weight = "500") => ({ family: "Inter", size, weight });
    const canvasFont = (size, weight) => `${weight} ${size}px Inter, sans-serif`;

    /** Black or white, whichever is easier to read on the given #rrggbb colour. */
    function inkOn(hex) {
        const [red, green, blue] = [1, 3, 5].map(start => {
            const value = parseInt(hex.slice(start, start + 2), 16) / 255;
            return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * red + 0.7152 * green + 0.0722 * blue > 0.18 ? "#191919" : "#FFFFFF";
    }

    /** Soft wash under a line, strongest at the line and gone at the axis. */
    function fade(hex) {
        return ({ chart: { ctx, chartArea } }) => {
            if (!chartArea) return "transparent";
            const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            gradient.addColorStop(0, `${hex}66`);
            gradient.addColorStop(1, `${hex}08`);
            return gradient;
        };
    }

    /** Dashed line across the plot, e.g. an average or the budget; the page's legend names it. */
    const referenceLine = {
        id: "reference",
        afterDatasetsDraw({ ctx, chartArea, scales }, _, { value, color }) {
            if (!value) return;
            const y = scales.y.getPixelForValue(value);
            ctx.save();
            ctx.strokeStyle = color;
            ctx.lineWidth = 1.5;
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.moveTo(chartArea.left, y);
            ctx.lineTo(chartArea.right, y);
            ctx.stroke();
            ctx.restore();
        }
    };

    /** Amount on top of each column. Set options.plugins.capLabels to {color}. */
    const capLabels = {
        id: "capLabels",
        afterDatasetsDraw(chart, _, { color }) {
            if (!color) return;
            const { ctx } = chart;
            ctx.save();
            ctx.font = canvasFont(10.5, 600);
            ctx.fillStyle = color;
            ctx.textAlign = "center";
            chart.getDatasetMeta(0).data.forEach((bar, index) => {
                const value = chart.data.datasets[0].data[index];
                if (value) ctx.fillText(formatCompact(value), bar.x, bar.y - 6);
            });
            ctx.restore();
        }
    };

    /** Share printed on each slice that is wide enough for it. */
    const sliceLabels = {
        id: "sliceLabels",
        afterDatasetsDraw(chart, _, { total }) {
            if (!total) return;
            const { ctx } = chart;
            const { data, backgroundColor } = chart.data.datasets[0];
            ctx.save();
            ctx.font = canvasFont(12, 700);
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            chart.getDatasetMeta(0).data.forEach((arc, index) => {
                const share = percentOf(data[index], total);
                if (share < 7) return;
                const { x, y } = arc.getCenterPoint();
                ctx.fillStyle = inkOn(backgroundColor[index]);
                ctx.fillText(`${share}%`, x, y);
            });
            ctx.restore();
        }
    };

    function tooltip(colors, options) {
        return {
            backgroundColor: colors.surface, titleColor: colors.text, bodyColor: colors.text, footerColor: colors.text,
            borderColor: colors.grid, borderWidth: 1, padding: 12, cornerRadius: 10,
            boxWidth: 9, boxHeight: 9, boxPadding: 5,
            titleFont: font(12, "700"), bodyFont: font(12), footerFont: font(12, "700"),
            ...options
        };
    }

    function draw(canvasId, config) {
        instances[canvasId]?.destroy();
        instances[canvasId] = new Chart(document.getElementById(canvasId), config);
    }

    const baseOptions = { responsive: true, maintainAspectRatio: false, animation: { duration: 350, easing: "easeOutQuart" } };

    /**
     * Columns or lines over a shared axis.
     * @param datasets [{label, data, color, line, area, colors}]
     * @param reference value to mark with a dashed line
     * @param footer items => text under the tooltip
     */
    function series(canvasId, { labels, datasets, stacked = false, reference, showCaps = false, footer }) {
        const colors = theme();
        const isLine = datasets.some(set => set.line);
        const style = set => (set.line
            ? {
                borderColor: set.color, borderWidth: set.area ? 3 : 2, backgroundColor: set.area ? fade(set.color) : "transparent",
                fill: set.area ? "start" : false, cubicInterpolationMode: "monotone", borderCapStyle: "round",
                // Only the latest point is marked.
                pointRadius: context => (set.area && context.dataIndex === set.data.length - 1 ? 5 : 0),
                pointHoverRadius: 5, pointBackgroundColor: set.color, pointBorderColor: colors.surface, pointBorderWidth: 2
            }
            : {
                backgroundColor: set.colors || set.color, borderRadius: 4, maxBarThickness: 24,
                borderColor: colors.surface, borderWidth: stacked ? { top: 1.5 } : 0,
                barPercentage: stacked ? 0.88 : 0.8, categoryPercentage: stacked ? 0.92 : 0.7
            });

        draw(canvasId, {
            type: isLine ? "line" : "bar",
            data: { labels, datasets: datasets.map(set => ({ label: set.label, data: set.data, ...style(set) })) },
            options: {
                ...baseOptions,
                clip: false,
                layout: { padding: { top: showCaps ? 18 : 6, right: isLine ? 6 : 0 } },
                interaction: { intersect: false, mode: "index" },
                plugins: {
                    legend: { display: false },
                    capLabels: { color: showCaps && colors.text },
                    reference: { value: reference, color: colors.text },
                    tooltip: tooltip(colors, {
                        displayColors: datasets.length > 1,
                        filter: item => item.raw > 0,
                        callbacks: {
                            label: item => `${item.dataset.label}: ${formatCurrency(item.raw)}`,
                            labelColor: item => {
                                const color = datasets[item.datasetIndex].color;
                                return { backgroundColor: color, borderColor: color, borderRadius: 3 };
                            },
                            footer: items => footer?.(items) || ""
                        }
                    })
                },
                scales: {
                    y: {
                        stacked, display: !showCaps, beginAtZero: true,
                        grid: { color: colors.grid }, border: { display: false },
                        ticks: { color: colors.muted, font: font(10), maxTicksLimit: 5, callback: value => formatCompact(value) }
                    },
                    x: {
                        stacked,
                        grid: { display: false }, border: { color: colors.grid },
                        ticks: { color: colors.muted, font: font(10.5), maxTicksLimit: 8, autoSkipPadding: 6, maxRotation: 0 }
                    }
                }
            },
            plugins: [referenceLine, capLabels]
        });
    }

    /** @param groups [{name, total, slot}] */
    function donut(canvasId, groups, onSelect) {
        const colors = theme();
        const total = groups.reduce((sum, group) => sum + group.total, 0);
        const fills = groups.map(group => colors.slot(group.slot));
        draw(canvasId, {
            type: "doughnut",
            data: {
                labels: groups.map(group => group.name),
                datasets: [{
                    data: total ? groups.map(group => group.total) : [1],
                    backgroundColor: total ? fills : [colors.grid],
                    borderWidth: 0, borderRadius: 5, spacing: groups.length > 1 ? 3 : 0, hoverOffset: 8
                }]
            },
            options: {
                ...baseOptions,
                layout: { padding: 8 },
                cutout: "62%",
                onHover: (_, active) => { if (total) onSelect(active.length ? groups[active[0].index] : null); },
                plugins: { legend: { display: false }, tooltip: { enabled: false }, sliceLabels: { total } }
            },
            plugins: [sliceLabels]
        });
    }

    return { whenVisible, theme, inkOn, series, donut };
})();
