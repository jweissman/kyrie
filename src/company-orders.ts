import type { ArenaAbility } from 'kyr-lang';
import type { Command, CompanyOrder } from './model';

export class CompanyOrders {
  static readonly powers: ArenaAbility[] = [
    { id: 'company_strike', name: 'Company, strike', description: 'Press the attack. Tend only the gravest wounds.',
      effects: [] },
    { id: 'company_hold', name: 'Company, hold', description: 'Strike no blow. Cover threatened companions, tend the wounded, or stand on guard.',
      effects: [] },
  ];
  static read(c?: Command): CompanyOrder | undefined {
    return c?.ability === 'company_hold' ? 'hold' : c?.ability === 'company_strike' ? 'strike' : undefined;
  }
  static words(current: CompanyOrder): ArenaAbility[] {
    return current === 'strike' ? this.powers : [this.powers[1]!, this.powers[0]!];
  }
}
