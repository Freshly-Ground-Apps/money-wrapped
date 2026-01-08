import React, { useMemo, useState, useEffect, useRef } from 'react';
import squarify, { Input } from 'squarify';
import { MoneyWrapped, MoneyWrappedUtils, Transaction } from '../moneyWrapped.utils';
import { getUKMonthMMM } from '../utils';
import { formatAmount, formatNumber } from '../formatters';

/**
 * Props for the Summary component
 */
type SummaryProps = {
  /** Currency symbol to use for formatting */
  currency?: string;
  /** Title for the summary section */
  title?: string;
  /** Optional child elements */
  children?: React.ReactNode;
  /** Transaction data to analyze and visualize */
  data?: Transaction[] | null;
};
interface Custom {
    name: string;
    color: string;
}


// const container = { x0: 0, y0: 0, x1: 650, y1: 650 };

const colors = [
    // { name: 'default', text: '#3A3832', background: '#FFFFFF' },
    { name: 'crimson', text: '#D43A3A', background: '#FBEAEA' },
    { name: 'gray', text: '#8A8985', background: '#F0F1F2' },
    { name: 'cerulean', text: '#146B9C', background: '#E4F1F8' },
    { name: 'lavender', text: '#6F4BA9', background: '#F2EDF9' },
    { name: 'taupe', text: '#6E5A4F', background: '#EEE8E4' },
    { name: 'amber', text: '#C87B1B', background: '#FFF1DF' },
    { name: 'goldenrod', text: '#C9A20A', background: '#FFF8DF' },
    { name: 'teal', text: '#1D766C', background: '#E2F1EE' },
    { name: 'rose', text: '#B02066', background: '#F8E3EE' },
    { name: 'brick', text: '#B8453E', background: '#F6E7E5' },
    { name: 'slate', text: '#5F6B73', background: '#EEF1F4' },
    { name: 'steelblue', text: '#3F7FA8', background: '#E6F0F7' },
    { name: 'periwinkle', text: '#7A6BC2', background: '#F1EEFB' },
    { name: 'mushroom', text: '#7A675C', background: '#F1ECE8' },
    { name: 'ochre', text: '#B56A14', background: '#FCEEDF' },
    { name: 'mustard', text: '#B89A1E', background: '#FFF6E3' },
    { name: 'seafoam', text: '#2F8A7E', background: '#E6F4F1' },
    { name: 'mulberry', text: '#8F2F5E', background: '#F4E6EE' },

    // cooler + neutral additions
    //   { name: 'sage', text: '#6B7F6A', background: '#EDF2ED' },
    //   { name: 'olive', text: '#7D7F3A', background: '#F2F3E3' },
    //   { name: 'sky', text: '#4F8FB8', background: '#EAF4FA' },
    //   { name: 'peach', text: '#C25A3A', background: '#FBE9E3' },
    //   { name: 'plum', text: '#5A2E6F', background: '#F1E8F5' }
]



function lightenHex(hex: string | undefined, steps = 6, stepAmount = 0.06) {
    if (!hex) return '#ffffff';
    const cleaned = String(hex).replace('#', '').trim();
    let r: number, g: number, b: number;
    if (cleaned.length === 3) {
        r = parseInt(cleaned[0] + cleaned[0], 16);
        g = parseInt(cleaned[1] + cleaned[1], 16);
        b = parseInt(cleaned[2] + cleaned[2], 16);
    } else if (cleaned.length === 6) {
        r = parseInt(cleaned.slice(0, 2), 16);
        g = parseInt(cleaned.slice(2, 4), 16);
        b = parseInt(cleaned.slice(4, 6), 16);
    } else {
        return hex;
    }
    const t = Math.min(1, steps * stepAmount);
    const nr = Math.round(r + (255 - r) * t);
    const ng = Math.round(g + (255 - g) * t);
    const nb = Math.round(b + (255 - b) * t);
    const toHex = (n: number) => n.toString(16).padStart(2, '0');
    return `#${toHex(nr)}${toHex(ng)}${toHex(nb)}`;
}

let _textMeasureCanvas: HTMLCanvasElement | null = null;
function measureTextWidth(text: string, font = '600 14px sans-serif') {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
        // Fallback estimate: average char width ~7px for small UI fonts
        return text.length * 7;
    }
    if (!_textMeasureCanvas) _textMeasureCanvas = document.createElement('canvas');
    const ctx = _textMeasureCanvas.getContext('2d');
    if (!ctx) return text.length * 7;
    ctx.font = font;
    return ctx.measureText(text).width;
}

