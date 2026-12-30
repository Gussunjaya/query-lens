export type Locale = 'en' | 'id';

export interface Translations {
  common: {
    close: string;
    cancel: string;
    copy: string;
    copied: string;
    downloadCsv: string;
    search: string;
    previous: string;
    next: string;
    page: string;
    of: string;
    rows: string;
    columns: string;
    loading: string;
    retry: string;
    switchThemeLight: string;
    switchThemeDark: string;
  };
  landing: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    privacyBadge: string;
    dropzoneTitle: string;
    dropzoneSubtitle: string;
    chooseFile: string;
    limitsNote: string;
    sampleHeading: string;
    sampleAction: string;
    loadingDataset: string;
    loadingStepParse: string;
    loadingStepDuckDb: string;
    loadingStepCharts: string;
    errorInvalidType: string;
    errorTooLarge: string;
    errorTooManyRows: string;
    errorTooManyCols: string;
    errorEmptyFile: string;
    errorLoadFailed: string;
  };
  topbar: {
    switchDataset: string;
    exportPdf: string;
    apiKey: string;
    apiKeyActive: string;
    toggleAiPanel: string;
    dataQuality: string;
    cleaned: string;
  };
  tabs: {
    dashboard: string;
    explorer: string;
    aiAnalyst: string;
  };
  schema: {
    title: string;
    subtitle: string;
    renamedCols: string;
    coercedNumeric: string;
    parsedDates: string;
    nullCells: string;
    colOriginal: string;
    colSql: string;
    colType: string;
    colNulls: string;
    colUnique: string;
    colRange: string;
    colSamples: string;
    none: string;
  };
  dashboard: {
    kpiSection: string;
    overviewCharts: string;
    pinnedInsights: string;
    noPinnedHint: string;
    badgeAuto: string;
    badgePinned: string;
    inspectSql: string;
    copySql: string;
    downloadCsv: string;
    unpin: string;
    chartErrorTitle: string;
    chartErrorDesc: string;
    noData: string;
  };
  sqlModal: {
    title: string;
    queryLabel: string;
    resultPreview: string;
    showingRows: string;
  };
  explorer: {
    searchPlaceholder: string;
    noMatches: string;
    totalRows: string;
    sortAsc: string;
    sortDesc: string;
    loadingRows: string;
  };
  ai: {
    title: string;
    subtitle: string;
    suggestedHeading: string;
    emptyPrompt: string;
    inputPlaceholder: string;
    send: string;
    statusPlanning: string;
    statusExecuting: string;
    statusRetrying: string;
    pinToDashboard: string;
    pinned: string;
    outOfScopeBadge: string;
    genericError: string;
    quotaRemaining: string;
    byokActiveBadge: string;
    clearChat: string;
  };
  byok: {
    title: string;
    subtitle: string;
    label: string;
    placeholder: string;
    privacyNote: string;
    guideTitle: string;
    guideStep1: string;
    guideStep2: string;
    guideStep3: string;
    guideLinkLabel: string;
    save: string;
    clear: string;
    saved: string;
    limitReachedTitle: string;
    limitReachedDesc: string;
    missingKeyTitle: string;
    missingKeyDesc: string;
  };
  print: {
    reportTitle: string;
    generatedOn: string;
    datasetLabel: string;
    summaryLabel: string;
    privacyNote: string;
  };
}
