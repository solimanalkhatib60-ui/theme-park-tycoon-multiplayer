import { STARTING_MONEY } from '../config/catalog.js';

export class EconomySystem {
  constructor() {
    this.money = STARTING_MONEY;
    this.entranceFee = 12;
    this.today = { gate: 0, rides: 0, shops: 0, retail: 0, wages: 0, maint: 0 };
    this.history = [];
  }
  addIncome(bucket, amount) {
    this.money += amount;
    this.today[bucket] = (this.today[bucket] || 0) + amount;
  }
  spend(amount) {
    if (this.money < amount) return false;
    this.money -= amount;
    return true;
  }
  endDay(dayNumber) {
    const inc = this.today.gate + this.today.rides + this.today.shops + this.today.retail;
    const exp = this.today.wages + this.today.maint;
    this.history.unshift({ day: dayNumber, inc, exp, net: inc - exp });
    this.today = { gate: 0, rides: 0, shops: 0, retail: 0, wages: 0, maint: 0 };
  }
}
