(function () {
  class ScrollSimulator {
    constructor(strategy, oneSuccessProb, maxTries, target, baseCost, scrollCost) {
      this.strategy = strategy; // int[][]
      this.oneSuccessProb = oneSuccessProb;
      this.oneFailProb = 1 - oneSuccessProb;
      this.maxTries = maxTries;
      this.target = target;
      this.baseCost = baseCost;
      this.scrollCost = scrollCost;
      this.prob = Array.from({ length: maxTries + 1 }, () => Array(maxTries + 1).fill(0));
      this.terminal = Array.from({ length: maxTries + 1 }, () => Array(maxTries + 1).fill(0));

      this.totalProb = 0;
      this.successProb = 0;
      this.failProb = 0;
      this.totalExp = 0;
      this.successExp = 0;
      this.failExp = 0;
      this.firstSuccessExp = 0;
    }

    calculate() {
      // reset
      this.totalProb = 0;
      this.successProb = 0;
      this.failProb = 0;
      this.totalExp = 0;
      this.successExp = 0;
      this.failExp = 0;
      this.firstSuccessExp = 0;

      this.calculateProb();
      this.calculateTerminal();
      this.calculateExp();
      return this;
    }

    calculateProb() {
      for (let m = 0; m <= this.maxTries; m++) {
        this.prob[m].fill(0);
      }
      this.prob[0][0] = 1;
      for (let m = 0; m <= this.maxTries; m++) {
        for (let n = 0; n <= this.maxTries; n++) {
          if (m === 0 && n === 0) continue;
          let fromSuccess = 0;
          let fromFail = 0;
          if (m > 0) {
            fromSuccess = this.prob[m - 1][n] * this.strategy[m - 1][n] * this.oneSuccessProb;
          }
          if (n > 0) {
            fromFail = this.prob[m][n - 1] * this.strategy[m][n - 1] * this.oneFailProb;
          }
          this.prob[m][n] = fromSuccess + fromFail;
        }
      }
    }

    calculateTerminal() {
      for (let m = 0; m <= this.maxTries; m++) {
        this.terminal[m].fill(0);
      }
      for (let m = 0; m <= this.maxTries; m++) {
        for (let n = 0; n <= this.maxTries; n++) {
          if (this.strategy[m][n] === 0 || m + n === this.maxTries) {
            this.terminal[m][n] = this.prob[m][n];
          }
        }
      }
    }

    calculateExp() {
      const cost = (scrolls) => scrolls * this.scrollCost + this.baseCost;
      for (let m = 0; m <= this.maxTries; m++) {
        for (let n = 0; n <= this.maxTries; n++) {
          const p = this.terminal[m][n];
          if (p <= 1e-15) continue;
          this.totalProb += p;
          this.totalExp += p * (m + n);
          if (m >= this.target) {
            this.successProb += p;
            this.successExp += p * cost(m + n);
          } else {
            this.failProb += p;
            this.failExp += p * cost(m + n);
          }
        }
      }
      if (this.successProb > 0) this.successExp /= this.successProb; else this.successExp = Infinity;
      if (this.failProb > 0) this.failExp /= this.failProb; else this.failExp = Infinity;
      if (this.successProb > 0) {
        this.firstSuccessExp = this.successExp + (this.failProb / this.successProb) * this.failExp;
      } else {
        this.firstSuccessExp = Infinity;
      }
    }
  }

  function buildStrategy(c, maxTries) {
    const strategy = Array.from({ length: maxTries + 1 }, () => Array(maxTries + 1).fill(0));
    for (let m = 0; m <= maxTries; m++) {
      for (let n = 0; n <= maxTries; n++) {
        if (m + n >= maxTries) {
          strategy[m][n] = 0;
        } else {
          strategy[m][n] = n < c[m] ? 1 : 0;
        }
      }
    }
    return strategy;
  }

  function optimizeStrategy({ oneSuccessProb, maxTries, target, baseCost, scrollCost }) {
    const rangeMax = maxTries - target + 1;
    if (rangeMax < 1) {
      return {
        testedCount: 0,
        bestFirstSuccessExp: Infinity,
        bestC: null,
        strategy: null,
        simulator: null,
      };
    }
    const c = Array(maxTries + 1).fill(1);
    let bestFirstSuccessExp = Number.POSITIVE_INFINITY;
    let bestC = null;
    let testedCount = 0;

    function dfs(i, minAllowed) {
      if (i > maxTries) {
        testedCount++;
        const strategy = buildStrategy(c, maxTries);
        const sim = new ScrollSimulator(strategy, oneSuccessProb, maxTries, target, baseCost, scrollCost).calculate();
        const exp = sim.firstSuccessExp;
        if (exp < bestFirstSuccessExp) {
          bestFirstSuccessExp = exp;
          bestC = c.slice();
        }
        return;
      }
      for (let val = minAllowed; val <= rangeMax; val++) {
        c[i] = val;
        dfs(i + 1, val);
      }
    }

    dfs(0, 1);

    const finalStrategy = bestC ? buildStrategy(bestC, maxTries) : null;
    const finalSimulator = finalStrategy
      ? new ScrollSimulator(finalStrategy, oneSuccessProb, maxTries, target, baseCost, scrollCost).calculate()
      : null;

    return {
      testedCount,
      bestFirstSuccessExp,
      bestC,
      strategy: finalStrategy,
      simulator: finalSimulator,
    };
  }

  window.ScrollSimulator = ScrollSimulator;
  window.optimizeStrategy = optimizeStrategy;
  window.buildStrategy = buildStrategy;
})();