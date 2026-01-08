/* =====================
   Types
===================== */

import { getUKMonthIndex, getUKMonthMMM } from './utils';
import { formatAmount, formatNumber } from './formatters';

export type TransactionType = "income" | "expense" | "investment";

export interface FinancialHealth {
  savingsRate: number;        // Percentage of income saved
  lifestyleCreep: number;     // % increase in spending from Q1 to Q4
  convenienceTax: number;     // Total spent on "lazy" categories (Uber, Deliveroo, etc.)
  burnRate: number;           // Average monthly spend
}
export interface Transaction {
counterparty?: string;
  amount: number;      // positive number
  category: string;
  date: string;        // ISO string
  type: TransactionType;
    balance?: number;   // positive number
}

export interface YearSummary {
  totalIncome: number;
  totalExpenses: number;
  net: number;
}

export interface CategoryTotal {
  category: string;
  amount: number;
}

export interface MonthTotal {
  month: string;
  total: number;
}

export interface CounterpartyTotal {
  counterparty: string;
  amount: number;
}

export interface BestWorstMonth {
  bestMonth: MonthTotal;
  worstMonth: MonthTotal;
}

export interface MoneyWrapped {
  summary: YearSummary;
  savings: number;
  topCategories: CategoryTotal[];
  topMonths: MonthTotal[];
  topCounterparties: CounterpartyTotal[];
  months: BestWorstMonth;
  personality: string;
  insights: string[];
  superpowers: string[];
  subscriptions: {results: string[], totalSpend: number};
  nextYear: {
    saveMore: number;
    reduceSpending: number;
    investMonthly: number;
  };
}

/* =====================
   Utils Class
===================== */

export class MoneyWrappedUtils {
  /* ---------- Year Summary ---------- */
  static getYearSummary(
    transactions: Transaction[]
  ): YearSummary {
    return transactions.reduce<YearSummary>(
      (acc, t) => {
        if (t.type === "income") acc.totalIncome += t.amount;
        if (t.type === "expense") acc.totalExpenses += t.amount;

        acc.net += t.type === "expense" ? t.amount : t.amount;
        return acc;
      },
      { totalIncome: 0, totalExpenses: 0, net: 0 }
    );
  }


  static estimateInvestments(
    transactions: Transaction[]
  ): number {
    const investmentTxs = transactions.filter(
      t => 
        t.type.includes("invest") || t.category.includes("invest") || t.type.includes("saving") || t.category.includes("saving") 
      || t.counterparty?.toLowerCase().includes("vanguard") || t.counterparty?.toLowerCase().includes("fidelity") || t.counterparty?.toLowerCase().includes("twoonetwo") || t.counterparty?.toLowerCase().includes("tembo") || t.counterparty?.toLowerCase().includes("aj bell")
    );
    const sum = investmentTxs.reduce((acc, t) => acc + t.amount, 0);
    
    return sum;
  }
  /* ---------- Top Spending Categories ---------- */
  static getTopCategories(
    transactions: Transaction[],
    limit = 5
  ): CategoryTotal[] {
    const categoryMap: Record<string, number> = {};

    transactions
      .filter(t => t.type === "expense")
      .forEach(t => {
        categoryMap[t.category] =
          (categoryMap[t.category] ?? 0) + t.amount;
      });

    
    return Object.entries(categoryMap)
      .sort(([, a], [, b]) => a - b)
      .slice(0, limit)
      .map(([category, amount]) => ({ category, amount }));
  }

  /* ---------- Top Spending Months ---------- */
  static getTopSpendingMonths(
    transactions: Transaction[],
    limit = 5
  ): MonthTotal[] {
    const monthMap: Record<string, number> = {};

    transactions
      .filter(t => t.type === "expense")
      .forEach(t => {
        const month = getUKMonthMMM(t.date);
        monthMap[month] = (monthMap[month] ?? 0) + t.amount;
      });

    return Object.entries(monthMap)
      .sort(([, a], [, b]) => a - b)
      .slice(0, limit)
      .map(([month, total]) => ({ month, total }));
  }

