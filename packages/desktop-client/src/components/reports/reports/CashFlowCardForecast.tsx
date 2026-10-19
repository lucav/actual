import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { View } from '@actual-app/components/view';
import type { CashFlowForecastWidget } from '@actual-app/core/types/models';
import * as d from 'date-fns';
import { ResponsiveContainer } from 'recharts';

import { Container } from '#components/reports/Container';
import { DateRange } from '#components/reports/DateRange';
import { LoadingIndicator } from '#components/reports/LoadingIndicator';
import { ReportCard } from '#components/reports/ReportCard';
import { ReportCardName } from '#components/reports/ReportCardName';
import { calculateTimeRange } from '#components/reports/reportRanges';
import { simpleCashFlow } from '#components/reports/spreadsheets/cash-flow-spreadsheet';
import { useReport } from '#components/reports/useReport';
import { useContextMenu } from '#hooks/useContextMenu';

import { defaultTimeFrame } from './CashFlowForecast';
import { renderCashFlowCardChartCondensed } from './renderCashFlowCardChartCondensed';
import { renderCashFlowCardChartDetailed } from './renderCashFlowCardChartDetailed';
import { renderCashFlowCardViewCondensed } from './renderCashFlowCardViewCondensed';
import { renderCashFlowCardViewDetailed } from './renderCashFlowCardViewDetailed';
import { useCashFlowDataDetailed } from './useCashFlowDataDetailed';

const emptyPointDate = new Date(0);
const defaultGraphData = {
  expenses: [{ x: emptyPointDate, y: 0 }],
  income: [{ x: emptyPointDate, y: 0 }],
  balances: [{ x: emptyPointDate, y: 0 }],
  transfers: [{ x: emptyPointDate, y: 0 }],
};

type CashFlowCardForecastProps = {
  widgetId: string;
  isEditing?: boolean;
  meta?: CashFlowForecastWidget['meta'];
  onMetaChange: (newMeta: CashFlowForecastWidget['meta']) => void;
};

