// @ts-strict-ignore

import { useMemo, useState } from 'react';
import type { JSX } from 'react';

import type { RuleConditionEntity } from '@actual-app/core/types/models';
import * as d from 'date-fns';

import { cashFlowByDate } from '#components/reports/spreadsheets/cash-flow-spreadsheet';
import { futureCashFlowByDate } from '#components/reports/spreadsheets/future-cash-flow-spreadsheet';
import { useReport } from '#components/reports/useReport';
import { useFormat } from '#hooks/useFormat';
import { useLocale } from '#hooks/useLocale';

export type CashFlowData = {
  graphData: {
    expenses: Array<{ x: Date; y: number }>;
    income: Array<{ x: Date; y: number }>;
    transfers: Array<{ x: Date; y: number }>;
    balances: Array<{
      x: Date;
      y: number;
      premadeLabel: JSX.Element;
      amount: number;
    }>;
  };
  balance: number;
  totalExpenses: number;
  totalIncome: number;
  totalTransfers: number;
  totalChange: number;
};

type CashFlowReportLoader = Parameters<typeof useReport<CashFlowData>>[1];

export const useCashFlowDataDetailed = (
  startMonth: string,
  endMonth: string,
  isConcise: boolean,
  conditions: RuleConditionEntity[] = [],
  conditionsOp: 'and' | 'or',
) => {
  const locale = useLocale();
  const format = useFormat();
  const [today] = useState(() => new Date());
  const paramsDetailed = useMemo<CashFlowReportLoader>(() => {
    return d.isAfter(new Date(endMonth), today)
      ? futureCashFlowByDate(
          startMonth,
          endMonth,
          isConcise,
          conditions,
          conditionsOp,
        )
      : cashFlowByDate(
          startMonth,
          endMonth,
          isConcise,
          conditions,
          conditionsOp,
          locale,
          format,
        );
  }, [
    startMonth,
    endMonth,
    isConcise,
    conditions,
    conditionsOp,
    locale,
    format,
    today,
  ]);

  return useReport<CashFlowData>('cash_flow', paramsDetailed);
};