  /* ---------- Top Counterparties ---------- */
  static getTopCounterparties(
    transactions: Transaction[],
    limit = 5
  ): CounterpartyTotal[] {
    const counterpartyMap: Record<string, number> = {};

    transactions
      .filter(t => t.type === "expense" && t.counterparty)
      .forEach(t => {
        const counterparty = t.counterparty!;
        counterpartyMap[counterparty] =
          (counterpartyMap[counterparty] ?? 0) + t.amount;
      });

    return Object.entries(counterpartyMap)
      .sort(([, a], [, b]) => a - b)
      .slice(0, limit)
      .map(([counterparty, amount]) => ({ counterparty, amount }));
  }

  /* ---------- Monthly Totals ---------- */
  private static getMonthlyTotals(
    transactions: Transaction[]
  ): Record<string, number> {
    const months: Record<string, number> = {};

    transactions.forEach(t => {
      const month = getUKMonthMMM(t.date);

      const value =
        t.type === "expense" ? -t.amount : t.amount;

      months[month] = (months[month] ?? 0) + value;
    });

    return months;
  }

  /* ---------- Best & Worst Month ---------- */
  static getBestAndWorstMonth(
    transactions: Transaction[]
  ): BestWorstMonth {
    const months = this.getMonthlyTotals(transactions);

    
    let bestMonth: MonthTotal | null = null;
    let worstMonth: MonthTotal | null = null;

    for (const [month, total] of Object.entries(months)) {
      if (!bestMonth || total > bestMonth.total) {
        bestMonth = { month, total };
      }

      if (!worstMonth || total < worstMonth.total) {
        worstMonth = { month, total };
      }
    }

    return {
      bestMonth: bestMonth!,
      worstMonth: worstMonth!
    };
  }

  /* ---------- Money Personality ---------- */
  static getMoneyPersonality(
    summary: YearSummary,
    investmentCount: number
  ): string {
    if (summary.totalExpenses > summary.totalIncome * 0.9) {
      return "YOLO Spender 🎉";
    }

    if (investmentCount >= 20) {
      return "Risk Taker 🚀";
    }

    if (
      summary.net > 0 &&
      summary.totalExpenses < summary.totalIncome * 0.7
    ) {
      return "Steady Builder 🐢";
    }

    return "Strategist 🧠";
  }

  /* ---------- Fun Insights ---------- */
  // static getFunInsights(
  //   transactions: Transaction[]
  // ): string[] {
  //   const expenses = transactions.filter(
  //     t => t.type === "expense"
  //   );

  //   if (!expenses.length) return [];

  //   const mostExpensive = expenses.reduce((max, t) =>
  //     t.amount > max.amount ? t : max
  //   );

  //   const lateNightCount = expenses.filter(t => {
  //     const hour = new Date(t.date).getHours();
  //     return hour >= 22 || hour <= 4;
  //   }).length;

  //   return [
  //     `💸 Your most expensive purchase was £${mostExpensive.amount}`,
  //     `🌙 You spent money late at night £${lateNightCount} times`
  //   ];
  // }



  static getLifestyleCreep(transactions: Transaction[]): number {
    const expenses = transactions.filter(t => t.type === "expense");
    if (expenses.length === 0) return 0;

    const getQuarterAvg = (months: number[]) => {
      const quarterTxs = expenses.filter(t => months.includes(new Date(t.date).getMonth()));
      return quarterTxs.reduce((sum, t) => sum + t.amount, 0) / (months.length || 1);
    };

    const q1Avg = getQuarterAvg([0, 1, 2]); // Jan, Feb, Mar
    const q4Avg = getQuarterAvg([9, 10, 11]); // Oct, Nov, Dec

    if (q1Avg === 0) return 0;
    return ((q4Avg - q1Avg) / q1Avg) * 100;
  }

