import { columnStatistics, datasetInsights, formatNumber, profileDataset, recommendCharts } from './analytics';
import { buildChartOption, createVisualization } from './charts';
import { displayCellValue } from './types';
import { ensureWorldMapRegistered } from './worldMap';
import type { Dataset, Report } from './types';

export async function downloadReportPdf(report: Report, dataset: Dataset): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let pageWidth = pdf.internal.pageSize.getWidth();
  let pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 16;
  let y = 20;

  function addParagraph(text: string, size = 10, gap = 4) {
    pdf.setFontSize(size);
    const lines = pdf.splitTextToSize(text, pageWidth - margin * 2);
    const height = lines.length * (size * 0.42) + gap;
    if (y + height > pageHeight - margin) {
      pdf.addPage();
      y = margin;
    }
    pdf.text(lines, margin, y);
    y += height;
  }

  function addHeading(text: string) {
    if (y > pageHeight - 34) {
      pdf.addPage();
      y = margin;
    }
    y += 2;
    pdf.setFont('helvetica', 'bold');
    addParagraph(text, 13, 4);
    pdf.setFont('helvetica', 'normal');
  }

  async function addChart(visualization: NonNullable<Dataset['visualizations']>[number]) {
    const { init } = await import('echarts');
    if (visualization.type === 'map') await ensureWorldMapRegistered();

    const container = document.createElement('div');
    const chart = init(container, undefined, { renderer: 'canvas', width: 1200, height: 600 });
    try {
      chart.setOption(buildChartOption(dataset, visualization));
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const image = chart.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#ffffff' });
      const imageWidth = pageWidth - margin * 2;
      const imageHeight = imageWidth / 2;
      if (y + imageHeight + 30 > pageHeight - margin) {
        pdf.addPage();
        y = margin;
      }
      const xField = dataset.columns.find((column) => column.id === visualization.xFieldId)?.name ?? visualization.xFieldId;
      const yField = visualization.yFieldId
        ? dataset.columns.find((column) => column.id === visualization.yFieldId)?.name ?? visualization.yFieldId
        : 'record count';
      addHeading(visualization.name);
      addParagraph(`${visualization.type} chart · ${visualization.aggregation} by ${xField} · ${yField}`, 8, 3);
      pdf.addImage(image, 'PNG', margin, y, imageWidth, imageHeight);
      y += imageHeight + 6;
    } finally {
      chart.dispose();
    }
  }

  pdf.setFont('helvetica', 'bold');
  addParagraph('OpenMetric analysis report', 20, 5);
  pdf.setFont('helvetica', 'normal');
  addParagraph(report.name, 14, 3);
  addParagraph(`${dataset.name} | Generated ${new Date().toLocaleString()}`, 9, 8);

  const profile = profileDataset(dataset);
  if (report.sections.includes('summary')) {
    addHeading('Summary');
    addParagraph(`${profile.rowCount.toLocaleString()} records and ${profile.columnCount} fields.`);
    addParagraph(`${profile.missingCount.toLocaleString()} missing cells and ${profile.duplicateCount.toLocaleString()} exact duplicate records.`);
    addParagraph(dataset.description || 'No dataset description was provided.');
  }

  if (report.sections.includes('statistics')) {
    addHeading('Statistics');
    for (const column of dataset.columns) {
      const stats = columnStatistics(dataset, column);
      if (['number', 'currency', 'percentage'].includes(column.type)) {
        addParagraph(
          `${column.name}: count ${stats.count}, min ${formatNumber(typeof stats.min === 'number' ? stats.min : null)}, max ${formatNumber(typeof stats.max === 'number' ? stats.max : null)}, mean ${formatNumber(stats.mean)}, median ${formatNumber(stats.median)}, standard deviation ${formatNumber(stats.standardDeviation)}.`,
        );
      } else if (column.type === 'date') {
        addParagraph(`${column.name}: ${stats.count} dates, from ${stats.dateStart ?? '—'} to ${stats.dateEnd ?? '—'}, ${stats.missing} missing.`);
      } else {
        const common = stats.frequentValues[0];
        addParagraph(`${column.name}: ${stats.unique} unique values, ${stats.missing} missing${common ? `, most frequent "${common.value}" (${common.count})` : ''}.`);
      }
    }
  }

  if (report.sections.includes('insights')) {
    addHeading('Calculated observations');
    const insights = datasetInsights(dataset);
    if (!insights.length) addParagraph('No observations were generated from the current data.');
    insights.forEach((insight, index) => addParagraph(`${index + 1}. ${insight.title} - ${insight.description}`));
  }

  if (report.sections.includes('charts')) {
    addHeading('Charts');
    const saved = dataset.visualizations ?? [];
    const recommended = recommendCharts(dataset)
      .map((recommendation) => createVisualization(dataset, {
        name: recommendation.title,
        type: recommendation.type,
        xFieldId: recommendation.xColumnId,
        yFieldId: recommendation.yColumnId,
        aggregation: recommendation.yColumnId ? 'sum' : 'count',
      }))
      .filter((suggested) => !saved.some((chart) =>
        chart.type === suggested.type &&
        chart.xFieldId === suggested.xFieldId &&
        chart.yFieldId === suggested.yFieldId,
      ));
    const charts = [...saved, ...recommended];
    if (!charts.length) {
      addParagraph('No saved charts or chart recommendations are available for this dataset.');
    } else {
      for (const chart of charts) await addChart(chart);
    }
  } else if (report.sections.includes('visualization')) {
    addHeading('Visualization');
    const visualization = dataset.visualizations?.find((item) => item.id === report.visualizationId);
    if (!visualization) addParagraph('No saved visualization was selected for this report.');
    else await addChart(visualization);
  }

  if (report.sections.includes('data')) {
    if (!dataset.columns.length) {
      pdf.addPage('a4', 'landscape');
      pageWidth = pdf.internal.pageSize.getWidth();
      pageHeight = pdf.internal.pageSize.getHeight();
      y = margin;
      addHeading('Complete data table');
      addParagraph(`${dataset.rows.length.toLocaleString()} records are available, but this dataset has no fields to display.`);
    } else {
      const maxFieldsPerTable = 8;
      for (let fieldOffset = 0; fieldOffset < dataset.columns.length; fieldOffset += maxFieldsPerTable) {
        pdf.addPage('a4', 'landscape');
        pageWidth = pdf.internal.pageSize.getWidth();
        pageHeight = pdf.internal.pageSize.getHeight();
        y = margin;
        const columns = dataset.columns.slice(fieldOffset, fieldOffset + maxFieldsPerTable);
        const lastField = fieldOffset + columns.length;
        addHeading(dataset.columns.length > maxFieldsPerTable
          ? `Complete data table · fields ${fieldOffset + 1}-${lastField} of ${dataset.columns.length}`
          : 'Complete data table');
        addParagraph(`${dataset.rows.length.toLocaleString()} records · ${dataset.columns.length} fields`, 9, 5);

        const tableWidth = pageWidth - margin * 2;
        const columnWidths = [24, ...columns.map(() => (tableWidth - 24) / columns.length)];
        const lineHeight = 3.2;
        const cellPadding = 2;
        const headerLines = ['Record', ...columns.map((column) => column.name)]
          .map((value, index) => pdf.splitTextToSize(value, columnWidths[index] - cellPadding * 2));
        const headerLineCount = Math.max(...headerLines.map((lines) => lines.length));

        function drawRow(lines: string[][], lineCount: number, isHeader = false) {
          const rowHeight = Math.max(7, lineCount * lineHeight + cellPadding * 2);
          let x = margin;
          pdf.setFontSize(7);
          pdf.setFont('helvetica', isHeader ? 'bold' : 'normal');
          pdf.setDrawColor(190, 198, 207);
          if (isHeader) pdf.setFillColor(240, 243, 247);

          lines.forEach((cellLines, index) => {
            pdf.rect(x, y, columnWidths[index], rowHeight, isHeader ? 'FD' : 'S');
            pdf.text(cellLines, x + cellPadding, y + cellPadding + 2.5);
            x += columnWidths[index];
          });
          y += rowHeight;
          pdf.setFont('helvetica', 'normal');
        }

        function drawTableHeader() {
          drawRow(headerLines, headerLineCount, true);
        }

        function addTablePage() {
          pdf.addPage('a4', 'landscape');
          pageWidth = pdf.internal.pageSize.getWidth();
          pageHeight = pdf.internal.pageSize.getHeight();
          y = margin;
          drawTableHeader();
        }

        drawTableHeader();
        for (const [recordIndex, row] of dataset.rows.entries()) {
          const values = [String(recordIndex + 1), ...columns.map((column) => displayCellValue(row[column.id]))];
          const wrapped = values.map((value, index) => pdf.splitTextToSize(value, columnWidths[index] - cellPadding * 2));
          const lineCount = Math.max(...wrapped.map((lines) => lines.length), 1);
          let offset = 0;

          while (offset < lineCount) {
            const availableLines = Math.floor((pageHeight - margin - y - cellPadding * 2) / lineHeight);
            if (availableLines < 1) {
              addTablePage();
              continue;
            }

            const linesOnPage = Math.min(lineCount - offset, availableLines);
            const recordLabel = `${recordIndex + 1}${offset > 0 ? ' cont.' : ''}`;
            const cells = [
              pdf.splitTextToSize(recordLabel, columnWidths[0] - cellPadding * 2),
              ...wrapped.slice(1).map((lines) => lines.slice(offset, offset + linesOnPage)),
            ];
            drawRow(cells, Math.max(linesOnPage, ...cells.map((lines) => lines.length)));
            offset += linesOnPage;
            if (offset < lineCount) addTablePage();
          }
        }
      }
    }
  }

  pdf.save(`${report.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-') || 'openmetric-report'}.pdf`);
}