function truncateMiddle(text: string, maxWidthPx: number, font = '600 14px sans-serif') {

    if (maxWidthPx <= 24) return ''
    if (!text) return text;
    const ell = '…';
    if (measureTextWidth(text, font) <= maxWidthPx) return text;
    // If even single char + ellipsis + single char too wide, just return ellipsis
    if (measureTextWidth(ell, font) >= maxWidthPx) return ell;

    // Try decreasing total kept characters until it fits
    for (let keep = text.length - 1; keep > 0; keep--) {
        const leftCount = Math.ceil(keep / 2);
        const rightCount = Math.floor(keep / 2);
        const candidate = text.slice(0, leftCount) + ell + text.slice(text.length - rightCount);
        if (measureTextWidth(candidate, font) <= maxWidthPx) return candidate;
    }
    return ell;
}

/**
 * Financial summary and visualization component
 * Displays interactive treemap and detailed financial insights
 */
export default function Summary({ currency = '£', title = 'Summary', children, data }: SummaryProps) {
    const rowsCount = data?.length ?? 0;

    const [screenWidth, setScreenWidth] = useState<number>(() => {
        if (typeof window === 'undefined') return 700;
        return Math.min(Math.max(300, window.innerWidth), 700);
    });

    const container = useMemo(() => ({ 
        x0: 0, 
        y0: 0, 
        x1: screenWidth, 
        y1: screenWidth 
    }), [screenWidth]);

    useEffect(() => {
        function update() {
            setScreenWidth(Math.min(Math.max(300, window.innerWidth * 0.9), 700));
        }
        update();
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, []);

    const wrapped: MoneyWrapped = useMemo(() => {
        return MoneyWrappedUtils.generateMoneyWrapped(
            data ?? [],
            10000 // previousYearNet
        );
    }, [data]);

    const [expandTreeMap, setExpandTreeMap] = useState(false)
    // UI toggles
    const [side, setSide] = useState<'expense' | 'income'>('expense');
    const [groupBy, setGroupBy] = useState<'category' | 'payee' | 'month'>('month');
    const [total, setTotal] = useState(1)

    const chartRef = useRef<HTMLDivElement | null>(null);
    const [tooltip, setTooltip] = useState<{ visible: boolean; x: number; y: number; name?: string; value?: number; percent?: number }>({
        visible: false,
        x: 0,
        y: 0,
    });

    // Data Processing (group by `category` or `counterparty`, filter by income/expense)
    const grouped: Array<{ key: string; sum: number }> = useMemo(() => {
        const out: Array<{ key: string; sum: number }> = [];
        if (!data || data.length === 0) return out;

        const map = new Map<string, number>();
        const parseNum = (v: any) => {

            const n = Number(String(v).replace(/[^0-9.-]+/g, ''));


            return Number.isFinite(n) ? n : 0;
        };

        for (const t of data) {
            let rawKey: any;
            if (groupBy === 'category') rawKey = t.category ?? 'Uncategorized';
            else if (groupBy === 'payee') rawKey = t.counterparty ?? 'Unknown';
            else {
                // month grouping - try to parse date
                const dateStr = t.date;
                if (dateStr) {


                    rawKey = getUKMonthMMM(dateStr);
                    // try native parse first
                    // let d = new Date(dateStr);
                    // console.log('Parsed Date:', d, t.counterparty, t.amount);
                    // if (isNaN(d.getTime())) {
                    //     // try common DD/MM/YYYY or DD-MM-YYYY formats
                    //     const m = String(dateStr).trim().match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
                    //     if (m) {
                    //         const day = Number(m[1]);
                    //         const month = Number(m[2]);
                    //         let year = Number(m[3]);
                    //         if (year < 100) year += 2000;
                    //         d = new Date(year, month - 1, day);
                    //     } else {
                    //         // try swapping slashes to dashes (some locales)
                    //         const alt = String(dateStr).replace(/\//g, '-');
                    //         d = new Date(alt);
                    //     }
                    // }

                    // if (!isNaN(d.getTime())) {
                    //     rawKey = d.toLocaleString(undefined, { month: 'short', year: 'numeric' });
                    // } else {
                    //     rawKey = String(dateStr).slice(0, 7); // fallback to YYYY-MM-ish
                    // }
                } else {
                    rawKey = 'Unknown';
                }
            }
            const key = String(rawKey).trim() || (groupBy === 'category' ? 'Uncategorized' : 'Unknown');
            const rawAmt = t.amount ?? t.balance ?? 0;

            const signed = rawAmt;
            // filter by income/expense
            if (side === 'expense' && t.type == 'income') continue;
            if (side === 'income' && t.type == 'expense') continue;

            const amt = Math.abs(signed);
            const prev = map.get(key) ?? 0;
            map.set(key, prev + amt);
        }

        for (const [k, v] of map.entries()) out.push({ key: k, sum: v });
        out.sort((a, b) => b.sum - a.sum);
        return out;
    }, [data, side, groupBy]);
    const totalMonthly = grouped.reduce((s, g) => Math.abs(s) + Math.abs(g.sum), 0);
useMemo(() => {
        return grouped.reduce((s, g) => Math.abs(s) + Math.abs(g.sum), 0);
    }, [grouped]);

    useEffect(() => {
        const t = grouped.reduce((s, g) => s + g.sum, 0);
        setTotal(t || 1);
    }, [grouped]);

    const customData = useMemo(() => {
        return grouped.map((g, i) => ({
            name: g.key,
            value: g.sum,
            color: colors[i % colors.length].text,
        }));
    }, [grouped]);

    const output = useMemo(() => {
        return squarify<Custom>(customData, container);
    }, [customData, container])
    return (

        <div>

            <div className="controls">
                <div className="controls__group">
                    <div className="controls__label">Type</div>
                    <button onClick={() => setSide('expense')} className={side === 'expense' ? 'active' : ''}>Expense</button>
                    <button onClick={() => setSide('income')} className={side === 'income' ? 'active' : ''}>Income</button>
                </div>

                <div className="controls__group">
                    <div className="controls__label">Group By</div>
                    <button onClick={() => setGroupBy('category')} className={groupBy === 'category' ? 'active' : ''}>Category</button>
                    <button onClick={() => setGroupBy('payee')} className={groupBy === 'payee' ? 'active' : ''}>Payee</button>
                    <button onClick={() => setGroupBy('month')} className={groupBy === 'month' ? 'active' : ''}>Month</button>
                </div>
            </div>

            <div className="summary-layout">


                {/* Summary */}
                {wrapped && <div className="summary-area glass-panel">

                    <h1>💰 Your Money Wrapped</h1>

                    <div className='highlight-card'>
                        <div className="glass-card" style={{ width: "32%", display: 'flex', flexDirection: 'column', justifyContent: 'space-around' }}>
                            <h3>Income</h3>
                            <p>{formatAmount(wrapped.summary.totalIncome)}</p>
                        </div>
                        <div className="glass-card" style={{ width: "32%" }}>
                            <h3>Expenses</h3>
                            <p>{formatAmount(Math.abs(wrapped.summary.totalExpenses))}</p>
                        </div>
                        <div className="glass-card" style={{ width: "32%" }}>
                            <div>
                                <h3>Net Change</h3>
                                <p>{formatAmount(wrapped.summary.net)}</p>
                            </div>
                        </div>


                    </div>

                    {/* <p>Total Income: {currency}{formatNumber(wrapped.summary.totalIncome)}</p>
                        <p>Total Expenses: {currency}{formatNumber(wrapped.summary.totalExpenses)}</p>
                        <p>Net Change: {currency}{formatNumber(wrapped.summary.net)}</p> */}


                    {/* Top Categories */}
                    {groupBy == 'month' && <section className="glass-card">
                        <h2>Top 5 Months</h2>
                        <ul>
                            {wrapped.topMonths.map(month => (
                                <li key={month.month}>
                                    {month.month}: {currency}{formatNumber(Math.abs(month.total))}
                                </li>
                            ))}
                        </ul>
                    </section>}

                    {groupBy == 'payee' && <section className="glass-card">
                        <h2>Top 5 Parties</h2>
                        <ul>
                            {wrapped.topCounterparties.map(counterparty => (
                                <li key={counterparty.counterparty}>
                                    {counterparty.counterparty}: {currency}{formatNumber(Math.abs(counterparty.amount))}
                                </li>
                            ))}
                        </ul>
                    </section>}

                    {groupBy == 'category' && <section className="glass-card">
                        <h2>Top 5 Categories</h2>
                        <ul>
                            {wrapped.topCategories.map(cat => (
                                <li key={cat.category}>
                                    {cat.category}: {currency}{formatNumber(Math.abs(cat.amount))}
                                </li>
                            ))}
                        </ul>
                    </section>}

                    <section className="glass-card">
                        <h2>🔄 Recurring Payments</h2>
                        <ul>
                            {wrapped.subscriptions.results.map(sub => (                                <li key={sub}>
                                    {sub}
                                </li>
                            ))}
                        </ul>

                        <p>Total Estimated Subscription Spend: <b>{currency}{formatNumber(wrapped.subscriptions.totalSpend)}</b></p>
                    </section>
                    {/* Best & Worst Month */}
                    <section className="glass-card">
                        <h2>📅 Best & Worst Months</h2>
                        <p>
                            Best Month: {wrapped.months.bestMonth.month} 🔼
                            {currency}{formatNumber(wrapped.months.bestMonth.total)}
                        </p>
                        <p>
                            Worst Month: {wrapped.months.worstMonth.month} 🔽
                            {currency}{formatNumber(Math.abs(wrapped.months.worstMonth.total)   )} 
                        </p>
                    </section>

                    {/* Personality */}
                    <section className="glass-card">
                        <h2>🧠 Money Personality</h2>
                        <p>{wrapped.personality}</p>
                    </section>

                    {/* Insights */}
                    <section className="glass-card">
                        <h2>✨ Insights</h2>
                        <ul>
                            {wrapped.insights.map((insight, idx) => (
                                <li key={idx}>{insight}</li>
                            ))}
                        </ul>
                    </section>

                    {/* Superpowers */}
                    {/* <section className="glass-card">
                        <h2>🦸 Financial Superpowers</h2>
                        <ul>
                            {wrapped.superpowers.map(power => (
                                <li key={power}>{power}</li>
                            ))}
                        </ul>
                    </section> */}

                    {/* Next Year */}
                    {/* <section className="glass-card">
                        <h2>🚀 Next Year Suggestions</h2>
                        <p>Save More: {currency}{formatNumber(wrapped.nextYear.saveMore)}</p>
                        <p>Reduce Spending By: {currency}{formatNumber(wrapped.nextYear.reduceSpending)}</p>
                        <p>Invest Monthly: {currency}{formatNumber(wrapped.nextYear.investMonthly)}</p>
                    </section> */}
                </div>}


                <section ref={chartRef} className="chart-panel" style={{ position: 'relative', width: screenWidth, height: screenWidth, fontFamily: 'sans-serif' }}>

                    {output.map((rect, i) => {
                        const padding = 12; // horizontal padding inside rect
                        const availableWidth = Math.max(24, (rect.x1 - rect.x0) - padding);
                        const displayName = truncateMiddle(String(rect.name), availableWidth, '600 14px sans-serif');
                        const pct = (rect.value / total) * 100;
                        const displayPct = displayName == '' ? '' : pct.toFixed(2) + '%';

                        return (
                            <div
                                key={i}
                                onMouseEnter={(e) => {
                                    const box = chartRef.current?.getBoundingClientRect();
                                    const percent = pct;
                                    const x = (e.clientX - (box?.left ?? 0));
                                    const y = (e.clientY - (box?.top ?? 0));
                                    setTooltip({ visible: true, x, y, name: rect.name, value: rect.value, percent });
                                }}
                                onMouseMove={(e) => {
                                    if (!tooltip.visible) return;
                                    const box = chartRef.current?.getBoundingClientRect();
                                    const x = (e.clientX - (box?.left ?? 0));
                                    const y = (e.clientY - (box?.top ?? 0));
                                    setTooltip(t => ({ ...t, x, y }));
                                }}
                                onMouseLeave={() => setTooltip(t => ({ ...t, visible: false }))}
                                style={{
                                    position: 'absolute',
                                    left: rect.x0,
                                    top: rect.y0,
                                    width: rect.x1 - rect.x0,
                                    height: rect.y1 - rect.y0,
                                    background: `linear-gradient(135deg, ${lightenHex(rect.color, 6)}, ${rect.color || '#cccccc'})`,
                                    border: '1px solid rgba(255,255,255,0.06)',
                                    boxSizing: 'border-box',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                    textOverflow: 'ellipsis',
                                    overflow: 'hidden',
                                    padding: '4px 6px',
                                }}>
                                <h3 style={{ margin: 0, color: '#fff', textShadow: '0 1px 0 rgba(0,0,0,0.3)', maxWidth: '100%', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                                    {displayName}
                                </h3>
                                <p style={{ margin: 0, color: 'rgba(255,255,255,0.85)' }}>
                                    {displayPct}
                                </p>
                            </div>
                        );
                    })}

                    {tooltip.visible && (
                        <div style={{
                            position: 'absolute',
                            left: tooltip.x,
                            top: tooltip.y,
                            transform: 'translate(8px, 8px)',
                            pointerEvents: 'none',
                            background: 'rgba(18,18,18,0.96)',
                            color: '#fff',
                            padding: '8px 10px',
                            borderRadius: 8,
                            boxShadow: '0 6px 18px rgba(0,0,0,0.35)',
                            zIndex: 9999,
                            minWidth: 120,
                        }}>
                            <div style={{ fontWeight: 600, marginBottom: 4 }}>{tooltip.name}</div>
                            <div style={{ fontSize: 13 }}>{currency}{formatNumber(tooltip.value)}</div>
                            <div style={{ fontSize: 12, opacity: 0.85 }}>{(tooltip.percent ?? 0).toFixed(2)}</div>
                        </div>
                    )}
                </section>
            </div>

        </div>
    )

}