  /**
   * NEW: Calculates the "Convenience Tax" 
   * (Spending on things that save time but cost money)
   */
  static getConvenienceTax(transactions: Transaction[]): number {
    const convenienceCategories = ["takeaway", "delivery", "uber", "transport", "coffee"];
    return transactions
      .filter(t => t.type === "expense" && convenienceCategories.includes(t.category.toLowerCase()))
      .reduce((sum, t) => sum + t.amount, 0);
  }
  static getEnhancedInsights(transactions: Transaction[], health: FinancialHealth): string[] {
    const insights: string[] = [];
    

    const investmentTxs = this.estimateInvestments(transactions);
    // 1. Lifestyle Creep Insight
    if (health.lifestyleCreep > 15) {
      insights.push(`📈 Your monthly spending grew by ${health.lifestyleCreep.toFixed(0)}% over the year. Watch out for lifestyle creep!`);
    }


    if(investmentTxs> 10) {
      insights.push(`🚀 You made approximately £${investmentTxs} investment transactions this year. You're building your wealth!`);
    }
    // // 2. Convenience Tax Insight
    if (health.convenienceTax > 100) {
      insights.push(`🚗 You spent £${health.convenienceTax.toFixed(2)} on 'convenience' (takeaways/coffee/rides)`);
    }
    // else if (health.convenienceTax > 500) {
    //   insights.push(`☕️ You spent £${health.convenienceTax.toLocaleString()} on 'convenience' (takeaways/rides). That's a weekend break away!`);
    // }
    

    // 3. Savings Rate Insight
    if (health.savingsRate > 20) {
      insights.push(`💰 You saved ${health.savingsRate.toFixed(0)}% of your income. You're outperforming the average saver!`);
    }

    // // 4. Late Night Spending (From your original code)
    // const lateNightCount = transactions.filter(t => {
    //   const hour = new Date(t.date).getHours();
    //   return t.type === "expense" && (hour >= 22 || hour <= 4);
    // }).length;
    

    // console.log('Late Night Purchases Count:', transactions.filter(t => {
    //   const hour = new Date(t.date).getHours();
    //   return t.type === "expense" && (hour >= 22 || hour <= 4);
    // }));
    // if (lateNightCount > 10) {
    //   insights.push(`🌙 ${lateNightCount} late-night purchases. The "Midnight Scroller" is real!`);
    // }

    return insights;
  }
  /* ---------- Financial Superpowers ---------- */
  static getFinancialSuperpowers(
    transactions: Transaction[],
    previousYearNet = 0
  ): string[] {
    const powers: string[] = [];
    const summary = this.getYearSummary(transactions);

    if (summary.net > previousYearNet) {
      powers.push("📈 Net Worth Grower");
    }

    const investedMonths = new Set<number>(
      transactions
        .filter(t => t.type === "investment")
        .map(t => new Date(t.date).getMonth())
    );

    if (investedMonths.size >= 10) {
      powers.push("🔁 Consistent Investor");
    }

    return powers;
  }