export function CashFlowCardForecast({
  widgetId,
  isEditing,
  meta = {},
  onMetaChange,
}: CashFlowCardForecastProps) {
  const { t } = useTranslation();

  const MIN_DETAILED_CHART_HEIGHT = 290;

  // Usa i valori salvati nel widget se disponibili, altrimenti calcola i valori di default
  const [defaultStart, defaultEnd] = calculateTimeRange(
    meta?.timeFrame,
    defaultTimeFrame,
  );
  const start = meta?.timeFrame?.start || defaultStart;
  const end = meta?.timeFrame?.end || defaultEnd;
  const hasRange = Boolean(start && end);
  const rangeStart = start || '';
  const rangeEnd = end || '';

  // mode per la visualizzazione della card (condensed/full), non per il timeFrame
  const cardMode = meta?.mode;
  const [nameMenuOpen, setNameMenuOpen] = useState(false);

  const numDays = d.differenceInCalendarDays(
    d.parseISO(rangeEnd),
    d.parseISO(rangeStart),
  );
  const isConcise = numDays > 31 * 3;

  const [isCardHovered, setIsCardHovered] = useState(false);
  const onCardHover = useCallback(() => setIsCardHovered(true), []);
  const onCardHoverEnd = useCallback(() => setIsCardHovered(false), []);

  const paramsCondensed = useMemo(
    () =>
      simpleCashFlow(
        rangeStart,
        rangeEnd,
        meta?.conditions,
        meta?.conditionsOp ?? 'and',
      ),
    [rangeStart, rangeEnd, meta?.conditions, meta?.conditionsOp],
  );

  const dataCondensed = useReport('cash_flow_simple', paramsCondensed);

  const dataDetailed = useCashFlowDataDetailed(
    rangeStart,
    rangeEnd,
    isConcise,
    meta?.conditions,
    meta?.conditionsOp ?? 'and',
  );

  const switchFlag = useMemo(
    () => meta && cardMode !== undefined && cardMode === 'full',
    [meta, cardMode],
  );

  const graphDataDetailed = useMemo(() => {
    if (switchFlag && dataDetailed?.graphData) {
      return dataDetailed.graphData;
    }
    return defaultGraphData;
  }, [switchFlag, dataDetailed]);

  const totalExpenses = useMemo(
    () => (switchFlag ? dataDetailed?.totalExpenses || 0 : 0),
    [switchFlag, dataDetailed],
  );

  const totalIncome = useMemo(
    () => (switchFlag ? dataDetailed?.totalIncome || 0 : 0),
    [switchFlag, dataDetailed],
  );

  const totalTransfers = useMemo(
    () => (switchFlag ? dataDetailed?.totalTransfers || 0 : 0),
    [switchFlag, dataDetailed],
  );

  const graphDataCondensed = dataCondensed?.graphData || null;
  const income = useMemo(
    () => graphDataCondensed?.income || 0,
    [graphDataCondensed],
  );
  const expenses = useMemo(
    () => -(graphDataCondensed?.expense || 0),
    [graphDataCondensed],
  );

  const dataOk = useMemo(() => {
    if (switchFlag) {
      return Boolean(dataDetailed);
    }
    if (
      graphDataCondensed &&
      (cardMode === 'condensed' || cardMode === undefined)
    ) {
      return true;
    }
    return false;
  }, [switchFlag, dataDetailed, graphDataCondensed, cardMode]);

  const contextMenuTriggerRef = useRef<HTMLDivElement>(null);

  useContextMenu({
    triggerRef: contextMenuTriggerRef,
    items: [
      {
        name: 'change-view',
        text: switchFlag
          ? t('Switch to condensed graph')
          : t('Switch to detailed graph'),
        onClick: () => {
          const newValue = switchFlag ? 'condensed' : 'full';
          onMetaChange({
            ...meta,
            mode: newValue,
          });
        },
      },
    ],
  });

  if (!hasRange) {
    console.error('CashFlowCardForecast - start o end non definiti:', {
      start,
      end,
      meta,
    });
    return <LoadingIndicator />;
  }

  return (
    <ReportCard
      widgetId={widgetId}
      isEditing={isEditing}
      disableClick={nameMenuOpen}
      to={`/reports/cash-flow-forecast/${widgetId}`}
      onRename={() => setNameMenuOpen(true)}
      contextMenuTriggerRef={contextMenuTriggerRef}
    >
      <View
        style={{ flex: 1 }}
        onPointerEnter={onCardHover}
        onPointerLeave={onCardHoverEnd}
      >
        <View style={{ flexDirection: 'row', padding: 20 }}>
          <View style={{ flex: 1 }}>
            <ReportCardName
              name={meta?.name || t('Cash Flow')}
              isEditing={nameMenuOpen}
              onChange={newName => {
                onMetaChange({
                  ...meta,
                  name: newName,
                });
                setNameMenuOpen(false);
              }}
              onClose={() => setNameMenuOpen(false)}
            />
            <DateRange start={start} end={end} />
          </View>
          {dataOk &&
            (cardMode === 'condensed' || cardMode === undefined
              ? renderCashFlowCardViewCondensed(isCardHovered, income, expenses)
              : renderCashFlowCardViewDetailed(
                  totalIncome,
                  totalExpenses,
                  totalTransfers,
                  isCardHovered,
                ))}
        </View>

        {dataOk ? (
          cardMode === 'full' ? (
            // FutureCashFlowGraph ha già il suo Container interno, passiamo lo stile per farlo espandere
            renderCashFlowCardChartDetailed(graphDataDetailed, isConcise, {
              flex: 1,
              minHeight: MIN_DETAILED_CHART_HEIGHT,
            })
          ) : (
            <Container
              style={{ flex: 1, minHeight: MIN_DETAILED_CHART_HEIGHT }}
            >
              {(width, height) =>
                width > 0 && height > 0 ? (
                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                    minWidth={0}
                    minHeight={0}
                  >
                    {renderCashFlowCardChartCondensed(
                      width,
                      height,
                      income,
                      expenses,
                      t,
                      false,
                    )}
                  </ResponsiveContainer>
                ) : null
              }
            </Container>
          )
        ) : (
          <LoadingIndicator />
        )}
      </View>
    </ReportCard>
  );
}