  /* ----- Guess possible subscriptions ----------  */
  static guessSubscriptions(
    transactions: Transaction[]
  ): {results: string[], totalSpend: number} 
  {

    var totalSpend = 0;
    if (!transactions || transactions.length === 0) return {results: [], totalSpend: 0};

    // Group transactions by absolute amount (rounded to 2 decimals)
    const byAmount = new Map<string, Transaction[]>();
    for (const t of transactions) {
      const amt = Math.round(Math.abs(Number(t.amount || 0)) * 100) / 100;
      const key = amt.toFixed(2);
      const arr = byAmount.get(key) ?? [];
      arr.push(t);
      byAmount.set(key, arr);
    }

    const results: string[] = [];

    const monthLabel = (monthIndex: number) => {
      const y = Math.floor(monthIndex / 12);
      const m = monthIndex % 12;
      return new Date(y, m, 1).toLocaleString(undefined, { month: 'short', year: 'numeric' });
    };

    for (const [amtKey, txs] of byAmount.entries()) {
      
      
      if (txs.length < 3) continue; // need at least 3 months to consider subscription

      // Map monthIndex -> transactions in that month
      const months = new Map<number, Transaction[]>();
      for (const t of txs) {
        const idx = getUKMonthIndex(t.date);
        const arr = months.get(idx) ?? [];
        arr.push(t);
        months.set(idx, arr);
      }


      if (months.size < 3) continue;

      // Consider only months where the amount occurred exactly once
      const validMonthIndices = Array.from(months.entries())
        .filter(([, arr]) => arr.length === 1)
        .map(([idx]) => idx)
        .sort((a, b) => a - b);

      if (validMonthIndices.length < 3) continue;

      
      // Find consecutive sequences of months (difference of 1)
      let seqStart = 0;
      for (let i = 1; i <= validMonthIndices.length; i++) {
        const cur = validMonthIndices[i];
        const prev = validMonthIndices[i - 1];
        const endOfSeq = i === validMonthIndices.length || cur !== prev + 1;
        if (endOfSeq) {
          const seq = validMonthIndices.slice(seqStart, i);
          if (seq.length >= 3) {
            // Collect counterparties in this sequence and pick the most common (if any)
            const counterparties: Record<string, number> = {};
            const seqTxs: Transaction[] = [];
            for (const idx of seq) {
              const arr = months.get(idx) ?? [];
              for (const t of arr) {
                seqTxs.push(t);
                const name = (t.counterparty || 'Unknown').trim();
                counterparties[name] = (counterparties[name] ?? 0) + 1;
              }
            }
            const mostCommonCounterparty = Object.entries(counterparties).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Unknown';
            const startLabel = monthLabel(seq[0]);
            const endLabel = monthLabel(seq[seq.length - 1]);
            const desc = `${mostCommonCounterparty}: £${amtKey}/month (Total £${(seq.length * Number(amtKey)).toFixed(2)})`;
            results.push(desc);
            totalSpend += seq.length * Number(amtKey);
          }
          seqStart = i;
        }
      }
    }
    
    return {results, totalSpend};
  }

  /* ---------- Next Year Suggestions ---------- */
  static getNextYearSuggestions(
    summary: YearSummary
  ) {
    return {
      saveMore: Math.round(summary.totalIncome * 0.1),
      reduceSpending: Math.round(summary.totalExpenses * 0.05),
      investMonthly: Math.round(
        (summary.totalIncome * 0.15) / 12
      )
    };
  }

  /* ---------- Wrapped Generator ---------- */
  static generateMoneyWrapped(
    transactions: Transaction[],
    previousYearNet = 0
  ): MoneyWrapped {
    const summary = this.getYearSummary(transactions);


    // Calculate Health Metrics
    const savingsRate = summary.totalIncome > 0 
        ? ((summary.totalIncome - summary.totalExpenses) / summary.totalIncome) * 100 
        : 0;

        
    const health: FinancialHealth = {
      savingsRate,
      lifestyleCreep: this.getLifestyleCreep(transactions),
      convenienceTax: this.getConvenienceTax(transactions),
      burnRate: summary.totalExpenses / 12
    };
    return {
      summary,
      savings: this.estimateInvestments(transactions),
      topCategories: this.getTopCategories(transactions),
      topMonths: this.getTopSpendingMonths(transactions),
      topCounterparties: this.getTopCounterparties(transactions),
      months: this.getBestAndWorstMonth(transactions),
      personality: this.getMoneyPersonality(
        summary,
        transactions.filter(t => t.type === "investment").length
      ),
      insights: this.getEnhancedInsights(transactions, health),
      superpowers: this.getFinancialSuperpowers(
        transactions,
        previousYearNet
      ),
      subscriptions: this.guessSubscriptions(transactions),
      nextYear: this.getNextYearSuggestions(summary)
    };
  }
}
